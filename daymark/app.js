'use strict';
const $ = (s) => document.querySelector(s);
const palette = ['#6244eb', '#eb7243', '#149578'];
const categories = ['Focus', 'Meetings', 'Personal'];
const today = () => key(new Date());
const storage = 'daymark.v1';
const canvas = $('#dial');
const uid = () => crypto.randomUUID();
const example = [
  ['Morning run', 420, 60, 2],
  ['Build revenue forecast', 510, 120, 0],
  ['Team check-in', 660, 45, 1],
  ['Lunch with Alex', 735, 60, 2],
  ['Research & writing', 840, 105, 0],
  ['Client call', 990, 60, 1],
  ['Climbing', 1140, 90, 2],
];
let saved = {},
  persistent = true,
  personal = false;
try {
  saved = JSON.parse(localStorage.getItem(storage) || '{}');
  personal = localStorage.getItem(storage + '.mode') === 'mine';
} catch {
  persistent = false;
}
const samples = {};
let day = today(),
  active = null,
  drag = null,
  editing = null,
  undo = null;
function tasks(d = day) {
  if (personal) return (saved[d] ??= []);
  return (samples[d] ??= example.map(([name, start, len, category], i) => ({
    id: uid(),
    name,
    start: start + (dateOf(d).getDay() % 3) * 15,
    len,
    category,
    done: i === 0,
  })));
}
function store() {
  if (personal && persistent)
    try {
      localStorage.setItem(storage, JSON.stringify(saved));
    } catch {
      persistent = false;
    }
}
function setMode(mine) {
  personal = mine;
  undo = null;
  try {
    localStorage.setItem(storage + '.mode', mine ? 'mine' : 'demo');
  } catch {
    persistent = false;
  }
  show(today());
}
const from = (d) => (d === today() ? new Date().getHours() * 60 + new Date().getMinutes() : 480);
function add(t, d) {
  tasks(d).push(t);
  store();
  show(d);
}
function change(t, d) {
  const pos = tasks().findIndex((item) => item.id === t.id);
  if (pos >= 0) tasks().splice(pos, 1);
  add(t, d);
}
function show(d) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d < '1900-01-01' || d > '9999-12-31') return;
  day = d;
  active = null;
  drag = null;
  const date = dateOf(d);
  $('#picker').value = d;
  $('#heading').textContent = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  $('#week').replaceChildren();
  const monday = shift(day, -((date.getDay() + 6) % 7));
  for (let i = 0; i < 7; i++) {
    const target = shift(monday, i),
      dt = dateOf(target);
    const button = document.createElement('button');
    button.setAttribute('aria-label', dt.toDateString());
    button.setAttribute('aria-pressed', target === day);
    if (target === today()) button.setAttribute('aria-current', 'date');
    button.innerHTML =
      '<small>' + dt.toLocaleDateString('en', { weekday: 'short' }) + '</small>' + dt.getDate();
    button.onclick = () => show(target);
    $('#week').append(button);
  }
  $('#demo').setAttribute('aria-pressed', !personal);
  $('#mine').setAttribute('aria-pressed', personal);
  $('#local').textContent = personal
    ? persistent
      ? 'Saved in this browser'
      : 'Storage unavailable · Temporary only'
    : 'Example day · Changes reset on reload';
  const sorted = tasks().sort((a, b) => a.start - b.start);
  $('#export').disabled = !sorted.length;
  $('#status').textContent =
    sorted.filter((t) => t.done).length + ' of ' + sorted.length + ' complete';
  $('#action').textContent = undo ? 'Undo delete' : '+ Add block';
  $('#list').replaceChildren();
  if (!sorted.length) {
    const empty = document.createElement('p');
    empty.textContent = 'Your day is open. Pick a time on the dial or type a task above.';
    $('#list').append(empty);
  }
  for (const t of sorted) {
    const item = document.createElement('div');
    item.className = 'item' + (t.done ? ' done' : '');
    item.dataset.id = t.id;
    item.style.setProperty('--color', palette[t.category]);
    item.innerHTML =
      '<button class="check"></button><button class="open"><small></small><span></span><small></small></button>';
    const [check, open] = item.children;
    check.setAttribute('aria-label', (t.done ? 'Reopen ' : 'Complete ') + t.name);
    check.setAttribute('aria-pressed', t.done);
    check.onclick = () => {
      t.done = !t.done;
      store();
      show(day);
    };
    open.children[0].textContent = time(t.start);
    open.children[1].textContent = t.name;
    open.children[2].textContent = duration(t.len);
    open.onclick = () => edit(t, day);
    item.onpointerenter = () => highlight(t);
    item.onpointerleave = () => highlight(null);
    open.onfocus = () => highlight(t);
    open.onblur = () => highlight(null);
    $('#list').append(item);
  }
  highlight(null);
}

function highlight(t, msg) {
  active = t;
  const read = $('#readout');
  read.classList.toggle('active', !!t);
  const total = tasks().reduce((sum, item) => sum + item.len, 0);
  read.children[0].textContent = t
    ? categories[t.category]
    : dateOf(day).toLocaleDateString('en-CA', { weekday: 'short', day: 'numeric', month: 'short' });
  read.children[1].textContent = t ? t.name : duration(total) || '0h';
  read.children[2].textContent = t ? time(t.start) + ' – ' + time(t.start + t.len) : 'scheduled';
  document
    .querySelectorAll('.item')
    .forEach((el) => el.classList.toggle('highlight', el.dataset.id === t?.id));
  $('#hint').textContent =
    msg ||
    (t ? 'Select to edit · Drag the band to move' : 'Drag a band to move it · Tap a gap to add');
  draw();
}
function draw() {
  const w = canvas.clientWidth;
  const ratio = Math.min(3, devicePixelRatio || 1);
  if (!w) return;
  const side = Math.round(w * ratio);
  if (canvas.width !== side) canvas.width = canvas.height = side;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(side / 520, 0, 0, side / 520, side / 2, side / 2);
  ctx.clearRect(-260, -260, 520, 520);
  const turn = Math.PI * 2;
  const angle = (m) => (m / 1440) * turn - Math.PI / 2;
  function stroke(a, r1, r2, color, width = 1) {
    ctx.beginPath();
    ctx.moveTo(r1 * Math.cos(a), r1 * Math.sin(a));
    ctx.lineTo(r2 * Math.cos(a), r2 * Math.sin(a));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function arc(from, to, r, width, color) {
    ctx.beginPath();
    ctx.arc(0, 0, r, angle(from), angle(to));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '14px Menlo,monospace';
  for (let i = 0; i < 1440; i += 5) {
    const a = angle(i);
    stroke(a, 145, 202, '#e0dfe5', 1.2);
    stroke(
      a,
      209,
      i % 60 === 0 ? 225 : i % 15 === 0 ? 218 : 213,
      i % 60 === 0 ? '#292337' : '#aeaabb',
      i % 60 === 0 ? 2 : 1,
    );
    if (i % 60 === 0) {
      ctx.fillStyle = i % 180 === 0 ? '#211632' : '#766f85';
      ctx.fillText(pad(i / 60), 240 * Math.cos(a), 240 * Math.sin(a));
    }
  }
  for (const item of tasks()) {
    const lit = item.id === active?.id;
    const t = lit ? active : item;
    const color = lit && drag?.invalid ? '#b42337' : palette[t.category];
    const top = lit ? 208 : 201;
    const low = lit ? 129 : 145;
    ctx.globalAlpha = lit ? 1 : t.done ? 0.43 : active ? 0.54 : 1;
    const end = t.start + t.len;
    arc(t.start, end, (top + low) / 2, top - low, color + '34');
    arc(t.start, end, top, 2, color);
    arc(t.start, end, low, 2, color);
    for (let i = t.start; i < end; i += 2.5) stroke(angle(i), low, top, color, 1.6);
    if (t.done) arc(t.start, end, 173, 4, '#f8f7f3');
    ctx.globalAlpha = 1;
  }
  if (day === today()) {
    const now = new Date(),
      a = angle(now.getHours() * 60 + now.getMinutes());
    stroke(a, 122, 224, '#221932', 2.2);
    ctx.beginPath();
    ctx.arc(226 * Math.cos(a), 226 * Math.sin(a), 5, 0, turn);
    ctx.fillStyle = '#221932';
    ctx.fill();
  }
}
function hit(e) {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5,
    y = (e.clientY - r.top) / r.height - 0.5;
  const m = Math.floor(((Math.atan2(y, x) / (2 * Math.PI) + 1.25) % 1) * 1440);
  const radius = Math.hypot(x, y) * 520;
  const inside = radius > 128 && radius < 223;
  return { m, inside, t: inside ? tasks().find((t) => m >= t.start && m < t.start + t.len) : null };
}
canvas.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  const { t, m, inside } = hit(e);
  if (!inside) return;
  canvas.setPointerCapture(e.pointerId);
  drag = { t, m, x: e.clientX, y: e.clientY };
};
canvas.onpointermove = (e) => {
  if (!e.isPrimary) return;
  const { t, m, inside } = hit(e);
  if (!drag) {
    canvas.style.cursor = t ? 'grab' : inside ? 'crosshair' : 'default';
    if (t !== active) highlight(t || null);
    return;
  }
  if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) drag.moved = true;
  if (!drag.t || !drag.moved) return;
  const task = drag.t;
  const start = (Math.round((task.start + m - drag.m) / 15) * 15 + 1440) % 1440;
  drag.invalid = !fits(tasks(), start, task.len, task.id);
  drag.next = { ...task, start };
  highlight(
    drag.next,
    drag.invalid ? 'Time unavailable · Release to cancel' : 'Release to move to ' + time(start),
  );
};
canvas.onpointerup = (e) => {
  if (!e.isPrimary || !drag) return;
  const { t, m, moved, next, invalid } = drag;
  drag = null;
  highlight(null);
  if (moved) {
    if (next && !invalid) change(next, day);
    return;
  }
  edit(t || fresh(Math.floor(m / 15) * 15), day);
};
canvas.onpointerleave = () => {
  if (!drag) highlight(null);
};
canvas.onpointercancel = () => {
  drag = null;
  highlight(null);
};

function fresh(start = opening(tasks(), 60, from(day)) ?? 480) {
  return { start, len: 60, category: 0, name: '', done: false };
}
function edit(t, d, warning = '') {
  editing = t;
  $('#name').value = t.name;
  $('#day').value = d;
  $('#start').value = time(t.start);
  $('#duration').value = t.len;
  $('#category').selectedIndex = t.category;
  $('#remove').hidden = !t.id;
  $('#warning').textContent = warning;
  $('#edit').showModal();
  $('#name').focus();
}
$('#quick').onsubmit = (e) => {
  e.preventDefault();
  const entry = $('#entry');
  if (!entry.value.trim()) return edit(fresh(), day);
  try {
    const { day: d, ...t } = parse(entry.value, day, today());
    t.start ??= opening(tasks(d), t.len, from(d));
    if (t.start === null || !fits(tasks(d), t.start, t.len)) {
      t.start ??= 480;
      edit(t, d, 'That slot is unavailable. Pick a new time or find an opening.');
      editing.quick = true;
      return;
    }
    add({ ...t, id: uid() }, d);
    entry.value = '';
  } catch (err) {
    entry.setCustomValidity(err.message);
    entry.reportValidity();
  }
};
$('#entry').oninput = (e) => e.target.setCustomValidity('');
$('#fit').onclick = () => {
  const d = $('#day').value,
    len = Number($('#duration').value);
  if (!d || !len) return;
  const o = opening(tasks(d), len, from(d), editing.id);
  if (o !== null) $('#start').value = time(o);
  $('#warning').textContent =
    o === null ? 'No opening between 08:00 and 20:00. Try another day or a shorter block.' : '';
};
$('#task').onsubmit = (e) => {
  e.preventDefault();
  const d = $('#day').value;
  const t = {
    id: editing.id || uid(),
    name: $('#name').value.trim(),
    done: editing.done,
    start: minutes($('#start').value),
    len: Number($('#duration').value),
    category: $('#category').selectedIndex,
  };
  if (!fits(tasks(d), t.start, t.len, t.id)) {
    $('#warning').textContent = 'That overlaps another block or crosses midnight.';
    return;
  }
  if (editing.quick) $('#entry').value = '';
  $('#edit').close();
  change(t, d);
};
$('#remove').onclick = () => {
  undo = { t: editing, d: day };
  tasks().splice(
    tasks().findIndex((t) => t.id === editing.id),
    1,
  );
  $('#edit').close();
  store();
  show(day);
};
$('#action').onclick = () => {
  if (!undo) return edit(fresh(), day);
  const { t, d } = undo;
  if (!fits(tasks(d), t.start, t.len))
    return highlight(null, 'Clear the original time slot to undo.');
  undo = null;
  add(t, d);
};
$('#demo').onclick = () => setMode(false);
$('#mine').onclick = () => setMode(true);
$('#prev').onclick = () => show(shift(day, -7));
$('#next').onclick = () => show(shift(day, 7));
$('#today').onclick = () => show(today());
$('#date').onclick = () => $('#picker').showPicker();
$('#picker').onchange = (e) => {
  if (e.target.value) show(e.target.value);
};
$('#help').onclick = () => $('#manual').showModal();
document
  .querySelectorAll('.close')
  .forEach((button) => (button.onclick = () => button.closest('dialog').close()));
$('#export').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([calendar(day, tasks())], { type: 'text/calendar;charset=utf-8' }),
  );
  a.download = 'daymark-' + day + '.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
new ResizeObserver(draw).observe(canvas);
setInterval(draw, 60000);
show(day);
