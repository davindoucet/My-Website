'use strict';

const home = $('#home'), atlas = $('#atlas'), scrub = $('#scrub');
const initial = (2023-1990)*12+5;
const allMonths = treasury.map((_,i)=>i);
const inversions = allMonths.filter(m=>spread(m)<0).length;
const bySpread = [...allMonths].sort((a,b)=>spread(a)-spread(b));
const jumps = {
  steep: bySpread.at(-1),
  low: allMonths.reduce((a,b)=>treasury[b][8]<treasury[a][8]?b:a),
  inverted: bySpread[0],
  latest: last
};
const dates = treasury.map(r=>new Date(r[0]+'T12:00:00Z'));
let index = initial, pin = null, preview = null, hover = null;
let depth = 1, projectionAt, anim = 0, playback = 0, speed = 1;
let held = null;
let french = false, months, shortMonths, names;
const t = (en,fr) => french ? fr : en;
const bp = n => (n>0?'+':n<0?'−':'') + Math.abs(n) + t(' bp',' pb');
const rate = v => (v/100).toFixed(2).replace('.',t('.',',')) + t('%',' %');
const language = () => french?'fr-CA':'en-CA';
const key = i => treasury[i][0].slice(0,7);
const getIndex = str => treasury.findIndex(r=>r[0].slice(0,7) === str);
const link = () => '#atlas/'+key(index)+(pin===null?'':'/'+key(pin));

function clock() {
  $('#clock').textContent = new Intl.DateTimeFormat(language(), {
    timeZone:'America/Toronto',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
  }).format(new Date());
}

function updatePreview(i) {
  preview = i;
  $('#preview').textContent = i === null ?
    t('Explore yields · 1990–2026','Explorer les taux · 1990–2026') :
    shortMonths[i] + t('  ·  10Y ','  ·  10 ans ') + rate(treasury[i][8]);
  $('#launch').href = i===null?'#atlas':'#atlas/'+key(i);
}

function setLanguage(fr) {
  french = fr;
  document.documentElement.lang = fr?'fr':'en';
  document.querySelectorAll('[data-fr]').forEach(el=>{
    el.dataset.en ??= el.textContent;
    el.textContent = fr?el.dataset.fr:el.dataset.en;
  });
  document.querySelectorAll('.lang').forEach(el=>{
    el.hidden = false;
    el.lang = fr?'en':'fr';
    el.textContent = el.lang.toUpperCase();
    el.setAttribute('aria-label',t('Lire en français','Read in English'));
  });
  const fmt = style=>new Intl.DateTimeFormat(language(),{month:style,year:'numeric',timeZone:'UTC'});
  months = dates.map(fmt('long').format);
  shortMonths = dates.map(fmt('short').format);
  names = t(['3M','6M','1Y','2Y','3Y','5Y','7Y','10Y'],['3m','6m','1a','2a','3a','5a','7a','10a']);
  $('#hint').textContent = matchMedia('(pointer: coarse)').matches ?
    t('Tap to select a month','Touchez un mois') :
    t('Hover to explore · Click to select','Survolez · Cliquez pour choisir');
  document.querySelectorAll('dialog form button').forEach(b=>b.setAttribute('aria-label',t('Close','Fermer')));
  $('#speed').setAttribute('aria-label',t('Playback speed','Vitesse de lecture')+' '+speed+'×');
  scrub.setAttribute('aria-label',t('Observation month','Mois observé'));
  updatePlay();
  clock();
  updatePreview(preview);
  redraw();
}

function describe(i) {
  const s = spread(i);
  const where = bySpread.indexOf(i);
  const lower = s<0;
  let title = lower ? t('Inverted spread','Écart négatif') :
    s===0 ? t('Equal yields','Taux identiques') : t('Positive spread','Écart positif');
  let note = s===0 ?
    t('The 2-year and 10-year yields were identical.','Les taux à 2 et à 10 ans étaient identiques.') :
    t('The 10‑year yielded '+Math.abs(s)+' bp '+(lower?'less':'more')+' than the 2‑year.',
      'Le taux à 10 ans était '+(lower?'inférieur':'supérieur')+' de '+Math.abs(s)+' pb au taux à 2 ans.');
  if (lower) {
    note += t(' The spread was negative in '+inversions+' of '+treasury.length+' months.',
      ' L’écart était négatif pour '+inversions+' des '+treasury.length+' mois.');
  }
  if (where === 0) title = t('Deepest inversion in the sample','Inversion maximale de la série');
  if (where === last) title = t('Widest positive spread in the sample','Écart positif maximal de la série');
  if (i===jumps.low) title = t('Lowest 10-year yield in the sample','Taux à 10 ans le plus bas');
  if (pin!==null) {
    const change = s-spread(pin);
    title = t('Change in spread','Variation de l’écart')+'  '+bp(change);
    note = pin===i ?
      t('Month pinned. Choose a different month to compare the two curves.','Mois fixé. Choisissez un autre mois pour comparer les deux courbes.') :
      t('From ','De ')+shortMonths[pin]+t(' to ',' à ')+shortMonths[i]+t(', the 2-year moved ', ', la variation du taux à 2 ans est de ')+
        bp(treasury[i][4]-treasury[pin][4])+t(' and the 10-year moved ',' et celle du taux à 10 ans de ')+bp(treasury[i][8]-treasury[pin][8])+'.';
  }
  $('#state').textContent = title;
  $('#note').textContent = note;
}

function table() {
  if (!$('#data').open) return;
  const tr = (cells,tag) => '<tr>'+cells.map(v=>'<'+tag+'>'+v+'</'+tag+'>').join('')+'</tr>';
  const heading = [t('Term','Durée'),treasury[index][0]];
  if (pin!==null) heading.push(treasury[pin][0],'Δ');
  $('#data table').innerHTML = tr(heading,'th')+names.map((name,j)=>{
    const v = treasury[index][j+1];
    const cells = [name,rate(v)];
    if (pin!==null) cells.push(rate(treasury[pin][j+1]),bp(v-treasury[pin][j+1]));
    return tr(cells,'td');
  }).join('');
}

function tooltip(j) {
  hover = j;
  const tip = $('#tooltip');
  tip.hidden = j===null;
  if (!tip.hidden) {
    tip.textContent = names[j]+'  '+rate(treasury[index][j+1]);
    if (pin!==null) tip.textContent += '\n'+shortMonths[pin]+'  '+rate(treasury[pin][j+1])+
      '\nΔ  '+bp(treasury[index][j+1]-treasury[pin][j+1]);
    const w = $('#curve').clientWidth;
    const x = 42+j/7*(w-54);
    tip.style.left = limit(j>3?x-tip.offsetWidth-10:x+10,0,w-tip.offsetWidth)+'px';
  }
  drawCurve(index,pin,names,hover);
}

function refresh() {
  const row = treasury[index];
  $('#month').textContent = shortMonths[index];
  $('#two').textContent = rate(row[4]);
  $('#ten').textContent = rate(row[8]);
  $('#spread').textContent = bp(spread(index));
  $('#pin').setAttribute('aria-pressed',pin!==null);
  $('#pin span').textContent = pin===null?t('Compare','Comparer'):t('Clear','Effacer');
  $('.comparison').hidden = pin===null;
  if (pin!==null) $('#against').textContent = shortMonths[pin];
  scrub.value = index;
  scrub.setAttribute('aria-valuetext',months[index]+' · '+t('spread ','écart ')+bp(spread(index)));
  for (const [id,i] of Object.entries(jumps)) $('#'+id).classList.toggle('active',index===i);
  describe(index);
  table();
  drawFocus(index,pin,depth,shortMonths[index]);
  tooltip(hover);
  drawTime(index,pin);
}

function redraw() {
  if (atlas.hidden) return;
  projectionAt = drawField(depth,names);
  refresh();
}

function saveLink() {
  if (!atlas.hidden && held===null && location.hash!==link()) history.replaceState(null,'',link());
}

function select(i,save=true) {
  if (i!==index) {
    index = limit(i,0,last);
    refresh();
  }
  if (save) saveLink();
}

function updatePlay() {
  const title = playback?t('Pause','Pause'):t('Play','Lecture');
  $('#play').setAttribute('aria-label',title);
  $('#play').title = title;
  $('#playIcon').setAttribute('d',playback?'M6 5h3v14H6ZM15 5h3v14h-3Z':'M7 4 20 12 7 20Z');
}

function stop(save=true) {
  if (!playback) return;
  clearInterval(playback);
  playback = 0;
  updatePlay();
  if (save) saveLink();
}

function play() {
  if (playback) return stop();
  if (index===last) select(0);
  playback = setInterval(()=>{
    select(index+1,false);
    if (index===last) stop();
  },1000/(speed*6));
  updatePlay();
}

function tilt() {
  const front = $('#tilt').getAttribute('aria-pressed')==='false';
  $('#tilt').setAttribute('aria-pressed',front);
  cancelAnimationFrame(anim);
  const start = performance.now(), from = depth;
  function step(now) {
    const u = motion.matches ? 1 : limit((now-start)/540);
    depth = from + ((front?0:1)-from)*u*u*(3-2*u);
    redraw();
    if (u<1) anim=requestAnimationFrame(step);
  }
  anim=requestAnimationFrame(step);
}

function route() {
  const [path,month,compare] = location.hash.split('/');
  const open = path==='#atlas';
  stop(false);
  held = null;
  const changed = open===atlas.hidden;
  home.hidden = open;
  atlas.hidden = !open;
  document.documentElement.classList.toggle('dark',open);
  $('meta[name=theme-color]').content = open ? navy : '#f9f8f4';
  document.title = open?'Yield Atlas · Davin Doucet':'Davin Doucet';
  if (open) {
    index = getIndex(month)<0?initial:getIndex(month);
    pin = getIndex(compare)<0?null:getIndex(compare);
    redraw();
    if (changed) $('#atlas h1').focus({preventScroll:true});
  } else {
    updatePreview(null);
    if (changed) $('#launch').focus({preventScroll:true});
  }
  if (changed) {
    window.scrollTo(0,0);
    if (open && !motion.matches) {
      $('.plot').animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],
        {duration:740,easing:'cubic-bezier(.22,.61,.36,1)'});
    }
    if (!motion.matches) (open ? atlas : home).animate(
      [{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'translateY(0)'}],
      {duration:400,easing:'ease-out'});
  }
}

function exportCSV() {
  const header = 'Date,3M (%),6M (%),1Y (%),2Y (%),3Y (%),5Y (%),7Y (%),10Y (%),10Y minus 2Y (bp)';
  const rows = treasury.map(([date,...r],i)=>[date,...r.map(v=>(v/100).toFixed(2)),spread(i)].join(','));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([[header,...rows].join('\r\n')],{type:'text/csv;charset=utf-8'}));
  a.download = 'yield-atlas_1990-01_2026-11.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}

document.querySelectorAll('.lang').forEach(b=>b.onclick=()=>setLanguage(!french));
$('#tilt').onclick = tilt;
$('#play').onclick = play;
$('#speed').onclick = ()=>{
  speed = speed===1?2:speed===2 ? 0.5 : 1;
  $('#speed').textContent = speed+'×';
  $('#speed').setAttribute('aria-label',t('Playback speed','Vitesse de lecture')+' '+speed+'×');
  if (playback) {stop(); play();}
};
$('#about').onclick = ()=>{stop(); $('#method').showModal();};
$('#download').onclick = exportCSV;
$('#stress').onclick = ()=>{stop(); openLab(index);};
$('#data').ontoggle = table;
$('#pin').onclick = ()=>{
  stop();
  pin = pin===null?index:null;
  redraw();
  saveLink();
};
$('#swap').onclick = ()=>{
  stop();
  [index,pin] = [pin,index];
  refresh();
  saveLink();
};
for (const [id,i] of Object.entries(jumps)) $('#'+id).onclick=()=>{stop();select(i);};
scrub.max = last;
scrub.oninput = ()=>{held=null;stop();select(Number(scrub.value),false);};
scrub.onchange = saveLink;
scrub.onpointerdown = ()=>stop();

function restoreSelection() {
  if (held===null) return;
  select(held,false);
  held = null;
}

function inspect(e) {
  if (e.type==='pointermove' && (playback || (e.pointerType!=='mouse' && !e.buttons))) return;
  stop();
  if (e.type==='pointermove' && !e.buttons) held ??= index;
  else held = null;
  const rect = $('#focus').getBoundingClientRect();
  select(nearestMonth(e.clientX-rect.left,e.clientY-rect.top,projectionAt),false);
}
$('#focus').onpointermove = inspect;
$('#focus').onpointerdown = inspect;
$('#focus').onpointerleave = ()=>{restoreSelection(); saveLink();};
$('#focus').onpointerup = ()=>{held=null; saveLink();};
$('#focus').onpointercancel = restoreSelection;
$('#curve').onpointermove = $('#curve').onpointerdown = e=>{
  const r = $('#curve').getBoundingClientRect();
  tooltip(Math.round(7*limit((e.clientX-r.left-42)/(r.width-54))));
};
$('#curve').onpointerleave = ()=>tooltip(null);
window.addEventListener('hashchange',route);
window.addEventListener('keydown',e=>{
  if (atlas.hidden || $('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key==='Escape') location.hash='#home';
  if (e.target===scrub) return;
  if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
    held = null;
    e.preventDefault();
    stop();
    select(index+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?12:1));
  }
});
document.addEventListener('visibilitychange',()=>{if (document.hidden) stop();});
new ResizeObserver(redraw).observe($('.plot'));
new ResizeObserver(()=>{if (!atlas.hidden) tooltip(hover);}).observe($('.detail'));
setLanguage(false);
setInterval(clock,10000);
$('#launch').hidden = false;
sculpture(updatePreview);
route();
