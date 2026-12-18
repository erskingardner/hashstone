import { expect, test } from "bun:test";
import scenes from "../guide.js";
import model from "../model.js";

const { outputs, construction, evaluate } = model;

function example(slide, index, attack) {
  const scene = scenes[slide];
  const item = scene.cases[index];
  const setup = construction(item.id, item.selected, item.paths);
  return evaluate(setup, { ...scene.options, ...item, ...(attack && { attack }) });
}

test("guided wallets follow the same proposal rules as the Explorer", () => {
  for (const scene of scenes) {
    for (const item of scene.cases) {
      const output = outputs[item.id];
      const { paths } = construction(item.id, item.selected, item.paths);
      for (const path of paths) expect(output.allowed).toContain(path);
      if (item.selected) expect(paths).toContain(item.selected);
      if (scene.syncBackup) {
        expect(paths).toHaveLength(2);
        expect(paths).toContain("s");
      }
    }
  }
  expect(example(5, 0).paths.map(p => p.path)).toEqual(["k", "p", "s"]);
});

test("a SHRINCS backup keeps fresh k1 paths hidden in both proposals", () => {
  for (const [i, id] of ["hashcover", "waystone"].entries()) {
    const state = example(7, i);
    expect(state.output).toBe(outputs[id]);
    expect(state.selection.path).toBe("s");
    expect(state.paths.filter(p => p.visible).map(p => p.path)).toEqual(["s"]);
    expect(state.threats).toHaveLength(0);
  }
});

test("a backup cannot hide a k1 path revealed by an earlier spend", () => {
  expect(example(8, 0).threats.map(p => p.path)).toEqual(["k"]);
  expect(example(8, 1).threats).toHaveLength(0);
});

test("slide 9 connects each available signature combination once and only exposes the selected one", () => {
  const scene = scenes[9];
  expect(scene.cases[scene.initial].id).toBe("opcodes");
  expect(scene.options.attack).toBe("slowEcc");
  expect(scene.curveAttacks).toEqual({
    slow: { k: "slow", kp: "slowEcc" },
    fast: { k: "fast", kp: "ecc" }
  });
  const attacks = Object.values(scene.curveAttacks).flatMap(Object.values);
  expect(scene.cases.map(item => item.id)).toEqual(["hashcover", "waystone", "opcodes"]);
  for (const [i, item] of scene.cases.entries()) {
    const setup = construction(item.id, item.selected, item.paths);
    expect(setup.paths).toEqual(outputs[item.id].allowed);
    expect(setup.paths).toHaveLength([3, 6, 7][i]);
    for (const [selected, path] of setup.paths.entries()) {
      for (const attack of attacks) {
        const state = evaluate({ ...setup, selected }, { attack });
        expect(state.paths.filter(p => p.visible).map(p => p.path)).toEqual([path]);
        const race = (attack === "fast" && path === "k") || (attack === "ecc" && !path.includes("s"));
        expect(state.threats.map(p => p.path)).toEqual(race ? [path] : []);
      }
    }
  }
});

test("slide 9 fees reflect proof depth and encoding, independent of the attack", () => {
  const fee = (id, path, attack) => {
    const item = scenes[9].cases.find(item => item.id === id);
    const setup = construction(id, path, item.paths);
    return evaluate(setup, { attack }).selection.vbytes * model.feeRate;
  };
  for (const attack of ["slow", "slowEcc", "fast", "ecc"]) {
    expect(fee("hashcover", "k", attack)).toBe(740);
    expect(fee("opcodes", "k", attack)).toBe(780);
    expect(fee("hashcover", "s", attack)).toBe(7940);
    expect(fee("waystone", "s", attack)).toBe(7945);
    expect(fee("opcodes", "s", attack)).toBe(7980);
  }
});

test("slide 10 changes the cheapest uncontested spend as the attack changes, keeping all keys", () => {
  const scene = scenes[10];
  const item = scene.cases[0];
  const setup = construction(item.id, item.selected, item.paths);
  expect(example(10, 0).scenario.attack).toBe("slow");
  expect(Object.keys(scene.attacks)).toEqual(["slow", "fast", "ecc"]);
  for (const [attack, path, sats] of [["slow", "k", 740], ["fast", "kp", 1030], ["ecc", "s", 7940]]) {
    const state = example(10, 0, attack);
    expect(state.available).toHaveLength(3);
    expect(state.selection.path).toBe("k");
    const best = model.cheapestUncontested(setup, state.scenario);
    expect(best.path).toBe(path);
    expect(best.vbytes * model.feeRate).toBe(sats);
    expect(setup.selected).toBe(0);
  }
});
