import { expect, test } from "bun:test";
import model from "../model.js";

const { evaluate, construction, outputs, adjustPaths } = model;
const fast = { attack: "fast" };
const holding = { attack: "slow", spending: false };
const threats = state => state.threats.map(p => p.path);

test("only bare public keys and Taproot expose a fresh key at rest", () => {
  for (const id of Object.keys(outputs)) {
    const state = evaluate(construction(id), holding);
    expect(threats(state)).toEqual(["p2pk", "p2tr"].includes(id) ? ["k"] : []);
    expect(state.paths.some(p => p.used)).toBe(false);
  }
});

test("a slow attack still has the Taproot key path during a script spend", () => {
  const taproot = construction("p2tr");
  expect(evaluate(taproot, holding).paths.map(p => p.visible)).toEqual([true, false]);
  expect(evaluate(taproot, fast).threats.map(p => p.index)).toEqual([0]);
  taproot.selected = 1;
  const slow = evaluate(taproot, { attack: "slow" });
  expect(slow.paths.map(p => p.used)).toEqual([false, true]);
  expect(slow.threats.map(p => p.index)).toEqual([0]);
  expect(evaluate(taproot, fast).threats.map(p => p.index)).toEqual([0, 1]);
});

test("a P2MR output can have many independent paths with the same checks", () => {
  const setup = construction("p2mr");
  for (let i = 0; i < 9; i++) adjustPaths(setup, "k", 1);
  setup.selected = 7;
  const idle = evaluate(setup, holding);
  expect(idle.paths).toHaveLength(10);
  expect(idle.paths.every(p => !p.visible)).toBe(true);
  const spend = evaluate(setup, fast);
  expect(spend.selection.name).toBe("secp256k1 #8");
  expect(spend.paths.filter(p => p.visible).map(p => p.index)).toEqual([7]);
  expect(spend.threats.map(p => p.index)).toEqual([7]);
  expect(evaluate(setup, { attack: "slow" }).threats).toHaveLength(0);
  expect(outputs.p2mr.paths).toEqual(["k"]);
});

test("editing paths preserves the selected alternative and leaves at least one valid path", () => {
  const example = construction("hashcover", "s");
  adjustPaths(example, "k", 1);
  expect(example.selected).toBe(2);
  expect(evaluate(example, fast).selection.path).toBe("s");
  adjustPaths(example, "k", -1);
  expect(example.selected).toBe(1);
  adjustPaths(example, "s", -1);
  expect(example.selected).toBe(0);
  adjustPaths(example, "k", -1);
  adjustPaths(example, "p", 1);
  expect(example.paths).toEqual(["k"]);
  const waystone = construction("waystone");
  adjustPaths(waystone, "k", 1);
  expect(waystone.paths).toEqual(["s", "kp"]);
  expect(waystone.paths[waystone.selected]).toBe("kp");
  const taproot = construction("p2tr");
  adjustPaths(taproot, "k", -1);
  expect(taproot.paths).toEqual(["k", "k"]);
});

test("editors, presets and diagrams use the same order, even after out-of-order edits", () => {
  const order = ["k", "p", "s", "kp", "ks", "ps", "kps"];
  expect(model.combinations).toEqual(order);
  for (const id of ["hashcover", "waystone", "opcodes"]) {
    const { allowed } = outputs[id];
    expect(allowed).toEqual(order.filter(path => allowed.includes(path)));
    const setup = construction(id, "s");
    const sorted = () => allowed.flatMap(path => setup.paths.filter(item => item === path));
    expect(setup.paths).toEqual(sorted());
    for (const delta of [1, -1]) {
      for (const path of [...allowed].reverse()) {
        adjustPaths(setup, path, delta);
        const state = evaluate(setup, fast);
        expect(state.paths.map(p => p.path)).toEqual(sorted());
        expect(state.selection.path).toBe("s");
        expect(state.selection.index).toBe(setup.paths.indexOf("s"));
      }
    }
    expect(setup.paths).toEqual(outputs[id].paths);
  }
});

test("a previously revealed path can be targeted while holding", () => {
  for (const id of ["p2pkh", "p2sh", "wrapped", "p2wpkh", "p2wsh", "p2mr", "hashcover"]) {
    expect(threats(evaluate(construction(id), { ...holding, known: "k" }))).toEqual(["k"]);
  }
});

test("a newly exposed key must fall strictly before confirmation", () => {
  const segwit = construction("p2wpkh");
  const day = 24 * 60 * 60;
  expect(threats(evaluate(segwit, fast))).toEqual(["k"]);
  expect(threats(evaluate(segwit, { attack: "slow" }))).toEqual([]);
  expect(threats(evaluate(segwit, { attack: "slow", window: 2 * day }))).toEqual([]);
  expect(threats(evaluate(segwit, { attack: "slow", window: 14 * day }))).toEqual(["k"]);
  for (const [attack, seconds] of [["fast", 5 * 60], ["slow", 7 * day]]) {
    expect(threats(evaluate(segwit, { attack, window: seconds }))).toEqual([]);
    expect(threats(evaluate(segwit, { attack, window: seconds + 1 }))).toEqual(["k"]);
  }
});

test("a slow attack on both curves needs a week, even for a hybrid, and leaves SHRINCS intact", () => {
  const week = 7 * 24 * 60 * 60;
  const slowBoth = { attack: "slowEcc" };
  const wallet = construction("waystone", "kp", ["kp", "p", "s", "ks", "ps", "kps"]);
  expect(threats(evaluate(wallet, slowBoth))).toEqual([]);
  expect(threats(evaluate(wallet, { ...slowBoth, window: week }))).toEqual([]);
  expect(threats(evaluate(wallet, { ...slowBoth, window: week + 1 }))).toEqual(["kp"]);
  expect(threats(evaluate(wallet, { ...holding, known: "all" }))).toEqual([]);
  expect(threats(evaluate(wallet, { ...slowBoth, spending: false, known: "all" }))).toEqual(["p", "kp"]);
  wallet.selected = wallet.paths.indexOf("s");
  expect(threats(evaluate(wallet, { ...slowBoth, known: "k" }))).toEqual(["kp"]);
  expect(threats(evaluate(wallet, { ...slowBoth, window: week + 1 }))).toEqual([]);
});

test("the selected leaf is revealed, siblings are hidden unless disclosed earlier", () => {
  const backup = construction("hashcover", "s");
  const fresh = evaluate(backup, fast);
  expect(fresh.paths.map(p => p.visible)).toEqual([false, true]);
  expect(threats(fresh)).toEqual([]);
  expect(threats(evaluate(backup, { ...fast, known: "k" }))).toEqual(["k"]);
  expect(threats(evaluate(construction("hashcover", "k"), fast))).toEqual(["k"]);
});

test("Waystone allows six check types, with no standalone k1", () => {
  expect(outputs.waystone.allowed).toEqual(["p", "s", "kp", "ks", "ps", "kps"]);
  expect(outputs.hashcover.allowed).toEqual(["k", "s", "ks"]);
});

test("Opcodes in the Bag keeps the standalone, hybrid and backup paths independent", () => {
  const setup = construction("opcodes");
  expect(outputs.opcodes.status).toBe("Hypothetical");
  expect(setup.paths).toEqual(["k", "s", "kp"]);
  expect(threats(evaluate(setup, fast))).toEqual(["k"]);
  setup.selected = setup.paths.indexOf("kp");
  expect(threats(evaluate(setup, fast))).toEqual([]);
  expect(threats(evaluate(setup, { attack: "ecc" }))).toEqual(["kp"]);
  setup.selected = setup.paths.indexOf("s");
  expect(threats(evaluate(setup, { attack: "ecc" }))).toEqual([]);
});

test("any complete route works, every signature on the chosen route is required", () => {
  const hybrid = construction("waystone", "kp");
  expect(threats(evaluate(hybrid, fast))).toEqual([]);
  expect(threats(evaluate(hybrid, { attack: "ecc" }))).toEqual(["kp"]);
  expect(threats(evaluate(construction("waystone", "s"), { attack: "ecc" }))).toEqual([]);
  const both = construction("hashcover", "ks", ["ks"]);
  for (const attack of ["hashSig", "ecc"]) {
    expect(threats(evaluate(both, { attack }))).toEqual([]);
  }
});

test("losing a signer does not publish an unavailable path or revoke a public one", () => {
  const noBackup = construction("waystone", "kp", ["kp"]);
  const lost = { attack: "ecc", missing: "p" };
  const state = evaluate(noBackup, lost);
  expect(state.available).toHaveLength(0);
  expect(state.selection.used).toBe(false);
  expect(state.selection.visible).toBe(false);
  expect(threats(evaluate(noBackup, { ...lost, known: "all" }))).toEqual(["kp"]);
  expect(evaluate(construction("waystone"), lost).available.map(p => p.path)).toEqual(["s"]);
  expect(evaluate(construction("opcodes"), lost).available.map(p => p.path)).toEqual(["k", "s"]);
});

test("fees cover one input and two P2WPKH outputs with weight rounded up once", () => {
  expect(model.feeRate).toBe(5);
  const estimates = {
    p2pk: [186], p2pkh: [220], p2sh: [222],
    p2wpkh: [141], wrapped: [164], p2wsh: [141],
    p2tr: [130, 148], p2mr: [140],
    hashcover: [148, 1580], waystone: [1581, 197], opcodes: [148, 1588, 206]
  };
  for (const id of Object.keys(outputs)) {
    const setup = construction(id);
    expect(evaluate(setup, fast).paths.map(p => p.vbytes)).toEqual(estimates[id]);
    setup.selected = setup.paths.length - 1;
    expect(evaluate(setup, holding).paths.map(p => p.vbytes)).toEqual(estimates[id]);
  }
});

test("fees include only the chosen script, signatures and its balanced tree proof", () => {
  const setup = construction("opcodes", "s", ["k", "p", "s"]);
  const fees = () => evaluate(setup, fast).paths.map(p => p.vbytes * model.feeRate);
  expect(fees()).toEqual([740, 905, 7940]);
  adjustPaths(setup, "kp", 1);
  expect(fees()).toEqual([780, 905, 7940, 1030]);
  adjustPaths(setup, "kp", -1);
  adjustPaths(setup, "s", -1);
  expect(fees()).toEqual([740, 865]);
  adjustPaths(setup, "p", -1);
  expect(fees()).toEqual([700]);
});

test("economic assumptions never remove technical access", () => {
  const coin = construction("p2wpkh");
  for (const [attack, value, expensive] of [
    ["costly", 10000, true], ["costly", 200000000, false],
    ["shared", 50, true], ["shared", 100, true], ["shared", 10000, false]
  ]) {
    const state = evaluate(coin, { attack, value });
    expect(threats(state)).toEqual(["k"]);
    expect(state.selection.expensive).toBe(expensive);
  }
});

test("editing one example cannot change the other output or the preset", () => {
  const setup = construction("waystone");
  const other = construction("waystone");
  setup.paths.pop();
  expect(other.paths).toEqual(["s", "kp"]);
  expect(outputs.waystone.paths).toEqual(["s", "kp"]);
});
