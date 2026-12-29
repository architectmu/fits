'use strict';
/* Visualize: the pieces chosen in Try on, photographed for real. The original photo of every piece goes to Gemini together with
   the mannequin and written instructions: what goes over what, open or closed, tucked or not, which wrist. The picture that comes
   back is kept with the outfit (media record; board.viz points at it) and is shown beside its pieces.
   Two ways to get it: with the Gemini key (one tap), or by hand in the Gemini app with a ready board and text. */

const VZ_MODEL='gemini-nano-banana-3',VZ_BACKUP='gemini-3.1-flash-image',VZ_URL='https://generativelanguage.googleapis.com/v1beta/';
ICON.lkViz='<path d="M11 4l1.9 5.1L18 11l-5.1 1.9L11 18l-1.9-5.1L4 11l5.1-1.9z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>';
// from the skin outwards
const VZ_ORDER=['inner','dress','bottom','belt','tie','top','outer','coat','scarf','shoes','hat','glasses','watch','jewelry','bag','acc','other'];
const vzKey=l=>l.map(i=>i.id).sort().join();
const vzWorn=()=>VZ_ORDER.map(s=>[s,itemById(TRY.on[s])]).filter(x=>x[1]).slice(0,13);
const vizSrc=b=>b?.viz&&b.viz.of===vzKey(outfitItems(b))?st.media[b.viz.m]?.src||'':'';

/* ---- the choices ---- */
function vzOpts(){const on=TRY.on,has=s=>!!itemById(on[s]),o=Object.assign({coat:TRY.coatOpen,open:TRY.open,tuck:!!TRY.tucked,knit:!!TRY.knitted,watch:'left',bag:'hand',who:'mq'},TRY.vizO);
 const list=[];if(has('coat'))list.push(['coat']);if(has('outer'))list.push(['open',has('coat')&&!o.coat?'vzUnder':'']);
 if(has('bottom')&&has('inner'))list.push(['tuck']);if(has('bottom')&&has('top'))list.push(['knit']);
 if(has('watch'))list.push(['watch','',[['left','vzLeft'],['right','vzRight']]]);if(has('bag'))list.push(['bag','',[['hand','vzHand'],['shoulder','vzShoulder']]]);
 if(TRY.own)list.push(['who','',[['mq','vzMq'],['me','vzMe']]]);
 // a closed coat leaves no room for an open jacket under it; a tucked knit takes the shirt in with it
 const eff={...o};if(has('coat')&&!o.coat)eff.open=false;if(has('top')&&has('bottom')&&o.knit)eff.tuck=true;return{o,eff,list}}

/* ---- the request ---- */
const vzEn=it=>{const col=(it.colors||[]).map(c=>COLORS.find(x=>x[0]===c)?.[2]).filter(Boolean),cat=CATS.find(c=>c[0]===it.category)?.[1]||'';return [cat,it.name&&`"${it.name}"`,col.length&&`colours: ${col.join(', ')}`,it.materials?.length&&`material: ${it.materials.join(', ')}`].filter(Boolean).join('; ')};
function vzLine(s,e){const has=k=>!!itemById(TRY.on[k]),mir=h=>h==='left'?'right':'left';
 return {inner:'worn directly on the body, the first layer'+(has('bottom')?e.tuck?'. TUCKED IN: the whole hem is inside the trousers and the waistband is visible':'. NOT tucked: the hem hangs outside, over the trousers':'')+(!has('tie')&&wpOf(itemById(TRY.on.inner),'n')?TRY.shut?'. The collar is buttoned all the way to the top':'. The top button is undone and the collar sits slightly open':''),
  dress:'worn as the full-length piece',bottom:'worn on the legs at the natural waist, hem falling naturally on the shoes',
  belt:'threaded through the belt loops and buckled at the waist',tie:'properly knotted at the closed shirt collar, hanging straight down the front, under every knit, jacket and coat',
  top:(has('inner')?'worn over the shirt, only the shirt collar and cuffs show':'worn on the upper body')+(has('bottom')?e.knit?'. The front hem is TUCKED INTO the trousers so the waistband and belt are visible':'. The hem falls outside, over the waistband':''),
  outer:'worn over all the pieces above'+(e.open?'. OPEN: unbuttoned, the front hangs open and the layers under it are visible':'. CLOSED: buttoned or zipped up'),
  coat:'the outermost layer, worn over '+(has('outer')?'the jacket':'everything')+(e.coat?'. OPEN: unbuttoned, the front hangs open so every layer under it is visible':'. '+(wpOf(itemById(TRY.on.coat),'f')&&!TRY.full?'CLOSED with ONLY the middle button fastened: the top button is undone and the big lapels roll low, down to that middle button, in a deep V':'CLOSED: fully buttoned, only collars and the tie may show at the neck')),
  scarf:'around the neck, over the shirt and jacket, inside the coat collar',shoes:'the pair, one on each foot, standing flat on the floor, pointing at the camera',hat:'on the head',glasses:'on the face at eye level',
  watch:`on the mannequin's own ${e.watch.toUpperCase()} wrist, which is on the ${mir(e.watch)} side of the picture; the dial is visible just below the cuff`,
  jewelry:'worn where it belongs (ring on a finger, chain on the neck, bracelet on the wrist without the watch)',
  bag:e.bag==='shoulder'?'on the shoulder by its strap':`held by its handles in the mannequin's ${mir(e.watch)} hand, the arm hanging naturally`}[s]||'worn or carried where it naturally belongs'}
// how far down a coat reaches, in words and as a share of the height: it.len is its length in cm, on a figure of 189 cm
function vzLen(i){if(!i.len)return '';const p=Math.round(78+(i.len-122.5)*.53);return `. LENGTH, this matters: ${i.len} cm long on a figure of 189 cm. The hem ends at about ${p}% of the total height measured down from the top of the head, ${p>=75?'at MID-CALF, clearly BELOW the knees, so only the lower shins and the shoes show under it; a hem at the knee or above is wrong':p>=70?'just below the knees':'at the knees or a little above'}`}
// it.fit: what the pictures alone do not make clear about a piece (how wide the lapels are, how it falls)
const vzFit=(s,i)=>(s==='coat'?vzLen(i):'')+(i.fit?`. DETAILS to get right: ${i.fit}`:'');
// the try-on figure goes along as a sketch: it shows how long and how wide every piece is on this body
async function vzSketch(e){if(e.who==='me'||TRY.own)return '';try{const r=await tryCompose(TRY.on,{open:e.open,coat:e.coat,full:TRY.full,tuck:e.tuck,knit:e.knit,shut:TRY.shut}),c=mkCanvas(r.cv.width,r.cv.height),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(r.cv,0,0);return c.toDataURL('image/jpeg',.92)}catch(err){console.warn(err);return ''}}
function vzPrompt(worn,e,board,sketch){const me=e.who==='me',last=worn.length+2;
 return `${board?'The attached board shows numbered pictures. Picture':'You get several pictures. Picture'} 1 is ${me?'the person to dress; keep the face, hair and body exactly as they are':'a white shop mannequin with a smooth egg-shaped head'}. ${sketch?`Pictures 2 to ${last-1} are each`:'Every other picture is'} one real garment or accessory from my own wardrobe.${sketch?` Picture ${last} is only a rough fitting sketch: use it for the PROPORTIONS (where every hem, sleeve and lapel ends on the body), never for its flat, pasted look.`:''}
Create ONE photorealistic full-length fashion photograph of ${me?'this person':'this same mannequin'} wearing ALL of these pieces together, as a stylist would really dress ${me?'them':'it'}. Layers, from the body outwards:
${worn.map(([s,i],k)=>`- Picture ${k+2} (${vzEn(i)}): ${vzLine(s,e)}${vzFit(s,i)}.`).join('\n')}
Rules:
- Every piece must be the exact piece in its picture: same colour, pattern and its scale, fabric, collar, buttons, pockets, seams, logos and length. Do not redesign, recolour, shorten or simplify anything; collars and lapels keep their full width.
- Wear only these pieces. Do not add any garment, accessory, logo or text.
- Real cloth: natural drape, folds and weight, correct fit at the shoulders, sleeves ending at the wrist, contact shadows between the layers. No cut-out or pasted look.
- Follow the open / closed / tucked instructions literally.
- Standing straight, facing the camera, arms relaxed, the whole figure from the top of the head to the shoes in the frame with some space around it.
- Plain light warm-grey seamless studio, soft even daylight, sharp focus, eye-level camera, 85mm look, vertical 3:4.${board?'\n- The answer is only the photograph: no board, no numbers, no collage.':''}`}
async function vzFigure(e){if(e.who!=='me')return photoForGemini('mannequin.webp');return photoForGemini(TRY.own)}

const vzPic=j=>{const out=[],add=p=>{const d=p?.data||p?.image?.data||p?.inlineData?.data||p?.inline_data?.data,m=p?.mime_type||p?.mimeType||p?.inlineData?.mimeType||p?.inline_data?.mime_type||'image/png';if(typeof d==='string'&&d.length>1000)out.push(`data:${m};base64,${d}`)};
 add(j.output_image);if(!out.length){(j.steps||[]).filter(s=>s.type==='model_output').forEach(s=>(s.content||[]).filter(c=>c.type==='image').forEach(add));(j.outputs||[]).filter(c=>c.type==='image').forEach(add)}return out.pop()||''};
async function vzCall(pics,text,signal,ratio='3:4'){const post=async(path,body)=>{let r;try{r=await fetch(VZ_URL+path,{method:'POST',signal,headers:{'Content-Type':'application/json','x-goog-api-key':gemKey.get()},body:JSON.stringify(body)})}
   catch(e){if(e.name==='AbortError')throw e;throw new GemError(t('gkNet'),'net')}const j=await r.json().catch(()=>({}));if(!r.ok)throw gemFail(r,j);return j};
 const b64=pics.map(p=>/^data:([^;]+);base64,(.*)$/.exec(p));
 try{const j=await post('interactions',{model:VZ_MODEL,store:false,input:[...b64.map(m=>({type:'image',mime_type:m[1],data:m[2]})),{type:'text',text}],response_format:{type:'image',mime_type:'image/jpeg',aspect_ratio:ratio,image_size:'2K'}}),p=vzPic(j);
  if(p)return p;throw new GemError(t('gkNoImg',{why:j.status||'?'}),'empty')}
 catch(e){if(e.code!=='api')throw e;console.warn('visualize: second try',e.message);
  const j=await post(`models/${VZ_BACKUP}:generateContent`,{contents:[{parts:[...pics.map(dataPart),{text}]}],generationConfig:{responseModalities:['IMAGE'],imageConfig:{aspectRatio:ratio,imageSize:'2K'}}}),c=j.candidates?.[0],im=(c?.content?.parts||[]).find(p=>p.inlineData||p.inline_data),p=im&&vzPic({output_image:im});
  if(p)return p;throw new GemError(t('gkNoImg',{why:c?.finishReason||j.promptFeedback?.blockReason||'?'}),'empty')}}

/* ---- the window ---- */
const vzThumbs=w=>`<div class="vz-strip">${w.map(([,i])=>`<img src="${i.img}" alt="${esc(i.name||catName(i.category))}" title="${esc(i.name||catName(i.category))}">`).join('')}</div>`;
function openVisualize(force){const w=vzWorn();if(!w.length)return toast(t('vzNone'));if(!force&&TRY.viz?.key===vzKey(w.map(x=>x[1])))return vzResult();
 const {o,eff,list}=vzOpts();
 const row=([k,note,ch])=>{const lb=t('vz_'+k),sub=note?`<small>${t(note)}</small>`:'';if(ch)return `<div class="vz-row"><span>${lb}</span><div class="seg" role="group" aria-label="${lb}">${ch.map(([v,l])=>`<button data-k="${k}" data-v="${v}" class="${o[k]===v?'on':''}" aria-pressed="${o[k]===v}">${t(l)}</button>`).join('')}</div></div>`;
  const dis=!!note||(k==='tuck'&&eff.tuck&&!o.tuck);return `<label class="vz-row ${dis?'dis':''}"><span>${lb}${sub}</span><em>${t(eff[k]?(k==='tuck'||k==='knit'?'vzIn':'vzOpen'):(k==='tuck'||k==='knit'?'vzOut':'vzShut'))}</em><input type="checkbox" class="lk-sw" data-k="${k}" ${eff[k]?'checked':''} ${dis?'disabled':''}></label>`};
 const md=modal(`<h2>Visualize</h2><p class="muted sm vz-p">${t('vzIntro')}</p>${vzThumbs(w)}${list.length?`<div class="vz-opts">${list.map(row).join('')}</div>`:''}
  <button class="btn vz-go" id="vzGo">${ic('lkViz',19)} ${t('vzGo')}</button><p class="muted sm vz-p" id="vzNote">${gemKey.get()?`<button class="link" id="vzKeyB">${t('vzKey')}</button> · `:t('vzNeed')+' '}<button class="link" id="vzHand">${t('vzFree')}</button></p>
  <div class="md-f"><button class="btn ghost" data-close>${t('close')}</button></div>`);
 const set=(k,v)=>{TRY.vizO={...o,...TRY.vizO,[k]:v};openVisualize(true)};
 md.onchange=e=>{const k=e.target.dataset.k;if(k)set(k,e.target.checked)};
 md.onclick=e=>{const b=e.target.closest('[data-v]');if(b)set(b.dataset.k,b.dataset.v)};
 $('#vzGo',md).onclick=vzRun;$('#vzHand',md).onclick=vzByHand;if($('#vzKeyB',md))$('#vzKeyB',md).onclick=askGeminiKey}
async function vzRun(){const w=vzWorn(),{eff}=vzOpts(),key=vzKey(w.map(x=>x[1]));if(!gemKey.get()&&!await askGeminiKey())return;
 const ac=new AbortController(),t0=Date.now(),cv=$('#tyFig .ty-cv'),md=modal(`<div class="vz-wait"><div class="vz-ph">${cv?`<img src="${cv.toDataURL('image/webp',.8)}" alt="">`:''}</div><h2>${t('vzMaking')}</h2><p class="muted sm" id="vzT" role="status">${t('vzWait')}</p></div><div class="md-f"><button class="btn ghost" id="vzStop">${t('cancel')}</button></div>`),root=$('#modal-root');root.dataset.busy=1;
 $('#vzStop',md).onclick=()=>ac.abort();const tick=setInterval(()=>{const p=$('#vzT',md);if(p)p.textContent=`${t('vzWait')} ${Math.round((Date.now()-t0)/1000)}s`},1000);
 try{const pics=[await vzFigure(eff)];for(const [,i] of w)pics.push(await photoForGemini(i.img));const sk=await vzSketch(eff);if(sk)pics.push(sk);
  const text=vzPrompt(w,eff,false,!!sk);let raw;try{raw=await vzCall(pics,text,ac.signal)}catch(e){if(e.code!=='key')throw e;toast(e.message);if(!await askGeminiKey())throw e;raw=await vzCall(pics,text,ac.signal)}
  await vzTake(raw,key);closeModal();vzResult()}
 catch(e){closeModal();openVisualize(true);if(e.name!=='AbortError'){console.warn(e);vzSay(e.message||String(e))}}
 finally{clearInterval(tick)}}
// errors stay on the page: a toast is gone before it is read
function vzSay(m){const p=$('#vzNote');if(p)p.insertAdjacentHTML('beforebegin',`<p class="vz-err" role="alert">${esc(m)}</p>`)}
async function vzTake(raw,key){TRY.viz={key,src:downscale(await loadImg(raw),1600).toDataURL('image/webp',.9),mid:''};imgCache.delete(raw)}
function vzResult(){const w=vzWorn();
 const md=modal(`<div class="os vz-two"><figure class="vz-fig"><img src="${TRY.viz.src}" alt="${esc(t('vzPic'))}"></figure><ol class="vz-list">${w.map(([,i],k)=>`<li><i dir="ltr">${String(k+1).padStart(2,'0')}.</i><img src="${i.img}" alt=""><span><b dir="auto">${esc(i.name||catName(i.category))}</b><small dir="auto">${esc(i.brand||catName(i.category))}</small></span></li>`).join('')}</ol></div>
  <div class="md-f os-act"><button class="btn ghost" id="vzOpt">${t('vzChange')}</button><span class="sp"></span><button class="btn ghost" data-close>${t('close')}</button><button class="btn" id="vzSave">${t('vzSave')}</button></div>`,{wide:true});
 $('#vzOpt',md).onclick=()=>openVisualize(true);$('#vzSave',md).onclick=()=>{closeModal();trySave()}}

/* ---- by hand, in the Gemini app: one board with every piece numbered, the text to paste, and the picture back in ---- */
async function vzBoard(w,e,sk){const all=[await loadImg(await vzFigure(e))];for(const [,i] of w)all.push(await loadImg(i.img));if(sk)all.push(await loadImg(sk));const n=all.length,cols=n<=4?2:n<=9?3:4,rows=Math.ceil(n/cols),W=2000,cw=W/cols,ch=cw*1.2,c=mkCanvas(W,ch*rows),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
 all.forEach((im,k)=>{const a=(k%cols)*cw,b=(k/cols|0)*ch,iw=im.naturalWidth,ih=im.naturalHeight,s=Math.min(cw*.86/iw,ch*.84/ih);x.drawImage(im,a+(cw-iw*s)/2,b+ch*.11+(ch*.86-ih*s)/2,iw*s,ih*s);x.strokeStyle='#ccc';x.strokeRect(a,b,cw,ch);x.fillStyle='#111';x.font=`700 ${ch*.075}px Arial`;x.fillText(k+1,a+18,b+ch*.09)});return c}
async function vzByHand(){const w=vzWorn(),{eff}=vzOpts(),sk=await vzSketch(eff),text=vzPrompt(w,eff,true,!!sk),blob=await new Promise(async r=>(await vzBoard(w,eff,sk)).toBlob(r,'image/jpeg',.92)),url=URL.createObjectURL(blob),file=new File([blob],'fits-outfit.jpg',{type:'image/jpeg'}),share=isPhone()&&navigator.canShare?.({files:[file]});
 const md=modal(`<h2>${t('vzFreeT')}</h2><ol class="vz-steps"><li><span>${t('vzS1')}</span><button class="btn ghost sm" id="vh1">${t('vzS1b')}</button></li><li><span>${t('vzS2')}</span><button class="btn ghost sm" id="vh2">${t('vzS2b')}</button></li><li><span>${t('vzS3')}</span><a class="btn ghost sm" href="https://gemini.google.com/app" target="_blank" rel="noopener">${t('vzS3b')}</a></li><li><span>${t('vzS4')}</span><button class="btn sm" id="vh4">${t('vzS4b')}</button></li></ol>
  <div class="md-f"><button class="btn ghost" id="vhBack">${t('back')}</button></div>`);$('#modal-root').onclose=()=>URL.revokeObjectURL(url);
 const ok=b=>{b.classList.add('done')};
 $('#vh1',md).onclick=async e=>{const b=e.currentTarget;if(share){try{await navigator.share({files:[file]});ok(b)}catch(err){}}else{const a=document.createElement('a');a.href=url;a.download=file.name;a.click();ok(b)}};
 $('#vh2',md).onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(text);toast(t('vzCopied'));ok(b)}catch(err){toast(err.message)}};
 $('#vh4',md).onclick=async()=>{const[f]=await pickFiles({multiple:false});if(!f)return;try{const src=downscale(await fileToImg(f),1600).toDataURL('image/webp',.9);TRY.viz={key:vzKey(w.map(x=>x[1])),src,mid:''};closeModal();vzResult()}catch(err){toast(err.message||t('gkNet'))}};
 $('#vhBack',md).onclick=()=>openVisualize(true)}

/* ---- with the outfit ---- */
// called while an outfit is being stored: keeps the new picture, drops one that shows other pieces
async function vzAttach(b,items){const k=vzKey(items),v=TRY.viz,worn=vzKey(tryWorn().map(x=>x[1]));if(v&&v.key===worn){if(!v.mid){v.mid=uid();const m={id:v.mid,src:v.src};st.media[m.id]=m;await DB.put('media',m)}
  b.viz={m:v.mid,of:k};b.photos=[...new Set([...(b.photos||[]),v.mid])]}
 else if(b.viz&&b.viz.of!==k)delete b.viz;if(TRY.vizO)b.wear.viz=TRY.vizO}
// the card: the photograph, with its pieces in a column beside it
const _renderThumbVz=renderThumb;
renderThumb=async function(b){const u=await _renderThumbVz(b),src=vizSrc(b);if(!src)return u;
 try{const im=await loadImg(src),b0=await loadImg(u),W=b0.naturalWidth,H=b0.naturalHeight,c=mkCanvas(W,H),x=c.getContext('2d'),pw=W*.66,s=Math.max(pw/im.naturalWidth,H/im.naturalHeight),l=osSort(outfitItems(b)),cols=l.length>5?2:1,rows=Math.ceil(l.length/cols),cw=(W-pw)/cols,ch=H*.94/Math.max(rows,4),y0=(H-ch*rows)/2;
  x.fillStyle=OS_PAPER;x.fillRect(0,0,W,H);x.save();x.beginPath();x.rect(0,0,pw,H);x.clip();x.drawImage(im,(pw-im.naturalWidth*s)/2,(H-im.naturalHeight*s)/2,im.naturalWidth*s,im.naturalHeight*s);x.restore();
  for(const [k,it] of l.entries()){const p=await loadImg(it.img),q=Math.min(cw*.8/p.naturalWidth,ch*.84/p.naturalHeight),a=pw+(k%cols)*cw,d=y0+(k/cols|0)*ch;x.drawImage(p,a+(cw-p.naturalWidth*q)/2,d+(ch-p.naturalHeight*q)/2,p.naturalWidth*q,p.naturalHeight*q)}
  return c.toDataURL('image/webp',.9)}catch(e){console.warn(e);return u}};

Object.assign(S.en,{vzIntro:'Choose how it is worn, then get a real photograph of the outfit made from the original photos of your pieces.',vzNone:'Choose some pieces first',vzGo:'Generate',vzKey:'Gemini key',vzNeed:'Needs a Gemini key with billing on (paid per picture).',vzFree:'Make it in the Gemini app instead',
 vz_coat:'Coat',vz_open:'Jacket',vz_tuck:'Shirt in the trousers',vz_knit:'Knit in the trousers',vz_watch:'Watch on',vz_bag:'Bag',vz_who:'Worn by',vzOpen:'Open',vzShut:'Closed',vzIn:'Tucked in',vzOut:'Out',vzLeft:'Left hand',vzRight:'Right hand',vzHand:'In hand',vzShoulder:'On shoulder',vzMq:'Mannequin',vzMe:'My photo',
 vzUnder:'Closed, because the coat over it is closed',vzMaking:'Photographing your outfit',vzWait:'It usually takes under a minute.',vzChange:'Change & redo',vzSave:'Save to outfits',vzPic:'The outfit, photographed',
 vzFreeT:'In the Gemini app',vzS1:'Get the picture of your pieces',vzS1b:'Get it',vzS2:'Copy the request',vzS2b:'Copy',vzS3:'Add both in Gemini and send',vzS3b:'Open Gemini',vzS4:'Download the picture in Gemini, then add it here',vzS4b:'Add picture',vzCopied:'Copied',
 tyPick:'Choose your pieces',tyPickSub:'Tap a piece to put it on; tap it again to take it off. The arrows beside the mannequin change it too.',tyNoFig:'The mannequin did not load. Check the connection.',tyRetry:'Try again',tyNone:'None',tyPrev:'Previous',tyNextL:'Next'});
Object.assign(S.ar,{vzIntro:'اختار الأوتفيت يتلبس إزاي، وهتطلعلك صورة حقيقية ليه من صور القطع الأصلية.',vzNone:'اختار القطع الأول',vzGo:'ولّد الصورة',vzKey:'مفتاح Gemini',vzNeed:'محتاج مفتاح Gemini والدفع متفعّل عليه (الحساب بالصورة).',vzFree:'أو اعملها من تطبيق Gemini',
 vz_coat:'البالطو',vz_open:'الجاكيت',vz_tuck:'القميص في البنطلون',vz_knit:'السويتر في البنطلون',vz_watch:'الساعة',vz_bag:'الشنطة',vz_who:'على مين',vzOpen:'مفتوح',vzShut:'مقفول',vzIn:'جوه',vzOut:'بره',vzLeft:'الإيد الشمال',vzRight:'الإيد اليمين',vzHand:'في الإيد',vzShoulder:'على الكتف',vzMq:'المانيكان',vzMe:'صورتي',
 vzUnder:'مقفول عشان البالطو اللي فوقه مقفول',vzMaking:'بنصوّر الأوتفيت',vzWait:'غالبًا أقل من دقيقة.',vzChange:'غيّر وعيد',vzSave:'احفظ في الأوتفيتات',vzPic:'صورة الأوتفيت',
 vzFreeT:'من تطبيق Gemini',vzS1:'خد صورة القطع',vzS1b:'هاتها',vzS2:'انسخ الطلب',vzS2b:'انسخ',vzS3:'حط الاتنين في Gemini وابعت',vzS3b:'افتح Gemini',vzS4:'نزّل الصورة من Gemini، وبعدين ضيفها من هنا',vzS4b:'ضيف الصورة',vzCopied:'اتنسخ',
 tyPick:'اختار القطع',tyPickSub:'دوس على القطعة تتلبس، ودوس عليها تاني تتقلع. والأسهم جنب المانيكان بتقلّب برضه.',tyNoFig:'المانيكان ما اتحمّلش. شوف النت.',tyRetry:'جرّب تاني',tyNone:'من غير',tyPrev:'اللي قبله',tyNextL:'اللي بعده'});

document.head.insertAdjacentHTML('beforeend',`<style>
.vz-p{line-height:1.6;margin:6px 0 0}.vz-p .link{padding-inline:0;font-size:inherit;min-height:32px;text-decoration:underline;text-underline-offset:3px}
.vz-strip{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;margin:16px 0}.vz-strip img{flex:none;width:58px;height:74px;object-fit:contain}
.vz-opts{border-radius:18px;background:var(--surface);padding:0 16px;margin-bottom:16px}.vz-row{display:flex;align-items:center;gap:12px;min-height:58px;font-size:15.5px}.vz-row+.vz-row{border-top:1px solid var(--line)}.vz-row>span{flex:1;min-width:0}.vz-row small{display:block;font-size:12px;color:var(--muted);line-height:1.5}.vz-row em{font-style:normal;font-size:13.5px;color:var(--muted)}.vz-row.dis .lk-sw{opacity:.45}.vz-row .seg button{font-size:13px;min-height:36px}
.vz-go{width:100%;min-height:52px;border-radius:999px;font-size:16px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:8px}
.vz-err{margin:12px 0 0;padding:12px 14px;border-radius:14px;background:var(--surface);color:var(--danger);font-size:14px;line-height:1.6}
.vz-wait{text-align:center;padding-top:6px}.vz-ph{height:min(48vh,420px);border-radius:20px;overflow:hidden;background:var(--studio);display:grid;place-items:center;margin-bottom:18px}.vz-ph img{height:min(44vh,390px);animation:vzP 2.4s ease-in-out infinite}@keyframes vzP{50%{opacity:.45;filter:blur(5px)}}
.vz-two{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:clamp(18px,3vw,40px);align-items:start}.vz-fig{margin:0;border-radius:14px;overflow:hidden}.vz-fig img{display:block;width:100%;height:auto}
.vz-list{list-style:none;margin:0;padding:0}.vz-list li{display:flex;align-items:center;gap:14px;padding:10px 0;border-bottom:1px solid rgba(31,29,26,.28)}.vz-list li:last-child{border:0}.vz-list i{font:italic 400 14px/1 'Playfair Display',Georgia,serif;width:24px}.vz-list img{width:52px;height:62px;object-fit:contain}.vz-list span{min-width:0;flex:1}.vz-list b{display:block;font-size:14px;line-height:1.4}.vz-list small{font-size:12.5px;color:#6b665e}
[dir=rtl] .vz-list b,[dir=rtl] .vz-list small{text-align:right}
.vz-page{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:clamp(14px,2.4vw,32px);align-items:start}.vz-page .vz-fig{position:sticky;top:0}.vz-page .os-p{max-height:210px}
.vz-steps{list-style:none;counter-reset:s;margin:14px 0 0;padding:0}.vz-steps li{counter-increment:s;display:flex;align-items:center;gap:12px;min-height:60px;border-top:1px solid var(--line);font-size:15px}.vz-steps li::before{content:counter(s);color:var(--muted);width:16px}.vz-steps span{flex:1}.vz-steps .btn{min-height:40px}.vz-steps .done{opacity:.55}
@media(max-width:760px){.vz-two,.vz-page{grid-template-columns:minmax(0,1fr)}.vz-page .vz-fig{position:static}}
/* try on: the two actions, the arrows, and the piece panel on a wide screen */
.ty-act{display:flex;gap:10px;padding:2px 16px 0;width:100%;max-width:520px;margin-inline:auto}.ty-viz{flex:1;min-height:50px;border:0;border-radius:999px;background:var(--ink);color:var(--bg);font-size:16px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:8px}.ty-viz:disabled{opacity:.4}
.ty-act .ty-save{position:static;min-height:50px;background:var(--glass);color:var(--ink);border:1px solid var(--shine)}
.ty-ar{position:absolute;top:50%;width:34px;height:34px;margin-top:-17px;border-radius:50%;background:var(--bg);color:var(--ink);display:grid;place-items:center;box-shadow:0 2px 10px rgba(0,0,0,.16)}.ty-side.l .ty-ar{left:90px}.ty-side.r .ty-ar{right:90px}
.ty-side button{overflow:visible;opacity:1}.ty-pk{display:none}.ty-side em{font-style:normal;font-size:14px;color:var(--muted)}@media(max-width:899px){.ty-side em{display:none}}.ty-hint{bottom:158px}
.ty-fail{pointer-events:auto;position:absolute;inset:30% -40% auto;text-align:center;font-size:15px;line-height:1.6}.ty-fail .btn{margin-top:12px}
@media(min-width:900px){.ty-side.l .ty-ar{left:-14px}.ty-side.r .ty-ar{right:-14px}.ty-side.l button{left:20px}.ty-side.r button{right:20px}}
@media(min-width:1000px){
 .ty{display:grid;grid-template-columns:minmax(0,1fr) 430px;grid-template-rows:minmax(0,1fr)}.ty-stage{grid-area:1/1}.ty-side{width:min(100%,860px)}.ty-side button{width:min(190px,23cqw)}
 .ty-head{inset-inline-end:446px}.ty-tg{top:16px;inset-inline-end:516px;flex-direction:row}.ty-hint{display:none}
 .ty-dock{grid-area:1/2;background:var(--bg);padding:22px 0 0;gap:14px;min-height:0;overflow:hidden}.ty-pk{display:block;padding:0 22px}.ty-pk h2{margin:0;font-size:22px;letter-spacing:-.02em}.ty-pk p{margin:6px 0 0;font-size:13.5px;line-height:1.6;color:var(--muted)}
 .ty-chips{order:1;flex-wrap:wrap;width:auto;margin:0;padding-inline:22px;gap:6px;flex:none}.ty-chips button{opacity:1;background:var(--surface);min-height:36px;padding:0 13px;font-size:13px;border:0}.ty-chips .has::after{content:'';display:inline-block;width:6px;height:6px;border-radius:50%;background:currentColor;margin-inline-start:7px;vertical-align:middle}.ty-chips .on{background:var(--ink);color:var(--bg)}
 #tyRows{order:2;flex:1;min-height:0;overflow-y:auto}.ty-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px 10px;padding:4px 22px 18px}.ty-row button{width:auto;height:auto;padding:0;border:0;border-radius:14px;position:relative;text-align:start}.ty-row img{height:auto;aspect-ratio:4/5;opacity:1;border-radius:14px;padding:6px}.ty-row .on{background:none}.ty-row .on img{box-shadow:inset 0 0 0 2px var(--ink)}
 .ty-row small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:12px;line-height:1.45;margin-top:6px;color:var(--ink2)}.ty-row p{grid-column:1/-1}
 .ty-act .ty-save{background:var(--surface);border:0}.ty-act{order:3;flex:none;padding:14px 22px 20px;border-top:1px solid var(--line);max-width:none}}
@media(min-width:1000px) and (max-width:1300px){.ty-tg{top:74px;inset-inline-end:446px;flex-direction:column}}
@media(max-width:999px){.ty-row small{display:none}}
@media(prefers-reduced-motion:reduce){.vz-ph img{animation:none}}
</style>`);
