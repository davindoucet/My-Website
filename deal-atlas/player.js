const $ = (s) => document.querySelector(s),
  el = $("#stage"),
  rail = $("#rail"),
  drawer = $("#drawer"),
  inside = $("#inside");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let id = 0,
  playing = false,
  timeIn = 0,
  clock = 0,
  speed = 1,
  paint = null,
  counter = null,
  frameTime = 0;
const last = pages.length - 1;
rail.innerHTML = join(
  pages,
  (p, i) =>
    `<button aria-label="${i + 1}. ${p.title}" title="${i + 1}. ${p.title}" data-go="${i}"><span></span></button>`,
);
function changePlay(v) {
  playing = v;
  $("#play").innerHTML = '<i class="' + (playing ? "pause" : id === last ? "replay" : "play") + '"></i>';
  $("#play").setAttribute("aria-label", playing ? "Pause" : id === last ? "Replay" : "Play");
  el.classList.toggle("paused", !playing && timeIn > 0);
}
function toggle() {
  if (drawer.open) return;
  if (id === last) {
    go(0, true);
    return;
  }
  if (!id && !playing) {
    go(1, true);
    return;
  }
  changePlay(!playing);
}
function go(i, auto = false, write = true) {
  if (drawer.open) drawer.close();
  if (i < 0 || i > last) {
    changePlay(false);
    return;
  }
  const prev = id;
  const continuous = auto && playing;
  id = i;
  timeIn = 0;
  clock = 0;
  paint = counter = null;
  if (write && prev !== id) {
    try {
      if (continuous && prev > 0 && history.state?.run)
        history.replaceState({ id, run: true }, "", "#" + (id + 1));
      else history.pushState({ id, run: auto }, "", "#" + (id + 1));
    } catch (e) {}
  }
  const p = pages[id],
    cover = id === 0;
  el.className = cover ? "cover" : "";
  const copy = cover
    ? `<div class="eyebrow">Hypothetical acquisition &nbsp; / &nbsp; FY2025</div>
 <h1>The price <br>of <em>flow</em><span>.</span></h1>
 <p>${p.copy}</p><div class="startline"><button class="maincta" id="start">${auto ? "Skip intro" : "Play case"} <i class="play"></i></button><span class="mono">25 scenes &nbsp;·&nbsp; 4 min</span></div><div class="author">An independent study by Davin Doucet</div>`
    : `<div class="eyebrow">${nums(p.group)} &nbsp; / &nbsp; ${p.tag}</div>
 <h1>${p.title}</h1><p>${p.copy}</p>
 <div class="metric"><strong class="${i === 19 ? "loss" : ""}">${p.stat}</strong><span>${p.note}</span></div>
 ${id === last ? '<div class="startline"><button class="maincta" data-open="lab">Test your bid ↗</button><button data-open="files">Get the report ↓</button></div>' : ""}`;
  el.innerHTML = `<article>${copy}</article><aside>${cover ? "" : '<div class="unit mono">' + p.unit + "</div>"}<div class="chart">${graph(p)}</div>${cover ? "" : `<button class="src mono" data-open="notes">${p.source} <span>↗</span></button>`}</aside>`;
  $("#prev").disabled = !id;
  $("#next").disabled = id === last;
  $("#position").innerHTML = `${nums(i + 1)} <b>/ 25</b> <span>${chapters[p.group]}</span>`;
  [...rail.children].forEach((b, j) => {
    b.className = j === id ? "current" : j < id ? "done" : "";
    b.style.removeProperty("--time");
    if (id === j) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  });
  if (id === last && !window.printing) {
    $(".unit").id = "trialLabel";
    $(".chart").classList.add("trial");
    $(".chart").insertAdjacentHTML(
      "beforeend",
      '<input aria-label="Test a bid per share" type="range" id="trial" min="40" max="65" step=".0025" value="59.6875">',
    );
    trialBid();
  }
  if (cover) {
    paint = flow($("#flow"));
    $("#start").onclick = () => go(1, true);
  }
  if (!cover && id < last && !reduced.matches && auto) {
    let node = $(".metric strong"),
      s = p.stat,
      match = s.match(/[\d.]+/);
    if (match) {
      let n = Number(match[0]),
        d = (match[0].split(".")[1] || "").length;
      counter = (t) => (node.textContent = s.replace(match[0], f(n * t, d)));
      counter(0);
    }
  }
  changePlay(auto && i < last);
  if (!auto || reduced.matches) el.classList.add("settled");
}
function tick(t) {
  let delta = Math.min(80, t - frameTime);
  frameTime = t;
  if (!drawer.open && !document.hidden) {
    if (paint) paint(t, !reduced.matches && (!timeIn || playing));
    if (playing) {
      timeIn += delta * speed;
      clock += delta;
      let u = Math.min(1, timeIn / (id === 0 ? 4200 : 10200));
      rail.children[id].style.setProperty("--time", u * 100 + "%");
      if (counter) {
        let z = Math.min(1, clock / 1350);
        counter(1 - (1 - z) ** 3);
        if (z === 1) counter = null;
      }
      if (u >= 1) go(id + 1, true);
    }
  }
  requestAnimationFrame(tick);
}
function stop() {
  if (counter) {
    counter(1);
    counter = null;
  }
  changePlay(false);
  el.classList.add("settled");
  if (!id) $("#start").childNodes[0].nodeValue = "Play case ";
}
function step(n) {
  stop();
  go(id + n);
}
function openPanel(key) {
  stop();
  $("#dt").textContent = {
    index: "Chapter index",
    lab: "Deal lab   /   Custom scenario",
    files: "Research files",
    notes: "Scene " + nums(id + 1) + "   /   Case notes",
  }[key];
  drawer.className = key;
  if (key === "index")
    inside.innerHTML = join(
      chapters,
      (k, j) =>
        `<h3>${k}</h3>` +
        join(pages, (p, i) =>
          p.group === j
            ? `<button class="chapter ${id === i ? "active" : ""}" data-go="${i}"><small>${nums(i + 1)}</small>${p.title}</button>`
            : "",
        ),
    );
  if (key === "notes")
    inside.innerHTML = `<h2>${pages[id].title}</h2><p>${pages[id].detail}</p><p class="muted">Hypothetical transaction in USD. The model assumes a January 1, 2026 close. It uses FY2025 prices and financial reports filed by March 31, 2026. No company endorsement or investment advice.</p><button class="link" data-open="files">View sources &amp; downloads ↗</button>`;
  if (key === "files")
    inside.innerHTML = `<h2>Research files</h2><p>The original base case, with assumptions and sources. All figures are in US dollars.</p>${join(
      [
        ["Deal-Atlas.pdf", "Full report", "PDF"],
        ["Deal-Atlas.xlsx", "Editable model", "XLSX"],
        ["Memo.pdf", "Committee memo", "PDF"],
        ["Field-Guide.pdf", "Visual summary", "PDF"],
        ["ledger.csv", "SEC data ledger", "CSV"],
      ],
      ([file, label, type]) =>
        `<a class="file" download="${file}" href="files/${file}">${label} <small>${type} ↓</small></a>`,
    )}<h3>Source documents</h3>${join(sources, ([label, url]) => `<a class="source" target="_blank" rel="noopener" href="${url}">${label} ↗</a>`)}<p class="muted">December 31, 2025 closing prices are $47.75 for GRC and $81.97 for GGG. Both use the Close column before dividend adjustments. Peer multiples use the FY2025 column. Financial statements were published later.</p>`;
  if (key === "files" && window.bundled)
    inside.querySelectorAll(".file").forEach((a) => (a.href = window.bundled[a.download]));
  if (key === "lab") lab();
  if (!drawer.open) drawer.showModal();
  drawer.scrollTop = 0;
  $(".close").focus({ preventScroll: true });
}
const controls = [
  ["premium", "Offer premium", 0, 50, 0.5, 25, "%"],
  ["stock", "Paid in shares", 0, 100, 1, 30, "%"],
  ["rate", "Borrowing cost", 3, 10, 0.25, 6, "%"],
  ["growth", "Sales growth", 0, 10, 0.5, 5, "%"],
  ["margin", "EBIT margin", 10, 20, 0.5, 15, "%"],
  ["syn", "Synergy delivery", 0, 200, 5, 100, "%"],
  ["integration", "Integration cost", 0, 90, 1, 30, "m"],
  ["w", "Discount rate", 6.512, 11.512, 0.25, 8.512, "%"],
  ["terminal", "Terminal growth", 0, 4, 0.25, 2.5, "%"],
];
let vars = Object.fromEntries(controls.map((c) => [c[0], c[5]])),
  pick = 1;
function lab() {
  inside.innerHTML = `<div class="labhead"><h2>Set the terms</h2><div>${join(scenarios, ([label], i) => `<button class="preset ${pick === i ? "active" : ""}" data-case="${i}">${label}</button>`)}</div></div>
 <div class="bench"><div id="drivers">${join(controls, ([key, label, min, max, step]) => `<label>${label}<output id="v${key}"></output><input type="range" aria-label="${label}" id="${key}" min="${min}" max="${max}" step="${step}" value="${vars[key]}"></label>`)}</div><div id="result" aria-live="polite"></div></div>
 <button id="savecase" class="link">Download this scenario ↓</button><p class="muted">The deal lab keeps the report’s base case intact. Financing affects earnings and leverage. The discount rate determines the present value of operating cash flows. Cash use is capped at $300m.</p>`;
  document.querySelectorAll(".preset").forEach(
    (b, i) =>
      (b.onclick = () => {
        pick = i;
        for (let [k, l, min, max, step, def] of controls)
          vars[k] =
            k === "syn" ? [50, 100, 125][i] : k in scenarios[i][1] ? scenarios[i][1][k] * 100 : def;
        lab();
      }),
  );
  $("#savecase").onclick = exportScenario;
  $("#drivers").oninput = () => {
    pick = -1;
    document.querySelectorAll(".preset").forEach((b) => b.classList.remove("active"));
    recalc();
  };
  recalc();
}
function recalc() {
  const a = {};
  for (let [k, label, min, max, step, def, unit] of controls) {
    let v = (vars[k] = Number($("#" + k).value));
    a[k] = unit === "%" ? v / 100 : v;
    $("#v" + k).textContent =
      unit === "%" ? v.toFixed(k === "w" ? 3 : 2).replace(/\.?0+$/, "") + "%" : usd(v, 0) + "m";
    $("#" + k).style.setProperty("--value", (100 * (v - min)) / (max - min) + "%");
  }
  let r = model({ ...a, buys: 8 * a.syn, admin: 6 * a.syn, cross: 20 * a.syn });
  if (r.debt < 0) r = model({ ...r.a, cash: r.a.cash + r.debt });
  activeTrial = r;
  $("#result").innerHTML =
    `<div class="mono">Value to Graco</div><strong class="${r.npv < 0 ? "loss" : ""}">${usd(r.npv)}m</strong>
 <div class="decision">${r.npv < 0 ? "Above the ceiling by " : "Below the ceiling by "}${usd(Math.abs(r.price - r.max), 2)} / share</div>
 <div class="gauge"><span style="width:${(r.max / Math.max(80, r.price, r.max)) * 100}%"></span><b style="left:${(r.price / Math.max(80, r.price, r.max)) * 100}%"></b></div>
 ${join(
   [
     ["Bid per share", usd(r.price, 2)],
     ["Break-even price", usd(r.max, 2)],
     ["New borrowing", usd(Math.max(0, r.debt), 0) + "m"],
     ["Opening leverage", mult(r.lev)],
     ["Year 1 EPS impact", pct(r.years[0].delta)],
     ["Year 3 EPS impact", pct(r.years[2].delta)],
   ],
   ([k, v]) => `<div class="readout">${k} <b>${v}</b></div>`,
 )}`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-open],[data-go]");
  if (b) b.dataset.open ? openPanel(b.dataset.open) : go(+b.dataset.go);
  if (e.target === drawer) {
    let r = drawer.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      drawer.close();
  }
});
$(".close").onclick = () => drawer.close();
$("#brand").onclick = () => go(0);
$("#prev").onclick = () => step(-1);
$("#next").onclick = () => step(1);
$("#play").onclick = () => (playing ? stop() : toggle());
$("#speed").onclick = () => {
  let a = [1, 1.5, 2, 0.75];
  speed = a[(a.indexOf(speed) + 1) % 4];
  $("#speed").textContent = speed + "×";
};
if (!document.fullscreenEnabled) $("#full").hidden = true;
$("#full").onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
document.addEventListener("keydown", (e) => {
  if (drawer.open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    step(e.key === "ArrowLeft" ? -1 : 1);
  }
  if (
    e.code === "Space" &&
    !e.target.matches("input,textarea") &&
    (!e.target.closest("button") || e.target.closest(".moves"))
  ) {
    e.preventDefault();
    playing ? stop() : toggle();
  }
  if (e.key === "Escape") stop();
});
let swipe;
el.addEventListener(
  "touchstart",
  (e) => {
    swipe = e.touches[0].clientX;
  },
  { passive: true },
);
el.addEventListener(
  "touchend",
  (e) => {
    let d = swipe - e.changedTouches[0].clientX;
    if (Math.abs(d) > 54) step(d > 0 ? 1 : -1);
  },
  { passive: true },
);
el.addEventListener("click", (e) => {
  if (!e.target.closest("button") && playing) stop();
});
let wheelTime = -1000;
window.addEventListener(
  "wheel",
  (e) => {
    if (drawer.open || e.ctrlKey) return;
    let now = performance.now(),
      ok = now - wheelTime > 380;
    wheelTime = now;
    if (ok && Math.abs(e.deltaY) > 16) step(e.deltaY > 0 ? 1 : -1);
  },
  { passive: true },
);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
window.addEventListener("popstate", (e) => {
  const target = e.state?.id ?? 0;
  if (playing && target < id - 1) {
    go(id - 1, false, false);
    try {
      history.replaceState({ id }, "", "#" + (id + 1));
    } catch (e) {}
  } else go(target, false, false);
});
window.addEventListener("pagehide", stop);
if (new URLSearchParams(location.search).get("play") === "portfolio") {
  const link = document.createElement("a");
  link.href = "../index.html#home";
  link.title = "Return to portfolio";
  link.className = "homeLink";
  link.setAttribute("aria-label", "Return to portfolio");
  link.innerHTML = '<i class="left"></i>';
  $("#brand").before(link);
}
const initial = Math.max(0, Math.min(last, parseInt(location.hash.slice(1)) - 1 || 0));
try {
  history.replaceState({ id: initial }, "");
} catch (e) {}
go(
  initial,
  (window.standalone || new URLSearchParams(location.search).has("play")) &&
    !reduced.matches &&
    !initial,
  false,
);
requestAnimationFrame(tick);

// Inspect the end of the story with a continuous price test.
function trialBid() {
  const ctl = $("#trial"),
    svg = $(".chart svg"),
    label = $("#trialLabel");
  const quote = () => {
    const price = +ctl.value,
      r = model({ premium: price / base.px - 1 }),
      x = 57 + (486 * (price - 40)) / 25,
      cut = 57 + (486 * (r.max - 40)) / 25;
    const color = r.npv < 0 ? coral : teal;
    const message = Math.abs(r.npv) < 0.5 ? "Break-even" : r.npv > 0 ? "Value created" : "Value lost";
    label.textContent = "Drag to bid   /   " + usd(price, 2);
    ctl.setAttribute(
      "aria-valuetext",
      usd(price, 2) + " per share, " + usd(r.npv, 1) + " million buyer NPV",
    );
    svg.innerHTML =
      textAt(300, 65, message, "middle") +
      textAt(300, 140, usd(r.npv, 1) + "m", "middle", color, 64) +
      seg(57, 238, 543, 238, "#52636a", 'stroke-width="3"') +
      seg(cut, 238, x, 238, color, 'stroke-width="5"') +
      seg(cut, 180, cut, 255, teal, 'stroke-dasharray="4 4"') +
      textAt(cut, 172, "Ceiling " + usd(r.max, 2), "middle", teal) +
      circle(x, 238, 13, color) +
      circle(x, 238, 4, "#10191d") +
      textAt(x, 280, usd(price, 2), "middle", "#fff", 20) +
      textAt(300, 345, "Drag the marker to change your bid", "middle", gray, 15);
  };
  ctl.oninput = quote;
  quote();
}
function exportScenario() {
  const r = activeTrial;
  if (!r) return;
  const rows = [
    ["Deal Atlas", "Custom hypothetical case"],
    ["Unit", "USD millions except per share and ratios"],
    ["Reference prices", "2025-12-31"],
    [],
    ["Terms", "Value"],
    ...controls.map(([k, title, min, max, s, def, unit]) => [
      title + (unit === "%" ? " (%)" : " ($m)"),
      vars[k],
    ]),
    [],
    ["Output", "Value"],
    ["Bid per share", r.price],
    ["Ceiling per share", r.max],
    ["Buyer NPV", r.npv],
    ["Cash used", r.a.cash],
    ["New debt", r.debt],
    ["Stock issued ($m)", r.stock],
    ["EV / EBITDA", r.multiple],
    ["Net leverage", r.lev],
    ["Standalone enterprise value", r.dcf],
    ["Net synergies PV", r.sy],
    [],
    [
      "Fiscal year",
      "Combined sales",
      "Combined net income",
      "Graco EPS",
      "Combined EPS",
      "Change in EPS (%)",
      "Cash",
      "Assets",
      "Debt",
      "Equity",
    ],
    ...r.years.map((y) => [
      2025 + y.i,
      y.sales,
      y.ni,
      y.eps,
      y.pf,
      y.delta * 100,
      y.cash,
      y.assets,
      y.debt,
      y.equity,
    ]),
  ];
  const uri = URL.createObjectURL(
    new Blob(
      [
        rows
          .map((row) => row.map((v) => (typeof v === "number" ? +v.toFixed(6) : v)).join(","))
          .join("\r\n"),
      ],
      { type: "text/csv;charset=utf-8;" },
    ),
  );
  const a = document.createElement("a");
  a.download = "Deal-Atlas-scenario.csv";
  a.href = uri;
  a.click();
  setTimeout(() => URL.revokeObjectURL(uri), 1500);
}
let activeTrial;
