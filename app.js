const language = document.querySelector('button');
language.hidden = false;
language.addEventListener('click', () => {
  const french = language.lang === 'fr';
  document.documentElement.lang = language.lang;
  document.querySelector('p').textContent = french
    ? 'Je crée des modèles financiers dans Excel et j’automatise les tâches répétitives avec Python.'
    : 'I build financial models in Excel and use Python to automate the repetitive work.';
  language.lang = french ? 'en' : 'fr';
  language.textContent = language.lang.toUpperCase();
  language.setAttribute('aria-label', french ? 'Read in English' : 'Lire en français');
  updateClock();
});

function updateClock() {
  document.querySelector('#clock').textContent = new Intl.DateTimeFormat(
    document.documentElement.lang + '-CA',
    { timeZone: 'America/Toronto', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }
  ).format(new Date());
}
updateClock();
setInterval(updateClock, 10000);

// A family of ellipses forms a continuous twisted ring.
const print = document.querySelector('.print');
for (let i = 0; i < 112; i++) {
  const t = 2 * Math.PI * i / 112;
  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
  ring.setAttribute('rx', 76 + 18 * Math.cos(3 * t));
  ring.setAttribute('ry', 40 + 22 * Math.sin(3 * t));
  ring.setAttribute('transform', 'rotate(' + (360 * i / 112 - 26) + ') translate(' +
    (116 + 13 * Math.sin(3 * t)) + ' 0) rotate(' + (45 * Math.sin(3 * t) + 30) + ')');
  print.append(ring);
}
