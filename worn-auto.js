'use strict';
/* The other way a piece is worn. A new jacket or coat gets two pictures of itself on a body, open and closed; a new formal shirt
   gets one with the top button open and one closed with a tie; new gloves get one of the pair on two hands. Gemini makes them from the piece's own photo as soon as the piece
   is added; they are kept inside the piece (it.wp) and Try on switches between them. The photo of the piece itself is never touched. */

const WA_FROM=Date.UTC(2026,11,28); // pieces added before this were done by hand, so nothing already in the closet is ever sent
const WA_FORMAL=/formal|dress shirt|tuxedo|poplin|spread collar|فورمال|رسمي|كلاسيك/i,WA_CASUAL=/camp|short.?sleeve|zip|pocket|plaid|flannel|denim|polo|hawai|linen|كاجوال|نص كم/i;
const waFormal=it=>it.formal??(WA_CASUAL.test(it.name||'')?false:WA_FORMAL.test(it.name||'')?true:null);
const waKind=it=>{if(!it?.img)return '';const s=trySlot(it);return s==='coat'||s==='outer'?'jacket':tryGlove(it)?'gloves':it.category==='shirts'&&waFormal(it)?'shirt':''};
const WA_STATES={jacket:['c','o'],shirt:['n','t'],gloves:['g']};
const waMissing=it=>(WA_STATES[waKind(it)]||[]).filter(k=>!wpOf(it,k));

/* ---- the request ---- */
const WA_KEY={magenta:['#FF00FF',(r,g,b)=>(Math.min(r,b)-g)/Math.max(r,g,b,1)],green:['#00FF00',(r,g,b)=>(g-Math.max(r,b))/Math.max(r,g,b,1)],blue:['#0000FF',(r,g,b)=>(b-Math.max(r,g))/Math.max(r,g,b,1)]};
const waGloves=(it,w)=>`The picture shows a pair of my own gloves (${vzEn(it)}). Make ONE photorealistic studio photograph of this exact pair being WORN on the two relaxed hands of a man standing straight, seen from the front, arms hanging down beside the body.
- Two gloved hands only, side by side with a wide empty gap between them, fingers pointing DOWN, cuffs at the top. The hand on the left of the picture is his right hand; the one on the right is his left hand, an exact mirror image of it.
- The pose of hands that hang at rest, not flat and stiff like a product photo: each hand is turned about 60 degrees, so its thumb and index finger side is towards the camera and only part of the back of the hand shows. The thumb hangs in front, close to the index finger; the fingers are softly bent, together, and curl slightly inwards. Slim, true proportions.
- The same gloves: same material, colour, stitching, buttons, lining and cuff as in the picture, closely fitted, with natural creases at the knuckles and the thumb. Do not redesign or simplify anything. The cuff is close to the wrist, not flared, with a straight level top edge at the same height on both hands.
- Soft light from the front, sharp, both hands whole in the frame with a margin on every side. Landscape 4:3.
- Everything that is not glove is ${w}: the background, the gap between the hands and whatever is above the cuffs. No arms, no skin, no sleeves, no mannequin, no shadow on the background, no text.`;
function waPrompt(it,k,bg){const w=`flat pure ${bg} (${WA_KEY[bg][0]})`;if(k==='g')return waGloves(it,w);const state={
  c:'CLOSED: every front button fastened or the zip fully up, the way it is meant to be worn closed. A double-breasted front laps over and only the working buttons are fastened. The collar and lapels lie naturally and the neck opening is empty',
  o:'OPEN: completely unbuttoned or unzipped, both fronts hanging straight down and falling well apart, as on a street-style photo of a man wearing it open. The gap between the two fronts is wide: about a quarter of the body width at the chest and two fifths at the hem. The cloth of the fronts keeps its natural width, nothing is squeezed. Do NOT show the inside of the back, the lining or the label',
  n:'as a formal shirt without a tie: ONLY the top collar button is undone, every other button is fastened. Collar leaves lie naturally, cuffs are buttoned, sleeves long',
  t:'as a formal shirt with a tie: all buttons fastened and the collar closed, cuffs buttoned. It wears one plain flat tie of pure saturated green (#00B43C) without any pattern, in a small neat knot that sits UNDER the collar leaves, hanging straight down the middle to just below the waist'}[k];
 return `The picture is one real garment from my own wardrobe (${vzEn(it)}).
Make ONE photorealistic studio photograph of this exact garment being worn, front view, by an invisible person standing straight with the arms hanging down beside the body. It is worn ${state}.
Rules:
- The same garment: same colour, pattern and its scale, fabric, collar, buttons and their number, pockets, logos, seams and length. Do not redesign or simplify anything, do not add other clothes.
- Natural shoulders and folds, true proportions, the whole garment in the frame with a margin on every side, camera at chest height, soft even light, sharp.
- Everything that is not the front of the garment is ${w}: the background, the neck opening, the gap between arms and body${k==='o'?', the whole gap between the two fronts':''} and the sleeve openings. No body, no skin, no hanger, no floor, no shadow on the background, no text. One garment only.`}

/* ---- cutting it out: the backdrop is one pure colour that the garment does not have ---- */
async function waBackdrop(it,k){const im=await loadImg(it.img),c=mkCanvas(80,80),x=c.getContext('2d');x.drawImage(im,0,0,80,80);const d=x.getImageData(0,0,80,80).data,n=o=>{let c=0,a=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>200){a++;if(WA_KEY[o][1](d[i],d[i+1],d[i+2])>.28)c++}return c/Math.max(1,a)};
 return (k==='t'||waKind(it)==='shirt'?['magenta','blue']:['magenta','green','blue']).map(o=>[n(o),o]).sort((a,b)=>a[0]-b[0])[0][1]}
async function waCut(src,bg){const im=await loadImg(src),q=Math.min(1,1100/im.naturalHeight),w=Math.round(im.naturalWidth*q),h=Math.round(im.naturalHeight*q),c=mkCanvas(w,h),x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(im,0,0,w,h);
 const D=x.getImageData(0,0,w,h),d=D.data,f=WA_KEY[bg][1],A=new Float32Array(w*h);for(let i=0,p=0;i<d.length;i+=4,p++)A[p]=clampN((.5-f(d[i],d[i+1],d[i+2]))/.26,0,1);
 // only the garment itself: parts that do not touch it are leftovers
 const lab=new Int32Array(w*h),size=[0];let n=0;const S=[];for(let s=0;s<lab.length;s++)if(A[s]>.5&&!lab[s]){n++;size[n]=0;S.push(s);lab[s]=n;while(S.length){const p=S.pop(),X=p%w;size[n]++;for(const o of [X>0?p-1:-1,X<w-1?p+1:-1,p-w,p+w])if(o>=0&&o<lab.length&&A[o]>.5&&!lab[o]){lab[o]=n;S.push(o)}}}
 const big=Math.max(...size),keep=size.map(v=>v>big*.06);let area=0;
 // the edge is drawn in by one pixel and softened, and what the backdrop reflected on it goes
 const M=new Float32Array(w*h);for(let y=1;y<h-1;y++)for(let X=1;X<w-1;X++){const p=y*w+X;let m=A[p];for(const o of [p-1,p+1,p-w,p+w])m=Math.min(m,keep[lab[o]]&&lab[o]?A[o]:0);M[p]=lab[p]&&keep[lab[p]]?m:0}
 for(let y=1;y<h-1;y++)for(let X=1;X<w-1;X++){const p=y*w+X,i=p*4,a=(M[p]*2+M[p-1]+M[p+1]+M[p-w]+M[p+w])/6;d[i+3]=255*a;if(a>.5)area++;
  if(a>0&&a<1||f(d[i],d[i+1],d[i+2])>.12){const r=d[i],g=d[i+1],b=d[i+2];if(bg==='magenta'){const m=Math.min(r,b)-g;if(m>0){d[i]=r-m;d[i+2]=b-m}}else if(bg==='green')d[i+1]=Math.min(g,Math.max(r,b));else d[i+2]=Math.min(b,Math.max(r,g))}}
 for(let X=0;X<w;X++)d[X*4+3]=d[((h-1)*w+X)*4+3]=0;for(let y=0;y<h;y++)d[y*w*4+3]=d[(y*w+w-1)*4+3]=0;
 x.putImageData(D,0,0);return {c:trim(c),area:area/(w*h)}}
// a picture that does not show what was asked for is not kept
function waGood(c,area,k){if(area<.1||area>.85||c.width<150||c.height<220)return false;if(k==='g'){const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let y=0;y<c.height;y++)if(d[(y*c.width+(c.width>>1))*4+3]<60)n++;return n>c.height*.97&&c.width/c.height>.7}const x=c.getContext('2d'),w=c.width,h=c.height,row=x.getImageData(0,Math.round(h*(k==='o'?.6:.5)),w,1).data,gap=[...Array(7)].filter((_,i)=>row[((w>>1)+(i-3)*3)*4+3]<60).length;
 if(k==='o')return gap>=4;if(gap>2)return false;if(k==='t'){const d=x.getImageData(w*.4,h*.1,w*.2,h*.5).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i+1]-Math.max(d[i],d[i+2])>45)n++;return n/(d.length/4)>.12}return true}
async function waPicture(it,k,signal){const photo=await photoForGemini(it.img),bg=await waBackdrop(it,k);for(let n=0;n<2;n++){const raw=await vzCall([photo],waPrompt(it,k,bg),signal,k==='g'?'4:3':undefined),{c,area}=await waCut(raw,bg);if(waGood(c,area,k))return c.toDataURL('image/webp',.88)}
 throw new GemError(t('waBad'),'shape')}

/* ---- the queue: one piece after another in the background ---- */
const WA={q:[],busy:false,tried:new Set(),asked:false};
const waTag=it=>it.id+wornTag(it.img||'');
function waAdd(it,force){if(WA.q.some(x=>x.it.id===it.id)||WA.now===it.id)return;WA.q.push({it,force,pid:curProf?.id});waRun()}
async function waRun(){if(WA.busy)return;WA.busy=true;let ok=0;try{while(WA.q.length){const{it,force,pid}=WA.q.shift();if(pid!==curProf?.id||!itemById(it.id))continue;const todo=force?WA_STATES[waKind(it)]||[]:waMissing(it);if(!todo.length)continue;
   if(!gemKey.get()){if(WA.asked&&!force)continue;WA.asked=true;toast(t('waNeedKey'));if(!await askGeminiKey())continue}
   WA.now=it.id;WA.tried.add(waTag(it));const tag=wornTag(it.img);toast(t('waMaking',{n:it.name||catName(it.category)}));waDraw(it.id);
   try{for(const k of todo){const p=await waPicture(it,k);if(pid!==curProf?.id||!itemById(it.id)||wornTag(it.img)!==tag)break;it.wp={...(it.wp?.of===tag?it.wp:{}),of:tag,[k]:p};await DB.put('items',it);waDraw(it.id)}if(!waMissing(it).length)ok++}
   catch(e){console.warn('worn picture',it.name,e);toast(e.message);if(['key','billing','quota','net'].includes(e.code)){WA.q.length=0;break}}finally{WA.now=null;waDraw(it.id)}}}
 finally{WA.busy=false;WA.now=null}if(ok){toast(t('waDone',{n:ok}));if(st.view==='tryon'&&typeof tryDraw==='function')tryDraw()}}
// a piece just added or changed
let waTimer=0;const waNew=new Set();
async function waCheck(){const l=[...waNew].map(itemById).filter(it=>it&&!WA.tried.has(waTag(it)));waNew.clear();
 for(const it of l)if(it.category==='shirts'&&waFormal(it)===null&&!WA.tried.has('ask'+it.id)){WA.tried.add('ask'+it.id);it.formal=await waAsk(it);await _waPut.call(DB,'items',it)}
 const todo=l.filter(it=>waMissing(it).length);if(!todo.length)return;if(todo.length>4&&!await waAsk(null,todo.length)){todo.forEach(it=>WA.tried.add(waTag(it)));return}todo.forEach(it=>waAdd(it))}
function waAsk(it,n){return new Promise(res=>{const ov=document.createElement('div');ov.className='gk-ov';ov.innerHTML=`<div class="md" role="dialog" aria-modal="true"><h2>${it?t('waFormalQ'):t('waManyQ',{n})}</h2>${it?`<img src="${it.img}" alt="" style="display:block;max-height:190px;margin:0 auto 10px">`:''}<p class="muted sm" style="line-height:1.6">${it?t('waFormalSub'):t('waManySub',{c:(n*.1).toFixed(2)})}</p><div class="md-f"><button class="btn ghost" data-a="0">${t(it?'waCasual':'cancel')}</button><button class="btn" data-a="1">${t(it?'waFormalY':'waMake')}</button></div></div>`;
 document.body.append(ov);$('[data-a="1"]',ov).focus();ov.onclick=e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a){ov.remove();res(a==='1')}}})}
const _waPut=DB.put;DB.put=function(s,v){const r=_waPut.call(DB,s,v);if(s==='items'&&v.created>=WA_FROM&&!WA.tried.has(waTag(v)))r.then(()=>{waNew.add(v.id);clearTimeout(waTimer);waTimer=setTimeout(waCheck,1200)},()=>{});return r};

/* ---- in the piece's own page ---- */
const WA_ORDER=['c','f','o','n','t','a','g'];
const waStrip=it=>{const k=waKind(it),l=WA_ORDER.filter(s=>wpOf(it,s)),busy=WA.now===it.id||WA.q.some(x=>x.it.id===it.id);if(!l.length&&!k)return '';
 return `<div class="wa-h"><span class="muted sm">${t('waTitle')}</span>${k?`<button type="button" class="link" id="waGo" ${busy?'disabled':''}>${t(busy?'waBusy':l.length?'waAgain':'waMake')}</button>`:''}</div>${l.length?`<div class="wa-l">${l.map(s=>`<figure><img src="${wpOf(it,s)}" alt=""><figcaption>${t(s==='c'&&wpOf(it,'f')?'ty_c1':s==='f'?'ty_c3':'wa_'+s)}</figcaption></figure>`).join('')}</div>`:busy?'':`<p class="muted sm" style="margin:4px 0 0">${t('waNone')}</p>`}`};
const waDraw=id=>{const b=$('#waBox');if(b&&b.dataset.id===id){const it=itemById(id);b.innerHTML=it?waStrip(it):''}};
HOOKS.itemExtrasHTML.push(it=>`${it.category==='shirts'?`<label class="check" style="margin-top:10px"><input type="checkbox" id="waF" ${waFormal(it)||wpOf(it,'t')?'checked':''}> ${t('waFormalL')}</label>`:''}${it.category==='coats'?`<label class="wa-len" style="display:flex;align-items:center;gap:10px;margin-top:10px"><span style="flex:1">${t('waLen')}</span><input type="number" id="waLen" inputmode="decimal" min="60" max="160" step="0.5" value="${it.len||''}" placeholder="${t('waLenPh')}" class="wa-len-i" style="width:104px;border:0;border-radius:12px;padding:10px 12px;font:inherit;text-align:center;background:var(--fill,rgba(118,118,128,.12));color:inherit"></label>`:''}<div id="waBox" class="wa" data-id="${it.id}">${waStrip(it)}</div>`);
HOOKS.itemExtrasWire.push((md,it)=>{const f=$('#waF',md);if(f)f.onchange=async()=>{it.formal=f.checked;await DB.put('items',it);waDraw(it.id)};
 const ln=$('#waLen',md);if(ln)ln.onchange=async()=>{const v=parseFloat(ln.value);if(v>=60&&v<=160)it.len=v;else{delete it.len;ln.value=''}await DB.put('items',it)};
 $('#waBox',md).onclick=e=>{if(e.target.closest('#waGo')){waAdd(it,true);waDraw(it.id)}}});

Object.assign(S.en,{waTitle:'How it is worn',waLen:'Length of the coat (cm)',waLenPh:'e.g. 120',wa_c:'Closed',wa_o:'Open',wa_n:'Top button open',wa_t:'With a tie',wa_a:'Worn',wa_g:'On the hands',waMake:'Make the pictures (Gemini)',waAgain:'Make them again',waBusy:'Making…',waNone:'No worn pictures yet.',
 waFormalL:'Formal shirt (worn with a tie)',waFormalQ:'Is this a formal shirt?',waFormalSub:'A formal shirt gets two pictures: top button open, and closed with a tie.',waFormalY:'Formal',waCasual:'Casual',
 waManyQ:'Make pictures for {n} pieces?',waManySub:'Two pictures for each piece, about ${c} on your Gemini key.',waNeedKey:'New jackets, coats, formal shirts and gloves need a Gemini key for their worn picture',
 waMaking:'Making the worn pictures: {n}…',waDone:'Worn pictures ready: {n}',waBad:'Gemini did not draw the piece properly. Try again from the piece’s page.'});
Object.assign(S.ar,{waLen:'طول البالطو (سم)',waLenPh:'مثلًا 120',waTitle:'شكلها وهي ملبوسة',wa_c:'مقفول',wa_o:'مفتوح',wa_n:'أول زرار مفتوح',wa_t:'مقفول بكرافتة',wa_a:'ملبوسة',wa_g:'على الإيد',waMake:'اعمل الصور (جيميناي)',waAgain:'اعملهم تاني',waBusy:'بيتعملوا…',waNone:'لسه مفيش صور ملبوسة.',
 waFormalL:'قميص فورمال (بيتلبس عليه كرافتة)',waFormalQ:'القميص ده فورمال؟',waFormalSub:'الفورمال بيتعمله صورتين: أول زرار مفتوح، ومقفول بكرافتة.',waFormalY:'فورمال',waCasual:'كاجوال',
 waManyQ:'أعمل صور لـ {n} قطع؟',waManySub:'صورتين لكل قطعة، حوالي {c}$ من مفتاح جيميناي بتاعك.',waNeedKey:'الجواكت والكوتات والقمصان الفورمال والجلوفز الجديدة محتاجة مفتاح جيميناي عشان صورتها وهي ملبوسة',
 waMaking:'بيعمل صور اللبس: {n}…',waDone:'صور اللبس جاهزة: {n}',waBad:'جيميناي مارسمش القطعة مظبوط. جرّب تاني من صفحة القطعة.'});
document.head.insertAdjacentHTML('beforeend',`<style>
.wa{margin-top:12px}.wa-h{display:flex;justify-content:space-between;align-items:center;gap:10px}.wa-h .link{min-height:32px}.wa-l{display:flex;gap:10px;overflow-x:auto;padding:6px 0;scrollbar-width:none}
.wa-l figure{margin:0;flex:none;text-align:center}.wa-l img{height:112px;width:84px;object-fit:contain;background:#fff;border-radius:12px;padding:6px;display:block}.wa-l figcaption{font-size:12px;color:var(--muted);margin-top:4px}
.ty-seg{display:inline-flex;gap:6px}@media(max-width:600px){.ty-seg{gap:4px}.ty-tg .ty-seg .lk-pill{font-size:12px;padding:0 9px}}</style>`);
