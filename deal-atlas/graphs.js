const { pages, m, f, usd, pct, mult, sim, sources, chapters, scenarios } = Research;
const { model, base, data } = Atlas;
const nums = (x) => String(x).padStart(2, "0"),
  join = (a, fn) => a.map(fn).join("");
const teal = "#8bdfdc",
  coral = "#ffac75",
  gray = "#9aabaf";
const textAt = (x, y, txt, anchor = "start", fill = gray, s = 16) =>
  `<text x="${x}" y="${y}" fill="${fill}" text-anchor="${anchor}" font-size="${s}">${txt}</text>`;
const seg = (x, y, x2, y2, color = "#344046", attr = "") =>
  `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${color}" ${attr}/>`;
const circle = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const ink = (v, i, t) => (v < 0 ? coral : t === -1 || i === t ? teal : "#628b90");
const stag = (i, html) => `<g class="pop" style="--i:${i}">${html}</g>`;
const svg = (html, label) =>
  `<svg role="img" aria-label="${label}" viewBox="0 0 600 364" preserveAspectRatio="xMidYMid meet">${html}</svg>`;
function graph(p) {
  const { type, names: n, values: v, fmt: fmt, focus } = p.plot;
  let g = "",
    arr = [];
  if (type === "cover")
    return `<div class="instruments"><canvas id="flow" aria-label="Two interlocking sets of fluid streamlines"></canvas><span class="tag ggg">GGG <b>Graco</b></span><span class="tag grc">GRC <b>Gorman-Rupp</b></span></div>`;
  if (type === "bars") {
    let max = Math.max(...v, 0),
      min = Math.min(...v, 0),
      step = 325 / v.length;
    const start = 164,
      width = 337,
      unit = width / (max - min),
      zero = start - min * unit;
    g = seg(zero, 10, zero, 354);
    v.forEach((a, i) => {
      let y = 20 + step * (i + 0.5),
        color = ink(a, i, focus),
        l = Math.abs(a * unit),
        h = Math.min(35, step * 0.44);
      g += stag(
        i,
        textAt(3, y + 6, n[i], "start", "#d0d7d6", 17) +
          `<rect x="${start}" y="${y - h / 2}" width="${width}" height="${h}" fill="#19262b"/><rect class="bar" style="transform-origin:${zero}px center" x="${zero - (a < 0 ? l : 0)}" y="${y - h / 2}" width="${l}" height="${h}" fill="${color}"/>` +
          textAt(599, y + 6, fmt(a), "end", a < 0 ? coral : "#efece3", 17),
      );
    });
  }
  if (type === "line") {
    let start = 69,
      end = 551,
      max = Math.ceil(Math.max(...v) / 100) * 100,
      min = 0;
    for (let j = 0; j <= 4; j++) {
      let y = 298 - (253 * j) / 4;
      g += textAt(48, y + 5, f((max * j) / 4, 0), "end") + seg(64, y, 577, y);
    }
    let pts = v.map((a, i) => [start + (i * (end - start)) / (v.length - 1), 298 - (a / max) * 253]),
      d = "M" + pts.join(" L");
    g += `<defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="${teal}" stop-opacity=".32"/><stop offset="1" stop-color="${teal}" stop-opacity="0"/></linearGradient></defs><path class="wash" d="${d} L551 298 L69 298Z" fill="url(#wash)"/><path class="trace" pathLength="1" d="${d}" stroke="${teal}" stroke-width="3" fill="none"/>`;
    pts.forEach(
      ([x, y], i) =>
        (g += stag(
          i,
          circle(x, y, 5, teal) +
            textAt(x, y - 16, fmt(v[i], 0), "middle", "#ebefe8", 17) +
            textAt(x, 339, n[i], "middle"),
        )),
    );
  }
  if (type === "list") {
    p.plot.rows.forEach(
      ([label, value], i) =>
        (g += stag(
          i,
          seg(4, 14 + i * 87, 596, 14 + i * 87) +
            textAt(4, 64 + i * 87, label, "start", teal, 17) +
            textAt(595, 65 + i * 87, value, "end", "#ecebe2", 23),
        )),
    );
  }
  if (type === "scatter") {
    const pos = (s, o) => [61 + (Math.log(s / 500) / Math.log(40)) * 505, 296 - (o / s) * 849];
    for (let i = 0; i < 4; i++)
      g +=
        textAt(42, 301 - i * 84.9, i * 10 + "%", "end") + seg(58, 296 - i * 84.9, 573, 296 - i * 84.9);
    for (let s of [500, 1000, 2000, 5000, 10000, 20000])
      g += textAt(pos(s, 0)[0], 332, s === 500 ? "$0.5b" : "$" + s / 1000 + "b", "middle");
    data.screen
      .filter((a) => a[2] > 0 && a[3] != null)
      .forEach(([k, name, s, o], i) => {
        let [x, y] = pos(s, o),
          b = k === "GGG",
          t = k === "GRC",
          r = b || t ? 10 : 5,
          c = b ? teal : t ? coral : "#75878e";
        g += stag(
          i % 6,
          `<g><title>${k} · ${usd(s)}m · ${pct(o / s)}</title>${circle(x, y, r, c)}${b || t ? textAt(x, y - 17, k, "middle", c, 18) : ""}</g>`,
        );
      });
    g += textAt(300, 360, "Revenue · log scale", "middle", gray, 13);
  }
  if (type === "ring") {
    let a = p.plot.amount;
    g =
      `<circle cx="174" cy="181" r="117" stroke="${coral}" stroke-width="30" fill="none"/><circle cx="174" cy="181" r="117" stroke="${teal}" stroke-width="30" fill="none" transform="rotate(-90 174 181)" pathLength="100" stroke-dasharray="${100 * a} 100" class="ring"/>` +
      textAt(174, 190, pct(a, 0), "middle", "#ededdf", 50) +
      textAt(174, 220, "Terminal", "middle");
    p.plot.parts.forEach(
      ([t, k], i) =>
        (g += stag(
          i,
          textAt(352, 127 + i * 100, t, "start", i ? teal : coral) +
            textAt(352, 166 + i * 100, k, "start", "#edece0", 30),
        )),
    );
  }
  if (type === "ranges") {
    let x = (v) => 26 + ((v - 30) / 50) * 552;
    for (let i = 30; i <= 80; i += 10)
      g += seg(x(i), 20, x(i), 311) + textAt(x(i), 341, "$" + i, "middle");
    p.plot.rows.forEach(([title, a, b], i) => {
      let y = 63 + 96 * i;
      g += stag(
        i,
        textAt(5, y - 13, title, "start", "#e5ebe1", 16) +
          `<rect x="${x(a)}" y="${y}" width="${x(b) - x(a)}" height="20" fill="${i === 2 ? coral : teal}"/>` +
          textAt(Math.max(73, x(a) - 7), y + 16, usd(a, 2), "end") +
          textAt(Math.min(534, x(b) + 7), y + 16, usd(b, 2)),
      );
    });
    g +=
      seg(x(m.price), 15, x(m.price), 311, "#fff", 'stroke-dasharray="4 4" stroke-width="2"') +
      textAt(x(m.price), 14, "Offer", "middle", "#fff", 15);
  }
  if (type === "hist") {
    let bins = Array(34).fill(0);
    sim.z.forEach((a) => bins[Math.max(0, Math.min(33, Math.floor((a + 1000) / 50)))]++);
    let max = Math.max(...bins);
    bins.forEach((a, i) => {
      let h = (a / max) * 231;
      g += stag(
        i * 0.16,
        `<rect class="rise" x="${35 + i * 15.8}" y="${288 - h}" width="14" height="${h}" fill="${i < 20 ? coral : teal}"/>`,
      );
    });
    g +=
      seg(350, 18, 350, 300, gray, 'stroke-dasharray="3 4"') +
      textAt(339, 27, "Value lost", "end", coral) +
      textAt(366, 27, "Value gained", "start", teal);
    for (let v = -1000; v < 700; v += 500)
      g += textAt(35 + (v + 1000) * 0.316, 320, usd(v, 0), "middle");
    g += textAt(300, 360, "Median " + usd(sim.p[1], 0) + "m   /   $50m intervals", "middle");
  }
  if (type === "heat") {
    g =
      textAt(7, 27, "WACC", "start", gray, 15) + textAt(354, 23, "Perpetual growth", "middle", gray, 15);
    for (let i = 0; i < 5; i++) {
      let w = m.w + (i - 2) * 0.005;
      g +=
        textAt(6, 109 + i * 54, pct(w, 2), "start", gray, 16) +
        textAt(148 + i * 99, 60, pct(0.015 + i * 0.005), "middle");
      for (let j = 0; j < 5; j++) {
        let r = model({ w, terminal: 0.015 + 0.005 * j }),
          x = 100 + j * 99,
          y = 76 + i * 54;
        g += stag(
          (j + i) * 0.6,
          `<rect x="${x}" y="${y}" width="96" height="51" fill="${r.npv >= 0 ? teal : coral}" fill-opacity="${0.1 + Math.min(0.42, Math.abs(r.npv) / 1350)}" stroke="${i === 2 && j === 2 ? "#fff" : "none"}"/>` +
            textAt(x + 48, y + 32, usd(r.npv, 0), "middle", "#fff", 18),
        );
      }
    }
  }
  if (type === "final") {
    g =
      `<g class="wash">` +
      textAt(300, 100, "At the proposed price", "middle") +
      textAt(300, 173, usd(m.npv,0)+"m", "middle", coral, 70) +
      seg(57, 255, 543, 255);
    for (let [v, y, name, c] of [
      [m.max, 218, "Ceiling", teal],
      [m.price, 218, "Offer", coral],
    ]) {
      let x = 57 + (486 * (v - 40)) / 25;
      g +=
        circle(x, 255, 7, c) +
        textAt(x, y, name, "middle", c, 18) +
        textAt(x, 297, usd(v, 2), "middle", "#fff", 22);
    }
    g += "</g>";
  }
  return svg(g, p.unit + (v ? " · " + v.map((a, i) => n[i] + " " + fmt(a)).join(", ") : ""));
}
