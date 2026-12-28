'use strict';
/* Try on: at most three round buttons, one for each layer: coat, jacket, shirt (or the sweater over it).
   One button per garment: a tap turns it to its next state, in place. No frame around them: a thin black outline = open / hanging out;
   solid blue, yellow and green = the states after it, with the details cut out of the shape. */
const TG_SVG=(()=>{
 const sl=y=>{const f=n=>+(n+y).toFixed(2);return `C8.4 ${f(5.3)} 6.6 ${f(5.8)} 5.5 ${f(6.6)} 4.5 ${f(7.3)} 4.1 ${f(8.4)} 3.9 ${f(9.6)}L2.5 ${f(17.3)}C2.4 ${f(18)} 2.8 ${f(18.4)} 3.4 ${f(18.5)}L5.2 ${f(18.8)}C5.8 ${f(18.9)} 6.2 ${f(18.5)} 6.3 ${f(17.9)}L7.7 ${f(12.4)}`},
  both=d=>`<path d="${d}"/><path d="${d}" transform="matrix(-1 0 0 1 28 0)"/>`,dot=(x,y)=>`<circle cx="${x}" cy="${y}" r=".95" fill="#000" stroke="none"/>`,
  g=(id,body,cut='')=>`<mask id="tg-${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="28" height="28"><rect width="28" height="28" fill="#fff"/><g fill="none" stroke="#000" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round">${cut}</g></mask><g fill="currentColor" stroke="currentColor" stroke-width=".7" stroke-linejoin="round" mask="url(#tg-${id})">${body}</g>`,
  legs=both('M8.3 19.2H14.1V22L13 26.2H8.2C7.700 26.200 7.500 25.900 7.550 25.400Z'),
  J='M10.6 4.6'+sl(0),C='M10.6 2.400'+sl(-2.200),T='M10.6 2.600'+sl(-2),
  collar='<path d="M10.700 3.800L11.300 8.200 14 5.600 16.700 8.200 17.300 3.800"/>',collarT='<path d="M10.700 1.800L11.300 6.200 14 3.600 16.700 6.200 17.300 1.800"/>',
  lapel='<path d="M10.700 4.800L12.100 9.300M17.300 4.800L15.900 9.300"/>';
 const so=y=>{const f=n=>+(n+y).toFixed(2);return `L5.300 ${f(6.5)}C4.300 ${f(7)} 3.800 ${f(7.8)} 3.550 ${f(8.8)}L1.700 ${f(16.6)}C1.550 ${f(17.3)} 1.900 ${f(17.8)} 2.500 ${f(17.95)}L4.900 ${f(18.5)}C5.500 ${f(18.6)} 5.900 ${f(18.3)} 6.100 ${f(17.7)}L7.500 ${f(13)}`},Jo='M10.200 4.600'+so(0),Co='M10.200 2.400'+so(-2.2),neck=y=>`M10.200 ${y}C11.800 ${y+1.6} 16.200 ${y+1.6} 17.800 ${y}`;
 const o=(body,extra='')=>`<g fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${body}${extra&&`<path d="${extra}"/>`}</g>`,tail='V20.800C7.500 22 9 23 10.700 23 12.200 23 13 22.300 14 22.300';
 return {
  jacket_open:o(both(Jo+'V21.500C7.500 22.500 8 23 9 23H11.200C11.900 18 12 10 10.200 4.600'),neck(4.6)),
  jacket_shut:g('js',both(J+'V21.600C7.700 22.500 8.200 23 9.100 23H14.100V10.500Z'),'<path d="M14 10.500V24"/>'+lapel),
  coat_open:o(both(Co+'L6.900 24.300C6.850 25.300 7.400 25.900 8.300 25.900H11.200C12 18 12 8.500 10.200 2.400'),neck(2.4)),
  coat_shut:g('cs',both(C+'L6.700 24.600C6.650 25.500 7.100 26 8 26H14.100V7.500Z'),'<path d="M10.700 2.600L12 6.800M17.300 2.600L16 6.800"/>'+[11.5,15.2,18.9].map(y=>dot(11.6,y)+dot(16.4,y)).join('')),
  coat_one:g('c1',both(C+'L6.700 24.600C6.650 25.500 7.100 26 8 26H14.100V14Z'),'<path d="M14 18.500V27"/>'+dot(11.6,16.200)+dot(16.4,16.200)),
  shirt_open:o(both(Jo+tail),'M10.200 4.600L14 11.500 17.800 4.600M14 11.500V22'),
  shirt_out:o(both(Jo+tail),'M10.200 4.600H17.800M10.200 4.600L14 8.800 17.800 4.600M14 8.800V22'),
  shirt_shut:g('ss',both(J+'V20.800C7.700 22 9 23 10.700 23 12.200 23 13 22.300 14.100 22.300V4.600Z'),'<path d="M14 5.600V24"/>'+collar),
  shirt_in:g('si',both(T+'V16.900H14.100V8.300Z')+legs,'<path d="M14 8.500V17.500M10.500 3L11.400 7.800 13.800 9M17.500 3L16.600 7.800 14.200 9"/>'),
  shirt_shut_in:g('sc',both(T+'V16.900H14.100V2.600Z')+legs,'<path d="M14 3.600V17.500"/>'+collarT),
  knit_out:o(both(Jo+'V21.500C7.500 22.500 8 23 9 23H14'),'M10.200 4.600C10.900 6.900 12.200 8.200 14 8.200 15.800 8.200 17.100 6.900 17.800 4.600M7.800 19.300H20.200'),
  knit_in:g('ki',both(T+'V16.900H14.100V6.200C12.300 6.200 11.100 4.800 10.600 2.600Z')+legs,'<path d="M4 14L6.600 14.500M24 14L21.400 14.500"/>'),
  knit_tail:g('kt',both(T+'V17.500H14.100V6.200C12.300 6.200 11.100 4.800 10.600 2.600Z')+both('M7.700 19.800H14.100V23.600C13 23.600 12.200 24.400 10.700 24.400 9 24.400 7.700 23.600 7.700 22.400Z'),'<path d="M4 14L6.600 14.500M24 14L21.400 14.500"/>')}})();
/* the states of each button, in the order the taps go through them: [glyph, colour, name, what to set] */
function tgSteps(r){const on=TRY.on,out=[];
 if(r.can.coat)out.push(['coat',r.can.full?[['coat_open','','tgCoatO',{coatOpen:true}],['coat_shut','blue','tgCoat3',{coatOpen:false,full:true}],['coat_one','yel','tgCoat1',{coatOpen:false,full:false}]]:[['coat_open','','tgCoatO',{coatOpen:true}],['coat_shut','blue','tgCoatC',{coatOpen:false}]],r.coat?0:r.can.full&&!r.full?2:1]);
 if(r.can.open)out.push(['open',[['jacket_open','','tgJackO',{open:true}],['jacket_shut','blue','tgJackC',{open:false}]],r.open?0:1]);
 if(r.can.knit){const l=[['knit_out','','tgKnitO',{knit:false,tuck:on.inner?true:null}],['knit_in','blue','tgKnitI',{knit:true}]];if(r.can.tail)l.push(['knit_tail','yel','tgKnitT',{knit:false,tuck:false}]);
  out.push(['shirt',l,r.knit?1:r.can.tail&&!r.tucked?2:0])}
 else{ // the collar: only shirts photographed both ways, and never with a tie, which needs it closed
  const c=!TRY.own&&!on.tie&&!!wpOf(itemById(on.inner),'n'),k=r.can.tuck;
  if(c&&k)out.push(['shirt',[['shirt_open','','tgShirtO',{shut:false,tuck:false}],['shirt_shut','blue','tgShirtC',{shut:true,tuck:false}],['shirt_in','yel','tgTuckI',{shut:false,tuck:true}],['shirt_shut_in','grn','tgShirtCI',{shut:true,tuck:true}]],(r.tucked?2:0)+(TRY.shut?1:0)]);
  else if(c)out.push(['shirt',[['shirt_open','','tgShirtO',{shut:false}],['shirt_shut','blue','tgShirtC',{shut:true}]],TRY.shut?1:0]);
  else if(k)out.push(['shirt',[['shirt_out','','tgTuckO',{tuck:false}],['shirt_shut_in','blue','tgTuckI',{tuck:true}]],r.tucked?1:0])}
 return out}
let tgNow=[];
// the buttons stay where they are and only change face, so the colour glides and the glyph springs in
function tgRender(r){const box=$('#tyTg');if(!box)return;tgNow=tgSteps(r);const same=[...box.children].map(b=>b.dataset.k).join()===tgNow.map(x=>x[0]).join();
 if(!same)box.innerHTML=tgNow.map(([k])=>`<button class="tg-b" data-k="${k}"><svg width="25" height="25" viewBox="0 0 28 28" aria-hidden="true"></svg></button>`).join('');
 tgNow.forEach(([,l,i],n)=>{const b=box.children[n],[g,c,name]=l[i],s=b.firstChild;b.className='tg-b '+c;b.title=t(name);b.setAttribute('aria-label',t(name));
  if(b.dataset.g===g)return;const first=!b.dataset.g;b.dataset.g=g;s.innerHTML=TG_SVG[g];
  if(!first&&s.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches)s.animate([{transform:'scale(.55)',opacity:0,filter:'blur(3px)'},{transform:'scale(1.12)',opacity:1,filter:'blur(0)',offset:.6},{transform:'scale(1)',opacity:1}],{duration:380,easing:'cubic-bezier(.3,.7,.3,1)'})})}
function tgTap(k){const x=tgNow.find(x=>x[0]===k);if(!x)return;x[2]=(x[2]+1)%x[1].length;const set=x[1][x[2]][3];Object.assign(TRY,set);
 if(TRY.vizO)for(const v of k==='shirt'?['tuck','knit']:[k])delete TRY.vizO[v];tryDraw()}
Object.assign(S.en,{tgCoatO:'Coat: open',tgCoat3:'Coat: all buttons closed',tgCoat1:'Coat: one button closed',tgCoatC:'Coat: closed',tgJackO:'Jacket: open',tgJackC:'Jacket: closed',tgShirtO:'Shirt: top button open',tgShirtC:'Shirt: closed to the top',tgShirtCI:'Shirt: closed to the top, tucked in',tgKnitO:'Sweater: out',tgKnitI:'Sweater: tucked in',tgKnitT:'Sweater: out, with the shirt showing under it',tgTuckO:'Shirt: out',tgTuckI:'Shirt: tucked in'});
Object.assign(S.ar,{tgCoatO:'البالطو: مفتوح',tgCoat3:'البالطو: كل الزراير مقفولة',tgCoat1:'البالطو: زرار واحد',tgCoatC:'البالطو: مقفول',tgJackO:'الجاكيت: مفتوح',tgJackC:'الجاكيت: مقفول',tgShirtO:'القميص: الزرار الفوقاني مفتوح',tgShirtC:'القميص: مقفول للآخر',tgShirtCI:'القميص: مقفول للآخر وجوا البنطلون',tgKnitO:'السويتر: برا البنطلون',tgKnitI:'السويتر: جوا البنطلون',tgKnitT:'السويتر: برا والقميص باين من تحته',tgTuckO:'القميص: برا البنطلون',tgTuckI:'القميص: جوا البنطلون'});
document.head.insertAdjacentHTML('beforeend',`<style>
.ty-tg{flex-direction:row!important;gap:0;margin-inline-end:-2px}
.tg-b{width:34px;height:40px;flex:none;border:0;background:none;color:var(--ink);display:grid;place-items:center;padding:0;cursor:pointer;transition:color .25s,transform .35s cubic-bezier(.3,1.5,.5,1);-webkit-tap-highlight-color:transparent}
.tg-b svg{display:block}.tg-b:active{transform:scale(.85)}
.tg-b.blue{color:#0a7cff}.tg-b.yel{color:#f5ab00}.tg-b.grn{color:#22a447}
@media(prefers-reduced-motion:reduce){.tg-b{transition:none}}</style>`);
