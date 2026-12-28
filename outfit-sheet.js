'use strict';
/* An outfit as a printed page: every piece in its own cell, divided by hairlines, with its number, name and a short
   description under it. The pieces keep their size next to each other (a shoe is small beside a coat) and stand on one line.
   "Edit" opens the same pieces in Try on; Save there asks whether to keep the same outfit or make a new one. */

const OS_PAPER='#f7f5f1',OS_INK='#1f1d1a';
const OS_ORDER=['coat','outer','top','inner','dress','bottom','shoes','tie','belt','hat','scarf','bag','watch','glasses','jewelry','acc','other'];
// how much of its cell a piece fills: [width, height]
const OS_FILL={coat:[.94,1],outer:[.9,.8],top:[.88,.74],inner:[.88,.76],dress:[.94,1],bottom:[.94,1],shoes:[.66,.36],tie:[.5,.84],belt:[.56,.48],hat:[.54,.4],scarf:[.6,.72],bag:[.72,.6],watch:[.42,.46],glasses:[.5,.3],jewelry:[.4,.4],acc:[.52,.5],other:[.6,.6]};
const OS_ROWS=[[],[1],[2],[2,1],[2,2],[3,2],[3,3],[3,2,2],[3,3,2],[3,3,3],[4,3,3],[4,4,3],[4,4,4]];
const osSort=l=>l.slice().sort((a,b)=>OS_ORDER.indexOf(trySlot(a))-OS_ORDER.indexOf(trySlot(b)));
function osRows(n,wide=true){if(wide&&n<OS_ROWS.length)return OS_ROWS[n];const per=wide?4:2,r=[];for(;n>0;n-=per)r.push(Math.min(per,n));return r}

/* ---- the picture saved with the outfit (1000×1000): the same cells, without the words ---- */
const OS_M=46;
async function osElements(items,W=1000,H=1000){const list=osSort(items),rows=osRows(list.length),els=[],ch=(H-2*OS_M)/Math.max(1,rows.length);let k=0;
 for(let r=0;r<rows.length;r++){const cw=(W-2*OS_M)/rows[r];for(let c=0;c<rows[r];c++){const it=list[k++],[fw,fh]=OS_FILL[trySlot(it)]||OS_FILL.other;let ra=1;try{const im=await loadImg(it.img);ra=im.naturalWidth/im.naturalHeight||1}catch(e){}
  let w=cw*.84*fw,h=w/ra;const mh=ch*.86*fh;if(h>mh){h=mh;w=h*ra}els.push({id:uid(),kind:'item',itemId:it.id,x:OS_M+cw*(c+.5)-w/2,y:OS_M+ch*(r+1)-ch*.07-h,w,h,r:0,flip:false,z:k})}}
 return els}
// lay an outfit out as a page; anything that isn't a piece (a note, a picture) stays where it was
async function osLay(b,items){const rest=b.elements.filter(e=>e.kind!=='item').map((e,i)=>({...e,z:100+i}));b.elements=[...await osElements(items,b.W,b.H),...rest];b.bg=OS_PAPER;b.manq=false;b.grid=trySig(b);return b}
const _renderThumbOs=renderThumb;
renderThumb=async function(b){const u=await _renderThumbOs(b);if(!b.grid||b.grid!==trySig(b))return u;
 const im=await loadImg(u),c=mkCanvas(im.naturalWidth,im.naturalHeight),x=c.getContext('2d'),s=c.width/b.W,n=b.elements.filter(e=>e.kind==='item').length,rows=osRows(n),ch=(b.H-2*OS_M)/Math.max(1,rows.length);x.drawImage(im,0,0);
 x.strokeStyle='rgba(31,29,26,.42)';x.lineWidth=1;const line=(a,p,q,d)=>{x.beginPath();x.moveTo(Math.round(a*s)+.5,Math.round(p*s)+.5);x.lineTo(Math.round(q*s)+.5,Math.round(d*s)+.5);x.stroke()};
 rows.forEach((m,r)=>{const y=OS_M+ch*r,cw=(b.W-2*OS_M)/m;if(r)line(OS_M,y,b.W-OS_M,y);for(let k=1;k<m;k++)line(OS_M+cw*k,y,OS_M+cw*k,y+ch)});
 return c.toDataURL('image/webp',.9)};
// outfits saved from Try on before this page existed, and never moved by hand, take the new layout once
async function osUpgrade(){let n=0;for(const b of st.boards)if(b.type==='outfit'&&b.manq&&b.wear?.sig&&b.wear.sig===trySig(b)&&outfitItems(b).length){try{await osLay(b,outfitItems(b));delete b.wear.sig;b.thumb=await renderThumb(b);await DB.put('boards',b);n++}catch(e){console.warn(e)}}return n}
let osBusy=false;
const _renderOutfitsOs=renderOutfits;renderOutfits=function(...a){const r=_renderOutfitsOs(...a);if(!osBusy){osBusy=true;osUpgrade().then(n=>{if(n&&st.view==='outfits')renderOutfits()}).finally(()=>osBusy=false)}return r};VIEWS.outfits=renderOutfits;

/* ---- the page itself ---- */
const osMat=m=>typeof matLabel==='function'?matLabel(m):m,osList=l=>l.length<2?l.join(''):l.slice(0,-1).join(lang==='ar'?'، ':', ')+(lang==='ar'?' و':' and ')+l[l.length-1];
// only what is written on the piece: nothing is made up
function osAbout(it){const col=(it.colors||[]).map(c=>COLORS.find(x=>x[0]===c)?.[lang==='ar'?3:2]).filter(Boolean),sea=(it.seasons||[]).map(s=>SEASONS.find(x=>x[0]===s)).filter(Boolean).map(s=>L(s)),out=[];
 if(it.notes)out.push(it.notes.trim().replace(/[.،]?$/,'.'));out.push(`${catName(it.category)}${col.length?(lang==='ar'?' — ':', ')+osList(col):''}.`);
 if(it.materials?.length)out.push(t('osMade',{m:osList(it.materials.map(osMat))}));if(sea.length)out.push(sea.length>3?t('osAllYear'):t('osFor',{s:osList(sea)}));return out.join(' ')}
function osPage(items,two){const list=osSort(items),wide=!two&&!matchMedia('(max-width:760px)').matches,rows=osRows(list.length,wide);let k=0;
 return `<div class="os-g">${rows.map(m=>`<div class="os-r">${list.slice(k,k+m).map(it=>{const n=String(++k).padStart(2,'0'),[w,h]=OS_FILL[trySlot(it)]||OS_FILL.other;
  return `<button class="os-c" data-id="${it.id}" aria-expanded="false"><span class="os-p"><img src="${it.img}" alt="" style="width:${w*100}%;height:${h*100}%"></span><i dir="ltr">${n}.</i><b dir="auto">${esc(it.name||catName(it.category))}</b><span class="os-d" dir="auto">${esc(osAbout(it))}</span>${it.brand||it.size?`<span class="os-f"><small>${it.size?esc(String(it.size)):''}</small><strong dir="auto">${esc(it.brand||'')}</strong></span>`:''}</button>`}).join('')}</div>`).join('')}</div>`}
function openOutfit(b){const items=outfitItems(b);if(!items.length){openEditor(b.id);return}
 // the generated photograph, when there is one, stands beside the pieces
 const viz=vizSrc(b),page=()=>viz?`<div class="vz-page"><figure class="vz-fig"><img src="${viz}" alt="${esc(t('vzPic'))}"></figure>${osPage(items,true)}</div>`:osPage(items);
 const meta=[t('piecesN',{n:items.length}),b.occasion&&t('occ_'+b.occasion),b.style&&t('st_'+b.style)].filter(Boolean).join(' · ');
 const card=st.view==='outfits'&&$$('.bcard').find(c=>c.dataset.id===b.id);
 const md=modal(`<div class="os"><div class="os-h"><input class="os-n" id="osName" aria-label="${t('lkName')}" value="${esc(b.name)}"><p>${esc(meta)}</p></div>
  <div class="os-bar"><div class="seg os-seg" id="osSeg"><button data-k="page" class="on">${t('osPieces')}</button><button data-k="worn">${t('osWorn')}</button></div>${card?`<div class="os-ic">${[['fav','favorites','heart'],['arch',b.archived?'unarchive':'archive',b.archived?'upload':'down'],['dup','duplicate','copy'],['del','delete','trash']].map(([a,l,i])=>`<button data-do="${a}" class="${a==='fav'&&b.fav?'on':''}" aria-label="${t(l)}" title="${t(l)}">${ic(i,18)}</button>`).join('')}</div>`:''}</div><div id="osBody">${page()}</div></div>
  <div class="md-f os-act"><button class="btn ghost" id="osMore">${t('osMore')}</button><span class="sp"></span><button class="btn ghost" data-close>${t('close')}</button><button class="btn" id="osEdit">${t('edit')}</button></div>`,{wide:true});
 $('#osName',md).onchange=async e=>{b.name=e.target.value.trim()||b.name;e.target.value=b.name;await DB.put('boards',b);if(st.view==='outfits')$$('.bcard').find(c=>c.dataset.id===b.id)?.querySelector('.bmeta b')?.replaceChildren(b.name)};
 // the card's own actions, kept here so the cards stay clean on a phone
 if($('.os-ic',md))$('.os-ic',md).onclick=e=>{const x=e.target.closest('[data-do]'),a=x?.dataset.do;if(!a)return;const c=$$('.bcard').find(c=>c.dataset.id===b.id);if(a==='fav')x.classList.toggle('on',!b.fav);else closeModal();$(`[data-act=${a}]`,c)?.click()};
 $('#osEdit',md).onclick=()=>tryEdit(b);$('#osMore',md).onclick=()=>{closeModal();openEditor(b.id)};
 $('#osBody',md).onclick=e=>{const c=e.target.closest('.os-c');if(!c)return;const o=c.classList.toggle('open');c.setAttribute('aria-expanded',o)};
 $('#osSeg',md).onclick=async e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(!k)return;$$('#osSeg button',md).forEach(x=>x.classList.toggle('on',x.dataset.k===k));const box=$('#osBody',md);if(k==='page'){box.innerHTML=page();return}
  try{await tryProfile();const{cv}=await tryCompose(tryMap(items).on,b.wear||{});if(!md.isConnected||!$('#osSeg [data-k=worn].on',md))return;cv.className='os-cv';cv.setAttribute('role','img');cv.setAttribute('aria-label',b.name);box.replaceChildren(cv)}catch(err){console.error(err);toast(err.message)}}}

/* ---- back to Try on with the same pieces ---- */
// one piece per layer goes on the model; a second ring or watch stays with the outfit
function tryMap(items){const on={},extra=[];for(const it of items){const s=trySlot(it);if(on[s])extra.push(it.id);else on[s]=it.id}return{on,extra}}
function tryLoad(b){const{on,extra}=tryMap(outfitItems(b));Object.assign(TRY,{on,open:b.wear?.open??true,coatOpen:b.wear?.coat??b.wear?.open??true,full:!!b.wear?.full,tuck:b.wear?.tuck??null,knit:b.wear?.knit??null,slot:'',viz:null,vizO:b.wear?.viz||null,edit:{id:b.id,extra}});if(vizSrc(b))TRY.viz={key:vzKey(Object.values(on).map(itemById)),src:vizSrc(b),mid:b.viz.m}}
async function tryEdit(b){closeModal();if(st.ed)await leaveEditor();TRY.load=b.id;await setView('tryon')}
async function tryStore(cur,base){const w=tryWorn().map(x=>x[1]),extra=((cur||base)&&TRY.edit?.extra||[]).filter(id=>itemById(id)&&!w.some(i=>i.id===id)).map(itemById),items=[...w,...extra],now=Date.now(),[W,H]=SIZES.outfit;
 const b=cur||{id:uid(),type:'outfit',name:`${t('untitledOutfit')} ${st.boards.filter(x=>x.type==='outfit').length+1}`,W,H,bg:OS_PAPER,elements:[],thumb:'',created:now,updated:now};
 // pieces moved by hand keep their places while the outfit still has the same pieces
 const ids=l=>l.map(i=>i.id).sort().join(),keep=cur&&ids(outfitItems(cur))===ids(items);if(!keep)await osLay(b,items);
 b.wear={open:TRY.open,coat:TRY.coatOpen,full:TRY.full,tuck:TRY.tuck,knit:TRY.knit};await vzAttach(b,items);await saveBoard(b);if(!cur)st.boards.push(b);TRY.edit={id:b.id,extra:extra.map(i=>i.id),back:TRY.edit?.back};return b}
trySave=async function(){if(!tryWorn().length)return;const cur=TRY.edit&&st.boards.find(b=>b.id===TRY.edit.id);
 const go=async same=>{const btn=$('#tySave');if(btn)btn.disabled=true;try{const b=await tryStore(same?cur:null,cur);toast(t(same?'osSavedIn':'lkSavedAs',{n:b.name}));if(TRY.edit?.back)await setView(TRY.from==='tryon'?'outfits':TRY.from)}catch(e){console.error(e);toast(e.message)}finally{if(btn)btn.disabled=false}};
 if(!cur)return go(false);
 const md=modal(`<h2>${t('osSaveQ')}</h2><div class="os-save"><button class="btn" data-s="same"><b>${t('save')}</b><small>${t('osSame',{n:esc(cur.name)})}</small></button><button class="btn ghost" data-s="new"><b>${t('osNew')}</b><small>${t('osNewSub')}</small></button></div><div class="md-f"><button class="btn ghost" data-close>${t('cancel')}</button></div>`);
 md.onclick=e=>{const s=e.target.closest('[data-s]')?.dataset.s;if(!s)return;closeModal();go(s==='same')}};

Object.assign(S.en,{lkName:'Outfit name',osPieces:'Pieces',osWorn:'On the model',osMore:'Details & arrange',osMade:'Made of {m}.',osFor:'For {s}.',osAllYear:'For every season.',osSaveQ:'Save changes',osSame:'Update “{n}”',osNew:'Save as new outfit',osNewSub:'The original stays as it is',osSavedIn:'“{n}” updated'});
Object.assign(S.ar,{lkName:'اسم الأوتفيت',osPieces:'القطع',osWorn:'على الموديل',osMore:'التفاصيل والترتيب',osMade:'الخامة: {m}.',osFor:'مناسب لـ{s}.',osAllYear:'مناسب لكل المواسم.',osSaveQ:'حفظ التعديلات',osSame:'هيتعدل على «{n}»',osNew:'حفظ كأوتفيت جديد',osNewSub:'والأوتفيت الأصلي يفضل زي ما هو',osSavedIn:'«{n}» اتعدّل'});

document.head.insertAdjacentHTML('beforeend',`<style>
.outfit .bthumb{background:${OS_PAPER}}.outfit .bthumb img{object-fit:contain}
.os{background:${OS_PAPER};color:${OS_INK};border-radius:20px;padding:clamp(20px,4vw,44px) clamp(14px,4vw,44px)}
.os-h{display:flex;align-items:flex-start;justify-content:space-between;gap:20px;margin-bottom:18px}.os-h p{margin:7px 0 0;font-size:11.5px;letter-spacing:.04em;line-height:1.5;text-align:end;flex:none;max-width:45%;color:#6b665e}
.os-n{flex:1;min-width:0;border:0;background:none;color:inherit;font:600 21px/1.4 var(--font);letter-spacing:-.01em;padding:0;border-radius:4px}
.os-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:22px}.os-ic{display:flex}.os-ic button{width:40px;height:44px;border:0;background:none;color:#4b4741;display:grid;place-items:center}.os-ic .on{color:var(--heart)}.os-ic .on svg{fill:currentColor}
@media(hover:none),(max-width:760px){.bgrid.outfit .bact{display:none}.bgrid.outfit .bthumb img{padding-top:0!important}}
.os-seg{width:max-content;background:rgba(31,29,26,.07)}.os-seg button{color:#6b665e}.os-seg button.on{background:#fff;color:${OS_INK}}
.os-r{display:flex}.os-r+.os-r{border-top:1px solid rgba(31,29,26,.5)}
.os-c{flex:1 1 0;min-width:0;border:0;background:none;color:inherit;text-align:start;display:flex;flex-direction:column;padding:clamp(18px,3vw,34px) clamp(12px,2.4vw,30px) clamp(16px,2.4vw,26px);cursor:pointer}.os-c+.os-c{border-inline-start:1px solid rgba(31,29,26,.5)}
.os-p{position:relative;flex:none;width:100%;aspect-ratio:1/1.06;max-height:340px;margin-bottom:16px}.os-p img{position:absolute;bottom:0;left:50%;transform:translateX(-50%);object-fit:contain;object-position:50% 100%}
[dir=rtl] .os-c b,[dir=rtl] .os-d{text-align:right}[dir=rtl] .os-n{text-align:right}
.os-c i{font:italic 400 14px/1.2 'Playfair Display',Georgia,serif;text-align:start;align-self:flex-start}
.os-c b{font-size:15px;font-weight:700;line-height:1.35;letter-spacing:.01em;text-transform:uppercase;margin:3px 0 7px}
.os-d{font-size:12.5px;line-height:1.65;color:#4b4741;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.os-c.open .os-d{display:block}
.os-f{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-top:auto;padding-top:14px}.os-f small{font-size:12px;color:#6b665e}.os-f strong{font-size:14px;font-weight:600;text-align:end}
.os-cv{display:block;margin:0 auto;max-width:100%;height:min(62vh,640px);width:auto}
.os-act{position:sticky;bottom:-18px;background:var(--bg);padding-block:12px 14px;margin-bottom:-14px;z-index:3;box-shadow:0 16px 0 var(--bg)}.os-act .sp{flex:1}
.os-save{display:grid;gap:10px}.os-save .btn{display:flex;flex-direction:column;align-items:flex-start;gap:3px;min-height:62px;justify-content:center;padding:10px 18px;border-radius:18px;text-align:start}.os-save b{font-size:16px;font-weight:600}.os-save small{font-size:13px;opacity:.72;font-weight:400}
@media(max-width:760px){.os{margin-inline:-6px}.os-c b{font-size:13px}.os-d{font-size:11.5px}.os-n{font-size:19px}.os-p{margin-bottom:12px}.os-r:last-child .os-c:only-child .os-p{aspect-ratio:1.7/1}.os-act .btn{padding-inline:14px}.os-ic button{width:36px}.os-seg button{padding-inline:11px}}
</style>`);
