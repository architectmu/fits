'use strict';
/* The 2026 look: a white page, floating pieces, a floating glass tab bar (Home · Closet · Try on · Profile),
   the Clothes / Outfits / Wishlist switch, and the Try-on screen. Only the interface: stored data keeps its shape.
   To go back to the old look, remove this file's script tag from index.html. */
const lkSmall=()=>matchMedia('(max-width:1200px)').matches;

/* first run of this look: start in light like the reference (Settings can still switch to dark or automatic) */
if(!lsGet('fits-look')){lsSet('fits-look','2026');lsSet('fits-theme','light')}
const _applyThemeLk=applyTheme;
applyTheme=function(){_applyThemeLk();const m=$('meta[name=theme-color]');if(m)m.content=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()};

Object.assign(ICON,{lkHome:'<path d="M4 10.5L12 4l8 6.5V18a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18z"/><path d="M10 16.5h4"/>',
 lkCloset:'<path d="M8.5 3.5L3 6.5l2 4 2.5-1V20h9V9.5l2.5 1 2-4-5.5-3a3.5 3.5 0 0 1-7 0z"/>',
 lkTry:'<path d="M12 6.5V5a1.8 1.8 0 1 0-1.8-1.8"/><path d="M12 6.5l-8 5.2c-.8.6-.4 1.8.6 1.8h14.8c1 0 1.4-1.2.6-1.8z"/><path d="M7 13.5V20.5h10v-7"/>',
 lkMe:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.6-4 3.6-6 7.5-6s6.9 2 7.5 6z"/>',
 lkDots:'<path d="M12 5h.01M12 12h.01M12 19h.01" stroke-width="3"/>',lkSliders:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
 lkDown:'<path d="M6 9l6 6 6-6"/>',lkCal:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>',lkBag:'<path d="M5 8h14l1 12H4z"/><path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3"/>',
 lkRuler:'<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 8v3M11 8v4M15 8v3"/>',lkBox:'<path d="M4 8h16v12H4zM3 4h18v4H3zM10 12h4"/>',lkCloud:'<path d="M7 18.5a4.5 4.5 0 0 1-.4-9A6 6 0 0 1 18 11a3.8 3.8 0 0 1-.5 7.5z"/>',
 lkGlobe:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17"/>',lkTable:'<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 10h16M10 5v14"/>'});

/* ---------- navigation ---------- */
NAV.splice(0,NAV.length,'home','closet','outfits','collections','tryon','stylist','moods','planner');
const LK_TABS=[['home','lkHome'],['closet','lkCloset'],['tryon','lkTry'],['me','lkMe']],LK_TRIO=['closet','outfits','collections'];
const lkTabOf=v=>LK_TRIO.includes(v)?'closet':v==='tryon'?'tryon':['me','fit','sizecharts','archive'].includes(v)?'me':'home';
renderTabs=function(){let bar=$('#mTabs');if(!bar){bar=document.createElement('nav');bar.id='mTabs';$('main#view').after(bar);
  bar.onclick=e=>{const b=e.target.closest('[data-v]');if(b)setView(b.dataset.v)}}
 const cur=st.view==='editor'?st.ed?.from:st.view,tab=lkTabOf(cur);
 document.body.classList.toggle('in-editor',st.view==='editor');document.body.classList.toggle('in-try',st.view==='tryon');
 bar.innerHTML=LK_TABS.map(([v,i])=>`<button data-v="${v}" class="${tab===v?'on':''}" ${tab===v?'aria-current="page"':''}>${ic(i,25)}<span>${t(v)}</span></button>`).join('');
 // pages opened from Home or Profile get a way back (iPhone and iPad have no top menu)
 let back=$('#lkBack');if(!back){back=document.createElement('div');back.id='lkBack';$('main#view').before(back);back.onclick=e=>{if(e.target.closest('button'))setView(lkTabOf(st.view))}}
 const sub=st.view!=='editor'&&!LK_TRIO.includes(st.view)&&!['home','me','tryon'].includes(st.view);back.hidden=!sub;
 back.innerHTML=sub?`<button class="lk-pill">${ic('back',18,'rtl-flip')} ${t(tab)}</button>`:''};
const _setViewLk=setView;
setView=async function(v){if(v!=='closet'&&BULK.on){BULK.on=false;BULK.sel.clear();$('#bulkBar')?.remove()}if(v==='tryon'&&st.view!=='tryon')TRY.from=st.view;if(v!=='tryon'){TRY.edit=null;TRY.load=null}await _setViewLk(v)};
const lkSeg=()=>`<div class="lk-seg" role="tablist">${LK_TRIO.map(v=>`<button role="tab" aria-selected="${st.view===v}" class="${st.view===v?'on':''}" data-go="${v}">${t(v==='closet'?'lkClothes':v)}</button>`).join('')}</div>`;
document.addEventListener('click',e=>{const b=e.target.closest('#view [data-go]');if(b)setView(b.dataset.go)});
const lkAddSeg=()=>{const p=$('#view .page');if(p&&!$('.lk-seg',p))p.insertAdjacentHTML('afterbegin',lkSeg())};
const _renderOutfitsLk=renderOutfits;renderOutfits=function(...a){const r=_renderOutfitsLk(...a);lkAddSeg();return r};VIEWS.outfits=renderOutfits;
const _renderColLk=renderCollections;renderCollections=async function(...a){const r=await _renderColLk(...a);if(st.view==='collections')lkAddSeg();return r};VIEWS.collections=renderCollections;

/* ---------- closet ---------- */
HOOKS.loaded.push(where=>{if(where!=='closet')return;const tool=$('.ctool');if(!tool)return;
 const head=document.createElement('div');head.className='lk-head'+(st.f.q||st.lkS?' s-open':'');
 head.innerHTML=`<button class="lk-pill" id="lkSearch" aria-expanded="${!!(st.f.q||st.lkS)}">${ic('search',17)} ${t('lkSearch')}</button><h1>${t('closet')}</h1>`;
 const add=$('#addBtn');add.innerHTML=`${ic('plus',18)} ${t('lkUpload')}`;add.className='lk-pill';head.append(add,$('.search',tool));
 const row=document.createElement('div');row.className='lk-tools';row.hidden=!(st.lkTools||BULK.on);
 ['#mSide','#sort','#bulkBtn','#webBtn','#dupBtn','#impBtn'].forEach(s=>{const n=$(s);if(n)row.appendChild(n)});
 tool.replaceChildren(head);head.insertAdjacentHTML('afterend',lkSeg()+`<div class="lk-chips" id="lkChips"></div><div class="lk-chips sub" id="lkSub"></div>`);tool.append(row);
 $('#lkSearch').onclick=()=>{st.lkS=!head.classList.contains('s-open');head.classList.toggle('s-open',st.lkS);$('#lkSearch').setAttribute('aria-expanded',st.lkS);
  if(st.lkS)$('#q').focus();else if(st.f.q){st.f.q='';$('#q').value='';renderGrid()}};
 const pick=e=>{const b=e.target.closest('button');if(!b)return;const f=st.f;
  if(b.id==='lkMore'){st.lkTools=row.hidden;row.hidden=!st.lkTools;b.setAttribute('aria-expanded',st.lkTools);b.classList.toggle('on',st.lkTools);return}
  f.inbox=false;if(b.dataset.c==='fav'){f.fav=!f.fav;f.cat='all'}else{f.fav=false;f.cat=b.dataset.c}
  renderSide();renderGrid();$('.cmain').scrollTop=0};
 $('#lkChips').onclick=pick;$('#lkSub').onclick=pick});
const _renderSideLk=renderSide;
renderSide=function(){_renderSideLk();const box=$('#lkChips');if(!box)return;const f=st.f,has=c=>st.items.some(i=>inCat(i,c.id)),cats=allCats().filter(has),top=f.cat==='all'?'':parentOf(f.cat)||f.cat;
 const chip=(id,name,on)=>`<button class="lk-chip ${on?'on':''}" aria-pressed="${on}" data-c="${id}">${esc(name)}</button>`,x=box.scrollLeft;
 box.innerHTML=`<button class="lk-chip ico ${st.lkTools?'on':''}" id="lkMore" aria-label="${t('lkToolsL')}" title="${t('lkToolsL')}" aria-expanded="${!!st.lkTools}">${ic('lkSliders',18)}</button>`+chip('fav',t('lkFav'),f.fav)+chip('all',t('all'),f.cat==='all'&&!f.fav&&!f.inbox)+cats.filter(c=>!c.parent).map(c=>chip(c.id,c.name,top===c.id)).join('');
 box.scrollLeft=x;const kids=top?cats.filter(c=>c.parent===top):[],sub=$('#lkSub');sub.hidden=!kids.length;
 sub.innerHTML=kids.length?chip(top,t('all'),f.cat===top)+kids.map(c=>chip(c.id,c.name,f.cat===c.id)).join(''):''};
// cards show only the piece; its heart is an option inside the piece, under the photo, and saves at once
const _cardLk=cardHTML;
cardHTML=function(it){const nm=esc(it.name||catName(it.category));return _cardLk(it).replace(/<span class="fav">.*?<\/svg><\/span>/,'').replace('<img src=',`<img title="${nm}" src=`)};
const _openItemLk=openItem;
openItem=function(id){const r=_openItemLk(id),it=itemById(id),old=$('#iFav'),th=$('#imThumbs');if(!it||!old||!th)return r;
 th.insertAdjacentHTML('afterend',`<button class="lk-fav ${it.fav?'on':''}" id="lkFavB" aria-pressed="${!!it.fav}">${ic('heart',20)}<span>${t('lkFav')}</span></button>`);old.hidden=true;
 $('#lkFavB').onclick=async e=>{const b=e.currentTarget;old.click();it.fav=!it.fav;b.classList.toggle('on',it.fav);b.setAttribute('aria-pressed',it.fav);await DB.put('items',it);if(st.view==='closet'){renderSide();if(st.f.fav)renderGrid()}};return r};

/* ---------- home ---------- */
VIEWS.home=async function(){const now=new Date(),p=planAt(ymd(now)),of=p?.outfit&&st.boards.find(b=>b.id===p.outfit),h=now.getHours();
 const wish=(await loadCols()).flatMap(c=>c.entries).filter(e=>e.kind==='wish'&&!e.got);if(st.view!=='home')return;
 const rec=st.items.slice().sort((a,b)=>b.created-a.created).slice(0,12),strip=(l,at)=>`<div class="lk-strip">${l.map(x=>`<button class="lk-mini" ${at}="${x.id}" aria-label="${esc(x.name||catName(x.category||''))}">${x.img?`<img src="${x.img}" alt="" loading="lazy">`:''}</button>`).join('')}</div>`;
 $('#view').innerHTML=`<div class="page lk-home"><p class="muted lk-date">${new Intl.DateTimeFormat(lang==='ar'?'ar-EG':'en',{weekday:'long',day:'numeric',month:'long'}).format(now)}</p>
  <h1 class="lk-big">${t(h<12?'lkMorning':'lkEvening')}</h1>
  <button class="lk-today" data-go="planner">${of?.thumb?`<img src="${of.thumb}" alt="">`:`<span class="lk-ti">${ic('lkCal',26)}</span>`}<span><small>${t('lkToday')}</small><b>${of?esc(of.name):t('lkNoPlan')}</b></span>${ic('chevR',18,'rtl-flip')}</button>
  <div class="lk-tiles">${[['stylist','wand'],['tryon','lkTry'],['planner','lkCal'],['moods','mtMoods'],['shop','lkBag'],['fit','lkRuler'],['sizecharts','lkTable'],['archive','lkBox']].map(([v,i])=>`<button data-go="${v}">${ic(i,24)}<b>${t(v)}</b></button>`).join('')}</div>
  ${wish.length?`<div class="lk-h2"><h2>${t('wishlist')}</h2><button class="link" data-go="collections">${t('lkAll')}</button></div>${strip(wish,'data-w')}`:''}
  ${rec.length?`<div class="lk-h2"><h2>${t('lkRecent')}</h2><button class="link" data-go="closet">${t('lkAll')}</button></div>${strip(rec,'data-i')}`:''}</div>`;
 $('.lk-home').addEventListener('click',e=>{const w=e.target.closest('[data-w]'),i=e.target.closest('[data-i]');if(w)setView('collections');if(i){st.view='closet';render();openItem(i.dataset.i)}})};

/* ---------- profile ---------- */
VIEWS.me=async function(){const wish=(await loadCols()).flatMap(c=>c.entries).filter(e=>e.kind==='wish'&&!e.got).length;if(st.view!=='me')return;
 const row=(i,k,v,x='')=>`<button ${v}>${ic(i,21)}<span>${k}</span>${x?`<em>${x}</em>`:''}${ic('chevR',16,'rtl-flip')}</button>`,on=CLOUD.on;
 $('#view').innerHTML=`<div class="page lk-me"><div class="lk-av">${avatar(curProf,38)}</div><h1>${esc(profName(curProf))}</h1>
  <div class="lk-stats"><button data-go="closet"><b>${st.items.length}</b><span>${t('lkPieces')}</span></button><button data-go="outfits"><b>${st.boards.filter(b=>b.type==='outfit').length}</b><span>${t('outfits')}</span></button><button data-go="collections"><b>${wish}</b><span>${t('wishlist')}</span></button></div>
  <div class="lk-list">${row('lkRuler',t('fit'),'data-go="fit"')}${row('lkTable',t('sizecharts'),'data-go="sizecharts"')}${row('lkBox',t('archive'),'data-go="archive"')}</div>
  <div class="lk-list">${row('lkCloud',t('lkSync'),'data-x="sync"',on?(CLOUD.queue.size?t('clPending',{n:CLOUD.queue.size}):t('clSynced')):t('clSignIn'))}${row('lkMe',t('switchProfile'),'data-x="prof"')}${row('lkGlobe',t('language'),'data-x="lang"',lang==='ar'?'English':'عربي')}${row('gear',t('settings'),'data-x="set"')}</div></div>`;
 $('.lk-me').onclick=async e=>{const x=e.target.closest('[data-x]')?.dataset.x;if(!x)return;
  if(x==='prof')showPicker();else if(x==='lang')setLang(lang==='ar'?'en':'ar');else if(x==='set')openSettings();
  else if(!CLOUD.on)location.reload();else{await flush();await pull();if(st.view==='me')VIEWS.me();toast(t(CLOUD.queue.size?'clErr':'clSynced'))}}};

Object.assign(S.en,{home:'Home',me:'Profile',tryon:'Try on',lkClothes:'Clothes',lkSearch:'Search',lkUpload:'Upload',lkFav:'Favorite',lkToolsL:'Sort, filter and more',lkMorning:'Good morning',lkEvening:'Good evening',lkToday:'Today’s outfit',lkNoPlan:'Nothing planned yet',lkAll:'See all',lkRecent:'Recently added',
 lkPieces:'Pieces',lkSync:'Sync',lkFilter:'Filter',lkSave:'Save outfit',lkSavedAs:'Saved as “{n}”',lkClear:'Take everything off',lkSaved:'Saved outfits',lkFavOnly:'Favorites only',lkTakeOff:'Take off'});
Object.assign(S.ar,{home:'الرئيسية',me:'حسابي',tryon:'جرّب اللبس',lkClothes:'القطع',lkSearch:'بحث',lkUpload:'ضيف',lkFav:'المفضلة',lkToolsL:'ترتيب وفلتر وأدوات',lkMorning:'صباح الخير',lkEvening:'مساء الخير',lkToday:'أوتفيت النهارده',lkNoPlan:'لسه مفيش حاجة متخططة',lkAll:'الكل',lkRecent:'اتضاف قريب',
 lkPieces:'قطعة',lkSync:'المزامنة',lkFilter:'فلتر',lkSave:'احفظ الأوتفيت',lkSavedAs:'اتحفظ باسم «{n}»',lkClear:'اقلع كل حاجة',lkSaved:'الأوتفيتات المحفوظة',lkFavOnly:'المفضلة بس',lkTakeOff:'اقلع'});

document.head.insertAdjacentHTML('beforeend',`<style>
:root{--bg:#fff;--up:#fff;--float:transparent;--pop:drop-shadow(0 0 1px rgba(0,0,0,.28)) drop-shadow(0 5px 9px rgba(0,0,0,.1));--surface:#f4f4f6;--panel:#f5f5f7;--card:#e9e9ec;--tile:#ececee;--line:#dedee3;--ink:#1d1d1f;--ink2:#3a3a3c;--muted:#6a6a70;--danger:#d70015;--heart:#ff2d2d;--off:#bdbdc3;--glass:rgba(255,255,255,.62);--shine:rgba(255,255,255,.85);
 --shadow:0 1px 2px rgba(0,0,0,.04),0 10px 30px rgba(0,0,0,.08);--studio:linear-gradient(180deg,#c9c9ca 0,#dcdcdd 48%,#d2d2d3 70%,#c2c2c4 100%);--font:-apple-system,BlinkMacSystemFont,'SF Pro Text','SF Arabic','Inter','IBM Plex Sans Arabic','Segoe UI',system-ui,sans-serif}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#0c0c0d;--up:#48484a;--float:#1f1f21;--pop:none;--surface:#1c1c1e;--panel:#0c0c0d;--card:#2c2c2e;--tile:#2a2a2c;--line:#38383a;--ink:#f5f5f7;--ink2:#d6d6da;--muted:#a1a1a8;--danger:#ff6961;--off:#6b6b70;--glass:rgba(44,44,46,.66);--shine:rgba(255,255,255,.14);--studio:linear-gradient(180deg,#333336,#48484b 50%,#2c2c2f)}}
:root[data-theme="dark"]{--bg:#0c0c0d;--up:#48484a;--float:#1f1f21;--pop:none;--surface:#1c1c1e;--panel:#0c0c0d;--card:#2c2c2e;--tile:#2a2a2c;--line:#38383a;--ink:#f5f5f7;--ink2:#d6d6da;--muted:#a1a1a8;--danger:#ff6961;--off:#6b6b70;--glass:rgba(44,44,46,.66);--shine:rgba(255,255,255,.14);--studio:linear-gradient(180deg,#333336,#48484b 50%,#2c2c2f)}
:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
button{-webkit-tap-highlight-color:transparent}
.word{font-family:var(--font);font-weight:700;letter-spacing:-.04em}
/* the page is white: what sits on it is a soft grey, the clothes themselves float with no frame */

.top{border-bottom:0;height:68px;background:var(--bg)}.nav-b.on{background:var(--ink)}.nav-b{white-space:nowrap}
.side{border-inline-end:0;background:var(--bg)}
.btn{min-height:40px}.btn.sm{min-height:34px}.btn.ghost,.sel,.chip,.prof-chip,.selbar select,.selbar input[type=number]{background:var(--surface);border-color:transparent}
.chip.on,.btn.ghost.on{background:var(--ink);color:var(--bg)}
.sty-ctl,.sres,.sh-top,.sh-pick,.sh-ask,.sh-g,.mcard,.bf,.col-e,.day,.imp-opt,.szb,.hist-row,.mtable-wrap,.anchor,.pick{background:var(--surface);border-color:transparent;border-radius:22px}
.day{border-radius:16px}.pick{border-radius:16px}.pick.on,.pick:hover{border-color:var(--ink)}.col-tab{background:var(--surface);border-color:transparent}.col-tab.on{background:var(--ink)}
.bthumb{border:0;border-radius:22px;background:#fff}
.seg button.on{background:var(--up)}
.md{border-radius:28px}.fld input,.fld select,.fld textarea,.txt-in{background:var(--surface);border-color:transparent;border-radius:14px;min-height:44px}
.checker{background:var(--float);background-image:none}.im-img img{filter:var(--pop)}.im-img{border-radius:24px}.imt,.ap,.im-badge{background:var(--surface)}.empty .big{border-radius:28px}
.page-h h1,.md h2,.csec h3{font-family:var(--font)!important;font-weight:700!important;letter-spacing:-.022em!important}.page-h h1{font-size:34px!important}
#modal-root .ov{background:rgba(0,0,0,.32);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
/* glass buttons */
.lk-pill,.lk-round{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;border:1px solid var(--shine);border-radius:999px;background:var(--glass);color:var(--ink);font-weight:500;font-size:15px;padding:0 16px;white-space:nowrap;
 backdrop-filter:saturate(180%) blur(20px);-webkit-backdrop-filter:saturate(180%) blur(20px);box-shadow:0 2px 10px rgba(0,0,0,.06);transition:transform .25s}
.lk-pill:active,.lk-round:active,#mTabs button:active,.lk-chip:active{transform:scale(.95)}.lk-pill.on{background:var(--ink);color:var(--bg)}
.lk-round{width:48px;height:48px;padding:0}
/* closet header */
.ctool,.ctool>*{min-width:0}.ctool{display:block}
.lk-head{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px}.lk-head h1{margin:0;font-size:24px;font-weight:600;letter-spacing:-.02em;grid-area:1/2;text-align:center}
#lkSearch{justify-self:start;grid-area:1/1}#addBtn.lk-pill{justify-self:end;grid-area:1/3;position:static;width:auto;height:auto;font-size:15px;gap:6px;padding:0 16px;border-radius:999px;background:var(--glass);color:var(--ink);box-shadow:0 2px 10px rgba(0,0,0,.06);border:1px solid var(--shine)}#addBtn .i{width:18px;height:18px}
.lk-head .search{grid-area:2/1/3/-1;display:none;max-width:none;background:var(--surface);border:0!important;min-height:44px}.lk-head.s-open .search{display:flex}.lk-head .search input{font-size:16px}
.lk-seg{display:flex;width:max-content;max-width:100%;margin:14px auto 0;background:var(--card);border-radius:999px;padding:3px}.page>.lk-seg{margin:0 auto 22px}
.lk-seg button{border:0;background:none;border-radius:999px;min-height:40px;padding:0 24px;font-size:15px;color:var(--muted);font-weight:500;transition:background .3s,color .3s}.lk-seg button.on{background:var(--up);color:var(--ink);box-shadow:0 2px 8px rgba(0,0,0,.1)}
.lk-chips{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding:18px 0 4px}.lk-chips.sub{padding-top:6px}.lk-chips::-webkit-scrollbar,.lk-strip::-webkit-scrollbar,.ty-row::-webkit-scrollbar,.lk-tools::-webkit-scrollbar{display:none}.lk-chips[hidden],.lk-tools[hidden]{display:none}
.lk-chip{flex:none;border:0;border-radius:999px;min-height:42px;padding:0 18px;background:var(--card);font-size:15px;font-weight:500;transition:transform .25s}.lk-chip.on{background:var(--ink);color:var(--bg)}.lk-chip.ico{padding:0 13px}.sub .lk-chip{min-height:36px;font-size:13.5px;padding:0 14px;background:transparent;color:var(--muted)}.sub .lk-chip.on{background:var(--surface);color:var(--ink)}
.lk-tools{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding:10px 0 2px}.lk-tools>*{flex:none}.lk-tools #dupBtn{display:inline-flex}.stats{margin:12px 4px 0}
/* cards: one continuous grid of floating pieces */
.closet{min-width:0}.cmain{padding-top:14px}#grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:18px 12px;margin-top:12px;align-content:start}#grid>.empty{grid-column:1/-1}
#grid .csec,#grid .csec>.grid{display:contents}#grid .csec h3{display:none}
.card{background:none;border-radius:18px;padding:0}
.card-img,.card:hover .card-img{border-radius:18px!important;background:var(--float);transform:none}.card-img img,.card:hover .card-img img{padding:3%!important;filter:var(--pop)}.card-img .pc{background:var(--glass)}
#iFav[hidden],#syncBtn[hidden]{display:none}.lk-fav{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;min-height:48px;margin-top:12px;border:0;border-radius:16px;background:var(--surface);color:var(--ink);font-size:16px;font-weight:500}.lk-fav.on{color:var(--heart)}.lk-fav.on svg{fill:currentColor}
.card-meta{padding:8px 8px 4px}
/* home and profile */
.lk-big{font-size:34px;font-weight:700;letter-spacing:-.025em;margin:2px 0 20px}.lk-date{margin:0;font-size:15px}
.lk-home,.lk-me{width:100%}.lk-home>*,.lk-me>*{max-width:980px;margin-inline:auto}
.lk-today{display:flex;width:100%;align-items:center;gap:16px;border:0;background:var(--surface);border-radius:26px;padding:12px 18px 12px 12px;text-align:start}[dir=rtl] .lk-today{padding:12px 12px 12px 18px}.lk-today>span:not(.lk-ti){flex:1;display:flex;flex-direction:column;gap:3px;min-width:0}.lk-today b{font-size:18px;font-weight:600}.lk-today small{font-size:13px;color:var(--muted)}
.lk-today img,.lk-ti{width:92px;height:92px;border-radius:18px;object-fit:cover;background:var(--tile);display:grid;place-items:center;flex:none}
.lk-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:12px}.lk-tiles button{border:0;background:var(--surface);border-radius:22px;min-height:96px;padding:16px;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;gap:14px;text-align:start}.lk-tiles b{font-size:15px;font-weight:600}
.lk-h2{display:flex;justify-content:space-between;align-items:center;margin-top:30px}.lk-h2 h2{margin:0;font-size:22px;letter-spacing:-.02em}.lk-h2 .link{font-size:15px;min-height:44px}
.lk-strip{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;padding:8px 0}.lk-mini{flex:none;width:128px;aspect-ratio:4/5;border:0;background:var(--float);border-radius:18px;padding:4px}.lk-mini img{filter:var(--pop);width:100%;height:100%;object-fit:contain;display:block}
.lk-me{text-align:center}.lk-av{width:96px;height:96px;border-radius:50%;overflow:hidden;margin-top:12px}.lk-av img{width:100%;height:100%;object-fit:cover}.lk-me h1{font-size:28px;letter-spacing:-.02em;margin-block:14px 20px}.lk-me>.lk-stats,.lk-me>.lk-list{max-width:600px}
.lk-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:22px}.lk-stats button{border:0;background:var(--surface);border-radius:22px;padding:16px 6px;display:flex;flex-direction:column;gap:2px}.lk-stats b{font-size:22px}.lk-stats span{font-size:13px;color:var(--muted)}
.lk-list{background:var(--surface);border-radius:22px;overflow:hidden;margin-bottom:18px}.lk-list button{width:100%;display:flex;align-items:center;gap:14px;border:0;background:none;min-height:54px;padding:0 18px;font-size:16px;text-align:start}.lk-list button+button{border-top:1px solid var(--line)}.lk-list span{flex:1}.lk-list em{font-style:normal;color:var(--muted);font-size:14px}.lk-list .i:last-child:not(:first-child){color:var(--off)}
.lk-sw{appearance:none;-webkit-appearance:none;width:51px;height:31px;border-radius:99px;background:var(--off);position:relative;transition:background .3s;margin:0}.lk-sw::after{content:'';position:absolute;top:2px;inset-inline-start:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.2);transition:inset-inline-start .3s}.lk-sw:checked{background:#34c759}.lk-sw:checked::after{inset-inline-start:22px}
/* try on */
.ty{flex:1;min-width:0;min-height:0;position:relative;display:flex;flex-direction:column;background:var(--studio);overflow:hidden}
.ty-stage{flex:1;min-height:0;position:relative;container-type:size;display:grid;place-items:center;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}.ty-stage:active{cursor:grabbing}
.ty-fig{position:relative;height:min(100cqh,calc(207cqw*1.32));aspect-ratio:640/1330;transition:transform .35s cubic-bezier(.2,.8,.2,1);pointer-events:none}.ty-cv{position:absolute;inset:0;width:100%;height:100%;animation:tyIn .3s ease}@keyframes tyIn{from{opacity:.6}}
.ty-side{position:absolute;inset-block:0;left:50%;width:min(100%,900px);transform:translateX(-50%);pointer-events:none;transition:opacity .3s}.ty-stage.zoom .ty-side{opacity:0}
.ty-side button{position:absolute;overflow:hidden;grid-template-rows:100%;pointer-events:auto;border:0;background:none;padding:0;width:128px;display:grid;place-items:center;--dx:0px;transform:translate(var(--dx),-50%);transition:transform .35s cubic-bezier(.2,.8,.2,1);opacity:.62;cursor:pointer}.ty-side.l button{left:-86px}.ty-side.r button{right:-86px}.ty-side button.drag{transition:none;opacity:1}.ty-side img{width:100%;height:100%;min-height:0;object-fit:contain;-webkit-user-drag:none}
@media(min-width:900px){.ty-side button{width:190px}.ty-side.l button{left:0}.ty-side.r button{right:0}}
.ty-head{position:absolute;z-index:3;inset:14px 16px auto;display:flex;align-items:center;gap:10px;pointer-events:none}.ty-head>*{pointer-events:auto}.ty-head .sp{flex:1;pointer-events:none}
.ty-tg{position:absolute;z-index:3;top:74px;inset-inline-end:16px;display:flex;flex-direction:column;gap:8px;align-items:flex-end}.ty-tg .lk-pill{font-size:13px;padding:0 13px}
.ty-hint{position:absolute;z-index:3;left:50%;bottom:92px;transform:translateX(-50%);margin:0;width:max-content;max-width:86%;text-align:center;font-size:13px;line-height:1.5;padding:9px 16px;border-radius:18px;background:rgba(29,29,31,.82);color:#fff;pointer-events:none}
.ty-dock{flex:none;padding:8px 0 14px;display:flex;flex-direction:column;gap:8px;min-width:0}.ty-chips{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding-inline:16px;max-width:100%;width:max-content;margin-inline:auto}.ty-chips::-webkit-scrollbar{display:none}
.ty-chips button{flex:none;min-height:44px;padding:0 16px;border-radius:999px;border:1.5px solid transparent;background:var(--glass);color:var(--ink);font-size:14px;font-weight:500;opacity:.72}.ty-chips .has{opacity:1}.ty-chips .on{opacity:1;border-color:var(--ink)}
#tyRows{min-width:0}.ty-row{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-inline:calc(50% - 32px)}.ty-row button{flex:none;width:64px;height:72px;border:2px solid transparent;border-radius:16px;background:none;padding:4px}.ty-row img{width:100%;height:100%;object-fit:contain;opacity:.55;transition:opacity .3s}.ty-row .on{border-color:var(--shine);background:var(--glass)}.ty-row .on img{opacity:1}.ty-row p{margin:auto}
.ty-save{border:0;border-radius:999px;min-height:44px;padding:0 22px;background:#2c2c2e;color:#fff;font-size:15px;font-weight:600;flex:none}.ty-save:disabled{opacity:.4}[data-theme=dark] .ty-save{background:#f5f5f7;color:#1d1d1f}@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .ty-save{background:#f5f5f7;color:#1d1d1f}}
@media(max-width:1200px){.ty{position:fixed;inset:0;z-index:5;padding-top:env(safe-area-inset-top)}.ty-head{top:calc(10px + env(safe-area-inset-top))}.ty-tg{top:calc(66px + env(safe-area-inset-top))}.ty-dock{padding-bottom:calc(10px + env(safe-area-inset-bottom))}}
/* on a phone, Save waits under the menu so it never covers a hat */
@media(max-width:760px){.ty-save{position:absolute;top:54px;inset-inline-end:0}.ty-tg{top:calc(118px + env(safe-area-inset-top))}}
@media(prefers-reduced-motion:reduce){.ty-fig,.ty-side button,.ty-cv{transition:none;animation:none}}
@media(max-width:700px){.bcard .bthumb img{box-sizing:border-box;padding-top:46px;object-fit:contain}}
/* floating glass tab bar */
#lkBack{display:none}
@media (max-width:1200px){
 .top{display:none}body{font-size:15px}main#view{min-width:0}
 body::before{content:'';flex:none;height:env(safe-area-inset-top)}body.in-try{background:#c9c9ca}
 #mTabs{display:flex!important;position:fixed;bottom:calc(14px + env(safe-area-inset-bottom)/2);left:50%;transform:translateX(-50%);width:min(370px,calc(100vw - 40px));height:68px;padding:0 10px;justify-content:space-around;align-items:center;z-index:60;border:1px solid var(--shine);border-radius:999px;background:var(--glass);backdrop-filter:saturate(180%) blur(22px);-webkit-backdrop-filter:saturate(180%) blur(22px);box-shadow:0 10px 34px rgba(0,0,0,.16)}
 #mTabs button{flex:1;border:0;background:none;min-height:56px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:0;color:var(--muted);font-size:11.5px;font-weight:500;transition:transform .25s}#mTabs button.on{color:var(--ink);font-weight:600}#mTabs button.on span::after{display:none}#mTabs button.on .i{stroke-width:2;fill:currentColor;fill-opacity:.92}#mTabs button.on .i path+path{stroke:var(--bg)}
 body.in-editor #mTabs,body.in-try #mTabs,body.in-editor #lkBack{display:none!important}
 #lkBack:not([hidden]){display:block;padding:8px 16px 0}
 .cmain,.page{padding:12px 16px calc(112px + env(safe-area-inset-bottom))!important;overflow-x:hidden}
 .m-only{display:inline-flex!important}.closet{position:relative}
 .side{display:block;position:fixed;top:0;bottom:0;inset-inline-start:0;width:min(84vw,340px);z-index:96;transform:translateX(-105%);transition:transform .35s cubic-bezier(.2,.8,.2,1);padding-top:calc(20px + env(safe-area-inset-top))}[dir=rtl] .side{transform:translateX(105%)}.closet.side-open .side{transform:none;box-shadow:var(--shadow)}
 .m-backdrop{display:none;position:fixed;inset:0;z-index:95;background:rgba(0,0,0,.32)}.closet.side-open .m-backdrop{display:block}
 #grid{gap:14px 8px}#grid .card-meta{display:none}#toast{bottom:calc(100px + env(safe-area-inset-bottom))}#bulkBar{bottom:calc(96px + env(safe-area-inset-bottom))}
 .lk-chips,.lk-tools,.lk-strip{margin-inline:-16px;padding-inline:16px}

}
@media (max-width:760px){#grid{grid-template-columns:repeat(3,minmax(0,1fr))}.lk-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}.lk-seg button{padding:0 18px}.md{border-radius:28px 28px 0 0!important}.md::before{content:'';display:block;width:38px;height:5px;border-radius:9px;background:var(--off);margin:-8px auto 14px}.mcard .md::before{display:none}}
@media (min-width:1201px){#mTabs{display:none!important}#side .fg:first-child{margin-top:4px}.lk-head{grid-template-columns:1fr auto 1fr}#lkSearch{display:none}.lk-head .search{display:flex;grid-area:1/1;max-width:340px}.lk-tools #mSide{display:none}.cmain{padding:14px 32px 60px}#nav{justify-content:center}}
@media (min-width:1201px) and (max-width:1400px){#nav .nav-b{padding:8px 10px}.top{gap:12px}}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
</style>`);
