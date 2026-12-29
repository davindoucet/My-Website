'use strict';

// Values are integer basis points. Index zero in each row holds the ISO observation date.
const last = treasury.length - 1;
const limit = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const spread = i => treasury[i][8] - treasury[i][4];
const $ = selector => document.querySelector(selector);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const ink = '#a2b2cb', amber = '#ffb66f', ice = '#85cdfc', navy = '#090e19';
const mono = 'Menlo, Consolas, monospace';

function surface(id) {
  const canvas = $(id);
  const ratio = Math.min(devicePixelRatio || 1, 2.5);
  const { width: w, height: h } = canvas.getBoundingClientRect();
  const dims = [Math.round(w * ratio), Math.round(h * ratio)];
  if (canvas.width !== dims[0] || canvas.height !== dims[1]) {
    [canvas.width, canvas.height] = dims;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.font = (w < 500 ? 10 : 11) + 'px ' + mono;
  ctx.textBaseline = 'middle';
  return {ctx, w, h};
}

function line(ctx, points, color, width = 1) {
  ctx.beginPath();
  for (const p of points) ctx.lineTo(...p);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function dot(ctx, x, y, radius, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function label(ctx, text, x, y, color = ink, align = 'center') {
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// Cubic Hermite segments with zero tangent at extrema keep the curve inside
// each pair of reported yields. No interpolation is used for reported numbers.
function tangent(a,b) {
  return a*b <= 0 ? 0 : 2*a*b/(a+b);
}
function sample(row, z) {
  const i = Math.min(7, 1 + Math.floor(z));
  const t = z - i + 1;
  const a = row[i], b = row[i+1], d = b-a;
  const m = i === 1 ? d : tangent(a-row[i-1],d);
  const n = i === 7 ? d : tangent(d,row[i+2]-b);
  return a + d*t*t*(3-2*t) + t*(1-t)*((1-t)*m-t*n);
}

// The print behaves like a spring. Each loop bends locally in response to
// the pointer. Its clockwise position selects a month for the atlas preview.
function sculpture(onPreview) {
  const canvas = $('#orbit');
  const tau = Math.PI*2;
  let frame = 0, angle = 0, targetX = 0, targetY = 0, x = 0, y = 0, strength = 0, target = 0;
  let intro = motion.matches ? 1 : 0;
  function draw() {
    frame = 0;
    if ($('#home').hidden) return;
    const {ctx, w} = surface('#orbit');
    if (!w) return;
    const ease = motion.matches ? 1 : .125;
    x += (targetX - x)*ease;
    y += (targetY - y)*ease;
    strength += (target - strength)*ease;
    intro += (1-intro)*(motion.matches ? 1 : .07);
    ctx.translate(w/2,w/2);
    ctx.scale(w/450,w/450);
    ctx.lineWidth = Math.max(.8,310/w);
    ctx.strokeStyle = '#243fce';
    const count = 120;
    // A fine annual scale appears around the print as it turns into a dial.
    if (strength > .01) {
      ctx.save();
      ctx.globalAlpha = strength;
      for (let yr=0; yr<=36; yr++) {
        const a = (yr*12/last-.25)*tau;
        const inner = yr%5===0 ? 207 : 212;
        line(ctx,[[inner*Math.cos(a),inner*Math.sin(a)],[217*Math.cos(a),217*Math.sin(a)]],
          yr%5===0 ? '#3947a2' : '#8e98d5',1);
      }
      ctx.restore();
    }
    for (let i = 0; i < count; i++) {
      const t = tau*i/count;
      const a = t - .45;
      const dist = 1 - Math.cos(a - angle);
      const pulse = Math.exp(-dist*4.8) * strength;
      const twist = 3*t + strength*(x*.8 + y*.5) + (1-intro)*1.5;
      const radius = 116 + 13*Math.sin(twist) - 28*pulse;
      const rx = 76 + 18*Math.cos(twist) + 12*pulse;
      const ry = 40 + 22*Math.sin(twist) + 12*pulse;
      ctx.beginPath();
      ctx.ellipse(radius*Math.cos(a)+5*x, radius*Math.sin(a)+5*y, rx, ry,
        a + .52 + .785*Math.sin(twist) + .86*pulse, 0,tau);
      ctx.stroke();
    }
    if (strength > .01) {
      ctx.save();
      ctx.globalAlpha = Math.min(1,strength*2);
      ctx.rotate(angle);
      dot(ctx,214,0,8,'#f9f8f4');
      dot(ctx,214,0,5.2,'#ef6926');
      ctx.restore();
    }
    if (Math.max(Math.abs(targetX-x),Math.abs(targetY-y),Math.abs(target-strength),1-intro) > .001)
      frame = requestAnimationFrame(draw);
  }
  function refresh() { if (!frame) frame = requestAnimationFrame(draw); }
  canvas.addEventListener('pointermove', e => {
    const rect = canvas.getBoundingClientRect();
    targetX = (e.clientX-rect.left)*2/rect.width-1;
    targetY = (e.clientY-rect.top)*2/rect.height-1;
    angle = Math.atan2(targetY,targetX);
    target = Math.min(1, Math.hypot(targetX,targetY)*2);
    onPreview(Math.round(last * ((angle/tau + 1.25)%1)));
    refresh();
  });
  canvas.addEventListener('pointerleave', () => {
    targetX = targetY = target = 0;
    onPreview(null);
    refresh();
  });
  new ResizeObserver(refresh).observe(canvas);
  refresh();
}

// Orthographic projection, shared by the terrain, month marker and hit test.
function projection(w,h,depth) {
  const small = w < 540;
  const left = small ? 31 : 40;
  const width = w-left-(small ? 24 : 40);
  const floor = h - 28;
  const height = floor - 26;
  const dx = width * .226 * depth;
  const dy = height * .355 * depth;
  const rise = (height-dy) / 950;
  return (i,z,v) => [
    left + i/last*(width-dx) + z/7*dx,
    floor - z/7*dy - v*rise
  ];
}

function drawField(depth, names) {
  const {ctx,w,h} = surface('#field');
  const pos = projection(w,h,depth);
  const small = w < 540;
  const grid = '#263652';
  for (let v=0; v<=900; v+=150) {
    const a = pos(0,0,v);
    line(ctx,[a,pos(0,7,v),pos(last,7,v)],grid,.7);
    if (v%300 === 0) label(ctx,v/100+'%',a[0]-9,a[1],ink,'right');
  }
  for (let k=0; k<8; k++) {
    const p = pos(last,k,0);
    line(ctx,[pos(0,k,0),p],grid,.8);
    if (depth > .8 && (!small || [0,3,7].includes(k))) {
      label(ctx,names[k],p[0]+7,p[1]+4,ink,'left');
    }
  }
  const dates = small ? [1990,2000,2010,2020,2026] : [1990,1995,2000,2005,2010,2015,2020,2026];
  for (const year of dates) {
    const i = (year-1990)*12;
    const a = pos(i,0,0);
    line(ctx,[a,pos(i,7,0),pos(i,7,900)],grid,.7);
    label(ctx,year,a[0],a[1]+17);
  }

  // Occlude the rear ridges with nearer ones, then draw transverse wires.
  const layers = small ? 42 : 70;
  const step = small ? 8 : 4;
  let back;
  for (let layer=layers; layer>=0; layer--) {
    const z = layer*7/layers;
    const pts = treasury.map((row,i) => pos(i,z,sample(row,z)));
    const major = layer%(layers/7) === 0;
    ctx.beginPath();
    for (const p of pts) ctx.lineTo(...p);
    ctx.lineTo(...pos(last,z,0));
    ctx.lineTo(...pos(0,z,0));
    ctx.closePath();
    const body = ctx.createLinearGradient(0,0,0,h);
    body.addColorStop(0, '#26357c');
    body.addColorStop(.65, '#0c2452');
    body.addColorStop(1, '#091123');
    ctx.fillStyle = body;
    ctx.fill();

    const tint = ctx.createLinearGradient(0,0,0,h);
    const alpha = major ? 1 : .60;
    tint.addColorStop(0, 'rgba(204,199,255,'+alpha+')');
    tint.addColorStop(.40,'rgba(98,132,255,'+alpha+')');
    tint.addColorStop(.74,'rgba(52,187,255,'+alpha+')');
    tint.addColorStop(1,'rgba(115,253,253,'+alpha+')');
    if (back) {
      ctx.beginPath();
      for (let i=0; i<=last; i+=step) {
        ctx.moveTo(...back[i]); ctx.lineTo(...pts[i]);
      }
      ctx.moveTo(...back[last]); ctx.lineTo(...pts[last]);
      ctx.strokeStyle = '#7abbff85';
      ctx.lineWidth = .65;
      ctx.stroke();
    }
    if (!layer) {
      ctx.beginPath();
      for (let i=0; i<=last; i+=step) {
        ctx.moveTo(...pts[i]); ctx.lineTo(...pos(i,0,0));
      }
      ctx.strokeStyle = '#4e8ee328';
      ctx.lineWidth = .7;
      ctx.stroke();
    }
    line(ctx,pts,layer === 0 ? '#9deafb' : tint,major ? 1.2 : .7);
    back = pts;
  }
  return pos;
}

function drawFocus(index, pin, depth, stamp) {
  const {ctx,w,h} = surface('#focus');
  const pos = projection(w,h,depth);
  function slice(i, ghost) {
    const row = treasury[i];
    const points = Array.from({length:85},(_,j)=> pos(i,j/12,sample(row,j/12)));
    const c = ghost ? '#e6edff' : amber;
    const base = pos(i,0,0);
    ctx.save();
    if (ghost) ctx.setLineDash([4,4]);
    ctx.beginPath();
    for (const p of points) ctx.lineTo(...p);
    ctx.lineTo(...pos(i,7,0)); ctx.lineTo(...base); ctx.closePath();
    ctx.fillStyle = c + (ghost ? '16' : '35');
    ctx.fill();
    line(ctx,[base,points[0]],c,1);
    line(ctx,[base,pos(i,7,0),points.at(-1)],c+'aa',.9);
    if (!ghost) {ctx.shadowBlur = 10; ctx.shadowColor = '#fa923f';}
    line(ctx,points,c,ghost ? 1.4 : 2.4);
    ctx.shadowBlur = 0;
    for (let j=0; j<8; j++) {
      const p = points[j*12];
      dot(ctx,...p,ghost ? 2.4 : 3.3,navy);
      dot(ctx,...p,ghost ? 1.5 : 2.25,c);
    }
    if (!ghost) {
      const peak = points.reduce((a,b)=> a[1]<b[1]?a:b);
      const width = ctx.measureText(stamp).width+18;
      const x = limit(peak[0],width/2+1,w-width/2-1);
      const y = Math.max(13,peak[1]-31);
      line(ctx,[peak,[x,y+10]],c);
      ctx.beginPath();
      ctx.roundRect(x-width/2, y-11, width, 22, 5);
      ctx.fillStyle = amber;
      ctx.fill();
      label(ctx,stamp,x,y+1,navy);
    }
    ctx.restore();
  }
  if (pin !== null && pin !== index) slice(pin,true);
  slice(index,false);
}

// Choose the closest projected curve, including steep portions where
// multiple months occupy the same horizontal pixel.
function nearestMonth(px,py,project) {
  let best = 0, min = Infinity;
  for (let i=0; i<=last; i++) {
    let [x,y] = project(i,0,treasury[i][1]);
    for (let j=1;j<=7;j++) {
      const [a,b] = project(i,j,treasury[i][j+1]);
      const dx = a-x, dy = b-y;
      const t = limit(((px-x)*dx+(py-y)*dy)/(dx*dx+dy*dy || 1));
      const dist = (x+t*dx-px)**2+(y+t*dy-py)**2;
      if (dist<min) { min=dist; best=i; }
      x=a; y=b;
    }
  }
  return best;
}

function drawCurve(index,pin,names,hover) {
  const {ctx,w,h} = surface('#curve');
  const rows = [treasury[index], ...(pin === null ? [] : [treasury[pin]])];
  const values = rows.flatMap(r=>r.slice(1));
  const step = Math.max(25,Math.ceil((Math.max(...values)-Math.min(...values))/100)*25);
  const lo = Math.max(0,Math.floor(Math.min(...values)/step)*step);
  const hi = lo+Math.max(3,Math.ceil((Math.max(...values)-lo)/step))*step;
  const x = i => 42 + i/7*(w-54);
  const y = v => h-24 - (v-lo)/(hi-lo)*(h-37);
  for (let v=lo;v<=hi;v+=step) {
    line(ctx,[[39,y(v)],[w-7,y(v)]],'#273550',.8);
    label(ctx, rate(v).replace(' ',''),0,y(v),ink,'left');
  }
  for (let i=0;i<8;i++) label(ctx,names[i],x(i),h-7);
  for (let j=rows.length-1;j>=0;j--) {
    const row = rows[j];
    const points = Array.from({length:85},(_,k)=>[x(k/12),y(sample(row,k/12))]);
    if (!j) {
      const fade = ctx.createLinearGradient(0,0,0,h-22);
      fade.addColorStop(0,'#ffb66f35'); fade.addColorStop(1,'#ffb66f01');
      ctx.beginPath();
      for (const p of points) ctx.lineTo(...p);
      ctx.lineTo(x(7),h-23); ctx.lineTo(x(0),h-23);
      ctx.fillStyle = fade; ctx.fill();
    }
    if (j) ctx.setLineDash([4,4]);
    line(ctx,points,j ? '#ccd7ed' : amber,j ? 1.5 : 2);
    ctx.setLineDash([]);
    for (let k=0;k<8;k++) {
      const p = points[k*12];
      if (k===hover) dot(ctx,...p,7,'#ffffff33');
      dot(ctx,...p,j ? 2.4 : 3.5,navy);
      dot(ctx,...p,j ? 1.5 : 2.4,j ? '#ccd7ed' : amber);
    }
  }
  if (hover !== null) line(ctx,[[x(hover),5],[x(hover),h-22]],'#ffffff50');
}

function drawTime(index,pin) {
  const {ctx,w,h} = surface('#timeline');
  const x = i => 8+(w-16)*i/last;
  const y = s => 7+(h-31)*(300-s)/420;
  const ticks = w>700 ? [1990,1995,2000,2005,2010,2015,2020,2026] : [1990,2000,2010,2020,2026];
  for (const yr of ticks) {
    const px = x((yr-1990)*12);
    line(ctx,[[px,6],[px,h-20]],'#253149',.7);
    label(ctx,yr,limit(px,14,w-14),h-8);
  }
  line(ctx,[[8,y(0)],[w-8,y(0)]],'#536079');
  const points = treasury.map((_,i)=>[x(i),y(spread(i))]);
  for (const above of [true,false]) {
    ctx.save(); ctx.beginPath();
    ctx.rect(0,above ? 0 : y(0),w,above ? y(0) : h-y(0)); ctx.clip();
    const color = above ? ice : amber;
    line(ctx,points,color,1.25);
    ctx.lineTo(x(last),y(0)); ctx.lineTo(x(0),y(0));
    ctx.fillStyle = color+'28'; ctx.fill(); ctx.restore();
  }
  if (pin!==null) {
    ctx.setLineDash([3,3]);
    line(ctx,[[x(pin),2],[x(pin),h-16]],'#e1e7f8');
    ctx.setLineDash([]);
  }
  line(ctx,[[x(index),2],[x(index),h-16]],amber,2);
  dot(ctx,...points[index],5,navy);
  dot(ctx,...points[index],3.7,amber);
}
