'use strict';
/* Try on: the small round buttons that open, close and tuck what is on the model. Each shows the garment as it is worn now:
   an outline when it is open (or hanging out), solid blue when it is closed (or tucked in), solid yellow for a coat held by one button.
   A tap goes to the next state. */
const TG_SVG=(()=>{
 const S='stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"',shape=(d,fill)=>`<path d="${d}" ${S} stroke="currentColor" fill="${fill?'currentColor':'none'}"/>`,
  line=d=>`<path d="${d}" ${S} stroke="var(--tgl)" fill="none"/>`,dots=l=>l.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1" fill="var(--tgl)"/>`).join('');
 const half=d=>`<g>${shape(d)}<g transform="matrix(-1 0 0 1 24 0)">${shape(d)}</g></g>`;
 return {
  outer_open:half('M8 4L4 6 2.4 14.500 5.400 15 6.300 10.500V19.500H9.300L9.900 9.500Z'),
  outer_shut:shape('M8.500 4L4 6 2.400 14.500 5.400 15 6.300 10.500V19.500H17.700V10.500L18.600 15 21.600 14.500 20 6 15.500 4 12 8.500Z',1)+line('M12 9.500V19M9 5.500L12 9.500 15 5.500M6.400 10V15.500M17.600 10V15.500'),
  coat_open:half('M8 1.800L4.300 3.800 2.800 13.300 5.600 13.800 6.300 9.500 5.300 22.200H9.200L10 8Z'),
  coat_shut:shape('M8.500 1.800L4.300 3.800 2.800 13.300 5.600 13.800 6.300 9.500 5.300 22.200H18.700L17.700 9.500 18.400 13.800 21.200 13.300 19.700 3.800 15.500 1.800 12 6.500Z',1)+line('M8.800 3.200L12 7.500 15.200 3.200M6.300 9V14.500M17.700 9V14.500')+dots([[9.700,10.500],[14.300,10.500],[9.700,14],[14.300,14],[9.700,17.500],[14.300,17.500]]),
  coat_one:shape('M8.500 1.800L4.300 3.800 2.800 13.300 5.600 13.800 6.300 9.500 5.300 22.200H18.700L17.700 9.500 18.400 13.800 21.200 13.300 19.700 3.800 15.500 1.800 12 13Z',1)+line('M12 14.500V22M6.300 9V14.500M17.700 9V14.500')+dots([[9.700,15.500],[14.300,15.500]]),
  shirt_open:shape('M9 3.500L4.500 5.500 2.800 13 6.300 13.800 6.800 11.500V20.500H17.200V11.500L17.700 13.800 21.200 13 19.500 5.500 15 3.500 12 10.500Z')+shape('M9 3.500L8.300 8.300 12 10.500 15.700 8.300 15 3.500')+shape('M12 10.500V20'),
  shirt_shut:shape('M9 3.500L4.500 5.500 2.800 13 6.300 13.800 6.800 11.500V20.500H17.200V11.500L17.700 13.800 21.200 13 19.500 5.500 15 3.500Z',1)+line('M9 4L9.700 8 12 5.200 14.300 8 15 4M12 5.200V20M6.800 10.500V14.500M17.200 10.500V14.500')+dots([[12,10.500],[12,14],[12,17.500]]),
  // these two stand on trousers: over the waistband, or inside it
  knit_out:shape('M9 1.800L4.800 3.600 3.200 11 6 11.600 6.900 8.500V16.500H17.100V8.500L18 11.600 20.800 11 19.200 3.600 15 1.800 12 6Z')+shape('M6.900 14H17.100')+shape('M7.300 18.800V22.300H11L12 20 13 22.300H16.700V18.800'),
  knit_in:shape('M9 1.800L4.800 3.600 3.200 11 6 11.600 6.900 8.500V12.500H17.100V8.500L18 11.600 20.800 11 19.200 3.600 15 1.800 12 6Z',1)+line('M6.900 8V12.500M17.100 8V12.500')+shape('M7.300 15.300H16.700V22.300H13L12 18.800 11 22.300H7.300Z'),
  tuck_out:shape('M9 1.800L4.800 3.600 3.200 11 6 11.600 6.900 8.500V15.500C8.500 17.800 10.700 17.300 12 16 13.300 17.300 15.500 17.800 17.100 15.500V8.500L18 11.600 20.800 11 19.200 3.600 15 1.800 12 4Z')+shape('M12 4V16')+shape('M7.300 19V22.300H11L12 20 13 22.300H16.700V19'),
  tuck_in:shape('M9 1.800L4.800 3.600 3.200 11 6 11.600 6.900 8.500V12.500H17.100V8.500L18 11.600 20.800 11 19.200 3.600 15 1.800Z',1)+line('M9 2.300L9.900 5.500 12 3.300 14.100 5.500 15 2.300M12 3.300V12.500M6.900 8V12.500M17.100 8V12.500')+shape('M7.300 15.300H16.700V22.300H13L12 18.800 11 22.300H7.300Z')}})();
function tgButtons(r){
 const b=(k,ic,on,label)=>`<button class="tg-b${on?' '+on:''}" data-k="${k}" aria-label="${t(label)}" title="${t(label)}"><svg width="25" height="25" viewBox="0 0 24 24" aria-hidden="true">${TG_SVG[ic]}</svg></button>`,out=[],on=TRY.on;
 if(r.can.coat)out.push(r.coat?b('coat','coat_open','','tgCoatO'):r.can.full&&!r.full?b('coat','coat_one','one','tgCoat1'):b('coat','coat_shut','shut',r.can.full?'tgCoat3':'tgCoatC'));
 if(r.can.open)out.push(r.open?b('open','outer_open','','tgJackO'):b('open','outer_shut','shut','tgJackC'));
 // the collar: only shirts photographed both ways, and never with a tie, which needs it closed
 if(!TRY.own&&!on.tie&&wpOf(itemById(on.inner),'n'))out.push(TRY.shut?b('shut','shirt_shut','shut','tgShirtC'):b('shut','shirt_open','','tgShirtO'));
 if(r.can.knit)out.push(r.knit?b('knit','knit_in','shut','tgKnitI'):b('knit','knit_out','','tgKnitO'));
 if(r.can.tuck&&!r.knit)out.push(r.tucked?b('tuck','tuck_in','shut','tgTuckI'):b('tuck','tuck_out','','tgTuckO'));
 return out.join('')}
function tgTap(k){const v=k==='shut'?'':k;
 if(k==='open')TRY.open=!TRY.open;
 else if(k==='coat'){if(!wpOf(itemById(TRY.on.coat),'f'))TRY.coatOpen=!TRY.coatOpen;else if(TRY.coatOpen){TRY.coatOpen=false;TRY.full=true}else if(TRY.full)TRY.full=false;else TRY.coatOpen=true}
 else if(k==='shut')TRY.shut=!TRY.shut;else if(k==='tuck')TRY.tuck=!TRY.tucked;else if(k==='knit')TRY.knit=!TRY.knitted;else return;
 if(v&&TRY.vizO)delete TRY.vizO[v];tryDraw()}
Object.assign(S.en,{tgCoatO:'Coat: open',tgCoat3:'Coat: all buttons closed',tgCoat1:'Coat: one button closed',tgCoatC:'Coat: closed',tgJackO:'Jacket: open',tgJackC:'Jacket: closed',tgShirtO:'Shirt: top button open',tgShirtC:'Shirt: closed to the top',tgKnitO:'Sweater: out',tgKnitI:'Sweater: tucked in',tgTuckO:'Shirt: out',tgTuckI:'Shirt: tucked in'});
Object.assign(S.ar,{tgCoatO:'البالطو: مفتوح',tgCoat3:'البالطو: كل الزراير مقفولة',tgCoat1:'البالطو: زرار واحد',tgCoatC:'البالطو: مقفول',tgJackO:'الجاكيت: مفتوح',tgJackC:'الجاكيت: مقفول',tgShirtO:'القميص: الزرار الفوقاني مفتوح',tgShirtC:'القميص: مقفول للآخر',tgKnitO:'السويتر: برا البنطلون',tgKnitI:'السويتر: جوا البنطلون',tgTuckO:'القميص: برا البنطلون',tgTuckI:'القميص: جوا البنطلون'});
document.head.insertAdjacentHTML('beforeend',`<style>
.ty-tg{display:grid!important;grid-template-columns:repeat(2,40px);gap:6px;direction:ltr;justify-items:end}
.ty-tg .tg-b:last-child:nth-child(1),.ty-tg .tg-b:last-child:nth-child(3){grid-column:2}
.tg-b{--tgl:#fff;width:40px;height:40px;border-radius:50%;border:1px solid var(--shine);background:var(--glass);color:var(--ink);display:grid;place-items:center;padding:0;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.08);transition:transform .2s,color .2s;-webkit-tap-highlight-color:transparent}
.tg-b svg{display:block}.tg-b:active{transform:scale(.92)}.tg-b.shut{color:#0a72e8}.tg-b.one{color:#f2b600;--tgl:#3a2c00}
@media(min-width:1301px){.ty-tg{grid-auto-flow:column;grid-template-columns:none;grid-auto-columns:42px}.ty-tg .tg-b:last-child:nth-child(n){grid-column:auto}.tg-b{width:42px;height:42px}}
@media(prefers-reduced-motion:reduce){.tg-b{transition:none}}</style>`);
