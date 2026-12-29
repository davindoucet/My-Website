// Interleaved streamline orbits, projected in real time. No external assets.
function flow(c) {
  const ctx = c.getContext("2d"),
    tau = 2 * Math.PI;
  let px = 0,
    py = 0,
    x = 0,
    y = 0,
    t = 0,
    last = 0,
    dirty = true;
  const move = (e) => {
    const r = c.getBoundingClientRect();
    px = (e.clientX - r.left) / r.width - 0.5;
    py = (e.clientY - r.top) / r.height - 0.5;
    dirty = true;
  };
  c.onpointermove = move;
  c.onpointerleave = () => {
    px = py = 0;
    dirty = true;
  };
  function draw(time, animate = false) {
    const w = c.clientWidth,
      h = c.clientHeight,
      d = Math.min(devicePixelRatio || 1, 2);
    if (!w || !h) return;
    if (c.width !== Math.floor(w * d) || c.height !== Math.floor(h * d)) {
      c.width = w * d;
      c.height = h * d;
      dirty = true;
    }
    if ((!dirty && !animate) || (time - last < 31 && !dirty)) return;
    if (animate) t += Math.min(time - last, 42) / 1000;
    last = time;
    x += 0.085 * (px - x);
    y += 0.085 * (py - y);
    dirty = Math.abs(px - x) + Math.abs(py - y) > 0.004;
    const scale = Math.min(w / 720, h / 610);
    ctx.setTransform(scale * d, 0, 0, scale * d, (w * d) / 2, (h * d) / 2);
    ctx.clearRect(-w / scale, -h / scale, (w * 2) / scale, (h * 2) / scale);
    ctx.save();
    ctx.rotate(-0.53 + x * 0.18);
    ctx.globalCompositeOperation = "lighter";
    // The ribbons share a tangent but run on opposite sides of the depth plane.
    for (let k = 0; k < 2; k++) {
      const sign = k ? 1 : -1,
        rgb = k ? "246,148,82" : "104,214,224";
      const glow = ctx.createRadialGradient(sign * 133, 0, 15, sign * 133, 0, 245);
      glow.addColorStop(0, "rgba(" + rgb + ",.022)");
      glow.addColorStop(0.56, "rgba(" + rgb + ",.047)");
      glow.addColorStop(1, "rgba(" + rgb + ",0)");
      ctx.fillStyle = glow;
      ctx.fillRect(-450, -320, 900, 640);
      for (let i = 0; i < 87; i++) {
        const a = (i / 87) * tau,
          theta = sign * (0.29 + 0.38 * Math.cos(a + t * 0.23) + 0.7 * y),
          ct = Math.cos(theta),
          st = Math.sin(theta),
          off = Math.sin(a) * 0.38 + 0.24 * Math.sin(t * 0.32 + k) + x * 0.48,
          co = Math.cos(off),
          so = Math.sin(off);
        const radius = 151 + 30 * Math.cos(a),
          rx = radius * (0.82 + 0.07 * Math.cos(t * 0.21)),
          z = 52 * Math.sin(a),
          cx = sign * (128 + 14 * Math.sin(a + t * 0.16)),
          cy = 9 * Math.cos(a + t * 0.29);
        function p(u) {
          let v = u + 0.2 * Math.sin(u + a),
            r = 1 + 0.1 * Math.cos(v * 2 + a + t * 0.38),
            X = rx * r * Math.cos(v),
            Y = radius * r * Math.sin(v),
            Z = z + 28 * Math.sin(v * 2 + a + t * 0.36);
          let X2 = ct * X + st * Z;
          return [cx + X2 * co - Y * so, cy + Y * co + X2 * so];
        }
        ctx.beginPath();
        for (let j = 0; j <= 128; j++) {
          let pt = p((tau * j) / 128);
          ctx.lineTo(pt[0], pt[1]);
        }
        ctx.strokeStyle = "rgba(" + rgb + "," + (0.2 + 0.24 * (0.5 + 0.5 * Math.cos(a + t * 0.7))) + ")";
        ctx.lineWidth = i % 9 === 0 ? 1.2 : 0.72;
        ctx.stroke();
        if (i % 3 === 0) {
          let u = sign * t * (0.46 + 0.14 * Math.sin(i)) + i * 132.36;
          let [a1, b1] = p(u);
          ctx.beginPath();
          ctx.arc(a1, b1, i % 12 === 0 ? 2.25 : 1.1, 0, tau);
          ctx.fillStyle = "rgba(" + rgb + ",.88)";
          ctx.fill();
          ctx.beginPath();
          for (let l = 0; l < 8; l++) {
            let [s, b] = p(u - sign * l * 0.016);
            ctx.lineTo(s, b);
          }
          ctx.strokeStyle = "rgba(" + rgb + ",.62)";
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
  return draw;
}
