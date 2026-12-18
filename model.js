// A path is a conjunction of checks. Separate paths are alternatives.
// k = secp256k1, p = P-521, s = SHRINCS. No cryptography runs here.
const model = (() => {
  const keys = { k: "secp256k1", p: "P-521", s: "SHRINCS" };
  const names = { ...keys, kp: "k1 + P-521", ks: "k1 + SHRINCS", ps: "P-521 + SHRINCS", kps: "k1 + P-521 + SHRINCS" };
  // One display order for the guide, comparison table, editors and diagrams.
  const combinations = Object.keys(names);
  const byCombination = (a, b) => combinations.indexOf(a) - combinations.indexOf(b);
  const single = (name, type, description, publicKey = false) => ({
    name, type, description, publicKey, status: "Active", paths: ["k"], allowed: ["k"]
  });
  const outputs = {
    p2pk: single("Pay to public key", "P2PK", "The output contains the public key itself.", true),
    p2pkh: single("Public key hash", "P2PKH", "A legacy output hides the public key behind its hash until spend."),
    p2sh: single("Script hash", "P2SH", "A single-key redeem script stays hidden until spend."),
    wrapped: single("Wrapped SegWit", "P2SH-P2WPKH", "A script hash wraps a SegWit key hash. Spending reveals the key."),
    p2wpkh: single("Native SegWit", "P2WPKH", "A fresh SegWit v0 output shows a key hash. Spending reveals the key."),
    p2wsh: single("Witness script hash", "P2WSH", "A single-key witness script stays hidden until spend."),
    p2tr: {
      name: "Taproot", type: "P2TR", status: "Active", publicKey: true,
      paths: ["k", "k"], allowed: ["k"],
      description: "The output key is public from day one. This example adds a hidden script with its own secp256k1 key."
    },
    p2mr: {
      name: "Merkle root", type: "P2MR", status: "Draft", paths: ["k"], allowed: ["k"],
      description: "BIP 360 removes Taproot’s key path. It adds no new signature scheme. Try different Schnorr keys."
    },
    hashcover: {
      name: "Hashcover", type: "P2MR", status: "Proposal", paths: ["k", "s"],
      allowed: combinations.filter(path => !path.includes("p")),
      description: "Use secp256k1 (k1) or SHRINCS alone, or require both in one script. Hashcover leaves out P-521."
    },
    waystone: {
      name: "Waystone", type: "P2MR", status: "Proposal", paths: ["s", "kp"], primary: "kp",
      allowed: combinations.filter(path => path !== "k"),
      description: "Waystone allows secp256k1 (k1) only in a hybrid. P-521 and SHRINCS can stand alone or work together."
    },
    opcodes: {
      name: "Opcodes in the Bag", type: "P2MR", status: "Hypothetical", paths: ["k", "s", "kp"], allowed: combinations,
      description: "Use secp256k1 (k1), P-521 or SHRINCS on its own, or combine signatures on one path."
    }
  };

  // These are invented comparison cases, never forecasts or measured results.
  // Time and cost are per check. Checks may run concurrently.
  const fast = 5 * 60;
  const slow = 7 * 24 * 60 * 60;
  const attacks = {
    none: { name: "No break", keys: "", seconds: Infinity, cost: 0, note: "No signature can be forged." },
    slow: { name: "Slow · secp256k1", keys: "k", seconds: slow, cost: 0, note: "Slow attacks take days to months. This example uses 1 week per exposed secp256k1 key." },
    fast: { name: "Fast · secp256k1", keys: "k", seconds: fast, cost: 0, note: "Fast attacks take under about 10 minutes. This example uses 5 minutes per exposed secp256k1 key." },
    slowEcc: { name: "Slow · both curves", keys: "kp", seconds: slow, cost: 0, note: "1 week per exposed secp256k1 or P-521 key, in parallel. SHRINCS still holds." },
    ecc: { name: "Fast · both curves", keys: "kp", seconds: fast, cost: 0, note: "5 minutes per exposed secp256k1 or P-521 key, in parallel. SHRINCS still holds." },
    costly: { name: "Expensive · secp256k1", keys: "k", seconds: fast, cost: 100000000, note: "5 minutes and $100 million per exposed secp256k1 key." },
    shared: { name: "Shared setup · secp256k1", keys: "k", seconds: 1, cost: 100, note: "After hypothetical shared work, each revealed secp256k1 key takes one second and costs $100." },
    hashSig: { name: "Fast · SHRINCS only", keys: "s", seconds: fast, cost: 0, note: "A hypothetical SHRINCS signature failure in 5 minutes. The commitment hash still holds." }
  };
  const defaults = { spending: true, attack: "none", known: "fresh", missing: "", window: 600, value: 10000 };

  // One input, two P2WPKH outputs (payment and change). Sizes in bytes.
  const feeRate = 5; // sats per virtual byte
  const baseBytes = 10 + 41 + 2 * 31;
  const keyBytes = { k: 32, p: 66, s: 48 };
  const signatureBytes = { k: 64, p: 131, s: 5777 }; // stateless SHRINCS
  const itemBytes = n => n + (n < 253 ? 1 : 3); // CompactSize prefix
  const withWitness = bytes => baseBytes + Math.ceil((2 + bytes) / 4); // marker and flag

  function spendVbytes({ id, paths }, index) {
    // 72-byte ECDSA signature, 33-byte compressed key, single-key redeem scripts.
    switch (id) {
      case "p2pk": return baseBytes + 73;
      case "p2pkh": return baseBytes + 73 + 34;
      case "p2sh": return baseBytes + 73 + 36;
      case "wrapped": return 23 + withWitness(108);
      case "p2wpkh": return withWitness(108);
      case "p2wsh": return withWitness(110);
      case "p2tr": return withWitness(index === 0 ? 66 : 135);
    }

    // A balanced P2MR tree with shorter proofs assigned to the first leaves.
    const height = Math.ceil(Math.log2(paths.length));
    const depth = index < 2 ** height - paths.length ? height - 1 : height;
    const control = 1 + 32 * depth;
    const checks = [...paths[index]];
    let script = 0, signatures = 0;
    if (id === "waystone") {
      // One prefixed key and one concatenated signature, even for hybrids.
      const key = checks.reduce((n, k) => n + keyBytes[k], 1);
      script = (key > 75 ? 2 : 1) + key + 1;
      signatures = itemBytes(checks.reduce((n, k) => n + signatureBytes[k], 0));
    } else {
      for (const k of checks) {
        script += 1 + keyBytes[k] + 1; // key push and signature check
        signatures += itemBytes(signatureBytes[k]);
      }
    }
    return withWitness(1 + signatures + itemBytes(script) + itemBytes(control));
  }

  // Each position is a distinct route with its own keys, even when checks match.
  function construction(id, selected = outputs[id].primary, paths = outputs[id].paths) {
    const ordered = [...(paths === "all" ? outputs[id].allowed : paths)].sort(byCombination);
    return { id, paths: ordered, selected: Math.max(0, ordered.indexOf(selected)) };
  }

  function adjustPaths(setup, path, delta) {
    const output = outputs[setup.id];
    if (output.type !== "P2MR" || !output.allowed.includes(path)) return;
    const paths = setup.paths;
    const last = paths.lastIndexOf(path);
    if (delta === 1) {
      const next = paths.findIndex(other => byCombination(other, path) > 0);
      const index = next < 0 ? paths.length : next;
      paths.splice(index, 0, path);
      if (setup.selected >= index) setup.selected++;
    } else if (delta === -1 && last >= 0 && paths.length > 1) {
      paths.splice(last, 1);
      if (setup.selected === last) setup.selected = Math.max(0, paths.lastIndexOf(path));
      else if (setup.selected > last) setup.selected--;
    }
  }

  function evaluate(setup, options) {
    const scenario = { ...defaults, ...options };
    const output = outputs[setup.id];
    const attack = attacks[scenario.attack];
    const totals = {};
    for (const path of setup.paths) totals[path] = (totals[path] || 0) + 1;
    const seen = {};
    const paths = setup.paths.map((path, index) => {
      seen[path] = (seen[path] || 0) + 1;
      const name = totals[path] === 1 ? names[path] : `${names[path]} #${seen[path]}`;
      const checks = [...path];
      const missing = checks.filter(key => scenario.missing.includes(key));
      const selected = setup.selected === index;
      const used = selected && scenario.spending && !missing.length;
      // Previous exposure means the complete spend description, including
      // any required script and Merkle proof, has long been known.
      // Taproot's first route is the output key. Its script is separate.
      const prior = (index === 0 && !!output.publicKey) || scenario.known === "all" ||
        (scenario.known === "k" && path.includes("k"));
      const visible = prior || used;
      const intact = checks.filter(key => !attack.keys.includes(key));
      const tooSlow = !prior && attack.seconds >= scenario.window;
      const vulnerable = visible && !intact.length && !tooSlow;
      const expensive = vulnerable && attack.cost * checks.length >= scenario.value;
      const vbytes = spendVbytes(setup, index);
      return { path, index, name, selected, missing, used, prior, visible, intact, tooSlow, vulnerable, expensive, vbytes };
    });
    const selection = paths.find(p => p.selected);
    const available = paths.filter(p => !p.missing.length);
    const threats = paths.filter(p => p.vulnerable);
    return { output, paths, selection, available, threats, scenario, attack, totals };
  }
  // Compare separate spends. An unused path may become vulnerable once revealed.
  function cheapestUncontested(setup, options) {
    let best;
    for (const selected of setup.paths.keys()) {
      const { selection, threats } = evaluate({ ...setup, selected }, options);
      if (selection.used && !threats.length && (!best || selection.vbytes < best.vbytes)) best = selection;
    }
    return best;
  }
  return { outputs, names, combinations, keys, defaults, attacks, feeRate, construction, adjustPaths, evaluate, cheapestUncontested };
})();

if (typeof module !== "undefined") module.exports = model;
