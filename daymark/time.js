'use strict';
const pad = (n) => String(n).padStart(2, '0');
const key = (date) => [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
const dateOf = (day) => new Date(day + 'T12:00:00');
function shift(day, n) {
  const d = dateOf(day);
  d.setDate(d.getDate() + n);
  return key(d);
}
const time = (min) => pad(Math.floor(min / 60)) + ':' + pad(min % 60);
const minutes = (v) => Number(v.slice(0, 2)) * 60 + Number(v.slice(3));
const duration = (n) =>
  [n >= 60 ? Math.floor(n / 60) + 'h' : '', n % 60 ? (n % 60) + 'm' : ''].filter(Boolean).join(' ');
function fits(tasks, start, len, skip) {
  return (
    start >= 0 &&
    len >= 1 &&
    start + len <= 1440 &&
    tasks.every((t) => t.id === skip || start >= t.start + t.len || start + len <= t.start)
  );
}
function opening(tasks, len, from = 480, skip) {
  for (let i = Math.ceil(Math.max(480, from) / 15) * 15; i + len <= 1200; i += 15) {
    if (fits(tasks, i, len, skip)) return i;
  }
  return null;
}
function parse(text, selected, today) {
  let name = text.trim(),
    len = 60,
    start = null,
    day = selected;
  name = name
    .replace(/\b(today|tomorrow)\b/i, (_, v) => {
      day = shift(today, Number(v.toLowerCase() === 'tomorrow'));
      return '';
    })
    .replace(/\bfor\s+(\d+)\s*(hours?|hrs?|h|minutes?|mins?|m)\b/i, (_, n, u) => {
      len = Number(n) * (/^h/i.test(u) ? 60 : 1);
      return '';
    })
    .replace(/\bat\s+(\d{1,2})(?::(\d\d))?\s*(am|pm)?\b/i, (_, h, m = '0', suffix) => {
      if (+m >= 60 || (suffix ? +h > 12 || +h === 0 : +h >= 24))
        throw Error('Check the time. Try 14:30 or 2:30pm.');
      start = (suffix ? (+h % 12) + (/p/i.test(suffix) ? 12 : 0) : +h) * 60 + Number(m);
      return '';
    })
    .replace(/\s+/g, ' ')
    .trim();
  if (!name || len < 1 || len > 1440)
    throw Error('Enter a task and a duration of 1–1,440 minutes.');
  const category = /\b(meet|call|meeting|review with|sync|standup)\b/i.test(name)
    ? 1
    : /\b(lunch|gym|run|dinner|yoga|walk)\b/i.test(name)
      ? 2
      : 0;
  return { day, name, len, start, category, done: false };
}

// Keep local wall times floating in the calendar file. Fold UTF-8 lines
// without splitting a multibyte character or allowing text to inject fields.
function calendar(day, tasks) {
  const enc = new TextEncoder();
  function fold(s) {
    let bytes = 0,
      out = '';
    for (const c of s) {
      const count = enc.encode(c).length;
      if (bytes + count > 75) {
        out += '\r\n ';
        bytes = 1;
      }
      bytes += count;
      out += c;
    }
    return out;
  }
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const dt = (m) =>
    (m === 1440 ? shift(day, 1) : day).replaceAll('-', '') +
    'T' +
    time(m % 1440).replace(':', '') +
    '00';
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Davin Doucet//Daymark//EN'];
  for (const t of tasks) {
    const title = t.name.replace(/[\\,;]/g, '\\$&').replace(/[\r\n]+/g, '\\n');
    lines.push(
      'BEGIN:VEVENT',
      'UID:' + t.id + '@daymark.davindoucet.com',
      'DTSTAMP:' + stamp,
      'DTSTART:' + dt(t.start),
      'DTEND:' + dt(t.start + t.len),
      'SUMMARY:' + title,
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR', '');
  return lines.map(fold).join('\r\n');
}
if (typeof module !== 'undefined') module.exports = { shift, fits, opening, parse, calendar };
