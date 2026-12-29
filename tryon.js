'use strict';
/* Try on: a photo model that wears the closet. It knows the order clothes go on — shirt, tie, knit, jacket, coat — so a jacket
   goes over the sweater and is worn open to show both; shirts tuck under a belt; hands come out of the longest sleeve.
   The figure is a shop mannequin (mannequin.webp), and worn pictures keep
   their own proportions on it: they are scaled evenly, never stretched. A profile can use its own standing photo instead:
   it is kept in the profile's private data (meta 'tryModel'), never in the app's files. */

const TRY={pid:null,on:{},open:true,coatOpen:true,full:false,tuck:null,knit:null,shut:false,slot:'',up:'outer',zoom:null,from:'closet',fav:false,colors:new Set(),base:null,own:''};
// a shirt or tee is its own layer, so a knit can go over it; a coat is its own layer too, so it can go over a jacket or blazer
const trySlot=it=>{const s=slotOf(it);return s==='top'&&INNER_TOP.includes(it.category)?'inner':s==='outer'&&inCat(it,'coats')?'coat':s};
const TRY_SLOTS=['coat','outer','top','inner','dress','bottom','shoes','tie','belt','hat','scarf','glasses','watch','bag','jewelry','acc','other'];
const TRY_ROWS=[['coat'],['outer'],['top','inner'],['bottom','dress'],['shoes']],TRY_MAIN=TRY_ROWS.flat();
Object.assign(MQ_BOX,{outer:[100,64,146,186,'top'],top:[100,68,136,150,'top'],bottom:[100,186,96,240,'top'],shoes:[100,440,84,44,'bottom'],dress:[100,68,130,320,'top']});
const tryWorn=(on=TRY.on)=>TRY_SLOTS.map(s=>[s,itemById(on[s])]).filter(x=>x[1]).sort((a,b)=>(a[0]==='inner'?-1:0)-(b[0]==='inner'?-1:0));

/* ---------- the figure (all numbers are pixels of the 440×1250 model photo, drawn 8 above the figure's top) ---------- */
const SHOE_Y=1262,HEM_Y=1186;// where the soles stand and where long trousers end over shoes
const FG={W:640,H:1330,ox:108,oy:44,cx:238,mw:440,mh:1250,up:8};
const tryPoly=(x,l)=>{x.beginPath();l.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath()};
const HAND_L=[[44,612],[96,612],[92,640],[99,652],[108,668],[111,684],[114,700],[114,722],[101,729],[110,748],[104,760],[44,760]],HAND_R=[[428,612],[380,612],[377,640],[368,654],[360,668],[356,690],[350,710],[351,722],[363,730],[363,760],[428,760]];
const ARM_L=[[0,300],[118,300],[121,390],[114,440],[110,470],[106,500],[102,540],[98,580],...HAND_L.slice(1,-1),[0,760]],ARM_R=[[440,300],[352,300],[356,390],[362,440],[370,480],[376,520],[381,570],...HAND_R.slice(1,-1),[440,760]];
// the mannequin's parts: arms and hands apart from the body, so a hand can sit where a sleeve ends
const mirror=l=>l.map(([a,b])=>[476-a,b]),MQ_ARM=[[0,150],[131,196],[131,330],[134,420],[126,520],[117,640],[117,720],[0,720]],MQ_HAND=[[0,551],[122,551],[117,640],[117,720],[0,720]],MQ_TORSO=[[90,-20],[386,-20],[386,160],[345,206],[343,330],[338,420],[352,640],[124,640],[138,420],[133,330],[131,206],[90,160]],WRIST=[77,390,561];
async function tryBase(){if(TRY.base)return TRY.base;const own=!!TRY.own,im=await loadImg(TRY.own||'mannequin.webp'),c=mkCanvas(FG.mw,FG.mh),x=c.getContext('2d');
 // someone's own photo: head to toe fills the same height, centred on the same line
 if(own){const s=FG.mh/im.naturalHeight,w=im.naturalWidth*s;x.drawImage(im,FG.cx-w/2-6,0,w,FG.mh)}else x.drawImage(im,0,0);
 FT=own?FIT_OWN:FIT_MQ;BODY=FT.body;shapeCache.clear();return TRY.base=c}

/* ---------- fitting a garment to the body ----------
   A closet photo shows the piece flat, sleeves spread. The outline is read row by row, then every row is reshaped so the
   shoulders, chest, sleeves, waist and legs land on the model's own; `ease` keeps a jacket roomier than a knit, a knit than a shirt. */
const curve=pts=>y=>{if(y<=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++)if(y<=pts[i][0]){const[a,b]=pts[i-1],[c,d]=pts[i];return b+(d-b)*(y-a)/(c-a)}return pts[pts.length-1][1]};
const clampN=(v,a,b)=>Math.max(a,Math.min(b,v)),mixN=(a,b,k)=>a+(b-a)*k,easeN=k=>{k=clampN(k,0,1);return k*k*(3-2*k)};
// half widths of the model around its centre line
const BODY_OWN={arm:curve([[150,46],[176,52],[190,74],[205,103],[222,131],[240,149],[262,162],[300,173],[345,181],[372,184],[440,182],[508,190],[560,188],[610,184],[700,184]]),
 armIn:curve([[330,118],[396,122],[440,128],[476,137],[508,138],[540,145],[600,150],[640,152]]),torso:curve([[330,115],[400,110],[480,108],[560,112],[620,120],[680,132],[760,138],[900,142],[1100,152]]),
 hip:curve([[588,106],[640,123],[700,134],[760,136],[850,134],[950,132],[1100,127],[1200,124]])};
const BODY_MQ={arm:curve([[150,38],[168,43],[180,60],[192,84],[204,115],[216,140],[228,150],[240,155],[264,161],[300,165],[360,168],[420,174],[480,180],[540,178],[600,178]]),armIn:curve([[330,106],[390,114],[450,119],[480,123],[510,128],[540,134],[570,140],[600,146]]),
 torso:curve([[330,103],[420,96],[450,96],[510,102],[570,108],[630,113],[720,110],[900,112],[1100,120]]),hip:curve([[500,101],[540,105],[600,111],[660,112],[750,103],[840,96],[960,103],[1080,92],[1200,95]])};
// where the clothes end on each figure: waist, trouser top and seat, sleeve ends, lowest and highest hem of each layer
const FIT_OWN={body:BODY_OWN,waist:606,top:590,half:110,seat:[728,764],cuff:[636,656],short:[340,430],hem:{dress:[800,1080],long:[880,1080],outer:[655,765],top:[640,692],inner:[648,704]}},
 FIT_MQ={body:BODY_MQ,waist:548,top:504,half:104,seat:[640,676],cuff:[572,592],short:[330,400],hem:{dress:[740,1060],long:[860,1080],outer:[596,712],top:[572,628],inner:[590,650]}};
let FT=FIT_MQ,BODY=BODY_MQ;
// a piece can carry a generated picture of it being worn; the closed jacket still uses the plain photo
// it.worn: the piece photographed on a body; ignored once the piece gets a new photo
const wornTag=s=>s.length+':'+s.slice(-12),wornOf=it=>it.worn&&(!it.wornOf||it.wornOf===wornTag(it.img||''))?it.worn:'';
/* it.wp: every way a piece is worn, one picture each: o open · c closed · f every button closed (else c closes the middle one) ·
   n a formal shirt with its top button open · t the shirt closed with a green stand-in tie under its collar · a an accessory on
   the mannequin's own hand (`at`: its wrist and scale, in pixels of a picture `h` high, so a sharper copy still fits) ·
   g a pair of gloves on two hands. `of` ties them to the piece's photo, like wornOf. */
const wpOf=(it,k)=>{const p=it?.wp;return p&&p[k]&&(!p.of||p.of===wornTag(it.img||''))?p[k]:''};
const tryPic=(it,s,o={})=>{if(s==='coat'||s==='outer')return (s==='coat'?(o.coat??o.open):o.open)!==false?wpOf(it,'o')||wornOf(it)||it.img:s==='coat'&&o.full&&wpOf(it,'f')||wpOf(it,'c')||it.img;
 return s==='inner'&&(o.tie&&wpOf(it,'t')||!o.shut&&wpOf(it,'n'))||wpOf(it,'a')||wpOf(it,'g')||wornOf(it)||it.img};
const shapeCache=new Map();
async function tryShape(it,src=it.img){const k=it.id+':'+(src===it.img?'p':'w')+wornTag(src);if(shapeCache.has(k))return shapeCache.get(k);const im=await loadImg(src),iw=im.naturalWidth,ih=im.naturalHeight,q=Math.min(1,900/Math.max(iw,ih)),w=Math.max(8,Math.round(iw*q)),h=Math.max(8,Math.round(ih*q)),c=mkCanvas(w,h),x=c.getContext('2d',{willReadFrequently:true});
 x.drawImage(im,0,0,w,h);const d=x.getImageData(0,0,w,h).data,on=(a,b)=>d[(b*w+a)*4+3]>90;let x0=w,x1=0,y0=h,y1=0;
 for(let b=0;b<h;b++){let n=0,l=-1,r=0;for(let a=0;a<w;a++)if(on(a,b)){n++;if(l<0)l=a;r=a}if(n>2){if(l<x0)x0=l;if(r>x1)x1=r;if(b<y0)y0=b;y1=b}}
 if(x1<=x0){x0=0;x1=w-1;y0=0;y1=h-1}const o={im,d,w,h,x0,y0,bw:x1-x0+1,bh:y1-y0+1,sx:x0/q,sy:y0/q,sw:(x1-x0+1)/q,sh:(y1-y0+1)/q};o.r=o.bw/o.bh;if(src===wornOf(it)&&(it.category==='coats'||it.category==='blazers'))tryClean(o);o.mid=(x0+x1)/2;o.worn=src!==it.img;o.tied=src===wpOf(it,'t');shapeCache.set(k,o);return o}
// a generated coat or blazer can keep a trace of the magenta backdrop in its folds: it takes the darkness of the fold instead
function tryClean(o){const{d,w,h}=o;let n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]&&Math.min(d[i],d[i+2])-d[i+1]>9){const g=d[i+1];d[i]=Math.min(d[i],g*1.25);d[i+2]=Math.min(d[i+2],g*.9);n++}if(n){const c=mkCanvas(w,h);c.getContext('2d').putImageData(new ImageData(d,w,h),0,0);Object.assign(o,{im:c,sx:o.x0,sy:o.y0,sw:o.bw,sh:o.bh})}}
// outline per side: body edge, sleeve start, outer edge (pixels from the middle), for every row
function tryOutline(g){if(g.ol)return g.ol;const{d,w,bh,y0,bw}=g,H=bw/2,min=Math.max(2,Math.round(bw*.008)),on=(a,b)=>a>=0&&a<w&&d[(b*w+a)*4+3]>90;
 const side=s=>{const out=new Float32Array(bh),te=new Float32Array(bh),si=new Float32Array(bh),inn=new Float32Array(bh);
  for(let r=0;r<bh;r++){const b=y0+r;let u=0,first=-1,end=-1,st=-1,last=0,run=0;for(;u<=H+1;u++){if(on(Math.round(g.mid+s*u),b)){if(first<0)first=u;else if(end<0&&run>=min&&last-first>H*.2){end=last;st=u}else if(end<0&&run>=min&&last-first<=H*.2){first=u}last=u;run=0}else run++}
   out[r]=last;inn[r]=first<0?0:first;te[r]=end<0?0:end;si[r]=end<0?0:st}
  // lowest point of the sleeve
  const n=H*.66;let cuff=0;for(let r=bh-1;r>=0;r--)if(out[r]>H-Math.max(3,H*.3)&&out[r]>0){cuff=r;break}
  // on a worn picture, or a long coat laid flat, the arms hang: the cuff is where the outline drops from the sleeve back to the body
  if((g.worn||g.r<.72)&&bh>40){let mx=0;for(let r=Math.round(bh*.2);r<bh;r++)mx=Math.max(mx,out[r]);const hs=[...out.slice(Math.round(bh*.9),Math.round(bh*.98))].sort((a,b)=>a-b)[Math.round(bh*.04)]||0;if(mx-hs>H*.06)for(let r=bh-1;r>bh*.2;r--)if(out[r]>hs+(mx-hs)*.55){cuff=r;break}}
  const gaps=[...te.keys()].filter(r=>te[r]&&r>bh*.3);let body=0;if(gaps.length>bh*.05)body=gaps.map(r=>te[r]).sort((a,b)=>a-b)[gaps.length>>1];
  else if(cuff<bh*.92){let m=0,k=0;for(let r=Math.min(bh-2,cuff+Math.round(bh*.03));r<bh*.985;r++){m+=out[r];k++}body=k?m/k:H*.62}else body=H*.62;
  return {out,te,si,inn,cuff,body,gap:gaps.length>bh*.05}};
 const L=side(-1),Rr=side(1),smooth=(f,n)=>{const o=new Float32Array(f.length);for(let i=0;i<f.length;i++){let s=0,k=0;for(let j=Math.max(0,i-n);j<=Math.min(f.length-1,i+n);j++){s+=f[j];k++}o[i]=s/k}return o},n=Math.round(bh*.008)+1;
 L.out=smooth(L.out,n);Rr.out=smooth(Rr.out,n);const wide=r=>(L.out[r]+Rr.out[r])/2,at=Math.round(bh*.22);let sf=0;while(sf<at&&wide(sf)<wide(at)*.72)sf++;
 return g.ol={L,R:Rr,sf,wide,sleeveless:!L.gap&&!Rr.gap&&g.r<.8&&wide(Math.round(bh*.16))>=wide(Math.round(bh*.85))*.845}}
const FITW=520;
function tryPaint(H,y0,fn){const c=mkCanvas(FITW,Math.max(1,Math.ceil(H))),x=c.getContext('2d'),im=x.createImageData(c.width,c.height),o=im.data;fn((g,X,Y,sx,sy,al)=>{const{d,w,h}=g;if(sx<0||sy<0||sx>w-1||sy>h-1)return;const a=sx|0,b=sy|0,fx=sx-a,fy=sy-b,i=(b*w+a)*4,j=a<w-1?4:0,k=b<h-1?w*4:0,q=(Y*FITW+X)*4;
  const w0=(1-fx)*(1-fy)*d[i+3],w1=fx*(1-fy)*d[i+j+3],w2=(1-fx)*fy*d[i+k+3],w3=fx*fy*d[i+j+k+3],A=w0+w1+w2+w3;if(A<1)return;for(let n=0;n<3;n++)o[q+n]=(d[i+n]*w0+d[i+j+n]*w1+d[i+k+n]*w2+d[i+j+k+n]*w3)/A;o[q+3]=A*al});x.putImageData(im,0,0);return c}
/* Under a jacket nothing of a top hangs out below the jacket's hem; its size and shape stay as they are. */
function tryUnder(p,hem){const k='h'+hem,memo=p.un||(p.un={});if(memo[k])return memo[k];if(p.hem<=hem)return memo[k]=p;const c=mkCanvas(p.c.width,Math.max(1,Math.ceil(hem-p.y)));c.getContext('2d').drawImage(p.c,0,0);return memo[k]={...p,c,h:c.height,hem,un:null}}
/* An open coat over a jacket is worn wider, so the jacket's lapels show: each half is eased away from the middle below the collar
   (a negative `by` draws the halves together, for the jacket underneath). */
function trySpread(p,by){const k='sp'+by;if(p[k])return p[k];const c=p.c,M=c.width/2,o=mkCanvas(c.width,c.height),x=o.getContext('2d'),at=y=>by*easeN((y-176)/130);x.imageSmoothingQuality='high';
 for(let r=0;r<c.height;r++){const d=at(p.y+r),a=Math.max(0,-d),f=Math.max(0,d),w=M-f,b=a*M/(M+a);x.drawImage(c,0,r,M-b,1,0,r,w,1);x.drawImage(c,M+b,r,M-b,1,M+f,r,w,1)}
 return p[k]={...p,c:o,un:null,hand:p.hand?.map(([X,Y])=>{const u=Math.abs(X-FG.cx);return[X+Math.sign(X-FG.cx)*at(Y)*(1-u/M),Y]})}}
const LONG_COAT=/coat|trench|parka|بالطو|معطف/i,EASE={inner:3,top:5,dress:4,outer:10};
/* A generated picture already shows the piece on a body, so it keeps its own folds: it is only scaled and set on the shoulders,
   and the sleeves drift to where the model's wrists are. */
function tryWornMq(g,it,slot){const memo=g.fit||(g.fit={});if(memo.m)return memo.m;const ol=tryOutline(g),{bh}=g,outer=slot==='outer',long=outer&&(it.category==='coats'||bh>g.bw*1.45),less=ol.sleeveless&&!outer;
 const chest=ol.wide(Math.round(bh*(long?.2:.32)));let sh=0;while(sh<bh*.3&&ol.wide(sh)<chest*.74)sh++;
 const cuffR=Math.max(ol.L.cuff,ol.R.cuff),E={inner:2,top:6,dress:3,outer:12}[slot]||4;let S=((less?112:164)+E)/Math.max(1,chest);
 // short sleeves stand away from the arms, so there the body of the piece gives the size
 if(!less&&208+(cuffR-sh)*S<480)S=clampN((108+E)/Math.max(1,ol.wide(Math.round(bh*.72))),S,S*1.3);// a coat reaches as far down as the real one does: it.len is its length in cm, on a figure of 189 cm
 if(it.len&&outer)S=clampN((753+(it.len-122.5)*6.54)/(bh-sh),S*.86,S*1.22);
 // the length never makes a coat wider: across the chest it stays the size it is worn
 const V=it.len&&long?Math.min(S,181/Math.max(1,chest)):S;
 const y=Math.max(208-sh*S,outer?134:150),sleeve=less?0:y+cuffR*S>480?1:2,H=bh*S,W=(g.bw+2)*V,q=g.sw/g.bw;
 const c=mkCanvas(FITW,Math.ceil(H)+1),x=c.getContext('2d');x.imageSmoothingQuality='high';if(g.tied)x.drawImage(tryTied(g).im,g.x0,g.y0,g.bw,g.bh,FITW/2-(g.mid-g.x0)*V,0,g.bw*V,H);else x.drawImage(g.im,g.sx,g.sy,g.sw,g.sh,FITW/2-(g.mid-g.x0)*V,0,g.bw*V,H);
 // the middle of each sleeve's end: the hand goes there
 const hand=[ol.L,ol.R].map((sd,i)=>{const r=Math.max(0,sd.cuff-Math.round(bh*.02)),o=sd.out[r]*V,w=clampN(sd.si[r]?o-sd.si[r]*V:40,30,54);return[FG.cx+(i?1:-1)*(o-w/2),y+sd.cuff*S]});
 return memo.m={c,sc:S,x:FG.cx-FITW/2,y,w:FITW,h:H,cuff:sleeve?y+cuffR*S:0,hand,long:sleeve===1,sleeveless:!sleeve,hem:y+H,worn:true}}
function tryWornUpper(g,it,slot){if(!TRY.own)return tryWornMq(g,it,slot);const memo=g.fit||(g.fit={});if(memo.w)return memo.w;const ol=tryOutline(g),{bh}=g,outer=slot==='outer',long=outer&&(it.category==='coats'||bh>g.bw*1.45);let e={inner:-3,top:1,dress:0,outer:7}[slot]||1;
 let m=0;for(let r=0;r<bh;r++)m=Math.max(m,ol.wide(r));const cuffR=Math.max(ol.L.cuff,ol.R.cuff),sl=g.r>.62||long,at=cuffR/bh,less=ol.sleeveless&&!outer;
 // shoulder line: where the outline first gets as wide as the shoulders
 const chest=ol.wide(Math.round(bh*(long?.2:.32)));if(slot==='inner'&&cuffR<bh*.6)e=5;let sh=0;while(sh<bh*.3&&ol.wide(sh)<chest*.74)sh++;
 const S=(less?134+e:173+e)/Math.max(1,chest),wy=202-sh*S;let Sy=S;const cuff0=wy+cuffR*S,sleeve=less?0:cuff0>500?1:2;
 if(sleeve===1)Sy=clampN(S*(642-202)/Math.max(1,cuff0-202),S*.86,S*1.16);if(202+(bh-sh)*Sy<640)Sy=Math.min(S*1.24,438/(bh-sh));// the collar stays under the chin; a piece photographed from the back has no neck opening and sits a little lower
 const back=g.d[((g.y0+Math.round(bh*.03))*g.w+Math.round(g.mid))*4+3]>90,Y0=Math.max(202-sh*Sy,outer?128:back?180:153);let hb=bh-1;while(hb>bh*.6&&!(ol.L.out[hb]&&g.d[((g.y0+hb)*g.w+Math.round(g.mid-g.bw*(outer?.2:.1)))*4+3]>90))hb--;Sy=Math.max(Sy,Math.min(Sy*1.1,(604-Y0)/hb));if(sleeve===2&&!outer)Sy=Math.max(Sy,Math.min(Sy*1.18,(384-Y0)/Math.max(1,cuffR)));const H=bh*Sy,cuffY=sleeve?Y0+cuffR*Sy:0;
 const c=tryPaint(H+1,Y0,px=>{for(let Y=0;Y<=H;Y++){const r=clampN(Y/Sy,0,bh-1),y=Y0+Y,i=r|0;for(const[s,sd] of [[-1,ol.L],[1,ol.R]]){
   // move the sleeve in or out so its edge follows the model's arm; the body of the piece keeps its place
   const j=Math.min(i,Math.max(0,sd.cuff-Math.round(bh*.03))),out=sd.out[i]*S,oj=sd.out[j]*S,on=sleeve===1&&y>260&&i<=sd.cuff+2,raw=on?BODY.arm(Y0+j*Sy)+e*.6+3-oj:0,dx=(raw>12?12*Math.max(0,1-(raw-12)/24):Math.max(raw,-64))*easeN((y-250)/90),b0=Math.min(oj*.62,sd.te[i]?sd.te[i]*S:sd.te[j]?sd.te[j]*S:oj*.62);
   const lim=Math.max(out,out+dx)+2;for(let u=s>0?1:0;u<=lim&&u<FITW/2;u++){const k=out+dx>b0?clampN((u-b0)/Math.max(1,out+dx-b0),0,1):0,src=u-dx*k;px(g,Math.round(FITW/2+s*u),Y,g.mid+s*src/S,g.y0+r,1)}}}});
 return memo.w={c,x:FG.cx-FITW/2,y:Y0,w:FITW,h:H,cuff:cuffY,long:sleeve===1,sleeveless:!sleeve,hem:Y0+H,worn:true}}
function tryUpper(g,it,slot,open=false){if(g.worn||!TRY.own)return tryWornUpper(g,it,slot);const key=slot+(open?'o':''),memo=g.fit||(g.fit={});if(memo[key])return memo[key];const ol=tryOutline(g),e=EASE[slot],outer=slot==='outer',{bh}=g,long=outer&&(it.category==='coats'||g.r<.62&&LONG_COAT.test(it.name||''));
 const S=(150+e)/Math.max(1,ol.wide(Math.min(bh-1,ol.sf+Math.round(bh*.07)))),hN=S*bh,sf=ol.sf/bh,Y0=clampN(214-sf*hN,132,outer?180:186),lim=FT.hem[long?'long':slot],hem=clampN(Y0+hN,...lim);
 const nat=Math.max(ol.L.cuff,ol.R.cuff)/bh*hN+Y0,sleeve=ol.sleeveless&&!outer?0:nat>500?1:2,cuffY=sleeve===1?clampN(nat,FT.cuff[0],FT.cuff[1]+(outer?4:0)):sleeve===2?clampN(nat,...FT.short):0;
 const bottom=Math.max(hem,cuffY),fT=curve([[Y0,0],[214,Math.max(.001,sf)],[hem,1]]),SK=side=>curve([[Y0,0],[214,Math.max(.001,sf)],[cuffY,side.cuff/bh],[cuffY+60,Math.min(1,side.cuff/bh+.12)]]);
 const c=tryPaint(bottom-Y0+2,Y0,px=>{for(const[s,sd] of [[-1,ol.L],[1,ol.R]]){const fS=sleeve?SK(sd):fT;for(let Y=0;Y<bottom-Y0+1;Y++){const y=Y0+Y,rt=clampN(fT(y)*bh,0,bh-1),rs=clampN(fS(y)*bh,0,bh-1),it_=rt|0,is=rs|0,has=sleeve&&y<=cuffY,al=easeN((y-285)/65);
   if(y>hem+1&&!has)continue;const op=open?16+36*Math.pow(clampN((y-172)/190,0,1),.8)+clampN((y-362)/40,0,10):0;
   let out=sd.out[is],body=Math.min(sd.te[it_]||sd.body,sd.out[it_]),tT=BODY.torso(y)+clampN(body*S-BODY.torso(y),e*.6,e*1.5),oT;
   if(sleeve){oT=BODY.arm(y)+clampN(out*S-BODY.arm(y),y<230?-14:e*.7,sleeve===2?e+16:e+6);tT=mixN(oT*.7,tT,al);body=mixN(sd.out[is]*.7,body,al)}
   else{oT=tT=y<330?Math.min(BODY.arm(y)+2,mixN(112,BODY.torso(330)+e,easeN((y-240)/90))):tT;body=sd.out[it_]}
   const gapped=has&&y>335&&sd.si[is]>0,aI=gapped?Math.max(tT,BODY.armIn(y)-e*.7):tT,sI=gapped?sd.si[is]:body,edge=has?oT:tT;if(y>hem+1){/* only the sleeves are left */}
   for(let u=0;u<=edge;u++){const X=Math.round(FITW/2+s*u);if(s>0&&!u)continue;let su,row;
    if(u<=tT){if(u<op||y>hem+1)continue;su=body*(u-op)/Math.max(1,tT-op);row=has&&!gapped?mixN(rt,rs,easeN((u-tT+34)/34)):rt}
    else{if(!has||u<aI)continue;su=mixN(sI,out,(u-aI)/Math.max(1,oT-aI));row=rs}
    px(g,X,Y,g.mid+s*su,g.y0+row,!has||gapped&&u<=tT?clampN(edge-u+.5,0,1)||1:1)}}}});
 return memo[key]={c,x:FG.cx-FITW/2,y:Y0,w:FITW,h:bottom-Y0,cuff:cuffY,long:sleeve===1,sleeveless:!sleeve,hem}}
function tryTrousers(g,shorts,shoes){const key='b'+(shorts?1:0)+(shoes?1:0),memo=g.fit||(g.fit={});if(memo[key])return memo[key];const ol=tryOutline(g),{bh,d,w}=g,Y0=FT.top-(g.worn&&TRY.own?10:0);
 // one scale for width and height, so the cut of the trousers stays their own
 if(!TRY.own){const S0=(FT.half+8)/Math.max(1,ol.wide(Math.round(bh*.03))),r=((shoes?HEM_Y:1206)-Y0)/bh/S0,S=S0*(shorts?1:r>1.1?1.1+(r-1.1)*.8:Math.max(r,.86)),top=Y0+(shorts?0:clampN((shoes?HEM_Y:1206)-Y0-bh*S,0,26)),hem=top+bh*S,c=mkCanvas(FITW,Math.ceil(bh*S)+1),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(g.im,g.sx,g.sy,g.sw,g.sh,FITW/2-(g.mid-g.x0)*S,0,g.bw*S,bh*S);return memo[key]={c,x:FG.cx-FITW/2,y:top,hem}}
 // the split between the legs, from the bottom up
 const inn=Array.from({length:bh},(_,r)=>Math.min(ol.L.inn[r],ol.R.inn[r]));let cr=Math.round(bh*.97);while(cr>bh*.2&&inn[cr]>1)cr--;const split=cr<bh*.95&&cr>bh*.2,cf=split?cr/bh:shorts?.6:.34;
 const S=FT.half/Math.max(1,ol.wide(Math.round(bh*.03))),hN=S*bh,hem=shorts?clampN(Y0+hN,TRY.own?815:760,TRY.own?885:850):shoes?HEM_Y:1192,cY=clampN(Y0+cf*hN,FT.seat[0],FT.seat[1]+(shorts?6:0)),f=curve([[Y0,0],[cY,cf],[hem,1]]);
 const c=tryPaint(hem-Y0+2,Y0,px=>{for(const[s,sd] of [[-1,ol.L],[1,ol.R]])for(let Y=0;Y<=hem-Y0;Y++){const y=Y0+Y,r=clampN(f(y)*bh,0,bh-1),i=r|0,B=BODY.hip(y),out=sd.out[i],oT=B+clampN(out*S-B,2,y<FT.seat[1]?9:mixN(9,30,easeN((y-FT.seat[1])/300))),iS=y>cY?sd.inn[i]:0,iT=iS?clampN(iS*S,1,46):0;
   for(let u=0;u<=oT+1;u++){const al=Math.min(1,oT+1-u,iT?u+1-iT:1);if(s>0&&!u||al<=0)continue;px(g,Math.round(FITW/2+s*u),Y,g.mid+s*mixN(iS,out,clampN((u-iT)/Math.max(1,oT-iT),0,1)),g.y0+r,al)}}});
 return memo[key]={c,x:FG.cx-FITW/2,y:Y0,hem}}
const trySolid=(g,w,h)=>{const c=mkCanvas(Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));c.getContext('2d').drawImage(g.im,g.sx,g.sy,g.sw,g.sh,0,0,c.width,c.height);return c};
const tryTint=(c,col)=>{const x=c.getContext('2d');x.globalCompositeOperation='source-atop';x.fillStyle=col;x.fillRect(0,0,c.width,c.height);x.globalCompositeOperation='source-over';return c};

/* A tie is photographed folded flat, so it is never pasted as it is. Its cloth is read once (the wide blade without the tail
   behind it, repeated along its own pattern), then laid on a fixed tied shape: a knot, a dimple and a blade that widens to the tip. */
function tryTie(g,cloth){if(g.tie)return cloth?g.cloth:g.tie;const{d,w,bh,y0}=g,N=48,ed=[];for(let r=0;r<bh;r++){let a=-1,b=-1;for(let x=0;x<w;x++)if(d[((y0+r)*w+x)*4+3]>128){if(a<0)a=x;b=x}ed.push([a,b])}
 const mid=(k,f,t)=>{const l=ed.slice(Math.round(bh*f),Math.round(bh*t)).map(e=>e[k]).sort((p,q)=>p-q);return l[l.length>>1]},A=mid(0,.68,.8),B=mid(1,.68,.8),bw=Math.max(4,B-A),keep=Math.abs(mid(0,.05,.25)-A)<=Math.abs(mid(1,.05,.25)-B)?0:1;
 let tip=bh-1;while(tip>bh*.5&&ed[tip][1]-ed[tip][0]<bw*.93)tip--;const q=bw/N,H=Math.floor(bh/q),top=Math.ceil(H*.03),full=Math.floor(tip/q)-2,T=new Float32Array(N*H*4);
 for(let v=0;v<H;v++){const r=Math.min(bh-1,Math.round(v*q)),e=ed[Math.min(r,Math.floor(full*q))],W=bw*(1-.12*clampN(1-r/(bh*.7),0,1)),x0=keep?e[1]-W:e[0];for(let u=0;u<N;u++){const x=Math.round(x0+W*(.03+.94*(u+.5)/N)),i=((y0+r)*w+clampN(x,0,w-1))*4;for(let k=0;k<4;k++)T[(v*N+u)*4+k]=d[i+k]}}
 // the pattern's own repeat: the shift at which the cloth looks most like itself
 let P=Math.max(8,Math.round((full-top)*.5)),best=1e15;for(let p=Math.round((full-top)*.2);p<(full-top)*.75;p++){let e=0,n=0;for(let v=top;v+p<full;v+=2)for(let u=6;u<N-6;u+=3){const i=(v*N+u)*4,j=((v+p)*N+u)*4;e+=Math.abs(T[i]-T[j])+Math.abs(T[i+1]-T[j+1])+Math.abs(T[i+2]-T[j+2]);n++}if(n&&e/n<best){best=e/n;P=p}}
 const at=(u,v)=>{while(v<top)v+=P;const x=clampN(u,0,N-1.01),y=clampN(v,0,H-1.01),a=x|0,b=y|0,fx=x-a,fy=y-b,o=[0,0,0,0];for(const[i,j,m]of[[a,b,(1-fx)*(1-fy)],[a+1,b,fx*(1-fy)],[a,b+1,(1-fx)*fy],[a+1,b+1,fx*fy]])for(let k=0;k<4;k++)o[k]+=T[(j*N+i)*4+k]*m;return o};
 g.cloth={at,N,H,mid:(top+full)/2};
 const Z=2,CW=120,CH=430,c=mkCanvas(CW*Z,CH*Z),x=c.getContext('2d'),im=x.createImageData(c.width,c.height),o=im.data,K0=12,K1=46,END=426,W1=46,sc=N/W1,rot=.62,cs=Math.cos(rot),sn=Math.sin(rot);
 const dot=(X,Y,p,sh,al)=>{const i=(Y*c.width+X)*4;for(let k=0;k<3;k++)o[i+k]=clampN(p[k]*sh,0,255);o[i+3]=255*al};
 for(let Y=0;Y<c.height;Y++){const y=Y/Z;for(let X=0;X<c.width;X++){const dx=X/Z-CW/2+.25,ax=Math.abs(dx);
  // the blade
  if(y>=K1-6&&y<=END){const k=clampN((y-K1)/(END-K1-26),0,1),hw=mixN(10,W1/2,Math.pow(k,.6)),al=clampN((hw-ax)*Z,0,1);if(al>0){const p=at(N/2+dx*sc,H-1-(END-y)*sc),A=p[3]/255*al;if(A>.02){const e=ax/hw,near=Math.max(0,1-(y-K1)/46),dim=near*Math.exp(-dx*dx/9)*.42,under=Math.max(0,1-(y-K1)/9)*.45;dot(X,Y,p,(1.06-.3*Math.pow(e,3))*(1-dim)*(1-under)+near*.1*Math.exp(-Math.pow((ax-6)/2.5,2)),A)}}}
  // the knot, its cloth turned across the blade's
  if(y>=K0&&y<=K1){const k=(y-K0)/(K1-K0),hw=mixN(18.5,11,k)+1.6*Math.sin(k*Math.PI),low=K1-1.5*Math.pow(ax/11,2),al=clampN((hw-ax)*Z,0,1)*clampN((low-y)*Z,0,1);if(al>0){const ry=y-(K0+K1)/2,p=at(N/2+(dx*cs-ry*sn)*sc,(top+full)/2+(dx*sn+ry*cs)*sc),e=ax/hw,cr=Math.exp(-Math.pow((dx-9+k*13)/1.3,2))*.13*(1-k);p[3]=255;dot(X,Y,p,1.12-.42*Math.pow(e,2.6)-.2*Math.pow(k,4)-.22*Math.pow(1-k,5)-cr,Math.max(al,o[(Y*c.width+X)*4+3]/255))}}}}
 x.putImageData(im,0,0);const k=TRY.own?1:.92;g.tie={c,x:FG.cx-CW*k/2,y:174,w:CW*k,h:CH*(TRY.own?1:.82)};return cloth?g.cloth:g.tie}
/* A formal shirt has a picture of itself with a plain green tie on. The green says exactly where a tie lies, collar leaves on top
   of it, and its light and dark are the folds: it is taken off the shirt and filled with the cloth of the tie being worn. */
function tryTied(g){if(g.cut)return g.cut;const{d,w,h}=g,sh=new Uint8ClampedArray(d),m=new Float32Array(w*h),L=[];
 for(let i=0,p=0;i<d.length;i+=4,p++){if(d[i+3]<40)continue;const gr=d[i+1],o=Math.max(d[i],d[i+2]),a=clampN((gr-o-8)/Math.max(26,gr*.5),0,1);if(a>0){m[p]=a*d[i+3]/255;sh[i+1]=o;if(a>.95)L.push(gr)}}
 // along the tie's edge the shirt takes the colour just beside it, so no green line is left
 for(let y=0;y<h;y++)for(let x=2;x<w-2;x++){const p=y*w+x;if(!m[p])continue;let k=1;while(k<12&&m[p-k]&&m[p+k])k++;if(k>=12)continue;const g0=m[p-k]?1:-1,X=clampN(x+g0*(k+3),0,w-1),j=(y*w+X)*4;if(d[j+3]>200&&!m[y*w+X])for(let n=0;n<3;n++)sh[p*4+n]=d[j+n]}
 L.sort((a,b)=>a-b);const row=[];let y0=-1,y1=0;for(let y=0;y<h;y++){let a=-1,b=-1;for(let x=0;x<w;x++)if(m[y*w+x]>.5){if(a<0)a=x;b=x}row.push(b-a>2?[a,b]:null);if(b-a>2){if(y0<0)y0=y;y1=y}}
 const c=mkCanvas(w,h);c.getContext('2d').putImageData(new ImageData(sh,w,h),0,0);let W=1;for(let y=y0;y<=y1;y++)if(row[y])W=Math.max(W,row[y][1]-row[y][0]);
 // the knot ends where the tie is narrowest near the top
 let k=y0,kn=1e9;for(let y=y0+Math.round(W*.45);y<y0+W*1.7;y++)if(row[y]&&row[y][1]-row[y][0]<kn){kn=row[y][1]-row[y][0];k=y}
 return g.cut={im:c,m,row,y0,y1,W,k,lit:L[Math.floor(L.length*.7)]||200}}
function tryTieOn(g,tg,p){const u=tryTied(g),key=tg,memo=u.memo||(u.memo=new Map());if(memo.has(key))return memo.get(key);const T=tryTie(tg,true),{d,w,h}=g,o=new Uint8ClampedArray(d.length),q=T.N/(u.W*1.02),cs=Math.cos(.62),sn=Math.sin(.62);
 for(let y=u.y0;y<=u.y1;y++){const r=u.row[y];if(!r)continue;const cx=(r[0]+r[1])/2;for(let x=Math.max(0,r[0]-4);x<Math.min(w,r[1]+5);x++){const j=y*w+x,al=u.m[j];if(al<=0)continue;const dx=x-cx,ry=y-(u.y0+u.k)/2,t=y<=u.k?T.at(T.N/2+(dx*cs-ry*sn)*q,T.mid+(dx*sn+ry*cs)*q):T.at(T.N/2+dx*q,T.H-1-(u.y1-y)*q),
   lum=d[j*4+1]/u.lit,s=clampN(al>.9?lum:Math.max(lum,.75),.25,1.18),i=j*4;for(let n=0;n<3;n++)o[i+n]=t[n]*s;o[i+3]=255*al}}
 const c=mkCanvas(w,h);c.getContext('2d').putImageData(new ImageData(o,w,h),0,0);const z=p.sc,f=mkCanvas(FITW,p.c.height),x=f.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,g.x0,g.y0,g.bw,g.bh,FITW/2-(g.mid-g.x0)*z,0,g.bw*z,g.bh*z);memo.set(key,f);return f}

/* Gloves are never pasted next to the figure: their leather is laid on the mannequin's own hands, with the hands' light on it. */
const tryGlove=it=>/glove|mitten|قفاز|جلافز|جلوفز|جوانتي/i.test((it.name||'')+' '+(it.nameAr||''));
// a pair photographed on two hands: the left half is one hand, the right half the other; the wrist sits a little under the sleeve
const GLOVE={h:140,up:13};
function tryGloveHand(k,g){const memo=g.fit||(g.fit={});if(memo['gl'+k])return memo['gl'+k];const{d,w}=g,m=Math.round(g.mid),on=(X,Y)=>d[(Y*w+X)*4+3]>90;let a=w,b=0,t=1e9,e=0;
 for(let Y=g.y0;Y<g.y0+g.bh;Y++)for(let X=k?m:g.x0;X<(k?g.x0+g.bw:m);X++)if(on(X,Y)){if(X<a)a=X;if(X>b)b=X;if(Y<t)t=Y;if(Y>e)e=Y}
 // the middle of its cuff goes on the middle of the wrist
 let l=w,r=0;const Y=Math.round(t+(e-t)*.08);for(let X=a;X<=b;X++)if(on(X,Y)){if(X<l)l=X;r=X}const s=GLOVE.h/(e-t+1),q=g.sw/g.bw,sx=X=>g.sx+(X-g.x0)*q,c=mkCanvas(FG.mw,FG.H),x=c.getContext('2d');x.imageSmoothingQuality='high';
 x.drawImage(g.im,sx(a),g.sy+(t-g.y0)*q,(b-a+1)*q,(e-t+1)*q,WRIST[k]-((l+r)/2-a)*s,WRIST[2]-GLOVE.up,(b-a+1)*s,GLOVE.h);return memo['gl'+k]=c}
// with a watch on, the end of the glove is turned back on itself just below the watch
function tryFold(c){const y0=WRIST[2]+26,b=13,f=mkCanvas(c.width,c.height),x=f.getContext('2d'),t=mkCanvas(c.width,b),q=t.getContext('2d');x.imageSmoothingQuality='high';
 x.save();x.beginPath();x.rect(0,y0+2,c.width,900);x.clip();x.drawImage(c,0,0);x.restore();
 q.save();q.translate(0,b);q.scale(1,-1);q.drawImage(c,0,y0-3,c.width,b,0,0,c.width,b);q.restore();q.globalCompositeOperation='source-atop';const g=q.createLinearGradient(0,0,0,b);g.addColorStop(0,'rgba(0,0,0,.28)');g.addColorStop(.25,'rgba(255,240,225,.16)');g.addColorStop(.8,'rgba(255,240,225,.08)');g.addColorStop(1,'rgba(0,0,0,.3)');q.fillStyle=g;q.fillRect(0,0,c.width,b);
 const X=WRIST[1],w=1.07;x.save();x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=4;x.shadowOffsetY=2;x.drawImage(t,0,0,c.width,b,X-X*w,y0,c.width*w,b);x.restore();return f}
function tryHand(k,g){if(g?.worn)return tryGloveHand(k,g);const key='hand'+k,memo=g?g.fit||(g.fit={}):TRY;if(memo[key]&&(g||memo.handOf===TRY.base))return memo[key];
 const c=mkCanvas(FG.mw,FG.H),x=c.getContext('2d'),cut=(cx,p)=>{cx.save();tryPoly(cx,k?mirror(p):p);cx.clip();cx.drawImage(TRY.base,0,-FG.up);cx.restore()};cut(x,MQ_HAND);
 if(!g){TRY.handOf=TRY.base;return TRY[key]=c}
 // a little thicker than the bare hand
 const f=mkCanvas(FG.mw,FG.H),y=f.getContext('2d');for(let a=0;a<12;a++)y.drawImage(c,Math.cos(a*Math.PI/6)*1.8,Math.sin(a*Math.PI/6)*1.6);
 const X=k?352:36,W=88,Y=532,H=162,one=trySolid(g,W,H*1.0),t=mkCanvas(W,H),tx=t.getContext('2d'),d=g.d;let r=0,gg=0,b=0,n=0;for(let i=0;i<d.length;i+=388)if(d[i+3]>240){r+=d[i];gg+=d[i+1];b+=d[i+2];n++}n=n||1;
 tx.fillStyle=`rgb(${r/n|0},${gg/n|0},${b/n|0})`;tx.fillRect(0,0,W,H);
 // one glove of the pair, fingers down
 const half=g.r>.9?g.sw*.48:g.sw;tx.save();tx.translate(W/2,H/2);tx.rotate(Math.PI);tx.drawImage(g.im,g.sx+(k?0:g.sw-half),g.sy,half,g.sh,-W/2,-H/2,W,H);tx.restore();
 y.globalCompositeOperation='source-atop';y.drawImage(t,X,Y);y.globalCompositeOperation='multiply';for(let i=0;i<3;i++)y.drawImage(c,0,0);y.globalCompositeOperation='source-over';
 return memo[key]=f}

/* Glasses sit level on the eye line, halfway down the head and as wide as it is there: a soft shadow falls on the face below them
   and the arms go back round the sides of the head. */
function tryGlasses(x,g){const X=FG.cx-.5,Y=72,w=103,h=w/g.r,z=4,c=mkCanvas(w*z,h*z),p=c.getContext('2d');p.imageSmoothingQuality='high';p.drawImage(g.im,g.sx,g.sy,g.sw,g.sh,0,0,c.width,c.height);
 p.globalCompositeOperation='source-atop';const s=p.createLinearGradient(0,0,c.width,0);s.addColorStop(0,'rgba(0,0,0,.3)');s.addColorStop(.06,'rgba(0,0,0,0)');s.addColorStop(.94,'rgba(0,0,0,0)');s.addColorStop(1,'rgba(0,0,0,.3)');p.fillStyle=s;p.fillRect(0,0,c.width,c.height);
 x.save();x.imageSmoothingQuality='high';x.shadowColor='rgba(0,0,0,.38)';x.shadowBlur=6;x.shadowOffsetY=4;x.drawImage(c,X-w/2,Y-h/2,w,h);x.restore()}

// the hand that grips a bag, in the leather of the gloves being worn
function tryGripGlove(q,gl){const g=q.g,memo=g.gl||(g.gl=new Map());if(memo.has(gl))return memo.get(gl);const m=[0,0,0];let n=0;for(let i=0;i<gl.d.length;i+=388)if(gl.d[i+3]>240){for(let k=0;k<3;k++)m[k]+=gl.d[i+k];n++}
 const c=mkCanvas(g.w,g.h),x=c.getContext('2d'),q0=g.w/g.im.naturalWidth,to=Math.min(g.h,Math.round((q.at[1]+325)*q.k*q0)),d=new Uint8ClampedArray(g.d);for(let i=0;i<to*g.w*4;i+=4){const hi=Math.max(d[i],d[i+1],d[i+2]),lo=Math.min(d[i],d[i+1],d[i+2]);if(d[i+3]&&hi-lo<30&&hi>95)for(let k=0;k<3;k++)d[i+k]=m[k]/(n||1)*Math.pow(d[i+k]/235,2.2)*1.05}
 x.putImageData(new ImageData(d,g.w,g.h),0,0);const f=mkCanvas(g.im.naturalWidth,g.im.naturalHeight);f.getContext('2d').drawImage(c,0,0,f.width,f.height);const o={...g,im:f};memo.set(gl,o);return o}

/* A belt goes round the waist through the trousers' own loops: it follows the line of the waistband, turns away and darkens at the
   sides, stays inside the trousers' outline, and strips of the trousers' cloth pass over it as the loops. */
function tryBelt(g,q){const memo=g.belts||(g.belts=new Map());if(memo.has(q))return memo.get(q);const w=q.c.width,h=90,t=q.c.getContext('2d').getImageData(0,0,w,h),T=t.data,al=(X,Y)=>T[(Y*w+X)*4+3];
 let a=0,b=w-1;while(a<w&&al(a,16)<150)a++;while(b>a&&al(b,16)<150)b--;const wide=b-a+1;if(wide<120)return null;
 // the top line of the waistband, smoothed; the very ends are rounded off by the cut-out, so they take their neighbour's height
 const raw=[];for(let X=a;X<=b;X++){let Y=0;while(Y<40&&al(X,Y)<150)Y++;raw.push(Y)}for(let i=0;i<10;i++){raw[i]=raw[10];raw[wide-1-i]=raw[wide-11]}const line=raw.map((_,i)=>{let n=0,v=0;for(let k=-18;k<=18;k++){const y=raw[clampN(i+k,0,wide-1)];v+=y;n++}return v/n});
 // the belt photo levelled out on its own canvas, a little wider than the waist because it goes on round the back
 const m=wide/2,B=1.16,W2=wide*B,S=W2/g.sw,bh=Math.ceil(g.sh*S),z=3,bc=mkCanvas(W2*z,bh*z),bx=bc.getContext('2d');bx.imageSmoothingQuality='high';bx.drawImage(g.im,g.sx,g.sy,g.sw,g.sh,0,0,bc.width,bc.height);
 const o=mkCanvas(w,h+60),x=o.getContext('2d');x.translate(0,40);x.imageSmoothingQuality='high';const mid=line[m|0],turn=u=>Math.sign(u)*(Math.abs(u)<.6?Math.abs(u):.6+(B-.6)*(1-Math.sqrt(Math.max(0,1-Math.pow((Math.abs(u)-.6)/.4,2)))*1)*.75+(Math.abs(u)-.6)*.25);
 for(let i=0;i<wide;i++){const u0=turn((i-m)/m),u1=turn((i+1-m)/m),X0=(u0/B+1)/2*bc.width,X1=(u1/B+1)/2*bc.width,flat=easeN((Math.abs(i-m)/m-.3)/.3),y=mixN(mid,line[i],flat)+13-bh/2;x.drawImage(bc,clampN(X0,0,bc.width-1),0,Math.max(1,Math.min(X1,bc.width)-X0),bc.height,a+i,y+(i<2||i>wide-3?1.5:0),1,bh-(i<2||i>wide-3?3:0))}
 // the last columns squeeze a lot of the photo together: keep them inside the strap
 for(const i of [0,1,2,wide-3,wide-2,wide-1]){const X=a+i,r=a+(i<3?5:wide-6),e=o.getContext('2d').getImageData(r,0,1,h+60).data;let t0=0,t1=h+59;while(t0<t1&&e[t0*4+3]<128)t0++;while(t1>t0&&e[t1*4+3]<128)t1--;x.clearRect(X,-40,1,t0+1);x.clearRect(X,t1-40,1,h+60-t1)}
 x.globalCompositeOperation='source-atop';const sh=x.createLinearGradient(a,0,b,0);sh.addColorStop(0,'rgba(0,0,0,.6)');sh.addColorStop(.12,'rgba(0,0,0,.12)');sh.addColorStop(.25,'rgba(0,0,0,0)');sh.addColorStop(.75,'rgba(0,0,0,0)');sh.addColorStop(.88,'rgba(0,0,0,.12)');sh.addColorStop(1,'rgba(0,0,0,.6)');x.fillStyle=sh;x.fillRect(0,-40,w,h+60);x.globalCompositeOperation='source-over';
 // loops where the trousers have them (a pair of dark edges), else at the usual place
 // the buckle is where the belt is taller than its strap; no loop sits on it
 const tall=X=>{let n=0;for(let Y=g.y0;Y<g.y0+g.bh;Y++)if(g.d[(Y*g.w+X)*4+3]>128)n++;return n},ref=Math.min(tall(g.x0+Math.round(g.bw*.06)),tall(g.x0+Math.round(g.bw*.94)));let bk=0;for(let X=g.x0;X<g.x0+g.bw;X++)if(tall(X)>ref*1.08)bk=Math.max(bk,Math.abs(X-g.x0-g.bw/2)/(g.bw/2)*B);if(bk>.7)bk=.3;
 const L=(X,Y)=>{const i=(Y*w+X)*4;return T[i]+T[i+1]+T[i+2]},loops=[];for(const sd of [-1,1])for(const[lo,hi,def] of [[Math.max(.36,bk+.07),Math.max(.68,bk+.16),Math.max(.5,bk+.12)]]){let best=def,bs=0;for(let k=lo*m;k<hi*m;k++){const X=Math.round(a+m+sd*k);let v=0;for(let Y=0;Y<13;Y++){const yy=Math.round(line[clampN(X-a,0,wide-1)])+5+Y;v+=Math.max(0,L(X-9,yy)+L(X,yy)-2*L(X-5,yy))+Math.max(0,L(X,yy)+L(X+9,yy)-2*L(X+4,yy))}v/=13*3;if(v>bs){bs=v;best=k/m}}loops.push(Math.round(a+m+sd*(bs>14?best:def)*m))}
 const out=mkCanvas(w,h+60),y=out.getContext('2d');y.shadowColor='rgba(0,0,0,.5)';y.shadowBlur=3;y.shadowOffsetY=1.5;y.drawImage(o,0,0);y.translate(0,40);y.shadowColor='transparent';
 for(const X of loops){const Y=Math.round(line[clampN(X-a,0,wide-1)])+1,H=27,lp=mkCanvas(8,H),p=lp.getContext('2d');p.drawImage(q.c,X-4,Y+1,8,H-1,0,0,8,H);const gr=p.createLinearGradient(0,0,8,0);gr.addColorStop(0,'rgba(0,0,0,.42)');gr.addColorStop(.25,'rgba(255,255,255,.07)');gr.addColorStop(.7,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.45)');p.globalCompositeOperation='source-atop';p.fillStyle=gr;p.fillRect(0,0,8,H);p.fillStyle='rgba(0,0,0,.35)';p.fillRect(0,H-2,8,2);y.shadowColor='rgba(0,0,0,.55)';y.shadowBlur=3;y.shadowOffsetX=0;y.shadowOffsetY=1;y.drawImage(lp,X-4,Y);y.shadowColor='transparent'}
 memo.set(q,out);return out}
/* Under a long coat the trousers stay inside it: nothing of them shows beside the coat, and the legs come together below it as far as
   the coat's hem asks for, so they leave the coat from the inside. Returns the trousers and how far each leg moved. */
function tryUnderCoat(q,p){const w=p.c.width,h=p.c.height,m=w>>1,D=p.c.getContext('2d').getImageData(0,0,w,h).data,on=(s,u,r)=>D[(r*w+m+s*u)*4+3]>150,W=q.c.width,H=q.c.height,M=W>>1,T=q.c.getContext('2d').getImageData(0,0,W,H).data,has=(s,u,r)=>T[(r*W+M+s*u)*4+3]>120;
 const y0=Math.max(q.y,430),c=mkCanvas(W,H),x=c.getContext('2d'),move=[0,0],cut=[];
 [-1,1].forEach((s,i)=>{const E=[],lo=Math.min(h-1,Math.round(p.cuff?p.cuff-p.y+16:h*.7)),b=h-Math.round(h*.06);// above the rounded corners of the hem
  // the coat's own side, followed upwards from the hem: a sleeve that touches it does not count
  let e=0;for(let r=b;r>=0;r--){if(r>=lo){let u=m-2;while(u>0&&!on(s,u,r))u--;if(r<b-30&&e)u=clampN(u,e-3,e+3);e=u}else{let u=Math.round(e);if(on(s,u,r)){let k=0;while(k<2&&on(s,u+1,r)){u++;k++}if(k===2)u=Math.round(e)}else{let k=0;while(k<14&&u>0&&!on(s,u,r)){u--;k++}}e=u}E[r]=e}
  for(let r=b;r<h;r++)E[r]=E[b];
  const out=r=>{let u=M-1;while(u>0&&!has(s,u,r))u--;return u},inn=r=>{let u=0;while(u<M&&!has(s,u,r))u++;return u};
  const hr=clampN(Math.round(p.hem-q.y),0,H-1);let cr=H-6;while(cr>0&&inn(cr)>2)cr--;
  let gap=99;for(let r=hr;r<H-8;r+=6)gap=Math.min(gap,inn(r));let need=0;for(let r=Math.max(0,hr-14);r<Math.min(H-4,hr+40);r+=6)need=Math.max(need,out(r)-(E[b]-5));
  const d=clampN(Math.min(need,gap-3),0,26),rest=clampN(need-d,0,16),wide=Math.max(40,out(hr)-inn(hr)),k0=1-rest/wide;move[i]=d+rest*.5;
  for(let r=0;r<H;r++){const t=easeN(clampN((r-cr)/Math.max(40,hr-cr),0,1)),dx=d*t,k=1-(1-k0)*t,a=t?inn(r):0,Y=Math.round(q.y+r-p.y),lim=Y<b?(Y>=0?E[Y]-3:M):E[b]-3+(Y-b)*.28;if(lim<=0)continue;x.save();x.beginPath();if(s<0)x.rect(M-lim,r,lim,1);else x.rect(M,r,lim,1);x.clip();x.translate(M,0);x.scale(s,1);
   // each leg keeps its inner side; the row is read from the middle outwards
   const src=s<0?0:M,X=a-dx-a*k;x.translate(X,0);x.scale(k,1);if(s<0){x.scale(-1,1);x.drawImage(q.c,0,r,M,1,-M,r,M,1)}else x.drawImage(q.c,M,r,W-M,1,0,r,W-M,1);x.restore()}});
 return{c,move}}
// where a piece ends in the middle: sleeves can hang lower than the hem
/* A boxy tee under a vest comes down onto the shoulders, so it does not stand up above the vest. */
function tryLowIn(p,base){if(p.low)return p.low;const top=(c,X)=>{const d=c.getContext('2d').getImageData(X,0,1,Math.min(c.height,300)).data;let r=0;while(r*4<d.length&&d[r*4+3]<128)r++;return r},m=p.c.width>>1;let v=0,n=0;
 for(let u=66;u<=100;u+=2)for(const s of [-1,1]){v+=top(base,FG.cx+s*u)-FG.up-5-top(p.c,m+s*u)-p.y;n++}const d=Math.round(clampN(v/n,0,30));return p.low=d<3?p:{...p,y:p.y+d,hem:p.hem+d,cuff:p.cuff&&p.cuff+d,un:null,bh:0,low:null}}
/* A sleeveless knit lies on the shoulders of what is under it: its shoulder seams are drawn up onto that slope, from the armhole to the side of the neck,
   and the collar underneath stays inside its opening. `under` is that layer's canvas, `uy` where it starts, `um` its middle. */
function tryVestOn(p,under,uy,um,key,body){const k='vs'+key,memo=p.un||(p.un={});if(memo[k])return memo[k];const R=130,P=60,w=p.c.width,m=w>>1,
  tops=(c,mid)=>{const h=Math.min(c.height,300),W=c.width,d=c.getContext('2d').getImageData(0,0,W,h).data;return u=>{const X=mid+u;if(X<0||X>=W)return null;let r=0;while(r<h&&d[(r*W+X)*4+3]<128)r++;return r<h?r:null}},
  A=tops(under,um),N=body&&tops(body,FG.cx),B=tops(p.c,m),sh=[];let y0=1e4;for(let u=-112;u<=112;u++){const t=B(u);if(t!==null)y0=Math.min(y0,t)}
 for(const s of [-1,1]){// the slope of the shoulder, measured beside the collar and carried on up to the neck
  let n=0,a=0,b=0,c=0,e=0;for(let u=78;u<=112;u++){const t=A(s*u);if(t===null)continue;const y=Math.max(t+uy,N?(N(s*u)??0)-FG.up-7:0);n++;a+=u;b+=y;c+=u*u;e+=u*y}
  if(n<12)return memo[k]=p;const sl=clampN((n*e-a*b)/(n*c-a*a),.12,.55),i0=b/n-sl*a/n;let nk=0,ny=1e4;for(let u=20;u<80;u++){const t=B(s*u);if(t!==null&&t<ny-1){ny=t;nk=u}}
  const need=[];let last=0;for(let u=nk;u<=140;u++){const t=B(s*u);if(t!==null&&t-y0<52)last=clampN((t+p.y-(i0+sl*u-2+9*clampN((74-u)/26,0,1)))/(1-(t-y0)/R),0,P-6);need[u]=last}
  for(let u=0;u<nk;u++)need[u]=need[nk];for(let u=0;u<=m;u++){let v=0,q=0;for(let j=-4;j<=4;j++){v+=need[clampN(u+j,0,140)];q++}sh[m+s*u]=v/q}}
 const o=mkCanvas(w,p.c.height+P),x=o.getContext('2d');x.imageSmoothingQuality='high';const top=Math.max(0,y0-3),low=y0+R;x.drawImage(p.c,0,low,w,p.c.height-low,0,low+P,w,p.c.height-low);
 for(let X=0;X<w;X++){const v=sh[X]||0;x.drawImage(p.c,X,top,1,low-top,X,top+P-v,1,low-top+v)}
 return memo[k]={...p,c:o,y:p.y-P,h:p.h+P,un:null}}
function bodyHem(p){if(p.bh)return p.bh;const w=p.c.width,h=p.c.height,m=w>>1,d=p.c.getContext('2d').getImageData(0,0,w,h).data;let y=0;for(const u of [-76,-66,-50,0,50,66,76]){let r=h-1;while(r>0&&d[(r*w+m+u)*4+3]<128)r--;y=Math.max(y,r)}return p.bh=p.y+y}
/* A sweater worn inside the trousers: below the waistband its body is gone, only the sleeves go on. */
function tryKnitIn(p,waist){const k='ki'+waist,memo=p.un||(p.un={});if(memo[k])return memo[k];const w=p.c.width,h=p.c.height,m=w>>1,c=mkCanvas(w,h),x=c.getContext('2d');x.drawImage(p.c,0,0);const d=x.getImageData(0,0,w,h).data;
 for(let r=Math.max(0,Math.round(waist-p.y));r<h;r++){const f=u=>d[(r*w+m+u)*4+3]>60;let a=0,b=0;while(a>-118&&(f(a)||a>-40))a--;while(b<118&&(f(b)||b<40))b++;x.clearRect(m+a,r,b-a+1,1)}return memo[k]={...p,c,un:null}}
function midHem(p){if(p.mh)return p.mh;const h=p.c.height,d=p.c.getContext('2d').getImageData((p.c.width>>1)-3,0,1,h).data;let y=h-1;while(y>0&&d[y*4+3]<128)y--;return p.mh=p.y+y}
// first and last column of a fitted piece, row by row
function trySides2(p){if(p.ends)return p.ends;const w=p.c.width,h=p.c.height,d=p.c.getContext('2d').getImageData(0,0,w,h).data,o=[];for(let y=0;y<h;y++){let a=0,b=w-1;while(a<w&&d[(y*w+a)*4+3]<128)a++;while(b>a&&d[(y*w+b)*4+3]<128)b--;o.push(b-a>20?[a,b]:null)}return p.ends=o}

/* ---------- dressing: draws the figure with everything on, in the order it's worn ---------- */
// one shoe of a worn pair: its share of the picture and its size on the figure
function shoeFit(g){if(g.sf)return g.sf;const ol=tryOutline(g),q=g.sw/g.bw,inn=Math.min(...[...ol.L.inn].filter((v,i)=>v>0&&i>g.bh*.5),g.bw*.2),one=(g.bw/2-inn)*q,w=94,h=Math.min(190,w*g.sh/one);return g.sf={sw:one,w,h}}
// the middle of each trouser leg at the hem
function tryHem(q){if(q.mid)return q.mid;const w=q.c.width,m=w>>1,y=Math.max(0,q.c.height-16),d=q.c.getContext('2d').getImageData(0,y,w,1).data,side=s=>{let a=null,b=null;for(let u=1;u<m;u++)if(d[(m+s*u)*4+3]>120){a??=u;b=u}return a===null?66:clampN((a+b)/2,56,84)};return q.mid=[q.x+m-side(-1),q.x+m+side(1)]}
async function tryCompose(on,o={}){const base=await tryBase(),own=!!TRY.own,coatOpen=(o.coat??o.open)!==false;const worn=tryWorn(on),W={},po={...o,coat:coatOpen,tie:!own&&!!itemById(on.tie)};for(const [s,it] of worn){try{W[s]={it,g:await tryShape(it,own&&s!=='outer'&&s!=='coat'?wornOf(it)||it.img:tryPic(it,s,po))}}catch(e){console.warn(e)}}
 const cv=mkCanvas(FG.W,FG.H),x=cv.getContext('2d');x.imageSmoothingQuality='high';const spots={};
 if(o.bg){x.fillStyle=o.bg;x.fillRect(0,0,FG.W,FG.H)}
 x.translate(FG.ox,FG.oy);
 const shade=(b,y,a)=>{x.shadowColor=`rgba(0,0,0,${a})`;x.shadowBlur=b;x.shadowOffsetY=y},flat=()=>{x.shadowColor='transparent';x.shadowBlur=0;x.shadowOffsetY=0};
 const put=(c,X,Y,b=7,y=3,a=.3)=>{shade(b,y,a);x.drawImage(c,X,Y);flat()},mark=(s,X,Y)=>{spots[s]=[X,Y]};
 const clip=(p,fn)=>{x.save();tryPoly(x,p);x.clip();fn();x.restore()},model=()=>x.drawImage(base,0,-FG.up);
 for(const s of ['coat','outer','top','inner','dress'])if(W[s])Object.assign(W[s],{p:tryUpper(W[s].g,W[s].it,s==='coat'?'outer':s,s==='coat'?coatOpen:s==='outer'&&o.open!==false)});
 if(!own&&W.top?.g.worn&&W.top.p.sleeveless){let q=W.inner?.g.worn&&W.inner.p;if(q&&!q.long)q=W.inner.p=tryLowIn(q,base);W.top.p=q?tryVestOn(W.top.p,q.c,q.y,q.c.width>>1,W.inner.it.id,base):tryVestOn(W.top.p,base,-FG.up,FG.cx,'')}
 // from here on `outer` is the outermost piece and `mid` the jacket or blazer under a coat
 const can={coat:!!W.coat,open:!!W.outer,tuck:!!(W.bottom&&W.inner),knit:!!(W.bottom&&W.top)},midOpen=o.open!==false;if(W.coat){W.mid=W.outer;W.outer=W.coat;delete W.coat;
  if(W.mid&&coatOpen&&W.outer.g.worn){if(!wpOf(W.outer.it,'o'))W.outer.p=trySpread(W.outer.p,26);if(midOpen&&W.mid.g.worn)W.mid.p=trySpread(W.mid.p,wpOf(W.mid.it,'o')?-24:-8)}}
 const hemOf={},shortJ=Math.min(...[W.outer,W.mid].filter(q=>q&&q.p.long&&q.it.category!=='coats').map(q=>bodyHem(q.p)),1e4)%1e4;for(const k of ['top','inner'])if(W[k])hemOf[k]=bodyHem(W[k].p);
 for(const k of ['top','inner'])if(W[k]){const l=[W.outer,W.mid].filter(q=>q?.p.long).map(q=>bodyHem(q.p));if(l.length&&!(W.bottom&&k==='top'&&own))W[k].p=tryUnder(W[k].p,Math.min(...l)-8)}
 const cover=W.outer?.p.long?W.outer:W.mid?.p.long?W.mid:W.top?.p.long?W.top:W.inner?.p.long?W.inner:W.dress?.p.long?W.dress:null,upper=W.top||W.inner||W.dress,vest=W.outer&&!W.outer.p.long;
 const open=!!W.outer&&(can.coat?coatOpen:midOpen),shorts=W.bottom&&(W.bottom.it.category==='shorts'||W.bottom.g.r>.82);
 // under a short jacket nothing hangs out below its hem: the sweater goes into the trousers unless it is asked to stay out
 const knitIn=can.knit&&(o.knit??(shortJ&&hemOf.top>shortJ-6)),tucked=!!W.bottom&&!!(W.inner)&&(knitIn||(o.tuck??!!(shortJ&&hemOf.inner>shortJ-6||W.belt||W.tie||((W.mid||W.outer)?.it.category==='blazers'&&W.inner.it.category==='shirts')||(W.top&&W.inner.it.category==='shirts'))));if(knitIn)W.top.p=tryKnitIn(W.top.p,FT.top+20);
 const tied=!!(W.tie&&W.inner?.g.tied);
 // hands that hold or wear something have their own picture; the watch is laid over whichever hand is there
 const A=s=>{const q=W[s];return !own&&q&&wpOf(q.it,'a')&&q.it.wp.at?{g:q.g,at:q.it.wp.at,k:q.it.wp.h?q.g.im.naturalHeight/q.it.wp.h:1}:null},aBag=A('bag'),aRing=A('jewelry'),aWatch=A('watch'),H=[null,null];
 if(aBag)H[aBag.at[3]?1:0]=aBag;const ringOn=aRing&&!(W.acc&&tryGlove(W.acc.it))?(H[1]?0:1):-1;if(ringOn>=0&&!H[ringOn])H[ringOn]=aRing;const gloved=!own&&!!W.acc?.g.worn&&tryGlove(W.acc.it);if(aWatch&&!H[1]&&!gloved)H[1]=aWatch;

 // ground shadow, then the inside of an open jacket, behind everything
 const gs=x.createRadialGradient(0,0,0,0,0,1);gs.addColorStop(0,'rgba(0,0,0,.34)');gs.addColorStop(1,'rgba(0,0,0,0)');x.save();x.translate(231,W.shoes?SHOE_Y-22:1222);x.scale(190,22);x.fillStyle=gs;x.beginPath();x.arc(0,0,1,0,7);x.fill();x.restore();
 for(const l of [open&&W.outer,midOpen&&W.mid])if(l){const p=l.p,shut=!own&&wpOf(l.it,'c')||'',q=tryUpper(shut?await tryShape(l.it,shut):l.g,l.it,'outer'),c=mkCanvas(q.c.width,q.c.height),m=q.c.width>>1,k=Math.max(0,Math.round(500-q.y)),wd=shut?l===W.outer?96:80:74;c.getContext('2d').drawImage(q.c,0,0);
  // a coat spread over a jacket shows its back between the legs
  if(!shut&&l===W.outer&&W.mid&&q.c.height>k+8)c.getContext('2d').drawImage(q.c,m+50,k,40,q.c.height-k-8,m-54,k,108,q.c.height-k-8);tryTint(c,shut?'rgba(14,12,12,.7)':'rgba(12,12,14,.8)');const lb=Math.min(p.hem,q.hem)-8;x.save();tryPoly(x,[[FG.cx-40,p.y+10],[FG.cx+40,p.y+10],[FG.cx+wd,p.y+130],[FG.cx+wd,lb],[FG.cx-wd,lb],[FG.cx-wd,p.y+130]]);x.clip();x.drawImage(c,q.x,q.y);x.restore()}
 const shoeH=W.shoes?(W.shoes.g.worn?shoeFit(W.shoes.g).h:W.shoes.g.r>1.85?Math.min(96,142/W.shoes.g.r):Math.min(168,238/W.shoes.g.r)):0,legY=W.shoes?SHOE_Y-2-shoeH+Math.min(26,shoeH*.4):1244;
 // the model: only the parts the clothes leave visible
 const mq=!own,held=[];
 if(mq){const slv=cover||W.outer&&!upper?999:Math.max(0,...['top','inner','dress'].map(k=>W[k]?.p.cuff||0));if(slv)clip(MQ_TORSO,model);else clip([[0,-20],[440,-20],[440,520],[0,520]],model);
  if(!cover){const y=slv<999?slv-34:0,a=slv?[[0,y],[131,y],...MQ_ARM.filter(q=>q[1]>y)]:MQ_ARM;for(const k of [0,1]){const l=H[k]||gloved?a.filter(q=>q[1]<560).concat(H[k]===aRing?[[124,575],[0,575]]:[[124,561],[0,561]]):a;clip(k?mirror(l):l,model)}}}
 else if(!upper)clip([[46,150],[430,150],[430,374],[356,374],[372,650],[99,650],[120,374],[46,374]],model);
 else if(!cover&&upper.p.sleeveless)clip([[46,180],[430,180],[430,374],[352,374],[318,240],[158,240],[121,374],[46,374]],model);
 if(!W.bottom&&!W.dress)clip(mq?[[118,500],[358,500],[358,850],[118,850]]:[[97,636],[374,636],[376,850],[95,850]],model);
 if(!W.bottom||shorts)clip([[90,800],[372,800],[372,legY],[90,legY]],model);
 else if(!W.shoes)clip([[80,1130],[380,1130],[380,1244],[80,1244]],model);
 // a hand's own picture: its wrist seam goes to the mannequin's, or just inside the sleeve
 if(aBag&&W.acc&&tryGlove(W.acc.it))aBag.g=tryGripGlove(aBag,W.acc.g);
 const folded=gloved&&!!W.watch&&!H[1],handOn=(k,at)=>{const up=folded&&k===1?17:cover?aWatch&&k===1?17:3:0,X=at[0],Y=at[1]-up,lay=(q,flip,from,to)=>{const g=q.g,z=q.k,ax=q.at[0]*z,ay=q.at[1]*z,sc=q.at[2]/z,y0=(from??0)*z,h=(to?to*z:g.sh)-y0;x.save();x.translate(X,Y);if(flip)x.scale(-1,1);x.imageSmoothingQuality='high';x.drawImage(g.im,g.sx,g.sy+y0,g.sw,h,-ax*sc,(y0-ay)*sc,g.sw*sc,h*sc);x.restore()};
  if(folded&&k===1)return lay(aWatch,false,0,292);lay(H[k],H[k]===aRing&&k===0);if(k===1&&aWatch&&H[k]!==aWatch)lay(aWatch,false,177,297)};
 // hands: out of the longest sleeve, in gloves when there are any
 const glove=W.acc&&tryGlove(W.acc.it);
 if(mq){for(const k of [0,1]){const at=cover?cover.p.hand?.[k]||[FG.cx+(k?1:-1)*(BODY.arm(cover.p.cuff)-19),cover.p.cuff]:[WRIST[k],WRIST[2]],h=folded&&k===1?tryFold(tryHand(k,W.acc.g)):tryHand(k,glove?W.acc.g:null);held[k]=[at,h];if(folded&&k===1&&aWatch){x.save();if(cover){x.beginPath();x.rect(-FG.ox,at[1]-24,FG.W,900);x.clip()}handOn(1,at);x.restore()}if(H[k]){x.save();if(cover){x.beginPath();x.rect(-FG.ox,at[1]-24,FG.W,900);x.clip()}handOn(k,at);x.restore()}else if(gloved&&cover&&(cover===W.outer||cover===W.mid)){x.save();x.beginPath();x.rect(-FG.ox,at[1]-3,FG.W,900);x.clip();x.drawImage(h,at[0]-WRIST[k],at[1]-WRIST[2]);x.restore()}else if(cover||glove)x.drawImage(h,at[0]-WRIST[k],at[1]-WRIST[2])}}
 else{const y0=upper||W.outer?(cover?cover.p.cuff-14:Math.max(330,...['outer','mid','top','inner','dress'].filter(k=>W[k]&&!W[k].p.sleeveless).map(k=>W[k].p.cuff-10))):300;x.save();x.beginPath();x.rect(0,y0,FG.mw,500);x.clip();clip(ARM_L,model);clip(ARM_R,model);x.restore()}

 // where the bare ankles are, so shoes worn with shorts sit under them
 const ankles=()=>{const y=Math.min(FG.mh-2,Math.round(legY+FG.up-6)),d=base.getContext('2d').getImageData(0,y,FG.mw,1).data,m=231,side=s=>{let a=null,b=null;for(let u=4;u<170;u++)if(d[(m+s*u)*4+3]>120){a??=u;b=u}else if(b!==null&&b-a>20)break;return a===null?66:(a+b)/2};return [m-side(-1),m+side(1)]};
 const under=W.bottom&&!shorts&&mq&&W.outer?.g.worn&&W.outer.p.long&&W.outer.p.hem>820?tryUnderCoat(tryTrousers(W.bottom.g,shorts,!!W.shoes),W.outer.p):null;
 const drawShoes=()=>{if(!W.shoes)return;const g=W.shoes.g;x.save();if(W.bottom&&!shorts){x.beginPath();if(g.worn){// the whole shoe stands behind the hem; only what would stick out above it beside a slim leg slopes away
   const q=tryTrousers(W.bottom.g,shorts,true),h=Math.round(q.hem);tryHem(q).forEach((m,k)=>{const X=m+(under?under.move[k]*(k?-1:1):0);x.moveTo(X-26,h-40);x.lineTo(X+26,h-40);x.bezierCurveTo(X+34,h-18,X+52,h-6,X+56,h+26);x.lineTo(X+70,h+140);x.lineTo(X-70,h+140);x.lineTo(X-56,h+26);x.bezierCurveTo(X-52,h-6,X-34,h-18,X-26,h-40);x.closePath()})}else x.rect(-FG.ox,1158,FG.W,200);x.clip()}if(g.worn){const f=shoeFit(g),at=W.bottom&&!shorts?tryHem(tryTrousers(W.bottom.g,shorts,true)).map((v,k)=>v+(under?under.move[k]*(k?-1:1):0)):ankles();for(const k of [0,1]){const c=mkCanvas(Math.max(1,Math.round(f.w)),Math.max(1,Math.round(f.h)));c.getContext('2d').drawImage(g.im,g.sx+k*(g.sw-f.sw),g.sy,f.sw,g.sh,0,0,c.width,c.height);put(c,at[k]-f.w/2,SHOE_Y-f.h,8,4,.35)}}else if(g.r>1.85){const w=142,h=Math.min(96,w/g.r),c=trySolid(g,w,h);for(const k of [-1,1]){x.save();x.translate(231+k*72,SHOE_Y-8-h);x.scale(k*(o.flipShoe?-1:1),1);shade(8,4,.35);x.drawImage(c,-w/2,0);flat();x.restore()}}
  else{let w=238,h=w/g.r;if(h>168){h=168;w=Math.max(168,h*g.r)}put(trySolid(g,w,h),231-w/2,SHOE_Y-2-h,8,4,.35)}x.restore();mark('shoes',340,1190)};
 // a short knit still meets the waistband
 const lift=q=>upper&&!under&&!tucked&&!knitIn&&!shorts&&mq?clampN(q.y+14-Math.max(...['top','inner','dress'].map(k=>W[k]?midHem(W[k].p):0)),0,44):0;
 const drawBottom=()=>{if(!W.bottom)return;const q=tryTrousers(W.bottom.g,shorts,!!W.shoes);const up=lift(q),k=1+up/(q.hem-q.y),w=q.c.width*k;if(up){shade(7,3,.3);x.drawImage(q.c,FG.cx-(FG.cx-q.x)*k,q.y-up,w,q.c.height*k);flat()}else put(under?under.c:q.c,q.x,q.y,7,3,.3);mark('bottom',150,850)};
 const drawUpper=s=>{const q=W[s];if(!q)return;const p=q.p,c=p.c;
  // sleeves and shoulders of a covered layer stay inside the layer above it
  if(s!=='outer'&&(W.outer&&!vest||s==='inner'&&W.top&&W.top.p.long)){const m=mkCanvas(c.width,c.height),mx=m.getContext('2d'),k=p.w/2-(own?116:106),nw=own?58:46;mx.beginPath();mx.moveTo(p.w/2-nw,0);mx.lineTo(p.w/2+nw,0);mx.lineTo(p.w-k,216-p.y+50);mx.lineTo(p.w-k,p.h+2);mx.lineTo(k,p.h+2);mx.lineTo(k,216-p.y+50);mx.closePath();mx.clip();mx.drawImage(c,0,0);
   // beside the neck nothing of it stands above the jacket's collar
   const above=s!=='mid'&&W.mid||W.outer;if(W.outer&&!vest&&!own){const j=above.p,jw=j.c.width,jh=Math.min(j.c.height,26),d=j.c.getContext('2d').getImageData(0,0,jw,jh).data;for(let u=40;u<120;u++)for(const g of [-1,1]){const X=(jw>>1)+g*u;let r=0;while(r<jh&&d[(r*jw+X)*4+3]<150)r++;if(r<jh||s==='mid'&&u>50)mx.clearRect((p.w/2|0)+g*u,0,1,Math.max(0,j.y+r+2-p.y))}}
   // an elbow never sticks out past the sleeve that covers it
   if(!own)for(const q of [!vest&&W.outer,s!=='mid'&&W.mid,s==='inner'&&W.top])if(q&&q.p.long&&q!==W[s]){const j=q.p,e=trySides2(j),to=Math.min(e.length,Math.round((j.cuff||j.hem)-j.y)-4);for(let i=34;i<to;i++){if(!e[i])continue;const Y=Math.round(j.y+i-p.y);mx.clearRect(0,Y,e[i][0]+2,1);mx.clearRect(e[i][1]-1,Y,c.width,1)}}
   put(m,p.x,p.y,5,2,.25)}else s==='top'&&W.inner?put(c,p.x,p.y,10,4,.46):put(c,p.x,p.y);
  mark(s,s==='inner'?170:300,s==='inner'?250:420)};
 // the neck sits inside the collar: a shirt opens in a V, a tee or knit in a U, a roll neck covers it
 // a generated picture has a real open neck, so there the head and neck simply go behind the clothes
 // only the head, the neck and what an open collar shows of the chest: never the shoulders
 const neckBack=()=>clip(own?[[120,-20],[356,-20],[356,150],[300,190],[290,300],[186,300],[176,190],[120,150]]:[[120,-20],[356,-20],[356,88],[284,112],[280,170],[290,196],[286,300],[190,300],[186,196],[197,170],[192,112],[120,88]],model);
 const collarBack=q=>{const p=q?.p;if(!q?.g.worn)return;const w=p.c.width,d=p.c.getContext('2d').getImageData(0,0,w,Math.min(p.c.height,74)).data,rows=d.length/4/w,m=w>>1;for(let r=5;r<rows;r++){let a=m,b=m;while(a>m-84&&d[(r*w+a)*4+3]<200)a--;while(b<m+84&&d[(r*w+b)*4+3]<200)b++;if(b-a<4)break;if(a<=m-84||b>=m+84)continue;
   const i=(r*w+Math.max(0,a-3))*4,k=.34+.2*Math.min(1,r/50),h=(b-a)/2,cx=(a+b)/2,cut=1-clampN((r-5)/18,0,1);x.fillStyle=`rgb(${d[i]*k|0},${d[i+1]*k|0},${d[i+2]*k|0})`;const X=p.x+a-1,Y=p.y+r;if(cut<=0)x.fillRect(X,Y,b-a+2,1.2);else{const u=h*Math.pow(1-cut,1.4);x.fillRect(X,Y,u+1,1.2);x.fillRect(p.x+b+1-u-1,Y,u+1,1.2)}}};
 const headOn=()=>{const q=W.top||W.inner||W.dress;if(q?.g.worn)return;const n=q?`${q.it.name||''} ${q.it.category}`:'',roll=/turtle|roll.?neck|mock|funnel|ياقة عالية|هاي ?كول/i.test(n),v=!roll&&(/polo|v.?neck|collar|zip|بولو/i.test(n)||q?.it.category==='shirts');
  x.save();x.beginPath();x.moveTo(0,-20);x.lineTo(FG.mw,-20);x.lineTo(FG.mw,150);x.lineTo(296,176);
  if(!q){x.lineTo(296,196);x.quadraticCurveTo(FG.cx,250,182,196);x.lineTo(182,176)}
  else if(roll){x.lineTo(284,182);x.lineTo(194,182)}
  else if(v){x.lineTo(281,188);x.lineTo(FG.cx+4,226);x.lineTo(FG.cx-4,226);x.lineTo(195,188)}
  else{x.lineTo(285,190);x.quadraticCurveTo(278,221,FG.cx,222);x.quadraticCurveTo(198,221,192,190)}
  x.lineTo(180,176);x.lineTo(0,150);x.closePath();x.clip();model();x.restore()};

 if(!W.bottom||!shorts)drawShoes();
 if(open)collarBack(W.outer);if(W.mid&&midOpen)clip([[FG.cx-60,150],[FG.cx+60,150],[FG.cx+60,300],[FG.cx-60,300]],()=>collarBack(W.mid));if(upper){if(mq&&W.outer&&!vest)clip([[FG.cx-41,174],[FG.cx+41,174],[FG.cx+41,300],[FG.cx-41,300]],()=>collarBack(upper));else collarBack(upper);neckBack();if(upper.g.worn&&own)clip([[146,470],[330,470],[328,640],[148,640]],model)}
 if(tucked)drawUpper('inner');
 const legs=()=>{drawBottom();if(shorts)drawShoes();
 if(W.belt&&(tucked||knitIn||!upper)){const q=W.bottom&&mq&&tryTrousers(W.bottom.g,shorts,!!W.shoes),bt=q&&tryBelt(W.belt.g,q);if(bt)x.drawImage(bt,q.x,q.y-40);else{const w=own?232:208,h=Math.min(38,Math.max(20,w/W.belt.g.r));put(trySolid(W.belt.g,w,h),FG.cx-w/2-3,FT.top+8,3,1,.3)}mark('belt',330,FT.top+24)}};if(!knitIn)legs();
 if(!tucked)drawUpper('inner');
 drawUpper('dress');
 // the knit goes over the tie: what its cloth covers is cut away, so the knot shows only inside the opening
 const drawTie=()=>{if(tied){const p=W.inner.p;shade(5,2,.38);x.drawImage(tryTieOn(W.inner.g,W.tie.g,p),p.x,p.y);flat();mark('tie',FG.cx,330);return}const q=tryTie(W.tie.g),m=mkCanvas(q.c.width,q.c.height),mx=m.getContext('2d');mx.drawImage(q.c,0,0);if(W.top){const p=W.top.p,z=q.c.width/q.w;mx.globalCompositeOperation='destination-out';mx.drawImage(p.c,(p.x-q.x)*z,(p.y-q.y)*q.c.height/q.h,p.c.width*z,p.c.height*q.c.height/q.h)}shade(4,2,.35);x.drawImage(m,q.x,q.y,q.w,q.h);flat();mark('tie',FG.cx,330)};
 // worn pictures: the shirt's collar stands in the knit's own opening, the tie runs under the knit, and the knit throws a little shadow on both
 const real=!own&&W.inner?.g.worn&&(!W.top||W.top.g.worn);if(tied&&W.tie)drawTie();
 drawUpper('top');headOn();if(knitIn)legs();
 // the shirt's collar comes out over the knit
 const drawCollar=()=>{if(W.inner.it.category!=='shirts')return;const p=W.inner.p,c=p.c;x.save();tryPoly(x,[[172,168],[304,168],[300,204],[276,232],[FG.cx+2,214],[FG.cx-2,214],[200,232],[176,204]]);x.clip();x.drawImage(c,p.x,p.y-3);x.restore();if(W.inner.g.worn)return;
  x.save();tryPoly(x,[[194,150],[282,150],[277,186],[FG.cx+3,212],[FG.cx-3,212],[199,186]]);x.clip();model();x.restore()};
 if(W.inner&&W.top&&!real)drawCollar();if(W.tie&&!tied)drawTie();
 const drawOuter=(l,open)=>{if(l===W.mid)drawUpper('mid');else{const p=l.p;put(p.c,p.x,p.y,12,4,.42);mark('outer',330,330)}if(!l.g.worn){
  // what is inside the collar (lining, label) belongs behind the neck: the layers underneath and the neck go in front of it
  x.save();tryPoly(x,open?[[176,-40],[300,-40],[300,140],[290,176],[284,204],[270,238],[206,238],[192,204],[186,176],[176,140]]:[[176,-40],[300,-40],[300,140],[286,176],[268,212],[FG.cx,258],[208,212],[190,176],[176,140]]);x.clip();
  if(!upper)model();else{if(upper.g.worn)model();for(const s of ['inner','dress','top'])if(W[s])drawUpper(s);headOn();if(W.inner&&W.top&&!real)drawCollar();if(W.tie&&!tied)drawTie();if(W.mid&&l!==W.mid)drawUpper('mid')}x.restore()}};
 if(W.mid)drawOuter(W.mid,midOpen);if(W.outer)drawOuter(W.outer,open);
 const small=(s,w,X,Y,maxH,edge='top')=>{if(!W[s])return;const g=W[s].g;let h=w/g.r;if(h>maxH){h=maxH;w=h*g.r}put(trySolid(g,w,h),X-w/2,edge==='bottom'?Y-h:edge==='mid'?Y-h/2:Y,5,2,.3);mark(s,X+w/2,edge==='bottom'?Y-h/2:Y+20)};
 if(W.scarf&&W.scarf.g.worn)small('scarf',132,FG.cx,150,170);else if(W.scarf&&W.scarf.g.r>.75&&W.scarf.g.r<1.35){const c=trySolid(W.scarf.g,150,150);x.save();shade(5,2,.3);tryPoly(x,[[176,172],[FG.cx,192],[300,172],[292,206],[FG.cx+4,286],[FG.cx-4,286],[184,206]]);x.fill();flat();x.clip();x.drawImage(c,163,160);x.restore();mark('scarf',290,210)}else small('scarf',184,FG.cx,176,360);
 if(W.hat){const b=W.hat.g.r>1.45;own||!W.hat.g.worn?small('hat',b?196:146,FG.cx+1,82,112,'bottom'):small('hat',b?186:124,FG.cx+1,b?80:70,120,'bottom')}
 if(!own&&W.glasses&&wpOf(W.glasses.it,'a'))tryGlasses(x,W.glasses.g),mark('glasses',FG.cx+50,72);else small('glasses',own?98:108,FG.cx+1,own?94:80,46,'mid');
 // a shirt or knit cuff goes inside the glove; only a coat or jacket sleeve falls over it, and a ring under it is not seen
 if(gloved&&cover&&cover!==W.outer&&cover!==W.mid)for(const k of [0,1])if(!H[k]){const[at,h]=held[k];x.save();shade(4,1,.25);x.drawImage(h,at[0]-WRIST[k],at[1]-WRIST[2]);x.restore()}
 if(folded&&aWatch||gloved&&W.watch&&H[1])mark('watch',held[1][0][0]+20,held[1][0][1]);else if(H.includes(aWatch)&&aWatch||aWatch&&H[1])mark('watch',FG.cx+190,held[1][0][1]);else if(own)small('watch',44,396,cover?cover.p.cuff+4:634,58,'mid');else small('watch',37,held[1][0][0],held[1][0][1]+(cover?13:-6),50,'mid');
 // the bag hangs from the mannequin's hand: its handle passes behind the fingers
 if(aBag){const k=aBag.at[3]?1:0,at=held[k][0];x.save();x.beginPath();x.rect(-FG.ox,at[1]+(cover?9:12),FG.W,900);x.clip();shade(9,4,.3);handOn(k,at);flat();x.restore();mark('bag',at[0],at[1]+230)}
 else if(mq&&W.bag){const[at,h]=held[1],b=trySlot(W.bag.it)&&W.bag.g.r;small('bag',b>1.5?230:b>1?190:164,at[0]+4,at[1]+82,270);x.save();x.beginPath();x.rect(at[0]-60,at[1]+48,130,90);x.clip();x.drawImage(h,at[0]-WRIST[1],at[1]-WRIST[2]);x.restore()}else small('bag',176,414,704,250);
 // a ring goes on a finger, a necklace or bolo around the neck
 const jn=W.jewelry?(W.jewelry.it.name||''):'';if(ringOn>=0)mark('jewelry',held[ringOn][0][0],held[ringOn][0][1]+60);else if(gloved&&(aRing||/\bring|خاتم/i.test(jn)))mark('jewelry',held[0][0][0],held[0][0][1]+60);else if(mq&&/\bring|خاتم/i.test(jn)&&!glove){const at=held[0][0];small('jewelry',15,at[0]-14,at[1]+76,15,'mid')}else if(mq&&/bolo|necklace|chain|pendant|سلسلة|بولو تاي/i.test(jn))small('jewelry',W.jewelry.g.worn?92:74,FG.cx,W.jewelry.g.worn?174:168,230);else small('jewelry',62,-46,300,90);if(!glove)small('acc',84,-46,440,120);small('other',84,-46,600,140);
 can.full=!!wpOf(itemById(on.coat),'f');can.tail=!!(can.knit&&W.inner&&hemOf.inner>hemOf.top+8);return {cv,spots,can,tucked,knit:!!knitIn,open:midOpen,coat:coatOpen,full:can.full&&!!o.full}}

/* ---------- the screen ---------- */
const tryOk=i=>(!TRY.fav||i.fav)&&(!TRY.colors.size||(i.colors||[]).some(c=>TRY.colors.has(c)));
const tryChoices=slots=>st.items.filter(i=>slots.includes(trySlot(i))&&tryOk(i)).sort((a,b)=>b.created-a.created);
/* The model fills the screen. Swipe across the chest, the legs or the feet to change what is worn there: the pieces before and
   after wait at the edges. A layer button says which upper layer the chest changes, and opens its pieces in a strip. */
const tryWideQ=matchMedia('(min-width:1000px)'),tryWide=()=>tryWideQ.matches;tryWideQ.addEventListener('change',()=>{if(st.view==='tryon')tryRows()});
const TRY_UP=['coat','outer','top','inner','dress'];
async function tryProfile(){const pid=curProf.id;if(TRY.pid!==pid){const m=(await DB.all('meta')).find(x=>x.id==='tryModel');Object.assign(TRY,{pid,on:{},open:true,coatOpen:true,full:false,tuck:null,knit:null,shut:false,slot:'',up:'outer',fav:false,edit:null,base:null,viz:null,vizO:null,own:m?.data||''});TRY.colors.clear();}}
VIEWS.tryon=async function(){await tryProfile();if(st.view!=='tryon')return;const ld=TRY.load&&st.boards.find(b=>b.id===TRY.load);TRY.load=null;if(ld){tryLoad(ld);TRY.edit.back=true}
 const slots=['coat','outer','top','inner','bottom','shoes',...TRY_SLOTS.filter(s=>!TRY_MAIN.includes(s)||s==='dress')].filter(s=>st.items.some(i=>trySlot(i)===s));if(!slots.includes(TRY.up))TRY.up=['outer',...TRY_UP].find(s=>slots.includes(s))||'outer';if(!slots.includes(TRY.slot))TRY.slot='';
 $('#view').innerHTML=`<div class="ty"><div class="ty-stage" id="tyStage"><div class="ty-side l" id="tyL"></div><div class="ty-side r" id="tyR"></div><div class="ty-fig" id="tyFig"></div></div>
  <div class="ty-head"><button class="lk-round" id="tyBack" aria-label="${t('back')}">${ic('back',22,'rtl-flip')}</button><span class="sp"></span><button class="lk-round" id="tyMenu" aria-label="${t('mMore')}">${ic('lkDots',22)}</button></div>
  <div class="ty-tg" id="tyTg"></div><p class="ty-hint" id="tyHint" hidden>${t('tyHint')}</p>
  <div class="ty-dock"><div class="ty-pk"><h2>${t('tyPick')}</h2><p>${t('tyPickSub')}</p></div><div id="tyRows" hidden></div><div class="ty-chips" id="tyChips">${slots.map(s=>`<button data-s="${s}">${t('ty_'+s)}</button>`).join('')}</div><div class="ty-act"><button class="ty-viz" id="tyViz" disabled>${ic('lkViz',20)} Visualize</button><button class="ty-save" id="tySave" disabled>${t('save')}</button></div></div></div>`;
 $('#tyViz').onclick=()=>openVisualize();
 $('#tyBack').onclick=()=>setView(TRY.from==='tryon'?'closet':TRY.from);
 $('#tyChips').onclick=e=>{const k=e.target.closest('[data-s]')?.dataset.s;if(!k)return;TRY.slot=TRY.slot===k&&!tryWide()?'':k;if(TRY_UP.includes(k))TRY.up=k;tryRows();trySides()};
 $('#tyRows').onclick=e=>{const b=e.target.closest('[data-id]');if(b)tryWear(b.dataset.id)};
 $('#tyTg').onclick=e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(k)tgTap(k)};
 $('#tySave').onclick=()=>trySave();$('#tyMenu').onclick=tryMenu;trySwipe($('#tyStage'));tryRows();
 // the first time, start dressed: an empty model shows nothing to swipe
 if(!Object.keys(TRY.on).length&&!TRY.edit)for(const s of ['outer','top','bottom','shoes']){const l=tryChoices([s]);if(l.length)TRY.on[s]=l[Math.min(l.length-1,1)].id}
 try{if(!localStorage.getItem('fits-ty-hint')){$('#tyHint').hidden=false}}catch(e){}
 trySides();return tryDraw()};
function tryWear(id,keep){const it=itemById(id);if(!it)return;const s=trySlot(it);if(TRY.on[s]===id&&!keep)delete TRY.on[s];else{TRY.on[s]=id;if(s==='dress')['top','inner','bottom'].forEach(k=>delete TRY.on[k]);else if(['top','inner','bottom'].includes(s))delete TRY.on.dress;if(s==='outer')TRY.open=true;if(s==='coat')TRY.coatOpen=true;if(TRY.vizO)delete TRY.vizO[{outer:'open',coat:'coat'}[s]]}tryMarks();trySides();tryDraw()}
// what comes before / after the piece worn in a slot; "nothing" is one of the choices
function tryNext(slot,d){const l=[null,...tryChoices([slot]).map(i=>i.id)];if(l.length<2)return undefined;const k=Math.max(0,l.indexOf(TRY.on[slot]||null));return l[(k+d+l.length)%l.length]}
const tryZones=()=>[['hat',.075,.1],[TRY.up,.31,.29],['bottom',.665,.42],['shoes',.93,.09]];
const tryZoneAt=f=>f<.13&&tryChoices(['hat']).length?'hat':f<.5?TRY.up:f<.885?'bottom':'shoes';
function trySides(){for(const[id,d] of [['#tyL',-1],['#tyR',1]]){const el=$(id);if(!el)return;el.innerHTML=tryZones().slice(1).map(([s,y,h])=>{const nx=tryNext(s,d),it=itemById(nx);if(nx===null&&TRY.on[s])return `<button class="none" data-s="${s}" data-d="${d}" style="top:${y*100}%;height:${h*100}%"><em>${t('tyNone')}</em><span class="ty-ar" aria-hidden="true">${ic(d<0?'back':'chevR',18)}</span></button>`;return it?`<button data-s="${s}" data-d="${d}" style="top:${y*100}%;height:${h*100}%" title="${esc(it.name||catName(it.category))}" aria-label="${t(d<0?'tyPrev':'tyNextL')}: ${esc(it.name||catName(it.category))}"><img src="${wornOf(it)||it.img}" alt="" draggable="false"><span class="ty-ar" aria-hidden="true">${ic(d<0?'back':'chevR',18)}</span></button>`:''}).join('')}}
function tryStep(slot,d){const id=tryNext(slot,d);if(id===undefined)return;try{localStorage.setItem('fits-ty-hint','1')}catch(e){}const h=$('#tyHint');if(h)h.hidden=true;
 if(id===null){delete TRY.on[slot];tryMarks();trySides();tryDraw()}else tryWear(id,true);if(TRY.slot===slot)tryCentre()}
function trySwipe(stage){let p=null,last=0;const fig=()=>$('#tyFig'),mv=(slot,dx)=>$$('.ty-side button',stage).forEach(b=>{b.style.setProperty('--dx',b.dataset.s===slot?dx+'px':'0px');b.classList.toggle('drag',b.dataset.s===slot&&!!dx)});
 stage.onpointerdown=e=>{if(p)return;const r=fig().getBoundingClientRect();p={id:e.pointerId,x:e.clientX,y:e.clientY,t:Date.now(),slot:tryZoneAt((e.clientY-r.top)/r.height),btn:e.target.closest('.ty-side button'),z:TRY.zoom};try{stage.setPointerCapture(e.pointerId)}catch(err){}};
 stage.onpointermove=e=>{if(!p||e.pointerId!==p.id)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;if(p.z){p.mv=Math.hypot(dx,dy)>6;tryZoom(p.z,p.z.x+dx,p.z.y+dy)}else mv(p.slot,dx)};
 const up=e=>{if(!p||e.pointerId!==p.id)return;const q=p,dx=e.clientX-q.x,dy=e.clientY-q.y,far=Math.abs(dx)>Math.max(44,stage.clientWidth*.12)||Math.abs(dx)>24&&Date.now()-q.t<260;p=null;mv(q.slot,0);
  if(q.z){if(q.mv){TRY.zoom={...q.z,x:q.z.x+dx,y:q.z.y+dy};return}}
  else if(e.type!=='pointercancel'&&far&&Math.abs(dx)>Math.abs(dy)){tryStep(q.slot,dx<0?1:-1);return}
  if(e.type==='pointercancel'||Math.hypot(dx,dy)>10)return;if(q.btn&&!q.z){tryStep(q.btn.dataset.s,+q.btn.dataset.d);return}
  // double tap: look closely at the fit, drag to move, double tap again to go back
  const n=Date.now();if(n-last<330){last=0;if(TRY.zoom)tryZoom(null);else{const r=fig().getBoundingClientRect(),k=2.1;tryZoom({k,x:(r.left+r.width/2-e.clientX)*(k-1),y:(r.top+r.height/2-e.clientY)*(k-1)})}}else last=n};
 stage.onpointerup=up;stage.onpointercancel=up;TRY.zoom=null}
function tryZoom(z,x,y){const f=$('#tyFig');if(!f)return;if(x===undefined)TRY.zoom=z;$('#tyStage').classList.toggle('zoom',!!z);f.style.transform=z?`translate(${x??z.x}px,${y??z.y}px) scale(${z.k})`:''}
document.addEventListener('keydown',e=>{if(st.view!=='tryon'||!curProf||$('#modal-root .md')||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();tryStep(TRY.slot||TRY.up,d)}});
function tryMarks(){const w=new Set(Object.values(TRY.on));$$('#tyRows [data-id]').forEach(b=>{const o=w.has(b.dataset.id);b.classList.toggle('on',o);b.setAttribute('aria-pressed',o)});$$('#tyChips [data-s]').forEach(b=>{b.classList.toggle('has',!!TRY.on[b.dataset.s]);b.classList.toggle('on',b.dataset.s===(TRY.slot||TRY.up));b.setAttribute('aria-expanded',b.dataset.s===TRY.slot)})}
function tryCentre(){const b=$('#tyRows .on');if(b&&tryWide())return b.scrollIntoView({block:'nearest'});if(b)b.parentNode.scrollTo({left:b.offsetLeft-b.parentNode.clientWidth/2+b.clientWidth/2,behavior:'smooth'})}
function tryRows(){const box=$('#tyRows');if(!box)return;const sl=TRY.slot||(tryWide()?TRY.up:'');box.hidden=!sl;if(sl){const l=tryChoices([sl]);box.scrollTop=0;box.innerHTML=`<div class="ty-row" role="group" aria-label="${t('ty_'+sl)}">${l.length?l.map(i=>`<button data-id="${i.id}" aria-label="${esc(i.name||catName(i.category))}"><img src="${i.img}" alt="" loading="lazy"><small dir="auto">${esc(i.name||catName(i.category))}</small></button>`).join(''):`<p class="muted">${t(st.items.length?'noMatch':'emptyTitle')}</p>`}</div>`}
 tryMarks();tryCentre()}
let tryN=0;
async function tryDraw(){const n=++tryN,fig=$('#tyFig');if(!fig)return;let r;try{r=await tryCompose(TRY.on,{open:TRY.open,coat:TRY.coatOpen,full:TRY.full,tuck:TRY.tuck,knit:TRY.knit,shut:TRY.shut})}catch(e){console.error(e);if(n!==tryN||!fig.isConnected)return;fig.innerHTML=`<div class="ty-fail" role="alert">${t('tyNoFig')}<br><button class="btn">${t('tyRetry')}</button></div>`;$('.ty-fail button',fig).onclick=()=>tryDraw();$('#tySave').disabled=$('#tyViz').disabled=!tryWorn().length;return}
 if(n!==tryN||!fig.isConnected)return;TRY.tucked=r.tucked;TRY.knitted=r.knit;const w=tryWorn();$('#tySave').disabled=$('#tyViz').disabled=!w.length;r.cv.className='ty-cv';r.cv.setAttribute('role','img');r.cv.setAttribute('aria-label',w.map(([,i])=>i.name||catName(i.category)).join('، ')||t('tryon'));fig.replaceChildren(r.cv);
 tgRender(r);
 // have the neighbours ready, so the next swipe is instant
 for(const[s] of tryZones())for(const d of [1,-1]){const it=itemById(tryNext(s,d));if(it)tryShape(it,tryPic(it,s,{open:TRY.open,coat:TRY.coatOpen,full:TRY.full,shut:TRY.shut,tie:!!TRY.on.tie})).catch(()=>{})}}
function tryFilter(){const all=st.items.filter(i=>!TRY.slot||trySlot(i)===TRY.slot),cols=COLORS.filter(c=>all.some(i=>(i.colors||[]).includes(c[0])));
 const md=modal(`<h2>${t('lkFilter')}</h2><label class="set-row"><span>${t('lkFavOnly')}</span><input type="checkbox" class="lk-sw" id="tfFav" ${TRY.fav?'checked':''}></label>
  ${cols.length?`<div class="fld" style="margin-top:14px"><span>${t('colors')}</span><div class="swatches" id="tfCol">${cols.map(c=>`<button class="swb ${TRY.colors.has(c[0])?'on':''}" data-c="${c[0]}" title="${esc(c[lang==='ar'?3:2])}" aria-label="${esc(c[lang==='ar'?3:2])}" style="background:${c[1]}"></button>`).join('')}</div></div>`:''}
  <div class="md-f"><button class="btn ghost" id="tfClr">${t('clear')}</button><span class="sp"></span><button class="btn" data-close>${t('done')}</button></div>`);
 $('#tfFav',md).onchange=e=>{TRY.fav=e.target.checked;tryRows();trySides()};
 if($('#tfCol',md))$('#tfCol',md).onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;const c=b.dataset.c;TRY.colors.has(c)?TRY.colors.delete(c):TRY.colors.add(c);b.classList.toggle('on');tryRows();trySides()};
 $('#tfClr',md).onclick=()=>{TRY.fav=false;TRY.colors.clear();closeModal();tryRows();trySides()}}
// put a saved outfit on the model
function tryLooks(){const l=st.boards.filter(b=>b.type==='outfit'&&!b.archived&&outfitItems(b).length).sort((a,b)=>b.updated-a.updated);
 const md=modal(`<h2>${t('tyWearLook')}</h2>${l.length?`<div class="pick-grid">${l.map(b=>`<button class="pick" data-id="${b.id}">${b.thumb?`<img src="${b.thumb}" alt="" style="object-fit:contain">`:'<span class="ph"></span>'}<span>${esc(b.name)}</span></button>`).join('')}</div>`:`<p class="muted">${t('emptyOutfits')}</p>`}<div class="md-f"><button class="btn ghost" data-close>${t('close')}</button></div>`,{wide:true});
 md.onclick=e=>{const p=e.target.closest('.pick');if(!p)return;const b=st.boards.find(x=>x.id===p.dataset.id);closeModal();tryLoad(b);tryRows();trySides();tryDraw()}}
function tryMenu(){const md=modal(`<h2>${t('tryon')}</h2><div class="lk-list"><button data-m="looks"><span>${t('tyWearLook')}</span></button><button data-m="filter"><span>${t('lkFilter')}</span></button><button data-m="own"><span>${t('tyOwn')}</span></button>${TRY.own?`<button data-m="def"><span>${t('tyDef')}</span></button>`:''}<button data-m="clear"><span>${t('lkClear')}</span></button></div><p class="muted sm" id="tyMsg" style="line-height:1.6">${t('tyOwnHelp')}</p>`);
 md.onclick=async e=>{const m=e.target.closest('[data-m]')?.dataset.m;if(!m)return;if(m==='looks')tryLooks();else if(m==='filter')tryFilter();else if(m==='clear'){closeModal();TRY.on={};tryMarks();trySides();tryDraw()}
  else if(m==='def'){closeModal();await DB.del('meta','tryModel');TRY.own='';TRY.base=null;tryDraw()}
  else{const[f]=await pickFiles({multiple:false});if(!f)return;$('#tyMsg',md).textContent=t('processing',{i:1,n:1});
   try{const c=await cutout(downscale(await fileToImg(f),1400));if(c.width/c.height>.62)throw new Error(t('tyBad'));TRY.own=c.toDataURL('image/webp',.9);TRY.base=null;await DB.put('meta',{id:'tryModel',data:TRY.own});closeModal();tryDraw()}
   catch(err){$('#tyMsg',md).textContent=err.message}}}}
const trySig=b=>b.elements.map(e=>[e.itemId||e.kind,e.x|0,e.y|0,e.w|0,e.r||0]).join('|');
let trySave; // saving lives in outfit-sheet.js

Object.assign(S.en,{tyHint:'Swipe on the chest, legs or shoes to change them · double tap to zoom',ty_coat:'Coats',ty_outer:'Jackets & Blazers',ty_top:'Tops',ty_inner:'Shirts & Tees',ty_dress:'Dresses',ty_bottom:'Trousers',ty_shoes:'Shoes',ty_tie:'Ties',ty_belt:'Belts',ty_hat:'Hats',ty_scarf:'Scarves',ty_glasses:'Glasses',ty_watch:'Watches',ty_bag:'Bags',ty_jewelry:'Jewelry',ty_acc:'Accessories',ty_other:'Other',
 tyWearLook:'Wear a saved outfit',tyOwn:'Use my own photo',tyDef:'Back to the default model',tyBad:'The whole body needs to be in the photo, standing straight.',
 tyOwnHelp:'Stand straight facing the camera, arms slightly away from your body, head to toe in the picture, on a plain wall. The photo stays in your account.'});
Object.assign(S.ar,{tyHint:'اسحب على الصدر أو الرجل أو الجزمة عشان تغيّرها · دوس مرتين للتكبير',ty_coat:'بالطوهات',ty_outer:'جواكت وبليزرات',ty_top:'توبات',ty_inner:'قمصان وتيشيرتات',ty_dress:'فساتين',ty_bottom:'بناطيل',ty_shoes:'جزم',ty_tie:'جرافتات',ty_belt:'أحزمة',ty_hat:'كابات',ty_scarf:'كوفيات',ty_glasses:'نظارات',ty_watch:'ساعات',ty_bag:'شنط',ty_jewelry:'مجوهرات',ty_acc:'إكسسوارات',ty_other:'أخرى',
 tyWearLook:'لبّس أوتفيت محفوظ',tyOwn:'استخدم صورتي',tyDef:'ارجع للموديل الأساسي',tyBad:'لازم الجسم كله يكون باين في الصورة وانت واقف عدل.',
 tyOwnHelp:'اقف عدل قدام الكاميرا، دراعاتك بعيدة شوية عن جسمك، من الراس للرجل في الصورة، وقدام حيطة سادة. الصورة بتفضل في حسابك.'});
