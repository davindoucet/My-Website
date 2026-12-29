'use strict';

// Price at a coupon date, immediately before and after a parallel YTM shock.
// Coupon and change are annual basis points. No interim coupon has accrued.
function bondPrice(years, coupon, change) {
  const par = 10000;
  const discount = 1 + (coupon + change)/20000;
  const payment = par * coupon/20000;
  let value = par;
  for (let period=0; period<years*2; period++) value = (value+payment)/discount;
  return value;
}

function openLab(month) {
  const dialog = $('#lab');
  const input = $('#shock');
  const money = new Intl.NumberFormat(language(),{style:'currency',currency:'USD',currencyDisplay:'narrowSymbol'});
  const whole = new Intl.NumberFormat(language(),{style:'currency',currency:'USD',currencyDisplay:'narrowSymbol',maximumFractionDigits:0});
  const terms = [
    {years:2, id:'short', coupon:treasury[month][4], color:ice},
    {years:10, id:'long', coupon:treasury[month][8], color:amber}
  ];
  const changes = terms.map(({years,coupon})=>Array.from({length:401},(_,j)=>bondPrice(years,coupon,j-200)-10000));
  const limitPrice = Math.ceil(Math.max(...changes.flat().map(Math.abs))/500)*500;
  $('#scenario').textContent = t(
    'Start with two hypothetical US$10,000 bonds at par in '+months[month]+'. Move both yields to see how prices respond.',
    'Deux obligations fictives de 10 000 $ US chacune sont au pair en '+months[month]+'. Faites varier les deux taux pour voir les nouveaux prix.');
  input.value = 100;

  function update() {
    const shift = Number(input.value);
    const {ctx,w,h} = surface('#reprice');
    const x = j=>9 + (w-18)*j/400;
    const y = v=>h/2 - v/limitPrice*(h/2-12);
    for (const v of [-limitPrice,0,limitPrice]) {
      line(ctx,[[x(0),y(v)],[x(400),y(v)]],v===0?'#637da0':'#2f425f');
      if (v!==0) label(ctx,(v>0?'+':'−')+Math.abs(v/100)+'%',w/2+7,y(v),ink,'left');
    }
    line(ctx,[[w/2,6],[w/2,h-6]],'#425579');
    const j = shift+200;
    line(ctx,[[x(j),4],[x(j),h-4]],'#c0cde4');
    $('#delta').textContent = bp(shift);
    input.setAttribute('aria-valuetext',bp(shift));
    terms.forEach(({id,coupon,color},k)=>{
      const diff = changes[k][j];
      $('#'+id+'Yield').textContent = rate(coupon)+' → '+rate(coupon+shift);
      $('#'+id+'Price').textContent = money.format(10000+diff);
      $('#'+id+'Change').textContent = (shift===0?'':diff>0?'+':'−')+money.format(shift===0?0:Math.abs(diff));
      line(ctx,changes[k].map((v,i)=>[x(i),y(v)]),color,2.3);
      dot(ctx,x(j),y(diff),9,color+'25');
      dot(ctx,x(j),y(diff),5,navy);
      dot(ctx,x(j),y(diff),3.6,color);
    });
    const gap = whole.format(Math.abs(changes[1][j]-changes[0][j]));
    $('#impact').textContent = !shift ?
      t('Both bonds are at par. Try moving the yields up one percentage point (+100 bp).',
        'Les deux obligations sont au pair. Essayez une hausse d’un point de pourcentage (+100 pb).') :
      t('The 10-year bond '+(shift>0?'loses ':'gains ')+gap+' more than the 2-year because more of its cash flows arrive later.',
        'L’obligation à 10 ans '+(shift>0?'perd ':'gagne ')+gap+' de plus que celle à 2 ans, car ses paiements sont plus éloignés dans le temps.');
  }
  input.oninput = update;
  $('#reprice').onpointermove = $('#reprice').onpointerdown = e=>{
    const {left,width} = $('#reprice').getBoundingClientRect();
    input.value = Math.round(400*limit((e.clientX-left-9)/(width-18)))-200;
    update();
  };
  dialog.showModal();
  input.focus({preventScroll:true});
  const observer = new ResizeObserver(update);
  observer.observe($('#prices'));
  dialog.onclose = ()=>observer.disconnect();
  update();
}
