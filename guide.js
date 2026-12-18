// The introduction is step zero. Scenario numbers double as their public URLs.
const scenes = [
  {
    topic: "Introduction",
    title: "Who can spend your Bitcoin?",
    text: "A spending path is one way to unlock a coin. If a classical computer or a future quantum computer could forge signatures, how would Hashcover and Waystone change your options?",
    privacy: true,
    cases: []
  },
  {
    topic: "Pay to public key",
    title: "The public key is in plain sight",
    text: "This early Bitcoin payment exposed your public key a year ago. What if someone could recover your private key in months, days or just minutes?",
    timing: true,
    options: { spending: false, attack: "none" },
    cases: [{ id: "p2pk" }]
  },
  {
    topic: "Hashed addresses",
    title: "A hash hides your public key",
    text: "A fresh address can show a hash of the key or script. Even after a year, the attacker has no public key to work with. Try spending the coin.",
    timing: true,
    options: { spending: false, attack: "slow" },
    cases: [{ id: "p2pkh" }, { id: "p2sh" }]
  },
  {
    topic: "SegWit v0",
    title: "Can they beat confirmation?",
    text: "Spending a fresh SegWit coin reveals its key, whether native or wrapped. Suppose this payment confirms in 10 minutes. Try a faster attacker.",
    timing: true,
    options: { spending: true, attack: "slow" },
    cases: [{ id: "p2wpkh" }, { id: "wrapped" }, { id: "p2wsh" }]
  },
  {
    topic: "Taproot",
    title: "Taproot exposes the output key",
    text: "Taproot hides extra paths, so different wallets look alike. The secp256k1 key stays public. Try the script path against a slow attack.",
    privacy: true,
    timing: true,
    options: { spending: false, attack: "slow" },
    cases: [{ id: "p2tr" }]
  },
  {
    topic: "Pay to Merkle Root",
    title: "One coin, many paths",
    text: "P2MR drops Taproot’s public key path. Both proposals let wallets hide many paths in one format. Here the attack targets only secp256k1.",
    privacy: true,
    timing: true,
    typeOnly: true,
    options: { spending: true, attack: "slow" },
    cases: [{ id: "opcodes", paths: ["k", "p", "s"] }]
  },
  {
    topic: "Cost per key",
    title: "Would the attack pay?",
    text: "You spend $10,000 through a secp256k1 path. Suppose a fast attack costs $100 million per key. What if reusable work brought each extra key down to $100?",
    cases: [
      { label: "$100M per key", id: "p2mr", attack: "costly" },
      { label: "$100 after setup", id: "p2mr", attack: "shared" }
    ]
  },
  {
    topic: "Hidden backup",
    title: "Both proposals support SHRINCS",
    text: "Set up a hash-based backup before receiving funds. If secp256k1 (k1) falls in minutes, try spending via SHRINCS without revealing k1.",
    compareRules: true,
    syncBackup: true,
    options: { attack: "fast" },
    cases: [
      { label: "Hashcover", id: "hashcover", selected: "s" },
      { label: "Waystone", id: "waystone", selected: "s" }
    ]
  },
  {
    topic: "Address reuse",
    title: "What if you reuse an address?",
    text: "An earlier spend from the same address revealed the k1 script and its proof. Choosing SHRINCS now leaves that k1 path exposed.",
    syncBackup: true,
    options: { attack: "fast" },
    cases: [
      { label: "Reused address", id: "hashcover", selected: "s", known: "k" },
      { label: "Fresh address", id: "hashcover", selected: "s" }
    ]
  },
  {
    topic: "Signature choices",
    title: "Can secp256k1 stand alone?",
    text: "A hybrid needs every signature shown. <strong>Waystone rules out k1 alone.</strong> Our hypothetical Opcodes adds P‑521 to Hashcover.",
    compareRules: true,
    catalog: true,
    initial: 2,
    options: { attack: "slowEcc" },
    curveAttacks: {
      slow: { k: "slow", kp: "slowEcc" },
      fast: { k: "fast", kp: "ecc" }
    },
    cases: [
      { id: "hashcover", paths: "all", selected: "k" },
      { id: "waystone", paths: "all", selected: "kp" },
      { id: "opcodes", paths: "all", selected: "kp" }
    ]
  },
  {
    topic: "Choosing a path",
    title: "What would you pay?",
    text: "A fresh coin has three paths. Try each attack and find the cheapest spend that avoids a race. Assume confirmation in 10 minutes.",
    challenge: true,
    options: { attack: "slow" },
    attacks: { slow: "Slow k1", fast: "Fast k1", ecc: "Fast on both curves" },
    cases: [{ id: "opcodes", selected: "k" }]
  }
];

if (typeof module !== "undefined") module.exports = scenes;
