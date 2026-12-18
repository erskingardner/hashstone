"use strict";

const $ = selector => document.querySelector(selector);
const { names, combinations, outputs, keys, attacks, feeRate, evaluate, construction, adjustPaths, cheapestUncontested } = model;
const icons = {
  book: '<path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v15"/>',
  sliders: '<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  library: '<path d="M4 4v16M8 4v16m4-16v16m3-15 5 14"/>',
  theme: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor" stroke="none"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  left: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  right: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  fork: '<rect x="3" y="9" width="6" height="6" rx="1.5"/><rect x="16" y="3" width="6" height="6" rx="1.5"/><rect x="16" y="15" width="6" height="6" rx="1.5"/><path d="M9 12h1q2 0 2-2V8q0-2 2-2h2m-6 6q2 0 2 2v2q0 2 2 2h2"/>',
  key: '<circle cx="15.8" cy="8.2" r="5.8"/><path d="m11 11-8.5 8.5v2h4v-3H10v-3h2l2-2M17 7h.1"/>',
  hash: '<path d="M10 3 6 21M18 3l-4 18M4 9h17M3 15h17"/>',
  hybrid: '<path d="M12 22S3 17 3 10V5l9-3 9 3v5c0 7-9 12-9 12Z"/><path d="M8 10v3m4-5v7m4-5v3"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
  shield: '<path d="M12 22S3.5 18 3.5 10V5L12 2l8.5 3v5C20.5 18 12 22 12 22Z"/><path d="m8.5 11.5 2.5 2.6 4.8-5"/>',
  user: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2Z"/>',
  alert: '<path d="M10 4a2.3 2.3 0 0 1 4 0l8 14a2 2 0 0 1-2 3H4a2 2 0 0 1-2-3Z"/><path d="M12 9v5m0 3h.01"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2"/>',
  reset: '<path d="M3 11a9 9 0 1 1 2.2 7M3 5v6h6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.15"/>',
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" class="icon" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
}
document.querySelectorAll("[data-icon]").forEach(el => { el.innerHTML = icon(el.dataset.icon); });

const brand = $(".brand");
const bag = brand.querySelector("img");
const wordmark = $(".wordmark");
wordmark.innerHTML = [...wordmark.textContent].map(char => `<span>${char}</span>`).join("");

// Toss the nearest letters first, aiming for the opening at any header size.
function packBag() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || brand.getAnimations({ subtree: true }).length) return;
  const target = bag.getBoundingClientRect();
  const letters = [...wordmark.children].reverse();
  letters.forEach((letter, i) => {
    const box = letter.getBoundingClientRect();
    const dx = target.left + target.width / 2 - box.left - box.width / 2;
    letter.animate([
      { transform: "none", opacity: 1 },
      { transform: `translate(${dx * .38}px, -.72em) rotate(-16deg) scale(.8)`, offset: .22 },
      { transform: `translate(${dx * .85}px, -.62em) rotate(15deg) scale(.56)`, offset: .37 },
      { transform: `translate(${dx}px, -.27em) rotate(40deg) scale(.18)`, opacity: 1, offset: .49 },
      { opacity: 0, offset: .50 },
      { transform: "translateY(.16em) scale(.8)", opacity: 0, offset: .63 },
      { transform: "none", opacity: 1 }
    ], { duration: 720, delay: i * 95 });
  });
  bag.animate([
    { transform: "none" }, { transform: "scale(1.09,.92) rotate(-6deg)" }, { transform: "none" }
  ], { delay: 300, duration: 340, iterations: 2 });
}
brand.addEventListener("pointerenter", packBag);
brand.addEventListener("focus", packBag);

const theme = $("#theme");
theme.value = document.documentElement.dataset.theme || "system";
theme.onchange = () => {
  document.documentElement.dataset.theme = theme.value;
  try {
    if (theme.value === "system") localStorage.removeItem("hashstone-theme");
    else localStorage.setItem("hashstone-theme", theme.value);
  } catch { /* The choice still works for the current page. */ }
};

const pad = n => String(n).padStart(2, "0");
const label = (path, output) => {
  if (path.length > 1) return path.length === 2 ? "Both signatures" : "All three signatures";
  if (path === "s") return "Hash-based";
  if (path === "p") return "Larger curve";
  return output.type === "P2MR" ? "Standard Schnorr" : "ECDSA signature";
};

// A shared decision model drives both the text and the two independent lines.
function ownerResult({ selection: pick, available, paths, scenario, output }) {
  if (!available.length) return ["lock", "You’re locked out", "Every path needs an unavailable signer.", "danger"];
  if (pick.missing.length) return ["lock", "Choose another path", `You can’t sign with ${keys[pick.missing[0]]} right now.`, "caution"];
  const other = paths.filter(p => !p.visible);
  if (!scenario.spending) {
    let detail = pick.prior ? "Your public key is already visible." : "Your public key is hidden for now.";
    if (paths.length > 1) detail = other.length ? `${other.length} of ${paths.length} paths are hidden.` : "All paths are already public.";
    if (output.type === "P2TR" && other.length) detail = "Only the script path is hidden.";
    return ["user", "You can spend", detail, "good"];
  }
  let detail = `You reveal the ${pick.name} public key.`;
  if (pick.prior) detail = "This path was already public.";
  else if (output.type === "P2TR") detail = "Your script key is now public too.";
  else if (pick.path.length > 1) detail = `You sign with ${names[pick.path]}.`;
  else if (other.length === 1) detail = `The ${other[0].name} path stays hidden.`;
  else if (other.length > 1) detail = `${other.length} other paths stay hidden.`;
  return ["user", "You can spend", detail, "good"];
}
function attackerResult({ selection: pick, paths, threats, attack, output, scenario }) {
  if (threats.length) {
    const target = threats.find(p => p.prior) || threats[0];
    if (threats.every(p => p.expensive)) return ["alert", "Possible, but no profit", "The attack costs at least the coin’s value.", "danger"];
    if (attack.cost) return ["alert", "Attacker could profit", "The extra cost is below the coin’s value.", "danger"];
    if (target.prior) {
      let detail = `The ${target.name} path was already public.`;
      if (output.publicKey) detail = "The output key was public all along.";
      if (output.publicKey && scenario.timing) detail = scenario.attack === "slow"
        ? "They had a year to recover the key." : "They need just minutes to sign.";
      if (output.type === "P2TR" && pick.used && pick.index !== 0) detail = "They can still use the public key path.";
      return ["alert", "Attacker can spend", detail, "danger"];
    }
    return ["alert", "Attacker can race you", "They can sign before confirmation.", "danger"];
  }
  let detail = "They can’t forge a signature.";
  const visible = paths.filter(p => p.visible);
  if (attack.keys) {
    if (!visible.length) detail = "There’s no public key to target.";
    else if (visible.some(p => !p.intact.length)) detail = "The payment confirms first.";
    else if (scenario.timing && attack.keys === "k") detail = "This attack only targets secp256k1.";
    else if (pick.used && pick.intact.length) detail = `They still need a ${keys[pick.intact[0]]} signature.`;
    else detail = "Every visible path still needs a valid signature.";
  }
  return ["shield", "Attacker blocked", detail, "safe"];
}
function result([symbol, title, detail, tone]) {
  return `<div class="result ${tone}"><span class="result-icon">${icon(symbol)}</span><div><strong>${title}</strong><p>${detail}</p></div></div>`;
}
function challengeResult({ selection, threats }, best) {
  if (threats.length) return ["info", "Try another path", "Use a signature they can’t forge.", "caution"];
  if (selection.vbytes > best.vbytes) {
    const saving = ((selection.vbytes - best.vbytes) * feeRate).toLocaleString("en-US");
    return ["user", "You can spend for less", `Another path saves about ${saving} sats.`, "good"];
  }
  return ["check", "Lowest fee without a race", `You pay about ${feeInSats(selection)} sats.`, "good"];
}

function pipes(paths) {
  const h = 100 * paths.length;
  const mid = h / 2;
  const active = paths.findIndex(p => p.used);
  function line(i, kind) {
    const y = 50 + 100 * i;
    const sign = Math.sign(y - mid);
    const turn = sign * 22;
    // Keep competing spends on separate tracks, including around the bends.
    const offset = kind === "risk" && active >= 0 ? (i < active ? -1 : 1) : 0;
    const left = 108 - sign * offset * 21;
    const right = 1000 - left;
    const d = sign ? `M0 ${mid} H${left - 40} Q${left} ${mid} ${left} ${mid + turn}
      V${y - turn} Q${left} ${y} ${left + 40} ${y}
      H${right - 40} Q${right} ${y} ${right} ${y - turn}
      V${mid + turn} Q${right} ${mid} ${right + 40} ${mid} H1000` : `M0 ${mid} H1000`;
    return `<path d="${d}" class="${kind}" transform="translate(0 ${offset * 10})"/>`;
  }
  return `<div class="plumbing" aria-hidden="true"><svg viewBox="0 0 1000 ${h}" preserveAspectRatio="none" fill="none">
    ${paths.map((p, i) => p.unavailable || p.used || p.vulnerable ? "" : line(i, "idle")).join("")}
    ${active >= 0 ? line(active, "spend") + line(active, "flow") : ""}
    ${paths.map((p, i) => p.vulnerable ? line(i, "risk") : "").join("")}
  </svg></div>`;
}

const feeInSats = p => (p.vbytes * feeRate).toLocaleString("en-US");
function pathButton(p, output, interactive, scenario) {
  if (p.unavailable) return `<div class="path unavailable">
    <span class="path-text"><strong>${names[p.path]}</strong><span class="availability">Unavailable</span></span>
    <span aria-hidden="true">–</span>
  </div>`;
  const token = p.path.length > 1 ? "hybrid" : p.path === "s" ? "hash" : "key";
  const classes = [p.used && "used", p.vulnerable && "exposed", p.missing.length && "missing"].filter(Boolean).join(" ");
  let name = p.name;
  let note = label(p.path, output);
  if (!scenario.spending || (p.prior && interactive)) note = p.visible ? "Already public" : "Hidden";
  if (output.type === "P2TR") {
    name = p.index === 0 ? "Key path" : "Script path";
    note = p.index === 0 ? "Public output key" : p.prior ? "Already public" : p.used ? "Script revealed" : "Hidden script";
  }
  if (p.missing.length) note = `${keys[p.missing[0]]} unavailable`;
  const marker = p.missing.length ? "lock" : p.used ? "check" : p.vulnerable ? "alert" : "";
  const estimate = `${p.vbytes} vB × ${feeRate} sat/vB${p.path.includes("s") ? " · Stateless SHRINCS" : ""}`;
  return `<button class="path ${classes}" data-path="${p.index}" aria-pressed="${p.selected}" title="${estimate}" ${interactive ? "" : "disabled"}>
    <span class="path-icon">${icon(token)}</span>
    <span class="path-text">
      <strong>${name}</strong><small>${note}</small>
      <span class="fee"><span class="sr">Estimated fee </span>≈ ${feeInSats(p)} sats</span>
    </span>
    <span class="marker">${marker ? icon(marker) : ""}</span>
    <span class="sr">${p.visible ? "Public." : "Hidden."} ${p.vulnerable ? "Attacker can spend." : ""}</span>
  </button>`;
}
function endpoint(image, name) {
  return `<div class="endpoint ${image}"><img src="assets/${image}.svg" alt=""><b>${name}</b></div>`;
}
function diagramLink(scene) {
  if (scene?.compareRules) return `<button data-dialog="references" data-section="rules" class="diagram-link" aria-label="Compare rules" aria-haspopup="dialog">${icon("book")}<span><span class="compare-verb">Compare </span>rules</span></button>`;
  if (scene?.privacy) return `<button data-dialog="privacy" class="diagram-link" aria-haspopup="dialog">${icon("eye")}<span>Compare privacy</span></button>`;
  return "";
}
function introduction(scene) {
  return `<div class="drawing">
    <div class="diagram-top">
      <div class="diagram-name">${icon("fork")}Reading the paths</div>
      ${diagramLink(scene)}
    </div>
    <div class="network count-3">
      ${pipes([{ used: true }, {}, { vulnerable: true }])}
      ${endpoint("coin", "Your coin")}
      <div class="paths">
        <div class="path used"><span class="path-icon">${icon("user")}</span><strong>Your spend</strong></div>
        <div class="path"><span class="path-icon">${icon("key")}</span><strong>Unused path</strong></div>
        <div class="path exposed"><span class="path-icon">${icon("alert")}</span><strong>Attacker’s spend</strong></div>
      </div>
      ${endpoint("wallet", "One confirms")}
    </div>
  </div>
  <div class="results">
    ${result(["fork", "One move to P2MR", "One format could support today’s keys and post-quantum backups.", "safe"])}
    ${result(["eye", "A larger anonymity set", "The more wallets share a format, the more coins look alike before a spend.", "safe"])}
  </div>`;
}
function diagram(state, scene, best) {
  const { output, paths, selection, threats, scenario } = state;
  // Keep the seven rows aligned between proposals. Only connected rows are leaves.
  const rows = scene?.catalog
    ? combinations.map(path => paths.find(p => p.path === path) ?? { path, unavailable: true })
    : paths;
  const interactive = paths.length > 1;
  const title = scene?.timing && scene.cases.length > 1
    ? `<select class="format" aria-label="Output type">${scene.cases.map(({ id }, index) =>
        `<option value="${index}" ${outputs[id] === output ? "selected" : ""}>${outputs[id].name}</option>`).join("")}</select>`
    : output.name;
  const name = scene?.typeOnly ? output.type : `${title}<span class="type">${output.type}</span>`;
  const cap = scene?.curveAttacks ? curveSwitches(scene.curveAttacks, scenario.attack) : scene ? `<div class="diagram-name">${icon("fork")}${name}${output.status === "Hypothetical" ? '<span class="hypothetical">Hypothetical</span>' : ""}</div>` : "";
  return `<div class="drawing">
    <div class="diagram-top">${cap}${diagramLink(scene)}<div class="legend">
      <span class="you-line">Your spend</span>
      <span class="attack-line">Attacker</span>
      <span class="idle-line">Unused</span>
      <button class="fee-rate" data-dialog="references" data-section="fees" aria-haspopup="dialog" aria-label="Estimated fees at ${feeRate} sats per virtual byte. See fee assumptions.">${feeRate} sat/vB</button>
    </div></div>
    <div class="network count-${rows.length} ${threats.length ? "at-risk" : ""}">
      ${pipes(rows)}
      ${endpoint("coin", "Your coin")}
      <div class="paths" role="group" aria-label="${output.name} spending paths">
        ${rows.map(p => pathButton(p, output, interactive, scenario)).join("")}
      </div>
      ${endpoint("wallet", threats.length ? "At risk" : selection.used ? "Recipient" : "Unspent")}
    </div>
  </div>
  <div class="results" role="status">${result(scene?.challenge ? challengeResult(state, best) : ownerResult(state))}${result(attackerResult(state))}</div>`;
}
// The same slides scroll vertically on a phone and advance singly on desktop.
const phone = matchMedia("(max-width: 700px)");
const slides = $("#slides");
const scenarioCount = scenes.length - 1;
let current = 0;
const guideStates = scenes.map(scene => scene.cases.map(item => ({
  setup: construction(item.id, item.selected, item.paths),
  options: { ...scene.options, ...item, timing: scene.timing }
})));
const choices = scenes.map(scene => scene.initial ?? 0);

function curveSwitches({ slow, fast }, current) {
  // Each button changes one setting while keeping the other fixed.
  const { keys } = attacks[current];
  const targets = slow[keys] === current ? slow : fast;
  return `<div class="switch" role="group" aria-label="Attack speed">
      <button data-choice="slow" data-attack="${slow[keys]}" title="Days to months">Slow</button>
      <button data-choice="fast" data-attack="${fast[keys]}" title="Under about 10 minutes">Fast</button>
    </div>
    <div class="switch" role="group" aria-label="Curves under attack">
      <button data-choice="k" data-attack="${targets.k}">secp256k1</button>
      <button data-choice="kp" data-attack="${targets.kp}" title="secp256k1 and P-521">Both curves</button>
    </div>`;
}

function sceneControls(scene) {
  if (scene.timing) return `
    <div class="timing">
      <div class="switch" role="group" aria-label="Owner action">
        <button data-phase="hold">At rest<small>1 year</small></button>
        <button data-phase="spend">Spend<small>10 min</small></button>
      </div>
      <div class="switch" role="group" aria-label="Hypothetical attack time per secp256k1 public key">
        <button data-attack="none">No attack</button>
        <button data-attack="slow">Slow<small>Days to months</small></button>
        <button data-attack="fast">Fast<small>&lt; 10 min</small></button>
      </div>
    </div>`;
  if (scene.catalog) return `<div class="switch proposals" role="group" aria-label="Signature combinations by design">
    ${scene.cases.map(({ id }, index) => {
      const { name, allowed } = outputs[id];
      return `<button data-case="${index}" aria-label="${name}, ${allowed.length} signature combinations">
        ${id === "opcodes" ? "Opcodes" : name} <span>${allowed.length}</span>
      </button>`;
    }).join("")}
  </div>`;
  if (scene.attacks) return `<div class="switch" role="group" aria-label="Hypothetical attack">
    ${Object.entries(scene.attacks).map(([id, label]) => `<button data-attack="${id}">${label}</button>`).join("")}
  </div>`;
  if (scene.cases.length < 2) return "";
  return `<div class="switch" role="group" aria-label="${scene.topic}">
    ${scene.cases.map((item, index) => `<button data-case="${index}">${item.label}</button>`).join("")}
  </div>`;
}

function renderScene(i) {
  const section = slides.children[i];
  if (i === 0) {
    section.querySelector(".board").innerHTML = introduction(scenes[i]);
    return;
  }
  const { setup, options } = guideStates[i][choices[i]];
  const best = scenes[i].challenge && cheapestUncontested(setup, options);
  section.querySelector(".board").innerHTML = diagram(evaluate(setup, options), scenes[i], best);
  section.querySelectorAll("[data-attack]").forEach(el => {
    el.setAttribute("aria-pressed", el.dataset.attack === options.attack);
  });
  section.querySelectorAll("[data-phase]").forEach(el => {
    el.setAttribute("aria-pressed", (el.dataset.phase === "spend") === options.spending);
  });
  section.querySelectorAll("[data-case]").forEach((el, index) => {
    el.setAttribute("aria-pressed", index === choices[i]);
  });
}
function makeGuide() {
  slides.innerHTML = scenes.map((scene, i) => `
    <article data-slide="${i}" aria-label="${i} of ${scenarioCount}" aria-roledescription="slide">
      <div class="wrap story">
        <div class="story-top">
          <div class="eyebrow"><span>${pad(i)} / ${pad(scenarioCount)}</span>${scene.topic}</div>
          <button data-dialog="chapters" class="quiet jump">${icon("list")}<span>All scenarios</span></button>
        </div>
        <h1 tabindex="-1">${scene.title}</h1>
        <div class="intro">
          <p class="lead">${scene.text}${i === 0 ? ' <button class="rules-link" data-dialog="references" data-section="threats" aria-haspopup="dialog">Why a classical attack could come first</button>' : ""}</p>
          ${sceneControls(scene)}
        </div>
        <div class="board"></div>
      </div>
    </article>`).join("");
  scenes.forEach((_, i) => renderScene(i));
  $("#chapterList").innerHTML = scenes.map((s, i) => `<button data-go="${i}"><span>${pad(i)}</span>${s.title}${icon("right")}</button>`).join("");
  $("#steps").innerHTML = scenes.slice(1).map((s, i) => `<button data-go="${i + 1}" aria-label="${i + 1}. ${s.title}" title="${s.title}"></button>`).join("");
}

function trackSlide(index) {
  current = index;
  [...slides.children].forEach((slide, i) => slide.classList.toggle("current", index === i));
  document.querySelectorAll("[data-go]").forEach(el => {
    const i = Number(el.dataset.go);
    if (i === index) el.setAttribute("aria-current", "step");
    else el.removeAttribute("aria-current");
    el.classList.toggle("past", i < index);
  });
  $("#tourLink").href = `#guide/${index}`;
  $("#back").hidden = index === 0;
  $("#duration").hidden = index !== 0;
  $("#next span").textContent = index === 0 ? "Start" : index === scenarioCount ? "Explorer" : "Next";
  document.title = index === 0 ? `${brand.title} · Bitcoin spending paths` : `${scenes[index].title} · ${brand.title}`;
}

function goTo(index, animate = true) {
  if (index >= scenes.length) {
    location.hash = "explorer";
    return;
  }
  if (index < 0) return;
  const previous = current;
  trackSlide(index);
  const el = slides.children[index];
  if (phone.matches) {
    slides.scrollTo({ top: el.offsetTop, behavior: "instant" });
  } else {
    window.scrollTo(0, 0);
  }
  if (!phone.matches && animate && previous !== index && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const dir = index > previous ? 1 : -1;
    el.animate([{ transform: `translateX(${dir * 22}px)`, opacity: .35 }, { transform: "none", opacity: 1 }], { duration: 230, easing: "ease-out" });
  }
  if (animate) el.querySelector("h1").focus({ preventScroll: true });
  history.replaceState(null, "", `#guide/${index}`);
}
slides.addEventListener("scroll", () => {
  if (!phone.matches || $("#guide").hidden) return;
  const midpoint = slides.scrollTop + slides.clientHeight / 2;
  const i = [...slides.children].findIndex(el => el.offsetTop + el.offsetHeight > midpoint);
  if (i >= 0 && current !== i) {
    trackSlide(i);
    history.replaceState(null, "", `#guide/${i}`);
  }
}, { passive: true });

function changeFocus(container, action) {
  const el = document.activeElement;
  const key = container.contains(el) && ["path", "choice", "attack"].find(key => el.dataset[key] !== undefined);
  action();
  if (key) container.querySelector(`[data-${key}="${el.dataset[key]}"]`)?.focus({ preventScroll: true });
}
slides.addEventListener("change", event => {
  if (!event.target.matches(".format")) return;
  const section = event.target.closest("article");
  const i = Number(section.dataset.slide);
  choices[i] = Number(event.target.value);
  renderScene(i);
  section.querySelector(".format").focus({ preventScroll: true });
});
slides.addEventListener("click", event => {
  const el = event.target.closest("[data-case], [data-path], [data-attack], [data-phase]");
  if (!el) return;
  const section = el.closest("article");
  const i = Number(section.dataset.slide);
  if (el.dataset.case !== undefined) choices[i] = Number(el.dataset.case);
  const active = guideStates[i][choices[i]].setup;
  for (const { setup, options } of guideStates[i]) {
    if (el.dataset.attack) options.attack = el.dataset.attack;
    if (el.dataset.phase) options.spending = el.dataset.phase === "spend";
    if (el.dataset.path === undefined) continue;
    const path = active.paths[el.dataset.path];
    if (setup === active) {
      setup.selected = Number(el.dataset.path);
      if (scenes[i].timing) options.spending = true;
    } else if (scenes[i].syncBackup) {
      // These two-path examples share a backup but use different primary keys.
      setup.selected = setup.paths.findIndex(other => (other === "s") === (path === "s"));
    } else if (scenes[i].catalog && setup.paths.includes(path)) {
      setup.selected = setup.paths.indexOf(path);
    }
  }
  changeFocus(section, () => renderScene(i));
});
$("#next").onclick = () => goTo(current + 1);
$("#back").onclick = () => goTo(current - 1);

function showFormats(mode) {
  const shared = mode === "shared";
  document.querySelectorAll("[data-formats]").forEach(button => {
    button.setAttribute("aria-pressed", button.dataset.formats === mode);
  });
  $("#outputGrid").innerHTML = Array.from({ length: 8 }, (_, i) => {
    const type = shared || i === 1 || i === 6 ? "P2MR" : "P2TR";
    return `<span class="${type}">${icon("lock")}${type}</span>`;
  }).join("");
  $("#privacyResult").textContent = shared
    ? "All 8 use P2MR. The output type gives no clue which two wallets have backups."
    : "Only 2 of 8 use P2MR. Those two stand out, though the format alone can’t prove they have backups.";
}
$("#privacy .switch").onclick = event => {
  const button = event.target.closest("[data-formats]");
  if (button) showFormats(button.dataset.formats);
};
showFormats("split");

// Show the same signing options the Explorer actually offers.
$(".rules tbody").innerHTML = combinations.map(path => {
  const cells = ["hashcover", "waystone", "opcodes"].map(id =>
    outputs[id].allowed.includes(path) ? "<td>Yes</td>" : '<td class="unavailable">No</td>');
  return `<tr><th scope="row">${path === "k" ? "k1 alone" : names[path]}</th>${cells.join("")}</tr>`;
}).join("");

document.addEventListener("keydown", event => {
  if ($("#guide").hidden || $("dialog[open]") || event.target.matches("select") || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    event.preventDefault();
    goTo(current + (event.key === "ArrowRight" ? 1 : -1));
  }
});
document.addEventListener("click", event => {
  const trigger = event.target.closest("[data-dialog]");
  if (trigger) {
    const dialog = $("#" + trigger.dataset.dialog);
    dialog.showModal();
    if (dialog.id === "references") {
      const heading = trigger.dataset.section && document.getElementById(trigger.dataset.section);
      dialog.scrollTop = heading
        ? heading.offsetTop - dialog.querySelector(".dialog-head").offsetHeight - 16
        : 0;
    }
  }
  const chapter = event.target.closest("[data-go]");
  if (chapter) {
    $("#chapters").close();
    goTo(Number(chapter.dataset.go));
  }
  if (event.target.closest(".close") || event.target.tagName === "DIALOG") event.target.closest("dialog").close();
});

// Explorer. Scenario controls are shared, path sets and spending choices are local.
let setups, scenario;
function outputOptions(selected) {
  return ["Active", "Draft", "Proposal", "Hypothetical"].map(status => {
    const items = Object.entries(outputs).filter(([, output]) => output.status === status);
    return `<optgroup label="${status}">${items.map(([id, output]) =>
      `<option value="${id}" ${id === selected ? "selected" : ""}>${output.name} · ${output.type}</option>`
    ).join("")}</optgroup>`;
  }).join("");
}
function renderColumn(i) {
  const { id, paths } = setups[i];
  const output = outputs[id];
  const column = $("#comparison").children[i];
  column.innerHTML = `
    <div class="column-header">
      <label class="sr" for="setup-${i}">Output ${i + 1}</label>
      <select class="output" id="setup-${i}">${outputOptions(id)}</select>
      <span class="tag">${output.status}</span>
    </div>
    <p class="description">${output.description}</p>
    ${output.type === "P2MR" ? `<details>
      <summary>${icon("fork")}<span>Edit paths (${paths.length})</span>${icon("down")}</summary>
      <p class="hint">Add as many paths as you need. Each gets its own keys. A + between signatures requires all of them on that path.</p>
      <div class="leaves">${combinations.map(path => output.allowed.includes(path) ? `
        <div class="leaf" data-checks="${path}">
          <span>${names[path]}</span>
          <button data-delta="-1" aria-label="Remove a ${names[path]} path">−</button>
          <output aria-label="${names[path]} paths"></output>
          <button data-delta="1" aria-label="Add a ${names[path]} path">+</button>
        </div>` : `<div class="unavailable-option" data-unavailable="${path}"><span>${names[path]}</span>Unavailable</div>`).join("")}</div>
    </details>` : `<div class="fixed-path">${icon("lock")}${id === "p2tr" ? "Key path and one example script" : "One signing path"}</div>`}
    <div class="board"></div>`;
  updateColumn(i);
}
// When editing side by side, show a gap only for choices offered on the other side.
function alignEditors() {
  for (const [i, column] of [...$("#comparison").children].entries()) {
    const other = outputs[setups[1 - i].id];
    column.querySelectorAll("[data-unavailable]").forEach(row => {
      row.hidden = !other.allowed.includes(row.dataset.unavailable);
    });
  }
}
function updateColumn(i) {
  const column = $("#comparison").children[i];
  const setup = setups[i];
  const state = evaluate(setup, scenario);
  const board = column.querySelector(".board");
  const summary = column.querySelector("summary span");
  if (summary) {
    summary.textContent = `Edit paths (${setup.paths.length})`;
    column.querySelectorAll(".leaf").forEach(row => {
      const count = state.totals[row.dataset.checks] || 0;
      row.querySelector("output").value = count;
      row.querySelector('[data-delta="-1"]').disabled = !count || setup.paths.length === 1;
    });
  }
  changeFocus(board, () => { board.innerHTML = diagram(state); });
}
function updateExplorer() {
  const { spending, attack, known, missing, window: interval, value } = scenario;
  $("#stage button").setAttribute("aria-pressed", !spending);
  $("#stage button:last-child").setAttribute("aria-pressed", spending);
  $("#window").disabled = !spending;
  const timing = spending ? `Assume confirmation in ${$("#window").selectedOptions[0].text}.` : "The owner hasn’t broadcast a spend.";
  const prior = known === "fresh" ? "" : " Exposed paths have been public for a year.";
  const cost = attacks[attack].cost ? ` Value per coin is ${$("#value").selectedOptions[0].text}.` : "";
  const unavailable = missing ? ` Unavailable signers — ${[...missing].map(k => keys[k]).join(", ")}.` : "";
  $("#assumptions").textContent = `${attacks[attack].note} ${timing}${prior}${cost}${unavailable}`;
  setups.forEach((_, i) => updateColumn(i));
}
function resetExplorer() {
  setups = [construction("opcodes"), construction("waystone")];
  scenario = { ...model.defaults, attack: "slow" };
  for (const id of ["attack", "known", "window", "value"]) $("#" + id).value = scenario[id];
  document.querySelectorAll(".checks input").forEach(input => { input.checked = true; });
  $("#advanced").hidden = true;
  $("#tune").setAttribute("aria-expanded", "false");
  $("#comparison").innerHTML = setups.map((_, i) => `<section aria-label="Output ${i + 1}" data-side="${i}"></section>`).join("");
  setups.forEach((_, i) => renderColumn(i));
  alignEditors();
  updateExplorer();
}
$("#attack").innerHTML = Object.entries(attacks).map(([id, a]) => `<option value="${id}">${a.name}</option>`).join("");
$("#reset").onclick = resetExplorer;
$("#return").onclick = () => { location.hash = `guide/${current}`; };
$("#tune").onclick = () => {
  $("#advanced").hidden = !$("#advanced").hidden;
  $("#tune").setAttribute("aria-expanded", !$("#advanced").hidden);
};
$("#stage").onclick = event => {
  const button = event.target.closest("[data-stage]");
  if (!button) return;
  scenario.spending = button.dataset.stage === "spend";
  updateExplorer();
};
$(".settings").onchange = event => {
  const { id, value } = event.target;
  if (id) scenario[id] = id === "window" || id === "value" ? Number(value) : value;
  else scenario.missing = [...document.querySelectorAll(".checks input:not(:checked)")].map(box => box.value).join("");
  updateExplorer();
};
$("#comparison").onchange = event => {
  if (!event.target.matches(".output")) return;
  const side = event.target.closest("[data-side]");
  const i = Number(side.dataset.side);
  setups[i] = construction(event.target.value);
  renderColumn(i);
  alignEditors();
  side.querySelector("select").focus({ preventScroll: true });
};
$("#comparison").onclick = event => {
  const button = event.target.closest("[data-path], [data-delta]");
  if (!button) return;
  const i = Number(button.closest("[data-side]").dataset.side);
  if (button.dataset.delta) {
    adjustPaths(setups[i], button.closest(".leaf").dataset.checks, Number(button.dataset.delta));
  } else {
    setups[i].selected = Number(button.dataset.path);
  }
  updateColumn(i);
};

function route() {
  const exploring = location.hash === "#explorer";
  $("#guide").hidden = exploring;
  $("#explorer").hidden = !exploring;
  for (const el of [$("#tourLink"), $("#exploreLink")]) {
    if (exploring === (el.id === "exploreLink")) el.setAttribute("aria-current", "page");
    else el.removeAttribute("aria-current");
  }
  window.scrollTo(0, 0);
  if (exploring) {
    if (!setups) resetExplorer();
    document.title = `Explorer · ${brand.title}`;
    $("#explorerTitle").focus({ preventScroll: true });
  } else {
    const n = Number(location.hash.match(/^#guide\/(\d+)$/)?.[1]);
    goTo(n >= 0 && n <= scenarioCount ? n : 0, false);
  }
}
makeGuide();
route();
if (location.hash === "#guide/0") window.addEventListener("load", packBag);
window.addEventListener("hashchange", route);
phone.addEventListener("change", () => { if (!$("#guide").hidden) goTo(current, false); });
