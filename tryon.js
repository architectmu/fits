'use strict';
/* Try on: a photo model that wears the closet. It knows the order clothes go on — shirt, tie, knit, jacket — so a jacket
   goes over the sweater and is worn open to show both; shirts tuck under a belt; hands come out of the longest sleeve.
   The default model is a generated, fictional person (model.webp). A profile can use its own standing photo instead:
   it is kept in the profile's private data (meta 'tryModel'), never in the app's files. */

const TRY={pid:null,on:{},open:true,tuck:null,slot:'main',from:'closet',fav:false,colors:new Set(),base:null,own:''};
// a shirt or tee is its own layer, so a knit can go over it
const trySlot=it=>{const s=slotOf(it);return s==='top'&&INNER_TOP.includes(it.category)?'inner':s};
const TRY_SLOTS=['outer','top','inner','dress','bottom','shoes','tie','belt','hat','scarf','glasses','watch','bag','jewelry','acc','other'];
const TRY_ROWS=[['outer'],['top','inner'],['bottom','dress'],['shoes']],TRY_MAIN=TRY_ROWS.flat();
Object.assign(MQ_BOX,{outer:[100,64,146,186,'top'],top:[100,68,136,150,'top'],bottom:[100,186,96,240,'top'],shoes:[100,440,84,44,'bottom'],dress:[100,68,130,320,'top']});
const tryWorn=(on=TRY.on)=>TRY_SLOTS.map(s=>[s,itemById(on[s])]).filter(x=>x[1]).sort((a,b)=>(a[0]==='inner'?-1:0)-(b[0]==='inner'?-1:0));

/* ---------- the figure (all numbers are pixels of the 440×1250 model photo, drawn 8 above the figure's top) ---------- */
const FG={W:640,H:1330,ox:108,oy:44,cx:238,mw:440,mh:1250,up:8};
const tryPoly=(x,l)=>{x.beginPath();l.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath()};
const HAND_L=[[44,612],[96,612],[92,640],[99,652],[108,668],[111,684],[114,700],[114,722],[101,729],[110,748],[104,760],[44,760]],HAND_R=[[428,612],[380,612],[377,640],[368,654],[360,668],[356,690],[350,710],[351,722],[363,730],[363,760],[428,760]];
const ARM_L=[[0,300],[118,300],[121,390],[114,440],[110,470],[106,500],[102,540],[98,580],...HAND_L.slice(1,-1),[0,760]],ARM_R=[[440,300],[352,300],[356,390],[362,440],[370,480],[376,520],[381,570],...HAND_R.slice(1,-1),[440,760]];
async function tryBase(){if(TRY.base)return TRY.base;const im=await loadImg(TRY.own||'model.webp'),c=mkCanvas(FG.mw,FG.mh),x=c.getContext('2d');
 // someone's own photo: head to toe fills the same height, centred on the same line
 if(TRY.own){const s=FG.mh/im.naturalHeight,w=im.naturalWidth*s;x.drawImage(im,FG.cx-w/2-6,0,w,FG.mh)}else x.drawImage(im,0,0);
 // the default model wears dark shorts: hands and shorts are kept apart, so hands can move to where a sleeve ends
 const h=mkCanvas(FG.mw,FG.mh),b=mkCanvas(FG.mw,FG.mh);TRY.hands=TRY.legs=c;
 if(!TRY.own){const y0=600,n=185,d=x.getImageData(0,y0,FG.mw,n),e=new ImageData(new Uint8ClampedArray(d.data),FG.mw,n);
  for(let i=0;i<d.data.length;i+=4){const p=d.data,skin=p[i]-p[i+2]>16&&p[i]>58;if(skin){const X=i/4%FG.mw,Y=y0+(i/4/FG.mw|0)-FG.up;if(X>103&&X<371&&Y>638)e.data.set([33,35,39],i);else e.data[i+3]=0}else p[i+3]=0}
  const hx=h.getContext('2d'),bx=b.getContext('2d');hx.drawImage(c,0,0);hx.putImageData(d,0,y0);bx.drawImage(c,0,0);bx.putImageData(e,0,y0);TRY.hands=h;TRY.legs=b}
 return TRY.base=c}

/* ---------- reading a garment's shape from its cut-out ---------- */
const shapeCache=new Map();
async function tryShape(it){const k=it.id+':'+it.img.length;if(shapeCache.has(k))return shapeCache.get(k);const im=await loadImg(it.img),w=120,h=Math.max(8,Math.round(w*im.naturalHeight/im.naturalWidth)),c=mkCanvas(w,h),x=c.getContext('2d',{willReadFrequently:true});
 x.drawImage(im,0,0,w,h);const d=x.getImageData(0,0,w,h).data,on=(a,b)=>d[(b*w+a)*4+3]>90;let x0=w,x1=0,y0=h,y1=0;
 for(let b=0;b<h;b++)for(let a=0;a<w;a++)if(on(a,b)){if(a<x0)x0=a;if(a>x1)x1=a;if(b<y0)y0=b;if(b>y1)y1=b}
 if(x1<=x0){x0=0;x1=w-1;y0=0;y1=h-1}const bw=x1-x0+1,bh=y1-y0+1;
 const width=f=>{const b=Math.min(y1,Math.round(y0+f*bh));let l=-1,r=-1;for(let a=x0;a<=x1;a++)if(on(a,b)){if(l<0)l=a;r=a}return l<0?.5:(r-l+1)/bw};
 // where each sleeve ends: the lowest solid point in the outer strip of the photo
 const cuff=side=>{const n=Math.max(2,Math.round(bw*.17)),from=side<0?x0:x1-n+1;for(let b=y1;b>=y0;b--){let s=0,c=0;for(let a=from;a<from+n;a++)if(on(a,b)){s+=a;c++}if(c>=2)return {x:(s/c-x0)/bw,y:(b-y0)/bh}}return {x:side<0?0:1,y:0}};
 // a garment photographed alone has holes in no place that matters here; r = width / height of the visible part
 const o={im,sx:x0/w*im.naturalWidth,sy:y0/h*im.naturalHeight,sw:bw/w*im.naturalWidth,sh:bh/h*im.naturalHeight,r:bw/bh*(im.naturalWidth/w)/(im.naturalHeight/h),width,cl:cuff(-1),cr:cuff(1)};
 shapeCache.set(k,o);return o}
const trySolid=(g,w,h)=>{const c=mkCanvas(Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));c.getContext('2d').drawImage(g.im,g.sx,g.sy,g.sw,g.sh,0,0,c.width,c.height);return c};
const LONG_COAT=/coat|trench|parka|بالطو|معطف/i;
// size and place of a piece worn on the upper body, matched to the model's shoulders
function tryUpper(g,it,slot){const outer=slot==='outer',sleeveless=g.width(.3)<.98&&g.cl.y<.45&&g.cr.y<.45&&g.r<.95;
 const at=g.width(.17),goal=outer?338:slot==='top'?318:308;let w=goal/Math.max(.45,at),h=w/g.r;const long=outer&&(it.category==='coats'||LONG_COAT.test(it.name||''));
 const lo=outer?(long?560:440):410,hi=outer?(long?900:600):(slot==='dress'?900:535);if(h<lo||h>hi){const t=Math.max(lo,Math.min(hi,h)),k=t/h;h=t;w*=Math.max(.84,Math.min(1.16,Math.sqrt(k)))*(k<1?Math.max(.9,Math.sqrt(k)):1)}
 w=Math.max(230,Math.min(500,w));const y=outer?174:slot==='top'?183:178;return {x:FG.cx-w/2,y,w,h,long:Math.max(y+g.cl.y*h,y+g.cr.y*h)>505&&g.cl.y>.5,cl:[FG.cx-w/2+g.cl.x*w,y+g.cl.y*h],cr:[FG.cx-w/2+g.cr.x*w,y+g.cr.y*h],sleeveless}}
// a jacket worn open: the fronts fold back towards the sleeves, so the layer underneath shows
function tryOpenFront(c){const o=mkCanvas(c.width,c.height),x=o.getContext('2d'),W=c.width,H=c.height,s=.25,step=2;
 for(let y=0;y<H;y+=step){const f=y/H,gap=.035+.105*Math.min(1,Math.pow(f/.42,.8))+.02*f,a=Math.round(s*W),m=Math.round(.5*W),d=Math.round((.5-s-gap)*W);
  x.drawImage(c,0,y,a,step,0,y,a,step);x.drawImage(c,a,y,m-a,step,a,y,d,step);x.drawImage(c,m,y,m-a,step,W-a-d,y,d,step);x.drawImage(c,W-a,y,a,step,W-a,y,a,step)}
 return o}
const tryTint=(c,col)=>{const x=c.getContext('2d');x.globalCompositeOperation='source-atop';x.fillStyle=col;x.fillRect(0,0,c.width,c.height);x.globalCompositeOperation='source-over';return c};

/* ---------- dressing: draws the figure with everything on, in the order it's worn ---------- */
async function tryCompose(on,o={}){const worn=tryWorn(on),W={};for(const [s,it] of worn){try{W[s]={it,g:await tryShape(it)}}catch(e){console.warn(e)}}
 const base=await tryBase(),cv=mkCanvas(FG.W,FG.H),x=cv.getContext('2d');x.imageSmoothingQuality='high';const spots={};
 if(o.bg){x.fillStyle=o.bg;x.fillRect(0,0,FG.W,FG.H)}
 x.translate(FG.ox,FG.oy);
 const shade=(b,y,a)=>{x.shadowColor=`rgba(0,0,0,${a})`;x.shadowBlur=b;x.shadowOffsetY=y},flat=()=>{x.shadowColor='transparent';x.shadowBlur=0;x.shadowOffsetY=0};
 const put=(c,X,Y,b=7,y=3,a=.3)=>{shade(b,y,a);x.drawImage(c,X,Y);flat()},mark=(s,X,Y)=>{spots[s]=[X,Y]};
 const clip=(p,fn)=>{x.save();tryPoly(x,p);x.clip();fn();x.restore()},model=(m=base)=>x.drawImage(m,0,-FG.up),hands=()=>model(TRY.hands),legs=()=>model(TRY.legs);
 for(const s of ['outer','top','inner','dress'])if(W[s])Object.assign(W[s],{p:tryUpper(W[s].g,W[s].it,s)});
 const cover=W.outer?.p.long?W.outer:W.top?.p.long?W.top:W.inner?.p.long?W.inner:W.dress?.p.long?W.dress:null,upper=W.top||W.inner||W.dress,vest=W.outer&&!W.outer.p.long;
 const open=!!W.outer&&o.open!==false,shorts=W.bottom&&(W.bottom.it.category==='shorts'||W.bottom.g.r>.78);
 const tucked=!!W.bottom&&!!(W.inner)&&(o.tuck??!!(W.belt||W.tie||(W.outer&&W.outer.it.category==='blazers'&&W.inner.it.category==='shirts')));

 // ground shadow, then the inside of an open jacket, behind everything
 const gs=x.createRadialGradient(0,0,0,0,0,1);gs.addColorStop(0,'rgba(0,0,0,.34)');gs.addColorStop(1,'rgba(0,0,0,0)');x.save();x.translate(231,1222);x.scale(190,22);x.fillStyle=gs;x.beginPath();x.arc(0,0,1,0,7);x.fill();x.restore();
 if(open){const p=W.outer.p,c=tryTint(trySolid(W.outer.g,p.w,p.h),'rgba(12,12,14,.78)');x.save();x.beginPath();x.rect(FG.cx-p.w*.24,p.y+8,p.w*.48,p.h*.985);x.clip();x.drawImage(c,p.x,p.y);x.restore()}
 // the model: only the parts the clothes leave visible
 if(!upper)clip([[46,150],[430,150],[430,374],[356,374],[372,650],[99,650],[120,374],[46,374]],model);
 else if(!cover&&upper.p.sleeveless)clip([[46,180],[430,180],[430,374],[352,374],[318,240],[158,240],[121,374],[46,374]],model);
 if(!W.bottom&&!W.dress)clip([[97,636],[374,636],[376,850],[95,850]],legs);
 if(!W.bottom||shorts)clip([[90,800],[372,800],[372,W.shoes?1198:1244],[90,W.shoes?1198:1244]],model);
 else if(!W.shoes)clip([[80,1130],[380,1130],[380,1244],[80,1244]],model);
 if(cover&&cover.p.long){const q=cover.p;for(const [side,h,hx] of [['cl',HAND_L,73],['cr',HAND_R,398]]){let [cx,cy]=q[side];cy=Math.min(cy,742);x.save();x.translate(cx-hx,cy-16-628);clip(h,hands);x.restore()}}
 else{const y0=upper?330:300;x.save();x.beginPath();x.rect(0,y0,FG.mw,500);x.clip();clip(ARM_L,hands);clip(ARM_R,hands);x.restore()}

 const drawShoes=()=>{if(!W.shoes)return;const g=W.shoes.g;x.save();if(W.bottom&&!shorts){x.beginPath();x.rect(-FG.ox,1158,FG.W,200);x.clip()}if(g.r>1.85){const w=142,h=Math.min(96,w/g.r),c=trySolid(g,w,h);for(const k of [-1,1]){x.save();x.translate(231+k*72,1238-h);x.scale(k*(o.flipShoe?-1:1),1);shade(8,4,.35);x.drawImage(c,-w/2,0);flat();x.restore()}}
  else{let w=238,h=w/g.r;if(h>168){h=168;w=Math.max(168,h*g.r)}put(trySolid(g,w,h),231-w/2,1244-h,8,4,.35)}x.restore();mark('shoes',340,1190)};
 const drawBottom=()=>{if(!W.bottom)return;const g=W.bottom.g,H=shorts?0:W.shoes?608:600,hip=g.width(.16);let w=270/Math.max(.55,hip),h=w/g.r;if(!shorts){const k=Math.max(.8,Math.min(1.28,H/h));w=Math.max(w,H/1.28*g.r);h=H;w=Math.min(w,350);void k}else h=Math.min(h,330);
  put(trySolid(g,w,h),FG.cx-w/2-4,592,7,3,.3);mark('bottom',150,850)};
 const drawUpper=s=>{const q=W[s];if(!q)return;const p=q.p,under=W.outer&&!vest?.185:s==='inner'&&W.top&&W.top.p.long?.2:0,c=trySolid(q.g,p.w,p.h);
  // sleeves of a covered layer stay inside the sleeve above it
  if(under||(W.outer&&s!=='outer')){const m=mkCanvas(c.width,c.height),mx=m.getContext('2d'),k=Math.max(p.w*under,p.w/2-(W.outer&&!vest?W.outer.p.w*.3:W.top.p.w*.29));mx.beginPath();mx.moveTo(p.w/2-58,0);mx.lineTo(p.w/2+58,0);mx.lineTo(p.w-k,70);mx.lineTo(p.w-k,p.h+1);mx.lineTo(k,p.h+1);mx.lineTo(k,70);mx.closePath();mx.clip();mx.drawImage(c,0,0);put(m,p.x,p.y,5,2,.25)}else put(c,p.x,p.y);
  mark(s,s==='inner'?170:300,s==='inner'?250:420)};
 // the neck sits inside the collar: a shirt opens in a V, a tee or knit in a U, a roll neck covers it
 const headOn=()=>{const q=W.top||W.inner||W.dress,n=q?`${q.it.name||''} ${q.it.category}`:'',roll=/turtle|roll.?neck|mock|funnel|ياقة عالية|هاي ?كول/i.test(n),v=!roll&&(/polo|v.?neck|collar|zip|بولو/i.test(n)||q?.it.category==='shirts');
  x.save();x.beginPath();x.moveTo(0,-20);x.lineTo(FG.mw,-20);x.lineTo(FG.mw,150);x.lineTo(296,176);
  if(!q){x.lineTo(296,196);x.quadraticCurveTo(FG.cx,250,182,196);x.lineTo(182,176)}
  else if(roll){x.lineTo(284,182);x.lineTo(194,182)}
  else if(v){x.lineTo(281,188);x.lineTo(FG.cx+4,226);x.lineTo(FG.cx-4,226);x.lineTo(195,188)}
  else{x.lineTo(285,190);x.quadraticCurveTo(278,221,FG.cx,222);x.quadraticCurveTo(198,221,192,190)}
  x.lineTo(180,176);x.lineTo(0,150);x.closePath();x.clip();model();x.restore()};

 if(!W.bottom||!shorts)drawShoes();
 if(tucked)drawUpper('inner');
 drawBottom();if(shorts)drawShoes();
 if(W.belt&&(tucked||!upper)){const w=232,h=Math.min(38,Math.max(20,w/W.belt.g.r));put(trySolid(W.belt.g,w,h),FG.cx-w/2-3,598,3,1,.3);mark('belt',330,615)}
 if(!tucked)drawUpper('inner');
 drawUpper('dress');
 const drawTie=()=>{const g=W.tie.g,h=Math.min(392,40/g.r),w=h*g.r;put(trySolid(g,w,h),FG.cx-w/2,216,4,2,.35);mark('tie',FG.cx,330)};
 if(W.tie)drawTie();
 drawUpper('top');headOn();
 // the shirt's collar comes out over the knit
 const drawCollar=()=>{if(W.inner.it.category!=='shirts')return;const p=W.inner.p,c=trySolid(W.inner.g,p.w,p.h);x.save();tryPoly(x,[[172,168],[304,168],[300,204],[276,232],[FG.cx+2,214],[FG.cx-2,214],[200,232],[176,204]]);x.clip();x.drawImage(c,p.x,p.y-3);x.restore();
  x.save();tryPoly(x,[[194,150],[282,150],[277,186],[FG.cx+3,212],[FG.cx-3,212],[199,186]]);x.clip();model();x.restore()};
 if(W.inner&&W.top)drawCollar();
 if(W.outer){const p=W.outer.p,c=trySolid(W.outer.g,p.w,p.h);put(open?tryOpenFront(c):c,p.x,p.y,12,4,.42);mark('outer',330,330);
  // what is inside the collar (lining, label) belongs behind the neck: the layers underneath and the neck go in front of it
  x.save();tryPoly(x,open?[[176,-40],[300,-40],[300,140],[290,176],[284,204],[270,238],[206,238],[192,204],[186,176],[176,140]]:[[176,-40],[300,-40],[300,140],[286,176],[268,212],[FG.cx,258],[208,212],[190,176],[176,140]]);x.clip();
  if(!upper)model();else{for(const s of ['inner','dress','top'])if(W[s])drawUpper(s);if(W.tie)drawTie();headOn();if(W.inner&&W.top)drawCollar()}x.restore()}
 const small=(s,w,X,Y,maxH,edge='top')=>{if(!W[s])return;const g=W[s].g;let h=w/g.r;if(h>maxH){h=maxH;w=h*g.r}put(trySolid(g,w,h),X-w/2,edge==='bottom'?Y-h:edge==='mid'?Y-h/2:Y,5,2,.3);mark(s,X+w/2,edge==='bottom'?Y-h/2:Y+20)};
 if(W.scarf&&W.scarf.g.r>.75&&W.scarf.g.r<1.35){const c=trySolid(W.scarf.g,150,150);x.save();shade(5,2,.3);tryPoly(x,[[176,172],[FG.cx,192],[300,172],[292,206],[FG.cx+4,286],[FG.cx-4,286],[184,206]]);x.fill();flat();x.clip();x.drawImage(c,163,160);x.restore();mark('scarf',290,210)}else small('scarf',184,FG.cx,176,360);
 small('hat',W.hat&&W.hat.g.r>1.45?196:146,FG.cx+1,82,112,'bottom');small('glasses',98,FG.cx+1,94,42,'mid');
 small('watch',44,cover?cover.p.cr[0]:396,cover?Math.min(cover.p.cr[1],742)-2:634,58,'mid');small('bag',176,(cover?cover.p.cr[0]:388)+26,cover?Math.min(cover.p.cr[1],742)+44:700,250);
 small('jewelry',62,-46,300,90);small('acc',84,-46,440,120);small('other',84,-46,600,140);
 return {cv,spots,can:{open:!!W.outer,tuck:!!(W.bottom&&W.inner)},tucked,open}}

/* ---------- the screen ---------- */
const tryOk=i=>(!TRY.fav||i.fav)&&(!TRY.colors.size||(i.colors||[]).some(c=>TRY.colors.has(c)));
const tryChoices=slots=>st.items.filter(i=>slots.includes(trySlot(i))&&tryOk(i)).sort((a,b)=>b.created-a.created);
VIEWS.tryon=async function(){const pid=curProf.id;if(TRY.pid!==pid){const m=(await DB.all('meta')).find(x=>x.id==='tryModel');Object.assign(TRY,{pid,on:{},open:true,tuck:null,slot:'main',fav:false,base:null,own:m?.data||''});TRY.colors.clear();if(st.view!=='tryon')return}
 const extra=TRY_SLOTS.filter(s=>!TRY_MAIN.includes(s)&&st.items.some(i=>trySlot(i)===s));if(TRY.slot!=='main'&&!extra.includes(TRY.slot))TRY.slot='main';
 $('#view').innerHTML=`<div class="ty"><div class="ty-head"><button class="lk-round" id="tyBack" aria-label="${t('back')}">${ic('back',22,'rtl-flip')}</button><h1>${t('tryon')}</h1><button class="lk-round" id="tyMenu" aria-label="${t('mMore')}">${ic('lkDots',22)}</button></div>
  <div class="ty-stage"><div class="ty-fig" id="tyFig"></div><div class="ty-tg" id="tyTg"></div></div>
  <div class="ty-ctl"><button class="lk-pill" id="tyFilter">${ic('lkSliders',17)} ${t('lkFilter')}</button><button class="lk-pill" id="tyLooks">${t('outfits')}</button><label class="lk-pill ty-sel"><select id="tySlot" aria-label="${t('category')}"><option value="main">${t('ty_main')}</option>${extra.map(s=>`<option value="${s}" ${s===TRY.slot?'selected':''}>${t('ty_'+s)}</option>`).join('')}</select>${ic('lkDown',16)}</label></div>
  <div id="tyRows"></div><button class="ty-save" id="tySave" disabled>${t('lkSave')}</button></div>`;
 $('#tyBack').onclick=()=>setView(TRY.from==='tryon'?'closet':TRY.from);
 $('#tySlot').onchange=e=>{TRY.slot=e.target.value;tryRows()};
 $('#tyRows').onclick=e=>{const b=e.target.closest('[data-id]');if(b)tryWear(b.dataset.id)};
 $('#tyFig').onclick=e=>{const b=e.target.closest('[data-off]');if(b){delete TRY.on[b.dataset.off];tryMarks();tryDraw()}};
 $('#tyTg').onclick=e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(k==='open')TRY.open=!TRY.open;else if(k==='tuck')TRY.tuck=!TRY.tucked;else return;tryDraw()};
 $('#tyFilter').onclick=tryFilter;$('#tySave').onclick=trySave;$('#tyLooks').onclick=tryLooks;$('#tyMenu').onclick=tryMenu;tryRows();tryDraw()};
function tryWear(id){const it=itemById(id);if(!it)return;const s=trySlot(it);if(TRY.on[s]===id)delete TRY.on[s];else{TRY.on[s]=id;if(s==='dress')['top','inner','bottom'].forEach(k=>delete TRY.on[k]);else if(['top','inner','bottom'].includes(s))delete TRY.on.dress;if(s==='outer')TRY.open=true}tryMarks();tryDraw()}
addEventListener('resize',()=>{clearTimeout(tryWear.r);tryWear.r=setTimeout(()=>{if(st.view==='tryon'&&$('#tyRows')){tryRows();tryDraw()}},250)});
function tryMarks(){const w=new Set(Object.values(TRY.on));$$('#tyRows [data-id]').forEach(b=>{const o=w.has(b.dataset.id);b.classList.toggle('on',o);b.setAttribute('aria-pressed',o)})}
function tryRows(){const box=$('#tyRows');if(!box)return;const rows=TRY.slot==='main'?TRY_ROWS:[[TRY.slot]];$('#tyFilter').classList.toggle('on',TRY.fav||TRY.colors.size>0);
 box.className=TRY.slot==='main'?'many':'one';
 box.innerHTML=rows.map(r=>[r,tryChoices(r)]).filter(([r,l])=>l.length||rows.length===1).map(([r,l])=>`<div class="ty-row" role="group" aria-label="${t('ty_'+r[0])}">${l.length?l.map(i=>`<button data-id="${i.id}" aria-label="${esc(i.name||catName(i.category))}"><img src="${i.img}" alt="" loading="lazy"></button>`).join(''):`<p class="muted">${t(st.items.length?'noMatch':'emptyTitle')}</p>`}</div>`).join('');
 tryMarks();$$('.ty-row .on',box).forEach(b=>{const r=b.parentNode;r.scrollLeft+=b.getBoundingClientRect().left-r.getBoundingClientRect().left-r.clientWidth/2+b.clientWidth/2})}
let tryN=0;
async function tryDraw(){const n=++tryN,fig=$('#tyFig');if(!fig)return;let r;try{r=await tryCompose(TRY.on,{open:TRY.open,tuck:TRY.tuck})}catch(e){console.error(e);toast(e.message);return}
 if(n!==tryN||!fig.isConnected)return;TRY.tucked=r.tucked;const w=tryWorn();$('#tySave').disabled=!w.length;r.cv.className='ty-cv';r.cv.setAttribute('role','img');r.cv.setAttribute('aria-label',w.map(([,i])=>i.name||catName(i.category)).join('، ')||t('tryon'));
 // removable thumbnails beside the figure, left and right in turn, never on top of each other
 const gap=62/Math.max(200,fig.clientHeight)*FG.H,ys={l:-999,r:-999},tags=w.map(([s,it])=>({s,it,y:(r.spots[s]||[0,500])[1]+FG.oy})).sort((a,b)=>a.y-b.y).map((o,i)=>{const k=i%2?'r':'l',y=Math.max(o.y-40,ys[k]+gap);ys[k]=y;
  return `<button class="ty-tag ${k}" style="top:${(y/FG.H*100).toFixed(2)}%" data-off="${o.s}" aria-label="${t('lkTakeOff')}: ${esc(o.it.name||catName(o.it.category))}"><img src="${o.it.img}" alt=""><i>✕</i></button>`}).join('');
 fig.innerHTML=tags;fig.prepend(r.cv);
 $('#tyTg').innerHTML=(r.can.open?`<button class="lk-pill" data-k="open">${t(r.open?'tyClose':'tyOpen')}</button>`:'')+(r.can.tuck?`<button class="lk-pill" data-k="tuck">${t(r.tucked?'tyUntuck':'tyTuck')}</button>`:'')}
function tryFilter(){const all=st.items.filter(i=>TRY.slot==='main'?TRY_MAIN.includes(trySlot(i)):trySlot(i)===TRY.slot),cols=COLORS.filter(c=>all.some(i=>(i.colors||[]).includes(c[0])));
 const md=modal(`<h2>${t('lkFilter')}</h2><label class="set-row"><span>${t('lkFavOnly')}</span><input type="checkbox" class="lk-sw" id="tfFav" ${TRY.fav?'checked':''}></label>
  ${cols.length?`<div class="fld" style="margin-top:14px"><span>${t('colors')}</span><div class="swatches" id="tfCol">${cols.map(c=>`<button class="swb ${TRY.colors.has(c[0])?'on':''}" data-c="${c[0]}" title="${esc(c[lang==='ar'?3:2])}" aria-label="${esc(c[lang==='ar'?3:2])}" style="background:${c[1]}"></button>`).join('')}</div></div>`:''}
  <div class="md-f"><button class="btn ghost" id="tfClr">${t('clear')}</button><span class="sp"></span><button class="btn" data-close>${t('done')}</button></div>`);
 $('#tfFav',md).onchange=e=>{TRY.fav=e.target.checked;tryRows()};
 if($('#tfCol',md))$('#tfCol',md).onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;const c=b.dataset.c;TRY.colors.has(c)?TRY.colors.delete(c):TRY.colors.add(c);b.classList.toggle('on');tryRows()};
 $('#tfClr',md).onclick=()=>{TRY.fav=false;TRY.colors.clear();closeModal();tryRows()}}
// put a saved outfit on the model
function tryLooks(){const l=st.boards.filter(b=>b.type==='outfit'&&!b.archived&&outfitItems(b).length).sort((a,b)=>b.updated-a.updated);
 const md=modal(`<h2>${t('tyWearLook')}</h2>${l.length?`<div class="pick-grid">${l.map(b=>`<button class="pick" data-id="${b.id}">${b.thumb?`<img src="${b.thumb}" alt="" style="object-fit:contain">`:'<span class="ph"></span>'}<span>${esc(b.name)}</span></button>`).join('')}</div>`:`<p class="muted">${t('emptyOutfits')}</p>`}<div class="md-f"><button class="btn ghost" data-close>${t('close')}</button></div>`,{wide:true});
 md.onclick=e=>{const p=e.target.closest('.pick');if(!p)return;const b=st.boards.find(x=>x.id===p.dataset.id);closeModal();TRY.on={};for(const it of outfitItems(b)){const s=trySlot(it);if(!TRY.on[s])TRY.on[s]=it.id}TRY.open=b.wear?.open??true;TRY.tuck=b.wear?.tuck??null;tryRows();tryDraw()}}
function tryMenu(){const md=modal(`<h2>${t('tryon')}</h2><div class="lk-list"><button data-m="own"><span>${t('tyOwn')}</span></button>${TRY.own?`<button data-m="def"><span>${t('tyDef')}</span></button>`:''}<button data-m="clear"><span>${t('lkClear')}</span></button></div><p class="muted sm" id="tyMsg" style="line-height:1.6">${t('tyOwnHelp')}</p>`);
 md.onclick=async e=>{const m=e.target.closest('[data-m]')?.dataset.m;if(!m)return;if(m==='clear'){closeModal();TRY.on={};tryMarks();tryDraw()}
  else if(m==='def'){closeModal();await DB.del('meta','tryModel');TRY.own='';TRY.base=null;tryDraw()}
  else{const[f]=await pickFiles({multiple:false});if(!f)return;$('#tyMsg',md).textContent=t('processing',{i:1,n:1});
   try{const c=await cutout(downscale(await fileToImg(f),1400));if(c.width/c.height>.62)throw new Error(t('tyBad'));TRY.own=c.toDataURL('image/webp',.9);TRY.base=null;await DB.put('meta',{id:'tryModel',data:TRY.own});closeModal();tryDraw()}
   catch(err){$('#tyMsg',md).textContent=err.message}}}}
const trySig=b=>b.elements.map(e=>[e.itemId||e.kind,e.x|0,e.y|0,e.w|0,e.r||0]).join('|');
async function trySave(){const w=tryWorn();if(!w.length)return;const btn=$('#tySave');btn.disabled=true;
 try{const[W,H,bg]=SIZES.outfit,b={id:uid(),type:'outfit',name:`${t('untitledOutfit')} ${st.boards.filter(x=>x.type==='outfit').length+1}`,W,H,bg,elements:[],thumb:'',manq:true,created:Date.now(),updated:Date.now()};
  for(const [,it] of w)b.elements.push({id:uid(),kind:'item',itemId:it.id,r:0,flip:false,...await mqPlace(b,it,it.img)});
  b.wear={open:TRY.open,tuck:TRY.tuck,sig:trySig(b)};await saveBoard(b);st.boards.push(b);toast(t('lkSavedAs',{n:b.name}))}
 catch(e){console.error(e);toast(e.message)}finally{btn.disabled=false}}
// outfits saved here keep the picture of the model, until their pieces are moved by hand in the editor
const _renderThumbTy=renderThumb;
renderThumb=async function(b){if(b.wear&&b.wear.sig===trySig(b)&&TRY.pid===curProf?.id)try{const on={};for(const it of outfitItems(b)){const s=trySlot(it);if(!on[s])on[s]=it.id}
  const {cv}=await tryCompose(on,b.wear),c=mkCanvas(640,640),x=c.getContext('2d');x.fillStyle='#ececee';x.fillRect(0,0,640,640);const h=624,w=h*FG.W/FG.H;x.drawImage(cv,(640-w)/2,8,w,h);return c.toDataURL('image/webp',.86)}catch(e){console.warn(e)}
 return _renderThumbTy(b)};

Object.assign(S.en,{ty_main:'Main pieces',ty_outer:'Jackets',ty_top:'Tops',ty_inner:'Shirts & Tees',ty_dress:'Dresses',ty_bottom:'Trousers',ty_shoes:'Shoes',ty_tie:'Ties',ty_belt:'Belts',ty_hat:'Hats',ty_scarf:'Scarves',ty_glasses:'Glasses',ty_watch:'Watches',ty_bag:'Bags',ty_jewelry:'Jewelry',ty_acc:'Accessories',ty_other:'Other',
 tyOpen:'Open jacket',tyClose:'Close jacket',tyTuck:'Tuck in',tyUntuck:'Untuck',tyWearLook:'Wear a saved outfit',tyOwn:'Use my own photo',tyDef:'Back to the default model',tyBad:'The whole body needs to be in the photo, standing straight.',
 tyOwnHelp:'Stand straight facing the camera, arms slightly away from your body, head to toe in the picture, on a plain wall. The photo stays in your account.'});
Object.assign(S.ar,{ty_main:'القطع الأساسية',ty_outer:'جواكت',ty_top:'توبات',ty_inner:'قمصان وتيشيرتات',ty_dress:'فساتين',ty_bottom:'بناطيل',ty_shoes:'جزم',ty_tie:'جرافتات',ty_belt:'أحزمة',ty_hat:'كابات',ty_scarf:'كوفيات',ty_glasses:'نظارات',ty_watch:'ساعات',ty_bag:'شنط',ty_jewelry:'مجوهرات',ty_acc:'إكسسوارات',ty_other:'أخرى',
 tyOpen:'افتح الجاكيت',tyClose:'اقفل الجاكيت',tyTuck:'دخّل القميص',tyUntuck:'طلّع القميص',tyWearLook:'لبّس أوتفيت محفوظ',tyOwn:'استخدم صورتي',tyDef:'ارجع للموديل الأساسي',tyBad:'لازم الجسم كله يكون باين في الصورة وانت واقف عدل.',
 tyOwnHelp:'اقف عدل قدام الكاميرا، دراعاتك بعيدة شوية عن جسمك، من الراس للرجل في الصورة، وقدام حيطة سادة. الصورة بتفضل في حسابك.'});
