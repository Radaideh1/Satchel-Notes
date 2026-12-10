{
'use strict';
/* ================= helpers ================= */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const uid=()=>Date.now().toString(36).slice(-5)+Math.random().toString(36).slice(2,9);
/* ================= palm rejection =================
   While you write (and for a moment after the pen lifts), touches on the side where your hand rests
   are ignored. A hand that landed before the pen is cancelled when the pen touches down, and whatever
   it started (a scroll, a zoom, a picture drag) is undone. */
const PALM={down:false,last:-1e9,x:0,y:0,seen:false,ids:new Set(),act:new Map(),pos:new Map(),sus:new Set(),tch:new Map(),tpalm:new Set(),sent:0};
const PALM_HOLD=1200;
const palmOn=()=>{try{return S.set.palm!==false;}catch{return false;}};
function palmZone(x,y){const o=(S.set.palmHand||'rb'),right=o[0]!=='l',pos=o[1],dx=x-PALM.x,dy=y-PALM.y;
 const side=right?dx>-70:dx<70,vert=pos==='a'?dy<160:pos==='s'?dy>-420:dy>-140;return side&&vert;}
function isPalm(x,y){if(!palmOn()||!PALM.seen)return false;if(PALM.down)return true;return performance.now()-PALM.last<PALM_HOLD&&palmZone(x,y);}
function penSeen(e){PALM.seen=true;PALM.last=performance.now();PALM.x=e.clientX;PALM.y=e.clientY;
 if(PALM.last-PALM.sent>220){PALM.sent=PALM.last;const m={t:'palmpen',x:e.clientX,y:e.clientY};try{if(SIDE)parent.postMessage(m,location.origin);else{const f=$('#sideFrame');if(f&&f.offsetParent){const r=f.getBoundingClientRect();f.contentWindow.postMessage({...m,x:m.x-r.left,y:m.y-r.top},location.origin);}}}catch{}}}
function palmAbort(){PALM.sus.clear();if(!PALM.act.size)return;const now=performance.now();for(const id of PALM.act.keys())PALM.ids.add(id);for(const id of PALM.tch.keys())PALM.tpalm.add(id);
 try{tapStart=null;if(cur&&cur.ptype==='touch')cancelInk();
  if(NAV){const c=NAV.c0;if(c&&now-NAV.at<1200){stopCam();camSet(c.x,c.y,c.z);}NAV=null;gestureOff();}NP.clear();
  if(IG&&[...IG.ptrs.keys()].some(id=>PALM.act.has(id))){if(IG.moved){Object.assign(IG.o,IG.start);if(!IG.start.r)delete IG.o.r;applyImg(IG.el,IG.o);}IG=null;}}catch(err){console.warn(err);}
 PALM.act.clear();}
/* a touch that might be the hand waits; if it and another finger spread or pinch, it was a zoom after all */
function palmPinch(){if(!PALM.sus.size||PALM.down||PALM.pos.size<2)return;const mv=p=>Math.hypot(p.x-p.x0,p.y-p.y0)>=12;
 for(const s of PALM.sus){const a=PALM.pos.get(s);if(!a||!mv(a))continue;for(const [o,b] of PALM.pos){if(o===s||!mv(b))continue;
  if(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(a.x0-b.x0,a.y0-b.y0))<24)continue;
  /* a pinch: hand both fingers to the zoom */
  for(const id of [...PALM.sus]){PALM.sus.delete(id);PALM.ids.delete(id);PALM.act.set(id,1);}
  try{tapStart=null;for(const [id,p] of PALM.pos)if(!NP.has(id))navDown({pointerId:id,clientX:p.x,clientY:p.y,timeStamp:performance.now()});}catch(err){console.warn(err);}return;}}}
addEventListener('pointerdown',e=>{if(e.pointerType==='pen'){penSeen(e);PALM.down=true;palmAbort();return;}if(e.pointerType!=='touch')return;
 PALM.pos.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY});
 if(isPalm(e.clientX,e.clientY)){PALM.ids.add(e.pointerId);if(!PALM.down)PALM.sus.add(e.pointerId);e.preventDefault();e.stopImmediatePropagation();return;}PALM.act.set(e.pointerId,1);},true);
/* only a pen touching the screen counts as writing; a pen hovering above it does not */
addEventListener('pointermove',e=>{if(e.pointerType==='pen'){if(e.buttons||PALM.down)penSeen(e);return;}if(e.pointerType!=='touch')return;
 const p=PALM.pos.get(e.pointerId);if(p){p.x=e.clientX;p.y=e.clientY;}if(PALM.sus.size)palmPinch();
 if(PALM.ids.has(e.pointerId)){e.preventDefault();e.stopImmediatePropagation();}},{capture:true,passive:false});
const palmUp=e=>{if(e.pointerType==='pen'){penSeen(e);PALM.down=false;return;}PALM.pos.delete(e.pointerId);PALM.sus.delete(e.pointerId);PALM.act.delete(e.pointerId);if(PALM.ids.has(e.pointerId)){PALM.ids.delete(e.pointerId);e.stopImmediatePropagation();}};
addEventListener('pointerup',palmUp,true);addEventListener('pointercancel',palmUp,true);
/* the touch events behind a palm must not tap, focus text or scroll either */
addEventListener('touchstart',e=>{let palm=false;for(const t of e.changedTouches){if(t.touchType==='stylus')continue;PALM.tch.set(t.identifier,1);
  if(isPalm(t.clientX,t.clientY)){PALM.tpalm.add(t.identifier);palm=true;}}if(palm&&e.cancelable)e.preventDefault();},{capture:true,passive:false});
const palmTEnd=e=>{let palm=false;for(const t of e.changedTouches){PALM.tch.delete(t.identifier);if(PALM.tpalm.delete(t.identifier))palm=true;}if(palm&&e.cancelable)e.preventDefault();};
addEventListener('touchend',palmTEnd,{capture:true,passive:false});addEventListener('touchcancel',palmTEnd,{capture:true,passive:false});
addEventListener('touchmove',e=>{for(const t of e.changedTouches)if(PALM.tpalm.has(t.identifier)){if(e.cancelable)e.preventDefault();return;}},{capture:true,passive:false});
/* a pen writing in the other half of split view counts too */
addEventListener('message',e=>{if(e.origin!==location.origin)return;const m=e.data;if(!m||m.t!=='palmpen')return;let x=m.x,y=m.y;
 if(!SIDE){const f=$('#sideFrame');if(!f)return;const r=f.getBoundingClientRect();x+=r.left;y+=r.top;}PALM.seen=true;PALM.last=performance.now();PALM.x=x;PALM.y=y;});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const now=()=>Date.now();
const safeColor=c=>c==='auto'?'auto':(/^#[0-9a-f]{6}$/i.test(c||'')?c:'#8a94a6');
const colOf=c=>{c=safeColor(c);return c==='auto'?'var(--autoink)':c;};
const cleanId=s=>String(s||'').replace(/[^\w-]/g,'').slice(0,40);
const elOf=n=>n?(n.nodeType===1?n:n.parentElement):null;
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch{return d;}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const ymd=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};

const IC={
 plus:'<path d="M12 5v14M5 12h14"/>',
 more:'<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
 chev:'<path d="m9 6 6 6-6 6"/>',
 undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
 redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
 ul:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
 ol:'<path d="M10 6h10M10 12h10M10 18h10M4 4.5l1.5-1v5M3.5 14.5c.4-.7 2.6-.9 2.6.4 0 1-2.6 1.6-2.6 3.1h2.8"/>',
 indent:'<path d="m3 8 4 4-4 4M21 6H11M21 12H11M21 18H11"/>',
 outdent:'<path d="m7 8-4 4 4 4M21 6H11M21 12H11M21 18H11"/>',
 todo:'<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="m8 12 3 3 5-6"/>',
 clear:'<path d="M4 7V4h16v3M9 20h4M14 4 9.5 20M15 15l5 5M20 15l-5 5"/>',
 para:'<path d="M13 4v16M17 4v16M19 4H9.5a4.5 4.5 0 0 0 0 9H13"/>',
 link:'<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="2.5"/><circle cx="9" cy="9" r="2"/><path d="m21 15-4-4L6 21"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 type:'<path d="M5 6V4.5h14V6M12 4.5v15M9 19.5h6"/>',
 lasso:'<path d="M7 20.5a4 4 0 0 1-2-3.5"/><path d="M4.2 13.6A6.5 6.5 0 0 1 3 10c0-3.9 4-7 9-7s9 3.1 9 7-4 7-9 7c-1.6 0-3.1-.3-4.4-.9"/><circle cx="5.5" cy="15.5" r="2"/>',
 eraser:'<path d="m7 21-4-4a2 2 0 0 1 0-2.8L13.2 4a2 2 0 0 1 2.8 0l4.2 4.2a2 2 0 0 1 0 2.8L10 21"/><path d="M22 21H7M6 11l7 7"/>',
 ruler:'<path d="M3.5 15.5 15.5 3.5l5 5-12 12z"/><path d="m7.5 11.5 2 2M10.5 8.5l1.5 1.5M13.5 5.5l2 2M9 10l1 1"/>',
 line:'<path d="M5 19 19 5"/>',
 arrow:'<path d="M5 19 19 5M10 5h9v9"/>',
 rect:'<rect x="4" y="6" width="16" height="12" rx="1"/>',
 ellipse:'<ellipse cx="12" cy="12" rx="8.5" ry="6"/>',
 hand:'<path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.3l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>',
 zin:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6M11 8v6"/>',
 zout:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6"/>',
 fit:'<path d="M3 9V5a2 2 0 0 1 2-2h4M15 3h4a2 2 0 0 1 2 2v4M21 15v4a2 2 0 0 1-2 2h-4M9 21H5a2 2 0 0 1-2-2v-4"/>',
 down:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
 up:'<path d="M12 15V4M7 9l5-5 5 5M5 20h14"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
 moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
 x:'<path d="M18 6 6 18M6 6l12 12"/>',
 print:'<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
 lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 unlock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>',
 tpl:'<rect x="3" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6"/><path d="M17.25 14v6.5M14 17.25h6.5"/>',
 trash:'<path d="M4 7h16M10 11v6M14 11v6M5.5 7l1 12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
 marker:'<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
 pencil:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
 palette:'<circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2a10 10 0 0 0 0 20c.9 0 1.7-.8 1.7-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.8-1.7 1.7-1.7H16a6 6 0 0 0 6-6c0-4.9-4.5-8.4-10-8.4z"/>',
 move:'<path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"/>',
 rules:'<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M3.5 9h17M3.5 14h17M8 3.5v17"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
 split:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/>',
 pdf:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h1.5a1.5 1.5 0 0 1 0 3H8v-3zm0 3v2M13 13v5M13 13h1.5a2.5 2.5 0 0 1 0 5H13M18 13h-1.5v5M16.5 15.5H18"/>',
 page:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>'
};
const ic=(n,c='')=>`<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]||''}</svg>`;
const bagIcon=(cls='')=>`<span class="tint bag-ico ${cls}" aria-hidden="true"><i></i></span>`;
const bookIcon=(cls='')=>`<span class="tint book-ico ${cls}" aria-hidden="true"><i></i></span>`;
const groupIcon=open=>`<span class="tint grp-ico ${open?'open':''}" aria-hidden="true"><i></i></span>`;
const penSvg=(c,hl)=>{const f=colOf(c);return hl?`<svg viewBox="0 0 24 24"><path d="M14.6 3.4 20.6 9.4 12.2 17.8H6.2v-6z" style="fill:${f}"/><path d="M6.2 17.8 3.6 20.4" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`:`<svg viewBox="0 0 24 24"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4.5 1.5L5 15z" style="fill:${f};stroke:rgba(127,127,127,.55);stroke-width:.8"/><path d="M14.4 5.6l3 3" stroke="rgba(0,0,0,.35)" stroke-width="1.2"/></svg>`;};

/* ================= constants ================= */
const PALETTE=['#9d6ef0','#4f8ff7','#43c6cf','#3fbf7f','#9bcf53','#f2c94c','#f08a4b','#e5534b','#e86fb0','#b072e0','#8a94a6','#c08a5a'];
const SWATCHES=['auto','#ffffff','#9aa0a6','#5f6368','#000000','#e5534b','#f08a4b','#f2c94c','#3fbf7f','#43c6cf','#4f8ff7','#7a5cf0','#d55fc1','#a0522d','#ffe14d','#7dff9a','#7fdcff','#ff9ad5','#ffb86b','#c9a7ff','#9b1c1c','#b45309','#166534','#155e75','#1e3a8a','#5b21b6','#7a2e5a'];
const RULES={'none':{sp:28,k:''},'lines-narrow':{sp:24,k:'lines'},'lines-college':{sp:28,k:'lines'},'lines-standard':{sp:32,k:'lines'},'lines-wide':{sp:40,k:'lines'},'grid-small':{sp:16,k:'grid'},'grid-medium':{sp:24,k:'grid'},'grid-large':{sp:32,k:'grid'},'dots':{sp:24,k:'dots'}};
const RULE_NAMES={'none':'No lines','lines-narrow':'Narrow lines','lines-college':'College lines','lines-standard':'Standard lines','lines-wide':'Wide lines','grid-small':'Small grid','grid-medium':'Medium grid','grid-large':'Large grid','dots':'Dot grid'};
const RULE_COLORS={blue:'rgba(86,146,240,.42)',gray:'rgba(150,150,165,.36)',green:'rgba(70,190,120,.4)',red:'rgba(235,90,90,.38)',purple:'rgba(160,110,240,.42)'};
const A4={w:794,h:1123}, MARGIN={t:48,b:48,l:96,r:96};
const FONTS=[['IBM Plex Sans Arabic','Plex Sans Arabic'],['Noto Naskh Arabic','Naskh (Arabic)'],['Calibri','Calibri'],['Segoe UI','Segoe UI'],['Arial','Arial'],['Times New Roman','Times New Roman'],['JetBrains Mono','Mono']];
const SIZES=[10,11,12,14,16,18,20,22,24,28,32,40,48];
const TYPES=new Set(['bag','group','book','section','page']);
const NAME={bag:'bag',group:'book group',book:'book',section:'section',page:'page'};
const LINK_RE=/^nlink:([\w-]+)(?:\/([\w-]+))?$/;
const DEF={theme:'night',accent:'slate',v2:true,size:18,pencilDraws:true,touchDraw:false,eraser:'stroke',shape:'line',fore:'#e5534b',hili:'#ffe14d',
 paper:{rule:'lines-college',color:'blue',a4:true,orient:'p'},
 pens:[{c:'auto',w:3.5},{c:'#e5534b',w:3.5},{c:'#4f8ff7',w:3.5},{c:'#3fbf7f',w:5}],v3:true,
 hls:[{c:'#ffe14d',w:18},{c:'#7dff9a',w:18}],recent:[],favs:[]};

/* ================= state ================= */
const SIDE=/^#side-/.test(location.hash),INST=Math.random().toString(36).slice(2);
if(SIDE)document.documentElement.classList.add('sidemode');
const S={items:new Map(),docs:new Map(),hist:new Map(),set:JSON.parse(JSON.stringify(DEF)),doc:null,it:null,book:null,tool:'type',zoom:1,W:1200,H:1600,extraW:0,extraH:0,sel:null,selImg:null,clip:lsGet('sn-clip',null),ui:lsGet(SIDE?'sn-ui-side':'sn-ui',{})};
let DEVICE=lsGet('sn-dev',null); if(!DEVICE){DEVICE='d'+uid();lsSet('sn-dev',DEVICE);}
const saveUI=()=>lsSet(SIDE?'sn-ui-side':'sn-ui',S.ui);
const stage=$('#stage'),view=$('#view'),sizer=$('#sizer'),ink=$('#ink'),wrap=$('#wrap'),textLayer=$('#textLayer'),imgLayer=$('#imgLayer'),rulerEl=$('#ruler');

/* ================= storage (IndexedDB, local to this device) ================= */
const DB={db:null,ok:false};
function idbOpen(){return new Promise((res,rej)=>{let r;try{r=indexedDB.open('satchel-notes',3);}catch(e){rej(e);return;}
 r.onupgradeneeded=()=>{const d=r.result;for(const n of ['items','docs','meta','files','pcache'])if(!d.objectStoreNames.contains(n))d.createObjectStore(n,{keyPath:'id'});};
 r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{try{d.close();}catch{}};res(d);};r.onerror=()=>rej(r.error);r.onblocked=()=>{try{BC&&BC.postMessage({t:'close-db'});}catch{}};setTimeout(()=>rej(new Error('timeout')),9000);});}
const tx=(store,mode,fn)=>new Promise((res,rej)=>{const t=DB.db.transaction(store,mode);const q=fn(t.objectStore(store));let out;if(q)q.onsuccess=()=>{out=q.result;};t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error);});
/* strokes are stored packed (Float32Array), cached per stroke: saving a page full of ink is a quick memory copy */
const PK=new WeakMap();
function packSt(st){let k=PK.get(st);if(k)return k;k={id:st.id,t:st.t,c:st.c,w:st.w,P:new Float32Array(st.p)};if(st.s)k.s=1;if(st.np)k.np=1;PK.set(st,k);return k;}
function unpackSt(k){if(!k||!k.P)return k;const P=k.P,p=new Array(P.length);for(let i=0;i<P.length;i++)p[i]=Math.round(P[i]*100)/100;const st={id:k.id,t:k.t,c:k.c,w:k.w,p};if(k.s)st.s=1;if(k.np)st.np=1;PK.set(st,k);return st;}
const docOut=d=>d&&Array.isArray(d.strokes)?{...d,strokes:d.strokes.map(packSt)}:d;
const docIn=r=>{if(r&&Array.isArray(r.strokes))r.strokes=r.strokes.map(unpackSt);return r;};
const dbAll=s=>tx(s,'readonly',os=>os.getAll()).then(a=>s==='docs'?a.map(docIn):a);
const dbGet=(s,id)=>tx(s,'readonly',os=>os.get(id)).then(r=>s==='docs'?docIn(r):r);
const dbPut=(s,arr)=>tx(s,'readwrite',os=>{arr.forEach(o=>os.put(s==='docs'?docOut(o):o));});
const dbKeys=s=>tx(s,'readonly',os=>os.getAllKeys());
const dirty={items:new Set(),docs:new Set(),set:false};let flushT=0;
function markItem(it){it.updatedAt=now();it.dev=DEVICE;dirty.items.add(it.id);queue();}
const pdfMode=()=>!!(S.it&&S.it.kind==='pdf'&&S.doc&&S.doc.pdfs&&S.doc.pdfs.length);
function markDoc(d){if(!d)return;d.updatedAt=now();d.dev=DEVICE;dirty.docs.add(d.id);queue();}
function markSet(){dirty.set=true;lsSet('sn-theme',S.set.theme);queue();}
function queue(){status('saving');clearTimeout(flushT);flushT=setTimeout(flush,600);}
async function flush(now){clearTimeout(flushT);if(now!==true&&typeof cur!=='undefined'&&(cur||performance.now()-lastInk<1100)){flushT=setTimeout(flush,450);return;}syncFocused();
 if(!DB.ok){status('mem');return;}
 const its=[...dirty.items].map(i=>S.items.get(i)).filter(Boolean),ds=[...dirty.docs].map(i=>S.docs.get(i)).filter(Boolean),st=dirty.set;
 dirty.items.clear();dirty.docs.clear();dirty.set=false;
 try{if(its.length)await dbPut('items',its);if(ds.length)await dbPut('docs',ds);if(st)await dbPut('meta',[{id:'settings',v:S.set}]);status('ok');bcast({t:'saved',items:its.map(i=>i.id),docs:ds.map(d=>d.id),set:st});syncQueue('items',its.map(i=>i.id));syncQueue('docs',ds.map(d=>d.id));}
 catch(e){console.warn(e);its.forEach(i=>dirty.items.add(i.id));ds.forEach(d=>dirty.docs.add(d.id));if(st)dirty.set=true;status('err');}}
let BC=null;try{BC=new BroadcastChannel('satchel-notes');}catch{}
function bcast(m){try{BC&&BC.postMessage({...m,from:INST});}catch{}}
if(BC)BC.onmessage=async e=>{const m=e.data||{};if(m.t==='close-db'&&m.from!==INST){return;}if(m.from===INST||m.t!=='saved'||!DB.ok)return;let ch=false;
 for(const id of m.items||[]){if(dirty.items.has(id))continue;try{const it=await dbGet('items',id);if(it){S.items.set(id,it);ch=true;if(S.it&&S.it.id===id){S.it=it;if(document.activeElement!==$('#pageTitle'))$('#pageTitle').value=it.title||'';}}}catch{}}
 for(const id of m.docs||[]){if(S.doc&&S.doc.id===id){if(!dirty.docs.has(id)&&!edActive()&&!cur){try{const d=await dbGet('docs',id);if(d){fixDoc(d);S.docs.set(id,d);S.doc=d;renderContent();}}catch{}}}else S.docs.delete(id);}
 if(m.set){try{const meta=await dbAll('meta');const st=meta.find(x=>x.id==='settings');if(st&&st.v){S.set=Object.assign(S.set,st.v);applyTheme();renderDraw();if(S.doc){applyPaper();sizeStage();}}}catch{}}
 if(ch){renderAll();if(SIDE)renderNavBtn();}};
function status(k){const el=$('#status');el.className=k==='saving'?'saving':(k==='ok'?'':'err');const t={ok:'Saved on this device',saving:'Saving…',mem:'Not saved — storage is blocked. Export a backup.',err:'Save failed — export a backup'}[k];el.title=t;el.setAttribute('aria-label',t);}
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush(true);});
addEventListener('pagehide',()=>flush(true));

/* ================= model ================= */
function kids(pid,types){const out=[];for(const it of S.items.values())if(it.parentId===pid&&!it.deleted&&(!types||types.includes(it.type)))out.push(it);return out.sort((a,b)=>a.order-b.order);}
function addItem(type,parentId,props={}){const sib=kids(parentId);const it={id:uid(),type,parentId,order:(sib.length?sib[sib.length-1].order:0)+1,title:'',color:null,createdAt:now(),...props};S.items.set(it.id,it);markItem(it);return it;}
function delItem(id){const it=S.items.get(id);if(!it)return;it.deleted=true;markItem(it);for(const k of kids(id))delItem(k.id);}
const up=(it,type)=>{while(it&&it.type!==type)it=S.items.get(it.parentId);return it||null;};
const nextColor=()=>PALETTE[[...S.items.values()].filter(i=>!i.deleted).length%PALETTE.length];
function newDoc(id){return {id,updatedAt:now(),paper:{...S.set.paper},blocks:[],strokes:[],images:[]};}
async function loadDoc(id){if(S.docs.has(id))return S.docs.get(id);let d=null;if(DB.ok){try{d=await dbGet('docs',id);}catch{}}if(!d){d=newDoc(id);}fixDoc(d);S.docs.set(id,d);return d;}
function fixDoc(d){d.paper=Object.assign({...S.set.paper},d.paper||{});if(d.paper.bg&&!/^#[0-9a-f]{6}$/i.test(d.paper.bg))d.paper.bg=null;if(!RULES[d.paper.rule])d.paper.rule='lines-college';d.blocks=d.blocks||[];d.strokes=d.strokes||[];d.images=d.images||[];return d;}

/* ================= navigation tree ================= */
function renderTree(){const bags=kids(null,['bag']);
 $('#tree').innerHTML=bags.length?bags.map(bagHTML).join(''):'<div class="empty-tip">No bags yet. Press + above to make your first bag.</div>';}
function bagHTML(b){const open=!b.collapsed;const inner=kids(b.id,['group','book']);
 return `<div class="node"><div class="row bag" data-id="${esc(b.id)}" style="--c:${safeColor(b.color)}"><button class="tw ${open?'open':''}" data-act="toggle" aria-label="Expand">${ic('chev')}</button>${bagIcon()}<span class="t">${esc(b.title||'Untitled bag')}</span><button class="more" data-act="menu" aria-label="Bag options">${ic('more')}</button></div>${open?`<div class="kids ${S.justOpened===b.id?'grow-in':''}">${inner.map(x=>x.type==='group'?groupHTML(x):bookHTML(x)).join('')||'<div class="empty-tip">Empty bag. Use ⋯ to add a book.</div>'}</div>`:''}</div>`;}
function groupHTML(g){const open=!g.collapsed;const inner=kids(g.id,['group','book']);
 return `<div class="node"><div class="row group" data-id="${esc(g.id)}" style="--c:${safeColor(g.color)}"><button class="gt" data-act="toggle" aria-label="Expand">${groupIcon(open)}</button><span class="t">${esc(g.title||'Book group')}</span><button class="more" data-act="menu" aria-label="Group options">${ic('more')}</button></div>${open?`<div class="kids ${S.justOpened===g.id?'grow-in':''}">${inner.map(x=>x.type==='group'?groupHTML(x):bookHTML(x)).join('')||'<div class="empty-tip">Empty group. Use ⋯ to add a book or a group.</div>'}</div>`:''}</div>`;}
function bookHTML(b){return `<div class="row book ${S.book===b.id?'act':''}" data-id="${esc(b.id)}" style="--c:${safeColor(b.color)}">${bookIcon()}<span class="t">${esc(b.title||'Untitled book')}</span><button class="more" data-act="menu" aria-label="Book options">${ic('more')}</button></div>`;}

/* ================= book panel (sections + pages) ================= */
function renderBook(){const b=S.items.get(S.book);
 if(!b||b.deleted){$('#bpHead').innerHTML='<b style="color:var(--mute);font-weight:500">Pick a book</b>';$('#bpAct').style.display='none';$('#secList').innerHTML='<div class="empty-tip">Choose a book in a bag to see its sections and pages here.</div>';return;}
 $('#bpAct').style.display='';
 $('#bpHead').style.setProperty('--c',safeColor(b.color));$('#bpHead').innerHTML=`${bookIcon('big')}<b>${esc(b.title||'Untitled book')}</b>`;
 const secs=kids(b.id,['section']);
 $('#secList').innerHTML=secs.map(s=>{const open=!s.collapsed;const pages=kids(s.id,['page']);
  return `<div class="sec" style="--c:${safeColor(s.color)}"><div class="row srow ${S.it&&S.it.id===s.id?'act':''}" data-id="${esc(s.id)}" title="Open the section summary"><button class="tw ${open?'open':''}" data-act="toggle" aria-label="Show or hide pages">${ic('chev')}</button><span class="mark"></span><span class="t">${esc(s.title||'Untitled section')}</span><span class="cnt">${pages.length}</span><button class="more" data-act="menu" aria-label="Section options">${ic('more')}</button></div>${open?`<div class="pages ${S.justOpened===s.id?'grow-in':''}">${pages.map(p=>`<div class="row prow ${S.it&&S.it.id===p.id?'act':''}" data-id="${esc(p.id)}">${p.kind==='pdf'?'<span class="pdfbadge">PDF</span>':''}<span class="t">${esc(p.title||'Untitled page')}</span><button class="more" data-act="menu" aria-label="Page options">${ic('more')}</button></div>`).join('')}</div>`:''}</div>`;}).join('')||'<div class="empty-tip">This book has no sections yet. Press “+ Section”.</div>';}
function crumbs(){$('#crumbs').textContent='';return;const it=S.it;if(!it){$('#crumbs').textContent='';return;}const chain=[];let x=it;while(x){chain.unshift(x);x=S.items.get(x.parentId);}
 $('#crumbs').innerHTML=chain.map((c,i)=>i===chain.length-1?`<b>${esc(c.title||'Untitled')}</b>`:esc(c.title||'Untitled')).join(' › ');}
function renderNavBtn(){if(SIDE){const it=S.it,nb=$('#navBtn');const sec=it&&(it.type==='section'?it:S.items.get(it.parentId));nb.style.setProperty('--c',sec?safeColor(sec.color):'var(--mute)');nb.innerHTML=`<span class="sidemark"></span><span>${esc(it?(it.title||'Untitled page'):'Pick a page')}</span>${ic('chev','nbchev')}`;return;}const b=S.items.get(S.book);const nb=$('#navBtn');nb.style.setProperty('--c',b&&!b.deleted?safeColor(b.color):'var(--mute)');nb.innerHTML=`${bookIcon()}<span>${esc(b&&!b.deleted?(b.title||'Untitled book'):'Books')}</span>${ic('chev','nbchev')}`;}
function renderAll(){renderTree();renderBook();renderSecCard();crumbs();renderNavBtn();}

/* ================= open a page or section ================= */
let openTok=0;
async function openDoc(id,opt={}){const it=S.items.get(id);if(!it||it.deleted)return;const tok=++openTok;
 blurEditor();saveScroll();
 const d=await loadDoc(id);if(tok!==openTok)return;
 S.doc=d;S.it=it;if(it.kind==='pdf'&&d.pdfs&&d.pdfs[0]&&d.pdfs[0].y>=100){d.pdfs[0].y=18;d.pdfs[0].x=24;}const bk=up(it,'book');if(bk){S.book=bk.id;S.ui.last=S.ui.last||{};S.ui.last[bk.id]=id;}
 if(it.type==='page'){const sec=S.items.get(it.parentId);if(sec&&sec.collapsed){sec.collapsed=false;markItem(sec);}}
 S.ui.doc=id;S.ui.book=S.book;saveUI();if(SIDE)parent.postMessage({t:'side-opened',id},location.origin);else if(sideDoc===id)closeSide();clearSel();pickBlock(null);S.extraW=S.extraH=0;S.keepW=0;
 renderPage();renderAll();if(SIDE)renderNavBtn();
 if(innerWidth<=900&&!opt.keepDrawer)$('#app').classList.remove('drawer');
 restoreScroll();
 if(opt.focusTitle)setTimeout(()=>{const t=$('#pageTitle');t.focus();t.select();},60);}
function openBook(id){S.book=id;const b=S.items.get(id);const last=S.ui.last&&S.ui.last[id];
 renderTree();renderBook();
 if(last&&S.items.get(last)&&!S.items.get(last).deleted){openDoc(last,{keepDrawer:true});return;}
 const sec=kids(id,['section'])[0];if(sec){const pg=kids(sec.id,['page'])[0];openDoc(pg?pg.id:sec.id,{keepDrawer:true});}
 else{S.doc=null;S.it=null;renderPage();renderAll();}}
function renderPage(){const d=S.doc,it=S.it;const empty=$('#empty');
 if(!d){view.style.visibility='hidden';rulerEl.style.display='none';empty.style.display='grid';
  const hasBags=kids(null,['bag']).length;
  empty.innerHTML=`<div><div style="--c:var(--acc)">${bagIcon('bag')}</div><h2>${hasBags?(S.book?'This book is empty':'Pick a book'):'Your satchel is empty'}</h2><p>${hasBags?(S.book?'Add a section to start writing.':'Open a bag on the left and choose a book.'):'Make a bag, put books in it, and fill them with sections and pages.'}</p><p style="margin-top:14px">${!hasBags?'<button class="btn pri" data-e="bag">New bag</button>':(S.book?'<button class="btn pri" data-e="sec">+ Section</button>':'<button class="btn" data-e="nav">Show bags</button>')}</p></div>`;
  renderSecCard();return;}
 view.style.visibility='visible';empty.style.display='none';rulerEl.style.display=R.on?'block':'none';
 applyPaper();
 $('#pageTitle').value=it.title||'';$('#pageTitle').placeholder=it.type==='section'?'Section name':'Untitled page';
 $('#pageDate').textContent=(it.type==='section'?'Section summary · ':'')+fmtDate(it.createdAt);
 renderContent();updateViewTab();sizer.classList.remove('enter');void sizer.offsetWidth;sizer.classList.add('enter');}
function renderContent(){mountPdfs();if(blkRO)blkRO.disconnect();BH.clear();textLayer.innerHTML='';for(const b of S.doc.blocks)mountBlock(b);for(const el of textLayer.children)BH.set(el.dataset.id,el.offsetHeight);imgLayer.innerHTML='';for(const o of S.doc.images)mountImg(o);renderInk();sizeStage();}
function fmtDate(ts){const d=new Date(ts||now());try{return d.toLocaleDateString(undefined,{weekday:'long',year:'numeric',month:'long',day:'numeric'})+'   '+d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});}catch{return d.toString();}}
function saveScroll(){if(!S.doc)return;S.ui.scroll=S.ui.scroll||{};S.ui.scroll[S.doc.id]=[Math.round(CAM.x),Math.round(CAM.y),CAM.z,1];const keys=Object.keys(S.ui.scroll);if(keys.length>200)delete S.ui.scroll[keys[0]];saveUI();}
function restoreScroll(){stopCam();viewDirty();const s=S.ui.scroll&&S.ui.scroll[S.doc.id];let z=s?clamp(s[2]||1,.25,4):1;if(pdfMode())z=s?zClamp(z):pdfFit();let x=0,y=0;if(s){if(s[3]){x=s[0];y=s[1];}else{x=-s[0];y=-s[1];}}const c=clampCam(x,y,z);camSet(c.x,c.y,z);applyZoom();lastVW=vw();lastVL=vRect().left;inkShowSoon();}

/* ================= paper: rule lines + A4 guides ================= */
const BOARD={c:6,r:3};
const pageW=()=>S.doc&&S.doc.paper.orient==='l'?A4.h:A4.w;
const pageH=()=>S.doc&&S.doc.paper.orient==='l'?A4.w:A4.h;
function metrics(){const r=RULES[S.doc?S.doc.paper.rule:'none']||RULES.none;const lh=r.k==='lines'?r.sp:r.k==='grid'?(r.sp<24?r.sp*2:r.sp):r.k==='dots'?r.sp:28;const fs=S.set.size;const off=Math.max(0,Math.round(lh-(lh-fs)/2-fs*.8-3));return {lh,off,k:r.k};}
function applyPaper(){const p=S.doc.paper,r=RULES[p.rule]||RULES.none;stage.dataset.rule=r.k;stage.classList.toggle('a4',!!p.a4);stage.classList.toggle('margin',r.k==='lines'&&p.margin!==false);
 view.style.background=p.bg||'';view.classList.toggle('pdfdoc',!!(S.it&&S.it.kind==='pdf'));PDF.rects=null;if(p.bg){const n=parseInt(p.bg.slice(1),16);const L=(.299*(n>>16&255)+.587*(n>>8&255)+.114*(n&255))/255;view.dataset.tone=L>.55?'light':'dark';}else delete view.dataset.tone;stage.style.setProperty('--sp',r.sp+'px');stage.style.setProperty('--rule',RULE_COLORS[p.color]||RULE_COLORS.blue);S.rk='';drawRules();
 const m=metrics();stage.style.setProperty('--lh',m.lh+'px');stage.style.setProperty('--ns',S.set.size+'px');inkPaperChanged();}
function sizeStage(){if(!S.doc)return;const d=S.doc;let mx=0,my=0;
 for(const b of d.blocks){mx=Math.max(mx,b.x+b.w);my=Math.max(my,b.y+blkH(b.id));}
 for(const o of d.images){mx=Math.max(mx,o.x+o.w);my=Math.max(my,o.y+o.h);}
 for(const o of d.pdfs||[]){mx=Math.max(mx,o.x+o.w);my=Math.max(my,o.y+pdfHeight(o));}
 for(const st of d.strokes){const bb=bbox(st);mx=Math.max(mx,bb[2]);my=Math.max(my,bb[3]);}
 const vW=vw()/CAM.z,vH=vh()/CAM.z;
 let W=Math.max(vW,mx+360,700,S.keepW||0),H=Math.max(vH,my+520)+S.extraH;
 if(pdfMode()){const o=d.pdfs[0];W=Math.max(o.x*2+o.w,mx+24);H=Math.max(o.y+pdfHeight(o)+24,my+40);}
 if(!pdfMode()){/* a fixed board of 6 × 3 A4 pages (grows only to keep older notes that reach further) */const pw=pageW(),ph=pageH();W=Math.max(BOARD.c*pw,Math.ceil((mx-1)/pw)*pw);H=Math.max(BOARD.r*ph,Math.ceil((my-1)/ph)*ph);}
 if(!pdfMode())S.keepW=W;W=Math.ceil(W);H=Math.ceil(H);const ch=W!==S.W||H!==S.H||stage.style.width!==W+'px';S.W=W;S.H=H;
 if(ch){stage.style.width=W+'px';stage.style.height=H+'px';ink.setAttribute('width',W);ink.setAttribute('height',H);}
 const a4k=(d.paper.a4?'1':'0')+d.paper.orient+W+'x'+H;if(a4k!==S.a4k){S.a4k=a4k;drawA4();}drawRules();
 const c=clampCam(CAM.x,CAM.y,CAM.z);if(c.x!==CAM.x||c.y!==CAM.y)camSet(c.x,c.y);else if(ch)showBars();}
function drawRules(){const sv=$('#rules');if(!sv||!S.doc)return;const p=S.doc.paper,r=RULES[p.rule]||RULES.none,W=S.W,H=S.H;
 const k=[p.rule,p.color,p.margin,p.a4,W,H,pdfMode()].join('|');if(k===S.rk)return;S.rk=k;sv.setAttribute('width',W);sv.setAttribute('height',H);
 if(!r.k||pdfMode()){sv.innerHTML='';return;}const sp=r.sp,col=RULE_COLORS[p.color]||RULE_COLORS.blue;let d='',s='';
 if(r.k==='dots'){for(let y=1.5;y<H;y+=sp)d+=`M1.5 ${y}H${W}`;s=`<path d="${d}" stroke="${col}" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="0 ${sp}" fill="none"/>`;}
 else{for(let y=sp-.5;y<H;y+=sp)d+=`M0 ${y}H${W}`;if(r.k==='grid')for(let x=sp-.5;x<W;x+=sp)d+=`M${x} 0V${H}`;s=`<path d="${d}" stroke="${col}" stroke-width="1" fill="none"/>`;
  if(r.k==='lines'&&p.margin!==false&&!p.a4)s+=`<rect x="52" y="0" width="1.5" height="${H}" fill="rgba(229,83,75,.5)"/>`;}
 sv.innerHTML=s;}
function drawA4(){const a=$('#a4');const d=S.doc;if(!d||!d.paper.a4){a.innerHTML='';return;}const pw=pageW(),ph=pageH();a.setAttribute('width',S.W);a.setAttribute('height',S.H);
 const cols=Math.ceil(S.W/pw),rows=Math.ceil(S.H/ph);let s='';
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const x=c*pw,y=r*ph,n=c*rows+r+1;s+=`<rect class="pg" x="${x+.5}" y="${y+.5}" width="${pw-1}" height="${ph-1}"/><rect class="mg" x="${x+MARGIN.l}" y="${y+MARGIN.t}" width="${pw-MARGIN.l-MARGIN.r}" height="${ph-MARGIN.t-MARGIN.b}"/><text x="${x+pw-14}" y="${y+ph-16}" text-anchor="end">A4 · ${n}</text>`;}
 a.innerHTML=s;}
/* ===== camera: custom pan + zoom (no native scrolling) ===== */
const CAM={x:0,y:0,z:1};let camRaf=0,camAnimT=null,sbT=0;
let VWc=0,VHc=0,VRc=null,LIVECAM=false;
function viewDirty(){VWc=VHc=0;VRc=null;}
const vw=()=>VWc||(VWc=view.clientWidth),vh=()=>VHc||(VHc=view.clientHeight);
const vRect=()=>VRc||(VRc=view.getBoundingClientRect());
const camTX=()=>{if(LIVECAM)return CAM.x;const d=devicePixelRatio||1;return Math.round(CAM.x*d)/d;},camTY=()=>{if(LIVECAM)return CAM.y;const d=devicePixelRatio||1;return Math.round(CAM.y*d)/d;};
addEventListener('scroll',viewDirty,{passive:true});if(window.visualViewport){visualViewport.addEventListener('scroll',viewDirty);visualViewport.addEventListener('resize',viewDirty);}
function camBounds(z){const cw=S.W*z,ch=S.H*z;if(pdfMode()&&cw<vw()){const cx=(vw()-cw)/2;return {minX:cx,maxX:cx,minY:Math.min(0,vh()-ch),maxY:0};}
 const cx=cw<vw()?(vw()-cw)/2:null,cy=!pdfMode()&&ch<vh()?(vh()-ch)/2:null;return {minX:cx??Math.min(0,vw()-cw),maxX:cx??0,minY:cy??Math.min(0,vh()-ch),maxY:cy??0};}
const rub=(o,d)=>Math.sign(o)*d*(1-1/(Math.abs(o)/d*.55+1));
function rubber(x,y,z){const b=camBounds(z);const fx=x>b.maxX?b.maxX+rub(x-b.maxX,vw()):x<b.minX?b.minX+rub(x-b.minX,vw()):x;const fy=y>b.maxY?b.maxY+rub(y-b.maxY,vh()):y<b.minY?b.minY+rub(y-b.minY,vh()):y;return {x:fx,y:fy};}
function clampCam(x,y,z){const b=camBounds(z);return {x:clamp(x,b.minX,b.maxX),y:clamp(y,b.minY,b.maxY)};}
const pdfFit=()=>clamp((vw()-24)/S.W,.3,1.6);
function zLim(){if(pdfMode()){const f=pdfFit(),o=S.doc.pdfs[0],ph=o.pages[0]?o.pages[0][1]*o.w/o.pages[0][0]:1123;return [Math.max(.25,Math.min(f,(vh()-24)/ph)),Math.min(4,f*2.5)];}/* zoom out far enough to see the whole board */return [Math.max(.1,Math.min(.25,(vw()-24)/S.W,(vh()-24)/S.H)),4];}
const zClamp=z=>{const l=zLim();return clamp(z,l[0],l[1]);};
const rubZ=(z,l=zLim())=>z>l[1]?l[1]*Math.pow(z/l[1],.35):z<l[0]?l[0]*Math.pow(z/l[0],.35):z;
function camSet(x,y,z){CAM.x=x;CAM.y=y;if(z!=null){CAM.z=z;S.zoom=z;}stage.style.transform=LIVECAM?`translate3d(${x}px,${y}px,0) scale(${CAM.z})`:`translate(${camTX()}px,${camTY()}px) scale(${CAM.z})`;camMoved();}
function zLabel(){const zl=$('#zLbl');if(zl){const t=Math.round(clamp(CAM.z,.25,4)*100)+'%';if(zl.textContent!==t)zl.textContent=t;}}
const pager=document.createElement('div');pager.id='pdfPager';wrap.appendChild(pager);
function pdfPager(){if(!pdfMode()){pager.classList.remove('on');return;}const o=S.doc.pdfs[0];const cy=(vh()/2-CAM.y)/CAM.z-o.y;let acc=0,n=1;for(let i=0;i<o.pages.length;i++){const h=o.pages[i][1]*o.w/o.pages[i][0]+PDF_GAP;if(cy<acc+h){n=i+1;break;}acc+=h;n=i+1;}
 const pt=`${n} / ${o.pages.length}`;if(pager.textContent!==pt)pager.textContent=pt;pager.classList.add('on');clearTimeout(pager.t);pager.t=setTimeout(()=>pager.classList.remove('on'),1300);}
function camMoved(){pdfSoon();if(LIVECAM&&pdfMode())pdfQuick();tlSoon();posSelBar();posImgBar();posBlkBar();showBars();clearTimeout(camMoved.t);pdfPager();camMoved.t=setTimeout(()=>{if(!S.doc)return;zLabel();saveScroll();},140);}
function stopCam(){if(camRaf){cancelAnimationFrame(camRaf);camRaf=0;}}
function promote(){clearTimeout(camAnimT);if(!LIVECAM){LIVECAM=true;stage.style.willChange='transform';}pdfInterrupt();}
function gestureOn(){promote();}
function gestureOff(){clearTimeout(camAnimT);camAnimT=setTimeout(()=>{LIVECAM=false;stage.style.willChange='';camSet(CAM.x,CAM.y);inkShowNow();zLabel();if(R.on)drawTicks();},160);}
// spring the camera to a target (x,y,z), critically damped
function camSpring(tx,ty,tz,done){stopCam();const x0=CAM.x,y0=CAM.y,z0=CAM.z,t0=performance.now(),w=11;gestureOn();
 const f=t=>{const s=(t-t0)/1000,k=(1+w*s)*Math.exp(-w*s);camSet(tx+(x0-tx)*k,ty+(y0-ty)*k,tz+(z0-tz)*k);if(k>.002)camRaf=requestAnimationFrame(f);else{camRaf=0;camSet(tx,ty,tz);gestureOff();done&&done();}};camRaf=requestAnimationFrame(f);}
function camSettle(m){const z=zClamp(CAM.z);let x=CAM.x,y=CAM.y;if(m&&Math.abs(z-CAM.z)>.0005){const px=(m.x-CAM.x)/CAM.z,py=(m.y-CAM.y)/CAM.z;x=m.x-px*z;y=m.y-py*z;}const c=clampCam(x,y,z);if(Math.abs(c.x-CAM.x)>.5||Math.abs(c.y-CAM.y)>.5||Math.abs(z-CAM.z)>.001)camSpring(c.x,c.y,z);else gestureOff();}
// momentum after a pan
const FL={vx:0,vy:0,on:false};
function camFling(vx,vy){stopCam();gestureOn();let last=performance.now();const tau=pdfMode()?720:600;FL.on=true;const f=t=>{const dt=Math.min(100,t-last);last=t;const b=camBounds(CAM.z);
 const out=CAM.x>b.maxX||CAM.x<b.minX||CAM.y>b.maxY||CAM.y<b.minY;const dec=Math.exp(-dt/(out?60:tau));vx*=dec;vy*=dec;FL.vx=vx;FL.vy=vy;camSet(CAM.x+vx*dt,CAM.y+vy*dt);
 if(Math.hypot(vx,vy)>.02)camRaf=requestAnimationFrame(f);else{camRaf=0;FL.on=false;camSettle();}};camRaf=requestAnimationFrame(f);}
function applyZoom(){camSet(CAM.x,CAM.y,CAM.z);zLabel();if(R.on)drawTicks();}
function setZoom(z,ax,ay){if(!S.doc)return;z=zClamp(z);const vr=vRect();if(ax==null){ax=vr.left+vr.width/2;ay=vr.top+vr.height/2;}
 const px=(ax-vr.left-CAM.x)/CAM.z,py=(ay-vr.top-CAM.y)/CAM.z;const c=clampCam(ax-vr.left-px*z,ay-vr.top-py*z,z);camSpring(c.x,c.y,z);}
function camTo(x,y){const c=clampCam(x,y,CAM.z);camSpring(c.x,c.y,CAM.z);}
// custom scroll indicators
const sbV=document.createElement('i'),sbH=document.createElement('i');sbV.className='sbar v';sbH.className='sbar h';wrap.appendChild(sbV);wrap.appendChild(sbH);
function showBars(){if(!S.doc)return;sbV.classList.toggle('grab',pdfMode());const W=S.W*CAM.z,Hh=S.H*CAM.z,w=vw(),h=vh();
 if(Hh>h+2){const len=Math.max(36,h*h/Hh),pos=clamp(-CAM.y/(Hh-h),0,1)*(h-len);sbV.style.height=len+'px';sbV.style.transform=`translateY(${pos}px)`;sbV.classList.add('on');}else sbV.classList.remove('on');
 if(W>w+2){const len=Math.max(36,w*w/W),pos=clamp(-CAM.x/(W-w),0,1)*(w-len);sbH.style.width=len+'px';sbH.style.transform=`translateX(${pos}px)`;sbH.classList.add('on');}else sbH.classList.remove('on');
 clearTimeout(sbT);sbT=setTimeout(()=>{if(SB)return;sbV.classList.remove('on');sbH.classList.remove('on');},pdfMode()?1800:900);}
/* in a PDF the side bar is a handle: drag it to move through the whole document quickly */
let SB=null;
sbV.addEventListener('pointerdown',e=>{if(!pdfMode()||!S.doc)return;e.preventDefault();e.stopPropagation();stopCam();try{sbV.setPointerCapture(e.pointerId);}catch{}
 const h=vh(),Hh=S.H*CAM.z;SB={id:e.pointerId,y0:e.clientY,p0:clamp(-CAM.y/Math.max(1,Hh-h),0,1),len:sbV.offsetHeight};sbV.classList.add('drag','on');gestureOn();});
sbV.addEventListener('pointermove',e=>{if(!SB||e.pointerId!==SB.id)return;e.preventDefault();const h=vh(),Hh=S.H*CAM.z;const p=clamp(SB.p0+(e.clientY-SB.y0)/Math.max(1,h-SB.len),0,1);camSet(CAM.x,-p*Math.max(0,Hh-h));});
const sbEnd=e=>{if(!SB||e.pointerId!==SB.id)return;SB=null;sbV.classList.remove('drag');gestureOff();pdfSoon();showBars();};
sbV.addEventListener('pointerup',sbEnd);sbV.addEventListener('pointercancel',sbEnd);
// touch pan / pinch
const NP=new Map();let NAV=null;
function navTrack(e){NP.set(e.pointerId,{x:e.clientX,y:e.clientY});}
function navDown(e){const boost=camRaf&&FL.on?{vx:FL.vx,vy:FL.vy}:null;stopCam();FL.on=false;NP.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(NP.size===1){promote();NAV={mode:'pending',id:e.pointerId,sx:e.clientX,sy:e.clientY,cx:CAM.x,cy:CAM.y,t0:e.timeStamp,boost,s:[[e.timeStamp,e.clientX,e.clientY]],c0:{x:CAM.x,y:CAM.y,z:CAM.z},at:performance.now()};}
 else if(NP.size===2)pinchStart();}
function pinchStart(){if(cur&&cur.ptype==='touch')cancelInk();tapStart=null;const [a,b]=[...NP.values()];const vr=vRect();const mx=(a.x+b.x)/2-vr.left,my=(a.y+b.y)/2-vr.top;
 const c0=NAV&&NAV.c0&&performance.now()-NAV.at<1200?NAV.c0:{x:CAM.x,y:CAM.y,z:CAM.z};NAV={mode:'pinch',zl:zLim(),d0:Math.hypot(a.x-b.x,a.y-b.y)||1,z0:CAM.z,px:(mx-CAM.x)/CAM.z,py:(my-CAM.y)/CAM.z,vr,c0,at:NAV&&NAV.at||performance.now()};gestureOn();blurEditor();}
function navMove(e){if(!NP.has(e.pointerId)||!NAV)return;NP.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(NAV.mode==='pending'&&e.pointerId===NAV.id){if(Math.hypot(e.clientX-NAV.sx,e.clientY-NAV.sy)>8){NAV.mode='pan';NAV.sx=e.clientX;NAV.sy=e.clientY;tapStart=null;gestureOn();}else return;}
 if(NAV.mode==='pan'&&e.pointerId===NAV.id){e.preventDefault&&e.preventDefault();const r=rubber(NAV.cx+e.clientX-NAV.sx,NAV.cy+e.clientY-NAV.sy,CAM.z);camSet(r.x,r.y);NAV.s.push([e.timeStamp,e.clientX,e.clientY]);if(NAV.s.length>12)NAV.s.shift();}
 else if(NAV.mode==='pinch'&&NP.size>=2){const [a,b]=[...NP.values()];const mx=(a.x+b.x)/2-NAV.vr.left,my=(a.y+b.y)/2-NAV.vr.top;const z=rubZ(NAV.z0*Math.hypot(a.x-b.x,a.y-b.y)/NAV.d0,NAV.zl);
  NAV.m={x:mx,y:my};const r=rubber(mx-NAV.px*z,my-NAV.py*z,clamp(z,NAV.zl[0],NAV.zl[1]));camSet(r.x,r.y,z);}}
function navUp(e){if(!NP.has(e.pointerId))return;NP.delete(e.pointerId);if(!NAV)return;
 if(NAV.mode==='pan'&&e.pointerId===NAV.id){const s=NAV.s,boost=NAV.boost,dur=e.timeStamp-NAV.t0;NAV=null;const b=s[s.length-1];let k=s.length-1;while(k>0&&b[0]-s[k-1][0]<=90)k--;if(k===s.length-1&&k>0)k--;const a=s[k];
  const dt=Math.max(8,b[0]-a[0]);let vx=(b[1]-a[1])/dt,vy=(b[2]-a[2])/dt;if(e.timeStamp-b[0]>110){vx=vy=0;}
  if(boost&&dur<450&&vx*boost.vx+vy*boost.vy>0&&Math.hypot(vx,vy)>.3){vx+=boost.vx*.85;vy+=boost.vy*.85;}
  const cap=pdfMode()?11:7,sp=Math.hypot(vx,vy);if(sp>cap){vx*=cap/sp;vy*=cap/sp;}if(sp>.08)camFling(vx,vy);else camSettle();}
 else if(NAV.mode==='pinch'){if(NP.size<2){const m=NAV.m;NAV={mode:'ignore'};camSettle(m);}}
 else if(NAV.mode==='pending'&&e.pointerId===NAV.id){NAV=null;gestureOff();}
 if(!NP.size&&NAV&&NAV.mode==='ignore')NAV=null;}
addEventListener('pointermove',e=>{if(e.pointerType==='touch'||(S.read&&NP.has(e.pointerId)))navMove(e);},{capture:true,passive:false});
addEventListener('pointerup',e=>{if(e.pointerType==='touch'||(S.read&&NP.has(e.pointerId)))navUp(e);},true);
addEventListener('pointercancel',e=>{if(e.pointerType==='touch'||(S.read&&NP.has(e.pointerId)))navUp(e);},true);
// mouse wheel / trackpad
view.addEventListener('wheel',e=>{if(!S.doc)return;e.preventDefault();stopCam();const k=e.deltaMode===1?16:e.deltaMode===2?vh():1;let dx=e.deltaX*k,dy=e.deltaY*k;
 if(e.ctrlKey||e.metaKey){const vr=vRect();const mx=e.clientX-vr.left,my=e.clientY-vr.top;const z=zClamp(CAM.z*Math.exp(-dy*.0025));const px=(mx-CAM.x)/CAM.z,py=(my-CAM.y)/CAM.z;const c=clampCam(mx-px*z,my-py*z,z);gestureOn();camSet(c.x,c.y,z);gestureOff();return;}
 if(e.shiftKey&&!dx){dx=dy;dy=0;}const c=clampCam(CAM.x-dx,CAM.y-dy,CAM.z);gestureOn();camSet(c.x,c.y);gestureOff();},{passive:false});
addEventListener('resize',()=>{viewDirty();if(S.doc){sizeStage();inkShowSoon();}if(R.on)placeRuler();});
/* keep the page placed when the page area changes width (panels open/close, rotation, split) */
var lastVW=lastVW||0,lastVL=lastVL||0;
function viewResized(late){const w=vw(),L=vRect().left;if(!S.doc||!w)return;
 if(cur||NP.size){if(lastVL&&L!==lastVL){camSet(CAM.x+(lastVL-L),CAM.y);}lastVL=L;clearTimeout(viewResized.t);viewResized.t=setTimeout(()=>viewResized(true),160);return;}
 const pw=lastVW;lastVW=w;lastVL=L;if(!pw)return;
 stopCam();let z=CAM.z;
 if(pw!==w&&pdfMode()){const fitOld=clamp((pw-24)/S.W,.3,1.6);if(Math.abs(z-fitOld)<.012&&performance.now()-lastInk>1500)z=pdfFit();else z=zClamp(z);}
 const r=z/CAM.z,c=clampCam(CAM.x*r,CAM.y*r,z);if(Math.abs(c.x-CAM.x)<.5&&Math.abs(c.y-CAM.y)<.5&&z===CAM.z)return;
 if(late===true||pw===w)camSpring(c.x,c.y,z);else{camSet(c.x,c.y,z);applyZoom();}}
if(window.ResizeObserver)new ResizeObserver(()=>{viewDirty();viewResized();tlSoon();}).observe(view);

const posImgBarSoon=()=>requestAnimationFrame(()=>{try{posImgBar();}catch{}});
/* ================= text boxes ================= */
const BLOCK_SEL='div,p,li,h1,h2,h3,pre,blockquote';
const blkEl=id=>textLayer.querySelector(`.blk[data-id="${CSS.escape(id)}"]`);
const BH=new Map(),blkH=id=>BH.get(id)||40;let szRaf=0;const sizeSoon=()=>{if(!szRaf)szRaf=requestAnimationFrame(()=>{szRaf=0;sizeStage();});};
const blkRO=window.ResizeObserver?new ResizeObserver(es=>{let ch=false;for(const e of es){const id=e.target.dataset.id;const bs=e.borderBoxSize&&e.borderBoxSize[0];const h=Math.round(bs?bs.blockSize:e.target.offsetHeight);if(h&&BH.get(id)!==h){BH.set(id,h);ch=true;}}if(ch)sizeSoon();}):null;
const blockModel=id=>S.doc?S.doc.blocks.find(b=>b.id===id):null;
let skipFocusHist=false;
function mountBlock(b){const el=document.createElement('div');el.className='blk';el.dataset.id=b.id;el.style.left=b.x+'px';el.style.top=b.y+'px';el.style.width=b.w+'px';
 el.innerHTML=`<div class="grip" title="Drag to move"></div><div class="ed" contenteditable="${S.read?'false':'true'}" spellcheck="false"></div><div class="wr" title="Drag to change width"></div>`;
 $('.ed',el).innerHTML=clean(b.html||'','store');textLayer.appendChild(el);if(blkRO)blkRO.observe(el);return el;}
function fixBlocks(ed){const seen=new Set();
 for(const n of ed.querySelectorAll(BLOCK_SEL)){if(n.tagName!=='PRE'&&n.closest('pre'))continue;if(!n.hasAttribute('dir'))n.setAttribute('dir',n.tagName==='PRE'?'ltr':'auto');let id=n.dataset.id;if(!id||seen.has(id)){id=uid();n.dataset.id=id;}seen.add(id);}
 for(const n of ed.querySelectorAll('ul,ol'))if(!n.hasAttribute('dir'))n.setAttribute('dir','auto');
 for(const f of ed.querySelectorAll('font'))f.replaceWith(...f.childNodes);}
function wrapStray(ed){let run=null;
 for(const n of [...ed.childNodes]){const isBlk=n.nodeType===1&&/^(DIV|P|UL|OL|H1|H2|H3|PRE|BLOCKQUOTE|TABLE|HR)$/.test(n.tagName);
  if(isBlk){run=null;continue;}
  if(n.nodeType===1&&n.tagName==='BR'){if(run){n.remove();run=null;}else{const d=document.createElement('div');d.setAttribute('dir','auto');ed.insertBefore(d,n);d.appendChild(n);}continue;}
  if(n.nodeType===3&&!n.textContent.trim()&&!run){if(!n.textContent)n.remove();continue;}
  if(!run){run=document.createElement('div');run.setAttribute('dir','auto');ed.insertBefore(run,n);}run.appendChild(n);}}
const isEmpty=ed=>!ed.textContent.replace(/​/g,'').trim()&&!ed.querySelector('.todo,.nlink,hr,table');
function syncBlock(el){if(!S.doc||!el)return;const b=blockModel(el.dataset.id);if(!b)return;const ed=$('.ed',el);fixBlocks(ed);const h=ed.innerHTML;if(h!==b.html){b.html=h;markDoc(S.doc);}}
function syncFocused(){const ed=edActive();if(ed)syncBlock(ed.closest('.blk'));}
const edActive=()=>{const a=document.activeElement;return a&&a.classList&&a.classList.contains('ed')?a:null;};
function caretIntoView(){if(!edActive()||(NAV&&NAV.mode!=='pending'))return;const s=getSelection();if(!s.rangeCount)return;const r=s.getRangeAt(0);let rc=r.getClientRects()[0];if(!rc||(!rc.width&&!rc.height&&!rc.top)){const e=elOf(r.startContainer);if(!e)return;rc=e.getBoundingClientRect();}
 const vr=view.getBoundingClientRect(),vv=window.visualViewport;const bottom=Math.min(vr.bottom,vv?vv.offsetTop+vv.height:innerHeight)-56;let dy=0,dx=0;
 if(rc.bottom>bottom)dy=rc.bottom-bottom;else if(rc.top<vr.top+20)dy=rc.top-vr.top-20;if(rc.right>vr.right-30)dx=rc.right-vr.right+80;else if(rc.left<vr.left+10)dx=rc.left-vr.left-40;
 if(dx||dy)camTo(CAM.x-dx,CAM.y-dy);}
if(window.visualViewport)visualViewport.addEventListener('resize',()=>setTimeout(caretIntoView,60));
function blurEditor(){const ed=edActive();if(ed)ed.blur();}
function createBlock(x,y,html){if(!S.doc)return null;if(pdfMode()&&!pdfHit(x,y))return null;autoHideNav();const before=histSnap();const p=S.doc.paper,m=metrics();
 y=m.k?Math.max(0,Math.floor(y/m.lh)*m.lh+m.off):Math.max(0,y-14);
 let w;if(p.a4){const pw=pageW();const col=Math.floor(x/pw);const right=(col+1)*pw-MARGIN.r;w=right-x;if(w<220)w=Math.max(220,pw-MARGIN.l-MARGIN.r);}else{w=clamp(view.clientWidth/S.zoom-x-40,260,720);}
 const b={id:uid(),x:Math.round(Math.max(0,x)),y:Math.round(y),w:Math.round(w),html:html||'<div dir="auto"><br></div>'};S.doc.blocks.push(b);commitHist(before);
 const el=mountBlock(b);const ed=$('.ed',el);fixBlocks(ed);skipFocusHist=false;focusEnd(ed);markDoc(S.doc);sizeStage();return el;}
function focusEnd(ed){ed.focus({preventScroll:true});let n=ed;while(n.lastElementChild&&n.lastElementChild.tagName!=='BR'&&n.lastElementChild.isContentEditable)n=n.lastElementChild;
 const r=document.createRange();if(!n.textContent){r.setStart(n,0);r.collapse(true);}else{r.selectNodeContents(n);r.collapse(false);}const s=getSelection();s.removeAllRanges();s.addRange(r);}
function removeBlock(id){S.doc.blocks=S.doc.blocks.filter(b=>b.id!==id);const el=blkEl(id);if(el)el.remove();markDoc(S.doc);}
textLayer.addEventListener('focusin',e=>{const el=e.target.closest('.blk');if(!el)return;if(S.selBlk)pickBlock(null);el.classList.add('foc');if(S.selImg)selectImg(null);if(!skipFocusHist)S.editBefore=histSnap();skipFocusHist=false;});
textLayer.addEventListener('focusout',e=>{const el=e.target.closest('.blk');if(!el||!S.doc)return;el.classList.remove('foc');const ed=$('.ed',el);
 if(e.relatedTarget&&e.relatedTarget.closest&&e.relatedTarget.closest('#tools,.pop')){syncBlock(el);return;}
 wrapStray(ed);const b=blockModel(el.dataset.id);const old=S.editBefore&&S.editBefore.blocks.find(x=>x.id===el.dataset.id);
 syncBlock(el);
 if(isEmpty(ed)){removeBlock(el.dataset.id);if(old&&old.html&&!isEmptyHtml(old.html))commitHist(S.editBefore);}
 else if(S.editBefore&&(!old||old.html!==(b&&b.html)))commitHist(S.editBefore);
 S.editBefore=null;sizeStage();});
const isEmptyHtml=h=>{const d=document.createElement('div');d.innerHTML=h;return isEmpty(d);};
textLayer.addEventListener('input',e=>{const el=e.target.closest('.blk');if(!el)return;requestAnimationFrame(caretIntoView);clearTimeout(S.syncT);S.syncT=setTimeout(()=>{syncBlock(el);sizeStage();},350);});
textLayer.addEventListener('click',e=>{const t=e.target;
 const todo=t.closest('.todo');if(todo&&!S.read){todo.dataset.on=todo.dataset.on==='1'?'0':'1';syncBlock(todo.closest('.blk'));return;}
 const a=t.closest('a.nlink');if(a){e.preventDefault();followLink(a.dataset.p,a.dataset.b);return;}
 const ext=t.closest('a[href]');if(ext&&!/^https?:/i.test(ext.getAttribute('href')))e.preventDefault();});
textLayer.addEventListener('keydown',e=>{if(e.key==='Tab'){e.preventDefault();document.execCommand(e.shiftKey?'outdent':'indent');}});
textLayer.addEventListener('pointerdown',e=>{const g=e.target.closest('.grip,.wr');if(!g||!S.doc||S.read)return;e.preventDefault();e.stopPropagation();
 const el=g.closest('.blk'),b=blockModel(el.dataset.id);if(!b)return;const before=histSnap();const x0=b.x,y0=b.y,w0=b.w,isW=g.classList.contains('wr');let moved=false;
 drag(e,(dx,dy)=>{moved=true;if(isW){b.w=Math.max(80,Math.round(w0+dx));el.style.width=b.w+'px';}else{b.x=Math.max(0,Math.round(x0+dx));b.y=Math.max(0,Math.round(y0+dy));el.style.left=b.x+'px';el.style.top=b.y+'px';}},
  ()=>{if(!moved){if(!isW)pickBlock(el.dataset.id);return;}if(!isW){const m=metrics();if(m.k){b.y=Math.max(0,Math.round((b.y-m.off)/m.lh)*m.lh+m.off);el.style.top=b.y+'px';}}commitHist(before);markDoc(S.doc);sizeStage();});});
const blkBar=document.createElement('div');blkBar.id='blkBar';blkBar.className='floatbar';
blkBar.innerHTML=`<button class="tb" data-bb="edit" title="Edit text">${ic('type')}<span class="lb">Edit</span></button><button class="tb" data-bb="dup" title="Duplicate">${ic('copy')}<span class="lb">Duplicate</span></button><button class="tb" data-bb="del" title="Delete box (Delete key)">${ic('trash')}<span class="lb">Delete</span></button>`;
wrap.appendChild(blkBar);blkBar.addEventListener('pointerdown',e=>e.stopPropagation());
function pickBlock(id){S.selBlk=id;$$('.blk',textLayer).forEach(e=>e.classList.toggle('picked',e.dataset.id===id));if(!id){blkBar.style.display='none';return;}blurEditor();selectImg(null);clearSel();blkBar.style.display='flex';posBlkBar();}
function posBlkBar(){if(!S.selBlk||blkBar.style.display==='none')return;const el=blkEl(S.selBlk);if(!el){pickBlock(null);return;}const r=el.getBoundingClientRect(),wr=wrap.getBoundingClientRect();
 blkBar.style.left=clamp(r.left-wr.left,6,wr.width-blkBar.offsetWidth-6)+'px';const y=r.top-wr.top-blkBar.offsetHeight-24;blkBar.style.top=(y>6?y:Math.min(wr.height-blkBar.offsetHeight-6,r.bottom-wr.top+10))+'px';}
function delBlock(id){const before=histSnap();removeBlock(id);commitHist(before);pickBlock(null);sizeStage();toast('Text box deleted — Ctrl+Z to undo');}
blkBar.addEventListener('click',e=>{const b=e.target.closest('[data-bb]');if(!b||!S.selBlk)return;const id=S.selBlk,k=b.dataset.bb;
 if(k==='del')delBlock(id);else if(k==='edit'){const el=blkEl(id);pickBlock(null);if(el)focusEnd($('.ed',el));}
 else if(k==='dup'){const m=blockModel(id);if(!m)return;const before=histSnap();const c={...m,id:uid(),x:m.x+24,y:m.y+metrics().lh*2};S.doc.blocks.push(c);mountBlock(c);commitHist(before);markDoc(S.doc);sizeStage();pickBlock(c.id);}});
textLayer.addEventListener('contextmenu',e=>{const g=e.target.closest('.grip');if(!g)return;e.preventDefault();const id=g.closest('.blk').dataset.id;pickBlock(id);menu(e.clientX,e.clientY,[{label:'Edit text',icon:'type',act:()=>{const el=blkEl(id);pickBlock(null);focusEnd($('.ed',el));}},{label:'Duplicate',icon:'copy',act:()=>blkBar.querySelector('[data-bb=dup]').click()},'-',{label:'Delete text box',icon:'trash',danger:true,act:()=>delBlock(id)}]);});
function drag(e,onMove,onEnd){const id=e.pointerId,sx=e.clientX,sy=e.clientY;
 const mv=ev=>{if(ev.pointerId!==id)return;ev.preventDefault();onMove((ev.clientX-sx)/S.zoom,(ev.clientY-sy)/S.zoom,ev);};
 const upf=ev=>{if(ev.pointerId!==id)return;removeEventListener('pointermove',mv);removeEventListener('pointerup',upf);removeEventListener('pointercancel',upf);onEnd&&onEnd(ev);};
 addEventListener('pointermove',mv,{passive:false});addEventListener('pointerup',upf);addEventListener('pointercancel',upf);}

/* ---- HTML cleaning (paste + stored) ---- */
const OK_TAGS=new Set('B STRONG I EM U S STRIKE DEL CODE PRE A UL OL LI P DIV BR H1 H2 H3 BLOCKQUOTE SPAN SUB SUP MARK HR TABLE THEAD TBODY TR TD TH'.split(' '));
const DROP=new Set('SCRIPT STYLE META LINK TITLE HEAD IFRAME OBJECT EMBED SVG MATH NOSCRIPT TEMPLATE IMG PICTURE VIDEO AUDIO CANVAS INPUT BUTTON SELECT TEXTAREA FORM'.split(' '));
const STYLE_OK=['color','background-color','font-size','font-family','font-weight','font-style','text-decoration-line','text-decoration'];
function clean(html,mode){const doc=new DOMParser().parseFromString('<body>'+html+'</body>','text/html');
 const walk=node=>{for(const n of [...node.childNodes]){
  if(n.nodeType===8){n.remove();continue;}if(n.nodeType!==1)continue;const t=n.tagName;
  if(DROP.has(t)){n.remove();continue;}
  if(/^H[4-6]$/.test(t)){const h=doc.createElement('h3');h.append(...n.childNodes);n.replaceWith(h);walk(h);continue;}
  if(!OK_TAGS.has(t)){walk(n);n.replaceWith(...n.childNodes);continue;}
  const keep={};const cls=n.getAttribute('class')||'';
  if(mode==='store'){
   if(t==='SPAN'&&/\btodo\b/.test(cls)){keep.class='todo';keep.contenteditable='false';keep['data-on']=n.getAttribute('data-on')==='1'?'1':'0';}
   if(t==='A'&&/\bnlink\b/.test(cls)){keep.class='nlink';keep.contenteditable='false';keep['data-p']=cleanId(n.getAttribute('data-p'));keep['data-b']=cleanId(n.getAttribute('data-b'));keep.href='#';}
   if(n.getAttribute('data-id'))keep['data-id']=cleanId(n.getAttribute('data-id'));
   if(n.getAttribute('style')){const out=[];for(const p of STYLE_OK){const v=n.style.getPropertyValue(p);if(v&&!/url\(|expression|javascript|[<>]/i.test(v))out.push(p+':'+v);}if(out.length)keep.style=out.join(';');}
  }else if(t==='SPAN'||t==='MARK'){const fw=n.style.fontWeight,fs=n.style.fontStyle;walk(n);let w=null;if(fw==='bold'||+fw>=600)w='b';else if(fs==='italic')w='i';if(w){const x=doc.createElement(w);x.append(...n.childNodes);n.replaceWith(x);}else n.replaceWith(...n.childNodes);continue;}
  if(t==='A'&&!keep.href){const h=n.getAttribute('href')||'';if(/^https?:\/\//i.test(h)){keep.href=h;keep.target='_blank';keep.rel='noopener';}}
  const d=n.getAttribute('dir');if(d&&/^(auto|rtl|ltr)$/.test(d))keep.dir=d;
  if((t==='TD'||t==='TH')&&n.getAttribute('colspan'))keep.colspan=String(clamp(parseInt(n.getAttribute('colspan'))||1,1,20));
  for(const a of [...n.attributes])n.removeAttribute(a.name);for(const k in keep)n.setAttribute(k,keep[k]);walk(n);}};
 walk(doc.body);return doc.body.innerHTML;}
function md(text){const L=text.replace(/\r/g,'').split('\n');let out='',list=null,inCode=false,code=[];
 const inl=s=>esc(s).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/(^|[^*\w])\*([^*\s][^*]*)\*/g,'$1<i>$2</i>');
 const close=()=>{if(list){out+=`</${list}>`;list=null;}};
 for(const line of L){if(/^\s*```/.test(line)){if(inCode){out+=`<pre dir="ltr">${esc(code.join('\n'))}</pre>`;code=[];inCode=false;}else{close();inCode=true;}continue;}
  if(inCode){code.push(line);continue;}let m;
  if((m=line.match(/^(#{1,6})\s+(.*)/))){close();const n=Math.min(3,m[1].length);out+=`<h${n} dir="auto">${inl(m[2])}</h${n}>`;}
  else if((m=line.match(/^\s*[-*•]\s+(.*)/))){if(list!=='ul'){close();out+='<ul dir="auto">';list='ul';}out+=`<li dir="auto">${inl(m[1])}</li>`;}
  else if((m=line.match(/^\s*\d+[.)]\s+(.*)/))){if(list!=='ol'){close();out+='<ol dir="auto">';list='ol';}out+=`<li dir="auto">${inl(m[1])}</li>`;}
  else{close();out+=line.trim()?`<div dir="auto">${inl(line)}</div>`:'<div dir="auto"><br></div>';}}
 if(inCode)out+=`<pre dir="ltr">${esc(code.join('\n'))}</pre>`;close();return out;}
function textToHtml(t){if(/^(#{1,3} |\s*[-*] |\s*\d+\. |\s*```)/m.test(t)||/\*\*[^*]+\*\*/.test(t))return md(t);
 return t.replace(/\r/g,'').split('\n').map(l=>l.trim()?`<div dir="auto">${esc(l)}</div>`:'<div dir="auto"><br></div>').join('');}
function chipHTML(p,b,label){return `<a class="nlink" contenteditable="false" data-p="${esc(cleanId(p))}" data-b="${esc(cleanId(b))}" href="#">${esc(label)}</a>`;}
function linkLabel(p,b){if(S.clip&&S.clip.p===p&&(S.clip.b||'')===(b||''))return S.clip.label;const it=S.items.get(p);return it?(it.title||'Untitled page'):'Link';}
const insertHTML=h=>document.execCommand('insertHTML',false,h);
document.addEventListener('paste',e=>{const cd=e.clipboardData;if(!cd||!S.doc||S.read)return;const t=e.target;const ed=t.closest&&t.closest('.ed');
 const text=cd.getData('text/plain')||'';const m=text.trim().match(LINK_RE);const imgs=[...cd.files].filter(f=>f.type.startsWith('image/'));
 if(ed){e.preventDefault();
  if(m)insertHTML(chipHTML(m[1],m[2]||'',linkLabel(m[1],m[2]||''))+'&nbsp;');
  else if(imgs.length&&!text.trim()){const b=blockModel(ed.closest('.blk').dataset.id);imgs.forEach((f,i)=>addImageFile(f,b.x+b.w+24+i*24,b.y+i*24));return;}
  else{const html=cd.getData('text/html');insertHTML(html?clean(html,'paste'):textToHtml(text));const b=blockModel(ed.closest('.blk').dataset.id);pastePics(cd,html,b.x+b.w+24,b.y);}
  fixBlocks(ed);syncBlock(ed.closest('.blk'));sizeStage();return;}
 if(t.closest&&t.closest('input,textarea,select,.dbox'))return;
 if(m&&S.it.type==='section'){e.preventDefault();addPinned(m[1],m[2]||'');return;}
 if(imgs.length){e.preventDefault();const c=viewSpot();imgs.forEach((f,i)=>addImageFile(f,c.x+i*24,c.y+i*24));return;}
 if(text.trim()){e.preventDefault();const c=viewSpot();const html=m?chipHTML(m[1],m[2]||'',linkLabel(m[1],m[2]||'')):(cd.getData('text/html')?clean(cd.getData('text/html'),'paste'):textToHtml(text));
  const el=createBlock(c.x,c.y);if(el){insertHTML(html);const ed2=$('.ed',el);fixBlocks(ed2);syncBlock(el);sizeStage();}}});
function pastePics(cd,html,x,y){const files=[...cd.files].filter(f=>f.type.startsWith('image/'));const srcs=html?[...html.matchAll(/<img[^>]+src=["'](data:image\/(?:png|jpe?g|gif|webp);base64,[^"']+)["']/gi)].map(m=>m[1]):[];
 let k=0;for(const f of files)addImageFile(f,x+k*24,y+k*24),k++;for(const s of srcs){fetch(s).then(r=>r.blob()).then(bl=>addImageFile(new File([bl],'img',{type:bl.type}),x+k*24,y+k*24)).catch(()=>{});k++;}
 if(k)toast(k===1?'Picture pasted next to the text':k+' pictures pasted next to the text');}
function viewSpot(){const r=view.getBoundingClientRect();const p=toStage(r.left+Math.min(120,r.width*.15),r.top+Math.min(140,r.height*.2));return {x:Math.max(64,p.x),y:Math.max(120,p.y)};}

/* ---- formatting ---- */
let lastRange=null;
document.addEventListener('selectionchange',()=>{const s=getSelection();if(!s.rangeCount)return;const r=s.getRangeAt(0);const e=elOf(r.startContainer);const ed=e&&e.closest&&e.closest('.ed');if(ed){lastRange=r.cloneRange();S.lastEd=ed;fmtState(e);}});
function restoreSel(){const ed=S.lastEd;if(!ed||!ed.isConnected||!lastRange)return null;ed.focus({preventScroll:true});const s=getSelection();s.removeAllRanges();s.addRange(lastRange);return ed;}
function needEd(){const ed=edActive()||restoreSel();if(!ed)toast('Tap inside a text box first');return ed;}
function cmd(name,val){const ed=needEd();if(!ed)return;document.execCommand('styleWithCSS',false,true);document.execCommand(name,false,val);fixBlocks(ed);syncBlock(ed.closest('.blk'));fmtState(elOf(getSelection().anchorNode));}
function styleSel(prop,val){const ed=needEd();if(!ed)return;const s=getSelection();const r=s.getRangeAt(0);
 if(r.collapsed){const sp=document.createElement('span');sp.style.setProperty(prop,val);sp.textContent='​';r.insertNode(sp);const r2=document.createRange();r2.setStart(sp.firstChild,1);r2.collapse(true);s.removeAllRanges();s.addRange(r2);}
 else if(prop==='font-size'){document.execCommand('styleWithCSS',false,false);document.execCommand('fontSize',false,'7');for(const f of ed.querySelectorAll('font[size="7"]')){const sp=document.createElement('span');sp.style.fontSize=val;sp.append(...f.childNodes);f.replaceWith(sp);}}
 else{document.execCommand('styleWithCSS',false,true);document.execCommand('fontName',false,val);}
 fixBlocks(ed);syncBlock(ed.closest('.blk'));}
function curBlocks(ed){const s=getSelection();if(!s.rangeCount)return [];const r=s.getRangeAt(0);let list=[...ed.querySelectorAll(BLOCK_SEL)].filter(n=>r.intersectsNode(n)&&!n.querySelector(BLOCK_SEL));
 if(!list.length){const e=elOf(r.startContainer);const b=e&&e.closest(BLOCK_SEL);if(b&&ed.contains(b))list=[b];}return list;}
function setDir(d){const ed=needEd();if(!ed)return;wrapStray(ed);restoreSel();const bl=curBlocks(ed);bl.forEach(b=>b.setAttribute('dir',d));const lists=new Set(bl.map(b=>b.closest('ul,ol')).filter(Boolean));lists.forEach(l=>l.setAttribute('dir',d));syncBlock(ed.closest('.blk'));}
function toggleTodo(){const ed=needEd();if(!ed)return;let bl=curBlocks(ed);if(!bl.length){wrapStray(ed);restoreSel();bl=curBlocks(ed);}
 for(const b of bl){const f=b.querySelector(':scope > .todo');if(f)f.remove();else b.insertAdjacentHTML('afterbegin','<span class="todo" contenteditable="false" data-on="0"></span>');}syncBlock(ed.closest('.blk'));}
function fmtState(e){if(!e)return;for(const [c] of [['bold'],['italic'],['underline'],['strikeThrough']]){const b=$(`#tools [data-c="${c}"]`);if(b){let on=false;try{on=document.queryCommandState(c);}catch{}b.classList.toggle('on',on);}}
 try{const cs=getComputedStyle(e);const fs=Math.round(parseFloat(cs.fontSize));const sel=$('#fSize');if(sel&&SIZES.includes(fs))sel.value=fs;const fam=$('#fFam');if(fam){const f=FONTS.find(x=>cs.fontFamily.replace(/"/g,'').startsWith(x[0]));if(f)fam.value=f[0];}
  const blk=e.closest(BLOCK_SEL);const fb=$('#fBlock');if(fb&&blk){const t=blk.tagName.toLowerCase();fb.value=['h1','h2','h3','pre','blockquote'].includes(t)?t:'div';}}catch{}}

/* ---- links to paragraphs ---- */
function copyLink(p,b,label){S.clip={p,b:b||'',label:String(label||'Link').slice(0,80)};lsSet('sn-clip',S.clip);const txt=`nlink:${p}${b?'/'+b:''}`;
 try{navigator.clipboard&&navigator.clipboard.writeText(txt).catch(()=>{});}catch{}
 toast(b?'Paragraph link copied — paste it in a section summary or any page':'Page link copied');}
function copyParaLink(){const ed=needEd();if(!ed)return;let bl=curBlocks(ed);if(!bl.length){wrapStray(ed);restoreSel();bl=curBlocks(ed);}if(!bl.length){toast('Put the cursor in a line first');return;}
 fixBlocks(ed);syncBlock(ed.closest('.blk'));const b=bl[0];const label=(b.textContent||'').replace(/​/g,'').trim().slice(0,70)||S.it.title||'Paragraph';copyLink(S.it.id,b.dataset.id,label);}
async function followLink(p,b){const it=S.items.get(p);if(!it||it.deleted){toast('That page no longer exists');return;}
 if(!S.it||S.it.id!==p)await openDoc(p);
 if(b)requestAnimationFrame(()=>{const t=textLayer.querySelector(`.ed [data-id="${CSS.escape(b)}"]`);if(!t){toast('That paragraph was removed — opened its page');return;}
  const sr=stage.getBoundingClientRect(),tr=t.getBoundingClientRect();const y=(tr.top-sr.top)/S.zoom,x=(tr.left-sr.left)/S.zoom;
  camTo(-(x*CAM.z-60),-(y*CAM.z-vh()/3));t.classList.remove('flash');void t.offsetWidth;t.classList.add('flash');setTimeout(()=>t.classList.remove('flash'),2100);});}

/* ================= section summary card ================= */
function renderSecCard(){const it=S.it,card=$('#secCard');if(!it||it.type!=='section'||!S.doc){card.style.display='none';return;}
 card.style.display='block';card.style.setProperty('--c',safeColor(it.color));const pages=kids(it.id,['page']);const links=it.links||[];const col=!!S.ui.cardCol;
 card.innerHTML=`<div class="sc-h"><span class="mark"></span><b>${esc(it.title||'Untitled section')}</b><span class="sc-k">Section summary · ${pages.length} page${pages.length===1?'':'s'} · ${links.length} pinned</span><span class="grow"></span><button class="iconbtn sc-tog ${col?'':'open'}" title="Show or hide">${ic('chev')}</button></div>`+
 (col?'':`<div class="sc-b"><div><div class="sc-l">Pages in this section</div><div class="chips">${pages.map(p=>`<button class="chip" data-go="${esc(p.id)}">${esc(p.title||'Untitled page')}</button>`).join('')||'<span class="hint">No pages yet.</span>'}</div></div>
 <div><div class="sc-l">Pinned links — they jump to the exact line</div><div class="lks">${links.map(l=>{const pg=S.items.get(l.p);return `<div class="lk"><button class="lk-go" data-p="${esc(l.p)}" data-b="${esc(l.b)}"><span class="lk-t">${esc(l.label)}</span><span class="lk-s">${esc(pg&&!pg.deleted?(pg.title||'Untitled page'):'Missing page')}</span></button><button class="iconbtn" data-ren="${esc(l.id)}" title="Rename">${ic('pencil')}</button><button class="iconbtn" data-x="${esc(l.id)}" title="Remove">${ic('x')}</button></div>`;}).join('')||'<span class="hint">On any page, put the cursor in a line and press Home › Copy link. Then come back here and press Paste link (or Ctrl+V).</span>'}</div><button class="pill" id="scPaste">${ic('link')} Paste link</button></div></div>`);}
$('#secCard').addEventListener('click',async e=>{const it=S.it;if(!it)return;const t=e.target;
 if(t.closest('.sc-tog')){S.ui.cardCol=!S.ui.cardCol;saveUI();renderSecCard();return;}
 const go=t.closest('[data-go]');if(go){openDoc(go.dataset.go);return;}
 const lk=t.closest('.lk-go');if(lk){followLink(lk.dataset.p,lk.dataset.b);return;}
 const x=t.closest('[data-x]');if(x){it.links=(it.links||[]).filter(l=>l.id!==x.dataset.x);markItem(it);renderSecCard();return;}
 const rn=t.closest('[data-ren]');if(rn){const l=(it.links||[]).find(l=>l.id===rn.dataset.ren);if(!l)return;const v=await ask('Rename link',l.label);if(v!=null&&v.trim()){l.label=v.trim().slice(0,120);markItem(it);renderSecCard();}return;}
 if(t.closest('#scPaste')){if(!S.clip){toast('Copy a link first: put the cursor in a line, then Home › Copy link');return;}addPinned(S.clip.p,S.clip.b);}});
function addPinned(p,b){const it=S.it;if(!it||it.type!=='section')return;it.links=[...(it.links||[]),{id:uid(),p:cleanId(p),b:cleanId(b),label:linkLabel(p,b)}];markItem(it);renderSecCard();toast('Pinned to the section summary');}

/* ================= images ================= */
function applyImg(el,o){Object.assign(el.style,{left:o.x+'px',top:o.y+'px',width:o.w+'px',height:o.h+'px',transform:o.r?`rotate(${o.r}deg)`:''});el.classList.toggle('back',!!o.back);el.classList.toggle('locked',!!o.lock);}
function mountImg(o){if(!/^data:image\//.test(o.src||''))return;const el=document.createElement('div');el.className=o.tpl?(o.keep?'img tpl keep':'img tpl'):'img';el.dataset.id=o.id;applyImg(el,o);
 el.innerHTML=`<img alt="" draggable="false">${['nw','ne','sw','se'].map(h=>`<i class="h" data-h="${h}"></i>`).join('')}<i class="rot" title="Drag to rotate"></i>`;$('img',el).src=o.src;imgLayer.appendChild(el);}
function shrink(file){return new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>{const img=new Image();img.onload=()=>{const M=1600;const w=img.naturalWidth,h=img.naturalHeight;
 if(w<=M&&h<=M&&file.size<700000){res({src:fr.result,w,h});return;}const k=Math.min(1,M/Math.max(w,h));const c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
 res({src:c.toDataURL(file.type==='image/png'&&file.size<1500000?'image/png':'image/jpeg',.86),w:c.width,h:c.height});};img.onerror=rej;img.src=fr.result;};fr.onerror=rej;fr.readAsDataURL(file);});}
async function addImageFile(file,x,y){if(!S.doc)return;try{const r=await shrink(file);let w=r.w,h=r.h;const max=Math.min(620,pageW()-MARGIN.l-MARGIN.r);if(w>max){h=h*max/w;w=max;}
 const before=histSnap();const o={id:uid(),x:Math.round(x),y:Math.round(y),w:Math.round(w),h:Math.round(h),src:r.src};S.doc.images.push(o);commitHist(before);mountImg(o);markDoc(S.doc);sizeStage();}catch{toast('Could not insert that image');}}
function selectImg(id){S.selImg=id;$$('.img',imgLayer).forEach(e=>e.classList.toggle('picked',e.dataset.id===id));if(id)showImgBar();else hideImgBar();}
function delImg(){if(!S.selImg)return;const before=histSnap();S.doc.images=S.doc.images.filter(i=>i.id!==S.selImg);const el=$(`.img[data-id="${CSS.escape(S.selImg)}"]`,imgLayer);if(el)el.remove();S.selImg=null;hideImgBar();commitHist(before);markDoc(S.doc);}
const imgBar=document.createElement('div');imgBar.id='imgBar';imgBar.className='floatbar';
imgBar.innerHTML=`<button class="tb" data-ib="rl" title="Rotate left 90°">${ic('undo')}</button><button class="tb" data-ib="rr" title="Rotate right 90°">${ic('redo')}</button><button class="tb" data-ib="r0" title="Straighten"><span class="lb">0°</span></button><button class="tb" data-ib="front" title="In front of text"><span class="lb">Front</span></button><button class="tb" data-ib="back" title="Behind text"><span class="lb">Behind text</span></button><button class="tb" data-ib="del" title="Delete">${ic('trash')}</button><button class="tb lk" data-ib="lock" title="Lock in place">${ic('lock')}<span class="lb">Lock</span></button><button class="tb ulk" data-ib="unlock" title="Unlock">${ic('unlock')}<span class="lb">Locked · Unlock</span></button>`;
wrap.appendChild(imgBar);
function showImgBar(){const o=S.doc&&S.doc.images.find(i=>i.id===S.selImg);imgBar.classList.toggle('locked',!!(o&&o.lock));imgBar.style.display='flex';posImgBar();}
function hideImgBar(){imgBar.style.display='none';}
function posImgBar(){if(!S.selImg||imgBar.style.display==='none')return;const el=$(`.img[data-id="${CSS.escape(S.selImg)}"]`,imgLayer);if(!el){hideImgBar();return;}const r=el.getBoundingClientRect(),wr=wrap.getBoundingClientRect();
 const x=r.left-wr.left+r.width/2-imgBar.offsetWidth/2,y=r.top-wr.top-imgBar.offsetHeight-34;imgBar.style.left=clamp(x,6,wr.width-imgBar.offsetWidth-6)+'px';imgBar.style.top=(y>6?y:Math.min(wr.height-imgBar.offsetHeight-6,r.bottom-wr.top+12))+'px';}
imgBar.addEventListener('pointerdown',e=>e.stopPropagation());
imgBar.addEventListener('click',e=>{const b=e.target.closest('[data-ib]');if(!b||!S.selImg)return;const o=S.doc.images.find(i=>i.id===S.selImg);if(!o)return;const k=b.dataset.ib;if(k==='lock'||k==='unlock'){const before=histSnap();if(k==='lock')o.lock=1;else delete o.lock;const el=$(`.img[data-id="${CSS.escape(o.id)}"]`,imgLayer);if(el)applyImg(el,o);commitHist(before);markDoc(S.doc);showImgBar();toast(k==='lock'?'Locked — it will not move by accident':'Unlocked');return;}if(o.lock)return;if(k==='del'){delImg();return;}
 const before=histSnap();if(k==='rl')o.r=((o.r||0)-90)%360;else if(k==='rr')o.r=((o.r||0)+90)%360;else if(k==='r0')o.r=0;
 else if(k==='front'||k==='back'){o.back=k==='back';S.doc.images=S.doc.images.filter(i=>i!==o);if(k==='front')S.doc.images.push(o);else S.doc.images.unshift(o);toast(k==='back'?'Picture is now behind the text':'Picture is now in front');imgLayer.innerHTML='';S.doc.images.forEach(mountImg);selectImg(o.id);}
 const el=$(`.img[data-id="${CSS.escape(o.id)}"]`,imgLayer);if(el)applyImg(el,o);commitHist(before);markDoc(S.doc);posImgBar();});
let IG=null;
const ctr=o=>({x:o.x+o.w/2,y:o.y+o.h/2});
const rotV=(x,y,deg)=>{const t=deg*Math.PI/180;return {x:x*Math.cos(t)-y*Math.sin(t),y:x*Math.sin(t)+y*Math.cos(t)};};
imgLayer.addEventListener('pointerdown',e=>{const el=e.target.closest('.img');if(!el||!S.doc||S.read)return;const o=S.doc.images.find(i=>i.id===el.dataset.id);if(!o)return;
 if(o.lock){if(!el.classList.contains('picked'))selectImg(o.id);tapStart=null;return;}
 if(!el.classList.contains('picked')){selectImg(o.id);if(e.pointerType==='touch'){e.stopPropagation();tapStart=null;return;}}
 e.preventDefault();e.stopPropagation();tapStart=null;blurEditor();const p=toStage(e.clientX,e.clientY);
 if(IG&&IG.o===o){IG.ptrs.set(e.pointerId,p);if(IG.ptrs.size===2){const [a,b]=[...IG.ptrs.values()];IG.mode='pinch';IG.start={...o,r:o.r||0};IG.v0={d:Math.hypot(b.x-a.x,b.y-a.y)||1,ang:Math.atan2(b.y-a.y,b.x-a.x),m:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}};}return;}
 const h=e.target.closest('.h'),rt=e.target.closest('.rot');
 IG={o,el,before:histSnap(),ptrs:new Map([[e.pointerId,p]]),mode:h?'resize':rt?'rotate':'move',h:h&&h.dataset.h,start:{...o,r:o.r||0},p0:p,moved:false};hideImgBar();
 addEventListener('pointermove',igMove,{passive:false});addEventListener('pointerup',igUp);addEventListener('pointercancel',igUp);});
function igMove(e){if(!IG||!IG.ptrs.has(e.pointerId))return;e.preventDefault();const p=toStage(e.clientX,e.clientY);IG.ptrs.set(e.pointerId,p);IG.moved=true;const o=IG.o,s=IG.start;
 if(IG.mode==='move'){o.x=Math.round(s.x+p.x-IG.p0.x);o.y=Math.round(s.y+p.y-IG.p0.y);}
 else if(IG.mode==='rotate'){const c=ctr(s);let r=s.r+(Math.atan2(p.y-c.y,p.x-c.x)-Math.atan2(IG.p0.y-c.y,IG.p0.x-c.x))*180/Math.PI;const sn=Math.round(r/15)*15;if(Math.abs(r-sn)<4)r=sn;o.r=Math.round(r*10)/10;}
 else if(IG.mode==='resize'){const sx=IG.h.includes('w')?1:-1,sy=IG.h.includes('n')?1:-1;const c=ctr(s);const off=rotV(sx*s.w/2,sy*s.h/2,s.r);const O={x:c.x+off.x,y:c.y+off.y};
  let k=Math.hypot(p.x-O.x,p.y-O.y)/(Math.hypot(IG.p0.x-O.x,IG.p0.y-O.y)||1);k=Math.max(k,30/Math.min(s.w,s.h));o.w=Math.round(s.w*k);o.h=Math.round(s.h*k);o.x=Math.round(O.x+(c.x-O.x)*k-o.w/2);o.y=Math.round(O.y+(c.y-O.y)*k-o.h/2);}
 else if(IG.mode==='pinch'){const [a,b]=[...IG.ptrs.values()];const k=Math.max(Math.hypot(b.x-a.x,b.y-a.y)/IG.v0.d,30/Math.min(s.w,s.h));const m={x:(a.x+b.x)/2,y:(a.y+b.y)/2};let r=s.r+(Math.atan2(b.y-a.y,b.x-a.x)-IG.v0.ang)*180/Math.PI;const sn=Math.round(r/15)*15;if(Math.abs(r-sn)<3)r=sn;
  const c=ctr(s);o.w=Math.round(s.w*k);o.h=Math.round(s.h*k);o.x=Math.round(c.x+m.x-IG.v0.m.x-o.w/2);o.y=Math.round(c.y+m.y-IG.v0.m.y-o.h/2);o.r=Math.round(r*10)/10;}
 applyImg(IG.el,o);}
function igUp(e){if(!IG||!IG.ptrs.has(e.pointerId))return;IG.ptrs.delete(e.pointerId);
 if(IG.ptrs.size===1){const [p]=[...IG.ptrs.values()];IG.mode='move';IG.start={...IG.o,r:IG.o.r||0};IG.p0=p;return;}
 if(IG.ptrs.size)return;removeEventListener('pointermove',igMove);removeEventListener('pointerup',igUp);removeEventListener('pointercancel',igUp);
 const g=IG;IG=null;if(g.moved){commitHist(g.before);markDoc(S.doc);sizeStage();}if(S.selImg)showImgBar();}
$('#fileImg').addEventListener('change',()=>{const fs=[...$('#fileImg').files];$('#fileImg').value='';if(routeSide()){toSide({t:'files',files:fs});return;}const c=viewSpot();fs.forEach((f,i)=>addImageFile(f,c.x+i*28,c.y+i*28));});
wrap.addEventListener('dragover',e=>{if(S.doc&&e.dataTransfer&&[...e.dataTransfer.types].includes('Files'))e.preventDefault();});
wrap.addEventListener('drop',e=>{if(!S.doc||S.read)return;const fs=[...(e.dataTransfer?.files||[])].filter(f=>f.type.startsWith('image/'));if(!fs.length)return;e.preventDefault();const p=toStage(e.clientX,e.clientY);fs.forEach((f,i)=>addImageFile(f,p.x+i*28,p.y+i*28));});

/* ================= templates: ready-made graphs, K-maps, logic symbols — and your own ================= */
/* A template is placed on the page like a picture: pens write on top of it, the normal eraser leaves it alone. */
const TPL_ID='tpl-lib';
const svgUrl=s=>'data:image/svg+xml;base64,'+btoa(unescape(encodeURIComponent(s)));
const TC={ax:'#e9e9ec',grid:'#3f4859',grid2:'#69748a',lbl:'#b9c1ce',x:'#ff6b6b',y:'#3fd08a',z:'#5aa2ff',row:'#ffa94d',col:'#5aa2ff',mt:'#8792a5',fill:'rgba(90,162,255,.10)'};
const sv=(w,h,b)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Helvetica Neue,Helvetica,Arial,sans-serif">${b}</svg>`;
const sL=(x1,y1,x2,y2,c,w=1,d='')=>`<line x1="${+x1.toFixed(1)}" y1="${+y1.toFixed(1)}" x2="${+x2.toFixed(1)}" y2="${+y2.toFixed(1)}" stroke="${c}" stroke-width="${w}"${d?` stroke-dasharray="${d}"`:''} stroke-linecap="round"/>`;
const sT=(x,y,s,c,sz=12,an='middle',wt=400)=>`<text x="${+(+x).toFixed(1)}" y="${+(+y).toFixed(1)}" fill="${c}" font-size="${sz}" text-anchor="${an}" font-weight="${wt}">${s}</text>`;
const sA=(x,y,deg,c,sz=9)=>{const a=deg*Math.PI/180,p=da=>[x-sz*Math.cos(a+da),y-sz*Math.sin(a+da)];const [x1,y1]=p(.42),[x2,y2]=p(-.42);return `<path d="M${+x.toFixed(1)},${+y.toFixed(1)}L${x1.toFixed(1)},${y1.toFixed(1)}L${x2.toFixed(1)},${y2.toFixed(1)}Z" fill="${c}"/>`;};
const sDot=(x,y,c=TC.ax)=>`<circle cx="${x}" cy="${y}" r="2.6" fill="${c}"/>`;
const sOver=(xr,y,c)=>sL(xr-10,y,xr-1,y,c,1.4); /* bar over a right-aligned letter: Q̄ */
function tPlane(){const N=6,s=30,m=36,W=2*N*s+2*m,c=m+N*s;let b='';
 for(let i=-N;i<=N;i++){const v=c+i*s;b+=sL(v,m,v,W-m,TC.grid)+sL(m,v,W-m,v,TC.grid);}
 b+=sL(m-14,c,W-m+12,c,TC.ax,2)+sA(W-m+20,c,0,TC.ax)+sL(c,W-m+14,c,m-12,TC.ax,2)+sA(c,m-20,-90,TC.ax);
 for(let i=-N;i<=N;i++){if(!i)continue;const v=c+i*s;b+=sL(v,c-4,v,c+4,TC.ax,1.5)+sT(v,c+17,i<0?'−'+(-i):i,TC.lbl,11)+sL(c-4,c-i*s,c+4,c-i*s,TC.ax,1.5)+sT(c-8,c-i*s+4,i<0?'−'+(-i):i,TC.lbl,11,'end');}
 return sv(W,W,b+sT(c-8,c+17,'0',TC.lbl,11,'end')+sT(W-m+12,c-11,'x',TC.x,17,'middle',700)+sT(c+12,m-10,'y',TC.y,17,'start',700));}
function tAxes3(){const W=390,H=360,ox=175,oy=220,u=30;let b='';
 for(const [n,c,dx,dy] of [['x',TC.x,-.71,.41],['y',TC.y,1,0],['z',TC.z,0,-1]]){b+=sL(ox-dx*u*2.2,oy-dy*u*2.2,ox,oy,c,1.5,'5 5');const ex=ox+dx*u*5.6,ey=oy+dy*u*5.6;
  b+=sL(ox,oy,ex,ey,c,2.4)+sA(ex+dx*9,ey+dy*9,Math.atan2(dy,dx)*180/Math.PI,c,11);
  for(let k=1;k<=5;k++){const tx=ox+dx*u*k,ty=oy+dy*u*k,px=-dy*4.5,py=dx*4.5;b+=sL(tx-px,ty-py,tx+px,ty+py,c,1.6)+sT(n==='z'?tx-10:n==='y'?tx:tx+7,n==='z'?ty+4:n==='y'?ty+18:ty+14,k,TC.lbl,10.5,n==='z'?'end':'middle');}
  b+=sT(ex+dx*24,ey+dy*24+6,n,c,18,'middle',700);}
 return sv(W,H,b+`<circle cx="${ox}" cy="${oy}" r="3" fill="${TC.ax}"/>`+sT(ox+7,oy+17,'O',TC.lbl,12,'start'));}
function tUnit(){const W=420,c=210,R=140;let b=sL(c-R-30,c,c+R+28,c,TC.ax,1.6)+sA(c+R+36,c,0,TC.ax)+sL(c,c+R+30,c,c-R-28,TC.ax,1.6)+sA(c,c-R-36,-90,TC.ax)+`<circle cx="${c}" cy="${c}" r="${R}" fill="none" stroke="${TC.z}" stroke-width="2"/>`;
 const rad={0:'0',30:'π/6',45:'π/4',60:'π/3',90:'π/2',120:'2π/3',135:'3π/4',150:'5π/6',180:'π',210:'7π/6',225:'5π/4',240:'4π/3',270:'3π/2',300:'5π/3',315:'7π/4',330:'11π/6'};
 for(const k in rad){const d=+k,a=d*Math.PI/180,x=c+R*Math.cos(a),y=c-R*Math.sin(a);b+=sL(c,c,x,y,TC.grid2,.8,'3 4')+`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="${TC.row}"/>`;
  const lx=c+(R+19)*Math.cos(a)+(d===90||d===270?14:0),ly=c-(R+19)*Math.sin(a)+4+(d===0||d===180?-9:0);b+=sT(lx,ly,rad[k],TC.lbl,10.5);}
 return sv(W,W,b+sT(c+R+34,c+20,'x',TC.x,16,'middle',700)+sT(c+12,c-R-34,'y',TC.y,16,'start',700)+sT(c-7,c+15,'0',TC.lbl,10.5,'end'));}
function tNumLine(){const N=10,s=28,m=34,W=2*N*s+2*m,H=62,y=24;let b=sL(m-14,y,W-m+14,y,TC.ax,2)+sA(W-m+20,y,0,TC.ax)+sA(m-20,y,180,TC.ax);
 for(let i=-N;i<=N;i++){const x=m+(i+N)*s,t=i%5?5:8;b+=sL(x,y-t,x,y+t,TC.ax,i?1.4:2.4)+sT(x,y+23,i<0?'−'+(-i):i,i?TC.lbl:TC.ax,11,'middle',i?400:700);}
 return sv(W,H,b);}
function tGrid(){const W=420,H=300,s=20;let b='';for(let x=0;x<=W;x+=s)b+=sL(x+.5,.5,x+.5,H-.5,x%(s*5)?TC.grid:TC.grid2,1);for(let y=0;y<=H;y+=s)b+=sL(.5,y+.5,W-.5,y+.5,y%(s*5)?TC.grid:TC.grid2,1);return sv(W+1,H+1,b);}
function tKmap(n){const g2=['0','1'],g4=['00','01','11','10'],rows=n===4?g4:g2,cols=n===2?g2:g4,rv=n===4?'AB':'A',cv=n===2?'B':n===3?'BC':'CD';
 const cs=58,hx=58,hy=48,W=hx+cols.length*cs+10,H=hy+rows.length*cs+10,R=rows.length,C=cols.length;let b='';
 rows.forEach((r,i)=>cols.forEach((c,j)=>{b+=sT(hx+j*cs+6,hy+i*cs+15,parseInt(r+c,2),TC.mt,10.5,'start');}));
 for(let i=0;i<=R;i++){const e=i===0||i===R;b+=sL(hx,hy+i*cs,hx+C*cs,hy+i*cs,e?TC.ax:TC.grid2,e?2:1.2);}
 for(let j=0;j<=C;j++){const e=j===0||j===C;b+=sL(hx+j*cs,hy,hx+j*cs,hy+R*cs,e?TC.ax:TC.grid2,e?2:1.2);}
 cols.forEach((c,j)=>b+=sT(hx+j*cs+cs/2,hy-10,c,TC.col,14,'middle',600));rows.forEach((r,i)=>b+=sT(hx-10,hy+i*cs+cs/2+5,r,TC.row,14,'end',600));
 return sv(W,H,b+sL(8,8,hx,hy,TC.grid2,1.2)+sT(hx-4,19,cv,TC.col,13,'end',700)+sT(6,hy-4,rv,TC.row,13,'start',700));}
function tTruth(n){const v='ABCD'.slice(0,n).split(''),rows=1<<n,cw=34,ow=52,iw=30,rh=24,hh=30,W=iw+n*cw+ow,H=hh+rows*rh;
 let b=`<rect x="${iw+n*cw}" y="0" width="${ow}" height="${H}" fill="${TC.fill}"/>`+sT(iw/2,20,'m',TC.mt,11)+v.map((x,k)=>sT(iw+k*cw+cw/2,20,x,TC.col,14,'middle',700)).join('')+sT(iw+n*cw+ow/2,20,'F',TC.row,14,'middle',700);
 for(let r=0;r<rows;r++){const y=hh+r*rh;b+=sT(iw/2,y+16,r,TC.mt,10.5);for(let k=0;k<n;k++)b+=sT(iw+k*cw+cw/2,y+16.5,(r>>(n-1-k))&1,TC.lbl,13);b+=sL(0,y+rh,W,y+rh,TC.grid,1);}
 b+=sL(0,hh,W,hh,TC.ax,1.6);for(let k=1;k<=n;k++)b+=sL(iw+k*cw,0,iw+k*cw,H,k===n?TC.ax:TC.grid2,k===n?1.6:1);b+=sL(iw,0,iw,H,TC.grid2,1);
 return sv(W+1,H+1,b+`<rect x=".75" y=".75" width="${W-.5}" height="${H-.5}" fill="none" stroke="${TC.ax}" stroke-width="1.5" rx="2"/>`);}
function tGate(k){const W=132,H=98,c=TC.ax,f=TC.fill,sw=2.2,or='M28,12 Q46,40 28,68 Q72,68 94,40 Q72,12 28,12 Z';let body='',inx=30,out=90,two=true,bub=0;
 if(k==='AND'||k==='NAND'){body=`<path d="M30,12 H62 A28,28 0 0 1 62,68 H30 Z"/>`;out=90;}
 else if(k==='NOT'){body='<path d="M30,14 L80,40 L30,66 Z"/>';out=80;two=false;bub=1;}
 else{body=`<path d="${or}"/>`+(k==='XOR'||k==='XNOR'?'<path d="M19,12 Q37,40 19,68" fill="none"/>':'');inx=k==='XOR'||k==='XNOR'?27:35;out=94;}
 if(k==='NAND'||k==='NOR'||k==='XNOR')bub=1;const bx=out+5;let b=`<g fill="${f}" stroke="${c}" stroke-width="${sw}" stroke-linejoin="round">${body}${bub?`<circle cx="${bx}" cy="40" r="5"/>`:''}</g>`;
 const ys=two?[26,54]:[40];for(const y of ys)b+=sL(6,y,inx,y,c,2)+sDot(6,y);const o0=bub?bx+5:out;b+=sL(o0,40,124,40,c,2)+sDot(124,40);
 return sv(W,H,b+sT(65,92,k,TC.col,12.5,'middle',700));}
function tFF(t){const W=152,H=130,x=40,y=10,w=72,h=96,c=TC.ax,sw=2.2,ins={D:['D'],T:['T'],JK:['J','K'],SR:['S','R']}[t],py=ins.length===1?[y+24]:[y+20,y+76],cy=y+48;
 let b=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${TC.fill}" stroke="${c}" stroke-width="${sw}"/>`;
 ins.forEach((p,i)=>{b+=sL(8,py[i],x,py[i],c,2)+sDot(8,py[i])+sT(x+8,py[i]+5,p,TC.lbl,13,'start',600);});
 b+=sL(8,cy,x,cy,c,2)+sDot(8,cy)+`<path d="M${x},${cy-7} L${x+11},${cy} L${x},${cy+7}" fill="none" stroke="${c}" stroke-width="1.8"/>`+sT(x+15,cy+4,'CLK',TC.mt,10,'start');
 const q1=y+24,q2=y+72;b+=sL(x+w,q1,W-8,q1,c,2)+sDot(W-8,q1)+sT(x+w-8,q1+5,'Q',TC.lbl,13,'end',600)+sL(x+w,q2,W-8,q2,c,2)+sDot(W-8,q2)+sT(x+w-8,q2+5,'Q',TC.lbl,13,'end',600)+sOver(x+w-8,q2-9,TC.lbl);
 return sv(W,H,b+sT(x+w/2,H-4,t+' flip-flop',TC.col,11.5,'middle',700));}
function tTiming(){const W=580,lw=48,rows=['CLK','D','Q','Q'],rh=46,P=8,H=rows.length*rh+14,pw=(W-lw-12)/P;let b='';
 for(let k=0;k<=P;k++){const x=lw+k*pw;b+=sL(x,6,x,H-6,TC.grid,1,'3 5');}
 rows.forEach((r,i)=>{const y=8+i*rh;b+=sT(lw-12,y+rh/2+4,r,i?TC.lbl:TC.col,13,'end',600)+sL(lw,y+10,W-10,y+10,TC.grid2,1,'2 5')+sL(lw,y+rh-10,W-10,y+rh-10,TC.grid2,1,'2 5');if(i===3)b+=sOver(lw-12,y+rh/2-6,TC.lbl);});
 let d=`M${lw},${8+rh-10}`;for(let k=0;k<P;k++){const x=lw+k*pw,hi=18,lo=8+rh-10;d+=` L${x.toFixed(1)},${hi} L${(x+pw/2).toFixed(1)},${hi} L${(x+pw/2).toFixed(1)},${lo} L${(x+pw).toFixed(1)},${lo}`;}
 return sv(W,H,b+`<path d="${d}" fill="none" stroke="${TC.z}" stroke-width="2.4" stroke-linejoin="round"/>`);}
/*@IOT*/
const TPLS=[
 {id:'b-plane',cat:'m',name:'Coordinate plane',make:tPlane},{id:'b-3d',cat:'m',name:'3D axes',make:tAxes3},{id:'b-unit',cat:'m',name:'Unit circle',make:tUnit},
 {id:'b-line',cat:'m',name:'Number line',make:tNumLine},{id:'b-grid',cat:'m',name:'Graph grid',make:tGrid},
 {id:'b-k2',cat:'k',name:'K-map · 2 variables',make:()=>tKmap(2)},{id:'b-k3',cat:'k',name:'K-map · 3 variables',make:()=>tKmap(3)},{id:'b-k4',cat:'k',name:'K-map · 4 variables',make:()=>tKmap(4)},
 {id:'b-t2',cat:'k',name:'Truth table · 2 inputs',make:()=>tTruth(2)},{id:'b-t3',cat:'k',name:'Truth table · 3 inputs',make:()=>tTruth(3)},{id:'b-t4',cat:'k',name:'Truth table · 4 inputs',make:()=>tTruth(4)},
 ...['AND','OR','NOT','NAND','NOR','XOR','XNOR'].map(g=>({id:'b-g-'+g,cat:'g',name:g+' gate',make:()=>tGate(g)})),
 ...['D','JK','T','SR'].map(f=>({id:'b-ff-'+f,cat:'g',name:f+' flip-flop',make:()=>tFF(f)})),
 {id:'b-timing',cat:'g',name:'Timing diagram',make:tTiming},
 ...IOT.map(t=>t.cat==='sym'?t:{...t,keep:1})];
const TPC=new Map();
function tplData(t){let r=TPC.get(t.id);if(!r){const s=t.make();const m=/width="([\d.]+)" height="([\d.]+)"/.exec(s);r={src:svgUrl(s),w:+m[1],h:+m[2]};TPC.set(t.id,r);}return r;}
/* put a template on the page, in the middle of what you see */
function placeTpl(src,w,h,keep){if(!S.doc||S.read)return;const vr=vRect(),m=toStage(vr.left+vw()/2,vr.top+vh()/2);const k=Math.min(1,vw()*.8/CAM.z/w,vh()*.8/CAM.z/h);w=Math.round(w*k);h=Math.round(h*k);
 let x=Math.max(0,Math.round(m.x-w/2)),y=Math.max(0,Math.round(m.y-h/2));for(let i=0;i<20&&S.doc.images.some(o=>Math.abs(o.x-x)<10&&Math.abs(o.y-y)<10);i++){x+=28;y+=28;}
 const before=histSnap();const o={id:uid(),x,y,w,h,src,tpl:1};if(keep)o.keep=1;S.doc.images.push(o);commitHist(before);mountImg(o);markDoc(S.doc);sizeStage();
 if(S.tool==='type')selectImg(o.id);}
const TCATS=[['m','Maths & graphs'],['k','K-maps & tables'],['g','Logic gates'],['esp','ESP & boards'],['sen','Sensors'],['act','Actuators'],['dsp','Displays'],['pwr','Power & wireless'],['sym','Circuit symbols'],['mine','My templates']];
async function openTemplates(anchor){if(!S.doc){toast('Open a page first');return;}closePops();const lib=await loadDoc(TPL_ID);lib.tl=lib.tl||[];
 const pop=document.createElement('div');pop.className='pop rpop tplpop';document.body.appendChild(pop);
 let cat=S.ui.tplCat||'m',q='',sel=null,lpT=0,lp=null,eat=false;
 const hid=()=>new Set(lib.tl),mine=()=>lib.images.filter(o=>o.tpl&&!o.gone),
  gone=()=>[...TPLS.filter(t=>hid().has(t.id)).map(t=>({id:t.id,name:t.name,b:1})),...lib.images.filter(o=>o.tpl&&o.gone).map(o=>({id:o.id,name:o.name||'My template'}))];
 const card=(id,name,src)=>`<button class="tplcard${sel&&sel.has(id)?' sel':''}" data-tp="${esc(id)}" title="${esc(name)}"><span class="tplimg"><img alt="" src="${src}" loading="lazy"></span><span class="tpln">${esc(name)}</span>${sel?`<i class="tplck">${sel.has(id)?'✓':''}</i>`:''}</button>`;
 const list=()=>{const h=hid();if(q){const k=q.toLowerCase();return [...TPLS.filter(t=>!h.has(t.id)&&t.name.toLowerCase().includes(k)).map(t=>({id:t.id,name:t.name,src:tplData(t).src})),...mine().filter(o=>(o.name||'My template').toLowerCase().includes(k)).map(o=>({id:o.id,name:o.name||'My template',src:o.src}))];}
  if(cat==='mine')return mine().map(o=>({id:o.id,name:o.name||'My template',src:o.src}));return TPLS.filter(t=>t.cat===cat&&!h.has(t.id)).map(t=>({id:t.id,name:t.name,src:tplData(t).src}));};
 const body=()=>{if(cat==='gone'&&!q){const g=gone();return g.length?g.map(x=>`<div class="tplrow"><span>${esc(x.name)}</span><button class="mini" data-tr="${esc(x.id)}">Restore</button>${x.b?'':`<button class="mini dng" data-td="${esc(x.id)}">Delete forever</button>`}</div>`).join(''):'<div class="tplhint">Nothing removed.</div>';}
  const L=list();if(!L.length)return cat==='mine'&&!q?'<div class="tplhint">Draw something, select it with the Lasso, then press <b>Template</b> to keep it here.</div>':'<div class="tplhint">No templates here.</div>';
  return `<div class="tplgrid${/^(esp|sen|act|dsp|pwr)$/.test(cat)&&!q?' big':''}">${L.map(t=>card(t.id,t.name,t.src)).join('')}</div>`;};
 const head=()=>sel?`<div class="tplsel"><b>${sel.size} selected</b><button class="mini" data-sx="all">Select all</button><button class="mini" data-sx="cancel">Cancel</button><button class="mini dng" data-sx="rm"${sel.size?'':' disabled'}>Remove</button></div>`
  :`<input class="tplq" type="search" placeholder="Search templates" value="${esc(q)}"><div class="tplcats">${[...TCATS,...(gone().length?[['gone','Removed · '+gone().length]]:[])].map(([k,l])=>`<button class="tplcat${cat===k&&!q?' on':''}" data-tc="${k}">${esc(l)}</button>`).join('')}</div>`+(cat!=='gone'?'<div class="tplhint sm">Press and hold a template to select and remove.</div>':'');
 const draw=(keepQ)=>{if(keepQ){$('.tplbody',pop).innerHTML=body();$$('.tplcat',pop).forEach(b=>b.classList.toggle('on',!q&&b.dataset.tc===cat));return;}
  pop.innerHTML=`<div class="tplhead">${head()}</div><div class="tplbody">${body()}</div>`;const qi=$('.tplq',pop);if(qi)qi.addEventListener('input',()=>{q=qi.value.trim();draw(true);});};
 draw();const r=anchor.getBoundingClientRect();place(pop,r.left,r.bottom+6);
 const removeSel=async()=>{const n=sel.size;if(!n)return;if(!await confirmBox(n>1?`Remove ${n} templates?`:'Remove this template?','They move to Removed, where you can restore them.','Remove'))return;
  for(const id of sel){if(TPLS.some(t=>t.id===id)){if(!lib.tl.includes(id))lib.tl.push(id);}else{const o=lib.images.find(i=>i.id===id);if(o)o.gone=1;}}markDoc(lib);sel=null;draw();toast(n>1?n+' templates removed':'Template removed');};
 /* press and hold a card to start choosing what to remove */
 pop.addEventListener('pointerdown',e=>{eat=false;const cd=e.target.closest('.tplcard');if(!cd||cat==='gone')return;clearTimeout(lpT);lp={x:e.clientX,y:e.clientY};
  lpT=setTimeout(()=>{lp=null;eat=true;if(!sel)sel=new Set();sel.add(cd.dataset.tp);try{navigator.vibrate&&navigator.vibrate(10);}catch{}draw();},480);});
 pop.addEventListener('pointermove',e=>{if(lp&&Math.hypot(e.clientX-lp.x,e.clientY-lp.y)>10){clearTimeout(lpT);lp=null;}});
 const endLp=()=>{clearTimeout(lpT);lp=null;};pop.addEventListener('pointerup',endLp);pop.addEventListener('pointercancel',endLp);pop.addEventListener('contextmenu',e=>e.preventDefault());
 pop.addEventListener('click',async e=>{if(eat){eat=false;e.stopPropagation();return;}
  const tc=e.target.closest('[data-tc]');if(tc){cat=tc.dataset.tc;q='';if(cat!=='gone'){S.ui.tplCat=cat;saveUI();}draw();return;}
  const sx=e.target.closest('[data-sx]');if(sx){const k=sx.dataset.sx;if(k==='cancel')sel=null;else if(k==='all')list().forEach(t=>sel.add(t.id));else if(k==='rm'){await removeSel();return;}draw();return;}
  const rs=e.target.closest('[data-tr]');if(rs){const id=rs.dataset.tr;lib.tl=lib.tl.filter(x=>x!==id);const o=lib.images.find(i=>i.id===id);if(o)delete o.gone;markDoc(lib);if(!gone().length)cat=S.ui.tplCat||'m';draw();return;}
  const dl=e.target.closest('[data-td]');if(dl){const o=lib.images.find(i=>i.id===dl.dataset.td);if(!await confirmBox('Delete forever?',`"${o?o.name||'My template':'This template'}" will be gone for good.`,'Delete'))return;lib.images=lib.images.filter(i=>i.id!==dl.dataset.td);markDoc(lib);if(!gone().length)cat=S.ui.tplCat||'m';draw();return;}
  const cd=e.target.closest('[data-tp]');if(!cd)return;const id=cd.dataset.tp;
  if(sel){if(sel.has(id))sel.delete(id);else sel.add(id);draw();return;}
  const b=TPLS.find(t=>t.id===id);if(b){const d=tplData(b);placeTpl(d.src,d.w,d.h,b.keep);}else{const o=lib.images.find(i=>i.id===id);if(o)placeTpl(o.src,o.w,o.h);}closePops();});}
/* save the lasso selection as one of your templates */
function strokeSvg(st,auto,solid){const c=st.c==='auto'?auto:safeColor(st.c),p=st.p;let s=`<g fill="none" stroke="${c}" stroke-linecap="round" stroke-linejoin="round"${st.t==='hl'&&!solid?' opacity=".38"':''}>`;
 inkRuns(st,p,(a,b,w,sh)=>{let d;if(sh){d='';for(let i=a;i<=b;i++)d+=(i>a?'L':'M')+f1(p[i*3])+','+f1(p[i*3+1]);if(b<=a)d+='l.01,0';}else d=crD(p,a,b);s+=`<path d="${d}" stroke-width="${f1(w)}"/>`;});return s+'</g>';}
async function saveSelTpl(){const s=S.sel,d=S.doc;if(!s||!d)return;const st=d.strokes.filter(x=>s.strokes.has(x.id)),im=d.images.filter(x=>s.images.has(x.id)),bl=d.blocks.filter(x=>s.blocks.has(x.id));
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const add=(a,b,c,e)=>{x0=Math.min(x0,a);y0=Math.min(y0,b);x1=Math.max(x1,c);y1=Math.max(y1,e);};
 for(const x of st){const b=bbox(x);add(b[0],b[1],b[2],b[3]);}for(const o of im)add(o.x,o.y,o.x+o.w,o.y+o.h);for(const b of bl)add(b.x,b.y,b.x+b.w,b.y+blkH(b.id));
 if(x0>x1)return;x0-=6;y0-=6;x1+=6;y1+=6;const W=Math.ceil(x1-x0),H=Math.ceil(y1-y0),auto='#f2f2f2';let body='';
 for(const o of im)body+=`<image href="${o.src}" x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" preserveAspectRatio="none"${o.r?` transform="rotate(${o.r} ${o.x+o.w/2} ${o.y+o.h/2})"`:''}/>`;
 const hls=st.filter(x=>x.t==='hl');if(hls.length)body+=`<g opacity=".38">${hls.map(x=>strokeSvg(x,auto,true)).join('')}</g>`;for(const x of st)if(x.t!=='hl')body+=strokeSvg(x,auto);
 for(const b of bl){const el=blkEl(b.id),ed=el&&$('.ed',el);if(!ed)continue;const fs=S.set.size,lh=Math.round(fs*1.5);const lines=ed.innerText.replace(/​/g,'').split('\n');
  lines.forEach((ln,i)=>{if(!ln.trim())return;const rtl=/[֐-ࣿ]/.test(ln);body+=`<text x="${rtl?b.x+b.w:b.x}" y="${b.y+fs+i*lh}" font-size="${fs}" fill="${auto}"${rtl?' direction="rtl"':''}>${esc(ln)}</text>`;});}
 const name=await ask('Name this template','My template','Save');if(name==null)return;
 const lib=await loadDoc(TPL_ID);lib.images.push({id:uid(),x:0,y:0,w:W,h:H,src:svgUrl(sv(W,H,`<g transform="translate(${-x0} ${-y0})">${body}</g>`)),tpl:1,name:(name.trim()||'My template').slice(0,80)});markDoc(lib);
 toast('Saved to Templates — find it under Draw › Templates');}

/*@EXPORT*/
/* ================= undo / redo ================= */
const H=id=>{if(!S.hist.has(id))S.hist.set(id,{u:[],r:[]});return S.hist.get(id);};
function histSnap(){const d=S.doc;if(!d)return null;return {blocks:d.blocks.map(b=>({...b})),strokes:d.strokes.slice(),images:d.images.map(o=>({...o})),pdfs:(d.pdfs||[]).map(o=>({...o}))};}
function commitHist(snap){if(!snap||!S.doc)return;const h=H(S.doc.id);h.u.push(snap);if(h.u.length>80)h.u.shift();h.r=[];}
function sameList(a,b){if(a.length!==b.length)return false;for(let i=0;i<a.length;i++){const x=a[i],y=b[i];for(const k in x)if(x[k]!==y[k])return false;for(const k in y)if(!(k in x))return false;}return true;}
function restore(sn){const d=S.doc,oldS=d.strokes;const same=sameList(d.pdfs||[],sn.pdfs||[])&&sameList(d.blocks,sn.blocks)&&sameList(d.images,sn.images);
 d.pdfs=(sn.pdfs||[]).map(o=>({...o}));d.blocks=sn.blocks.map(b=>({...b}));d.strokes=sn.strokes.slice();d.images=sn.images.map(o=>({...o}));clearSel();
 if(!same)renderContent();else{const A=new Set(oldS),B=new Set(d.strokes),U=[1e9,1e9,-1e9,-1e9];const grow=st=>{const b=bbox(st);U[0]=Math.min(U[0],b[0]);U[1]=Math.min(U[1],b[1]);U[2]=Math.max(U[2],b[2]);U[3]=Math.max(U[3],b[3]);};
  for(const st of oldS)if(!B.has(st))grow(st);for(const st of d.strokes)if(!A.has(st))grow(st);if(U[0]<=U[2])inkDirtyRect(U[0],U[1],U[2],U[3]);sizeStage();}
 markDoc(d);}
function undo(){if(edActive()){document.execCommand('undo');return;}if(!S.doc)return;const h=H(S.doc.id);if(!h.u.length){toast('Nothing to undo');return;}h.r.push(histSnap());restore(h.u.pop());}
function redo(){if(edActive()){document.execCommand('redo');return;}if(!S.doc)return;const h=H(S.doc.id);if(!h.r.length){toast('Nothing to redo');return;}h.u.push(histSnap());restore(h.r.pop());}

/* ================= ink ================= */
const toStage=(cx,cy)=>{const r=vRect();return {x:(cx-r.left-camTX())/CAM.z,y:(cy-r.top-camTY())/CAM.z};};
const toolCfg=t=>t.startsWith('pen')?S.set.pens[+t.slice(3)]:t.startsWith('hl')?S.set.hls[+t.slice(2)]:null;
const f1=v=>Math.round(v*10)/10;
const pw=(w,pr)=>w*clamp(.35+1.3*pr,.35,1.65);
function crD(p,a,b){const n=p.length/3;if(a==null)a=0;if(b==null)b=n-1;const X=i=>p[clamp(i,0,n-1)*3],Y=i=>p[clamp(i,0,n-1)*3+1];let s=`M${f1(X(a))},${f1(Y(a))}`;if(b<=a)return s+'l.01,0';
 for(let i=a+1;i<=b;i++)s+=`C${f1(X(i-1)+(X(i)-X(i-2))/6)},${f1(Y(i-1)+(Y(i)-Y(i-2))/6)} ${f1(X(i)-(X(i+1)-X(i-1))/6)},${f1(Y(i)-(Y(i+1)-Y(i-1))/6)} ${f1(X(i))},${f1(Y(i))}`;return s;}
const smoothD=p=>crD(p);
function sharpD(p){let s='';for(let i=0;i<p.length;i+=3)s+=(i?'L':'M')+f1(p[i])+','+f1(p[i+1]);return p.length===3?s+'l.01,0':s;}
const NS='http://www.w3.org/2000/svg';
function strokeEl(st){const c=colOf(st.c);
 if(st.t==='hl'||st.s||st.np){const el=document.createElementNS(NS,'path');el.dataset.id=st.id;el.setAttribute('d',st.s?sharpD(st.p):smoothD(st.p));el.setAttribute('fill','none');el.setAttribute('style','stroke:'+c);el.setAttribute('stroke-width',st.w);el.setAttribute('stroke-linecap','round');el.setAttribute('stroke-linejoin','round');if(st.t==='hl')el.setAttribute('opacity','.38');return el;}
 const g=document.createElementNS(NS,'g');g.dataset.id=st.id;g.setAttribute('style','stroke:'+c+';fill:none');g.setAttribute('stroke-linecap','round');g.setAttribute('stroke-linejoin','round');
 const p=st.p,n=p.length/3;const add=(d,w)=>{const e=document.createElementNS(NS,'path');e.setAttribute('d',d);e.setAttribute('stroke-width',f1(w));g.appendChild(e);};
 if(n<2){add(`M${f1(p[0])},${f1(p[1])}l.01,0`,pw(st.w,p[2]));return g;}
 const step=Math.max(.22,st.w*.12);let start=0,lvl=null;
 for(let i=1;i<n;i++){const raw=pw(st.w,(p[i*3-1]+p[i*3+2])/2),w=Math.max(.35,Math.round(raw/step)*step);if(lvl===null){lvl=w;start=i-1;}else if(Math.abs(raw-lvl)>step*.85&&w!==lvl){add(crD(p,start,i-1),lvl);start=i-1;lvl=w;}}
 add(crD(p,start,n-1),lvl);return g;}
/* ---- one geometry for the stroke being written and the saved stroke ---- */
function inkRuns(st,p,cb){const n=p.length/3;if(!n)return;if(st.s){cb(0,n-1,st.w,true);return;}if(st.t==='hl'||st.np||n<2){cb(0,n-1,n<2&&st.t!=='hl'&&!st.np?pw(st.w,p[2]):st.w,false);return;}
 const step=Math.max(.22,st.w*.12);let start=0,lvl=null;
 for(let i=1;i<n;i++){const raw=pw(st.w,(p[i*3-1]+p[i*3+2])/2),w=Math.max(.35,Math.round(raw/step)*step);if(lvl===null){lvl=w;start=i-1;}else if(Math.abs(raw-lvl)>step*.85&&w!==lvl){cb(start,i-1,lvl,false);start=i-1;lvl=w;}}
 cb(start,n-1,lvl,false);}
function inkPath(P,p,a,b,sharp){const n=p.length/3,x=i=>p[clamp(i,0,n-1)*3],y=i=>p[clamp(i,0,n-1)*3+1];P.moveTo(x(a),y(a));
 if(b<=a){P.lineTo(x(a)+.01,y(a));return;}
 if(sharp){for(let i=a+1;i<=b;i++)P.lineTo(x(i),y(i));return;}
 for(let i=a+1;i<=b;i++)P.bezierCurveTo(x(i-1)+(x(i)-x(i-2))/6,y(i-1)+(y(i)-y(i-2))/6,x(i)-(x(i+1)-x(i-1))/6,y(i)-(y(i+1)-y(i-1))/6,x(i),y(i));}
const GEO=new WeakMap();
function inkGeo(st){let g=GEO.get(st);if(g)return g;g=[];const p=st.p;inkRuns(st,p,(a,b,w,sh)=>{const P=new Path2D();inkPath(P,p,a,b,sh);g.push(P,w);});GEO.set(st,g);return g;}
function drawStroke(ctx,st,solid){const g=inkGeo(st);if(!g.length)return;ctx.globalAlpha=st.t==='hl'&&!solid?.38:1;ctx.strokeStyle=st.c==='auto'?TL.auto:safeColor(st.c);for(let i=0;i<g.length;i+=2){ctx.lineWidth=g[i+1];ctx.stroke(g[i]);}}

/* ---- saved ink lives in canvas tiles inside the page: drawn once, then they simply move with the page.
   Tiles are 1024 device pixels; changes repaint only the changed rectangle; a new zoom is prepared
   off-screen and swapped in when ready, so nothing ever blocks a gesture. ---- */
const inkLayer=document.createElement('div');inkLayer.id='inkLayer';stage.insertBefore(inkLayer,ink);
const TS=1024,TL={cur:null,next:null,hide:new Set(),raf:0,mq:0,reset:false,doc:null,auto:'#f2f2f2',pool:[]};
const tlAutoNow=()=>getComputedStyle(view).getPropertyValue('--autoink').trim()||'#f2f2f2';
const lumHex=h=>{const m=/^#?([0-9a-f]{6})$/i.exec(String(h).trim());if(!m)return 1;const n=parseInt(m[1],16);return (.299*(n>>16&255)+.587*(n>>8&255)+.114*(n&255))/255;};
function inkPaperChanged(){const c=tlAutoNow();view.classList.toggle('lightpaper',lumHex(c)<.5);if(!S.doc)return;if(c!==TL.auto){TL.auto=c;inkReset();}}
function tlGen(hidden){const d=devicePixelRatio||1,k=CAM.z*d;const el=document.createElement('div');el.className='inkgen';el.style.transform=`scale(${1/k})`;if(hidden)el.style.visibility='hidden';inkLayer.appendChild(el);return {rz:CAM.z,dpr:d,k,T:TS/k,tiles:new Map(),el};}
function tlFree(t){if(!t.cv)return;const cv=t.cv;cv.remove();t.cv=t.ctx=null;if(TL.pool.length<4)TL.pool.push(cv);else cv.width=cv.height=0;}
function tlDrop(g){if(!g)return;for(const t of g.tiles.values())tlFree(t);g.el.remove();}
function tlClearAll(){tlDrop(TL.cur);tlDrop(TL.next);TL.cur=TL.next=null;}
function tlRange(g,m){const z=CAM.z,T=g.T,W=vw(),H=vh();return [Math.floor((-CAM.x-m*W)/z/T),Math.floor((-CAM.y-m*H)/z/T),Math.floor((-CAM.x+(1+m)*W)/z/T),Math.floor((-CAM.y+(1+m)*H)/z/T)];}
function tlClip(ctx){if(!pdfMode())return;const R=pdfRects();if(!R.length)return;ctx.beginPath();for(const q of R)ctx.rect(q.x,q.y,q.w,q.h);ctx.clip();}
function tlList(x0,y0,x1,y1,pool){const out=[];for(const st of pool||S.doc.strokes){if(TL.hide.size&&TL.hide.has(st.id))continue;const b=bbox(st);if(b[2]<x0||b[0]>x1||b[3]<y0||b[1]>y1)continue;out.push(st);}return out;}
let HLC=null;
function tlPaint(ctx,list){ctx.lineCap='round';ctx.lineJoin='round';const hl=list.filter(st=>st.t==='hl');
 if(hl.length){/* all highlighter strokes go on one sheet, which is laid down once at 38% */
  const W=ctx.canvas.width,H=ctx.canvas.height;if(!HLC)HLC=document.createElement('canvas');if(HLC.width!==W||HLC.height!==H){HLC.width=W;HLC.height=H;}const h=HLC.getContext('2d');
  h.setTransform(1,0,0,1,0,0);h.clearRect(0,0,W,H);h.setTransform(ctx.getTransform());h.lineCap='round';h.lineJoin='round';for(const st of hl)drawStroke(h,st,true);
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=.38;ctx.drawImage(HLC,0,0);ctx.restore();}
 for(const st of list)if(st.t!=='hl')drawStroke(ctx,st);ctx.globalAlpha=1;}
function tlDraw(t,pool,attach){const g=t.g,T=g.T,k=g.k,ox=t.i*TS,oy=t.j*TS;
 if(t.st===2&&t.cv){/* repaint only the changed rectangle, snapped to whole pixels */
  const r=t.d;t.st=1;t.d=null;const dx0=Math.max(0,Math.floor(r[0]*k-ox)-1),dy0=Math.max(0,Math.floor(r[1]*k-oy)-1),dx1=Math.min(TS,Math.ceil(r[2]*k-ox)+1),dy1=Math.min(TS,Math.ceil(r[3]*k-oy)+1);
  if(dx1<=dx0||dy1<=dy0)return;const list=tlList((dx0+ox)/k,(dy0+oy)/k,(dx1+ox)/k,(dy1+oy)/k,pool);const ctx=t.ctx;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.beginPath();ctx.rect(dx0,dy0,dx1-dx0,dy1-dy0);ctx.clip();ctx.clearRect(dx0,dy0,dx1-dx0,dy1-dy0);ctx.setTransform(k,0,0,k,-ox,-oy);tlClip(ctx);tlPaint(ctx,list);ctx.restore();return;}
 const x0=t.i*T,y0=t.j*T;const list=tlList(x0,y0,x0+T,y0+T,pool);t.st=1;t.d=null;
 if(!list.length){tlFree(t);return;}
 if(!t.cv){const cv=TL.pool.pop()||document.createElement('canvas');if(cv.width!==TS){cv.width=cv.height=TS;}cv.style.cssText=`left:${ox}px;top:${oy}px`;const cx=cv.getContext('2d');if(!cx){cv.width=cv.height=0;return;}t.cv=cv;t.ctx=cx;g.el.appendChild(cv);}
 const ctx=t.ctx;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,TS,TS);ctx.setTransform(k,0,0,k,-ox,-oy);ctx.save();tlClip(ctx);tlPaint(ctx,list);ctx.restore();}
function tlNeeded(g,m){const [i0,j0,i1,j1]=tlRange(g,m),ci=(i0+i1)/2,cj=(j0+j1)/2,out=[];
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const key=i+','+j;let t=g.tiles.get(key);if(!t){t={i,j,g,cv:null,ctx:null,st:0,d:null};g.tiles.set(key,t);}if(t.st!==1)out.push(t);}
 if(out.length>1)out.sort((a,b)=>Math.abs(a.i-ci)+Math.abs(a.j-cj)-Math.abs(b.i-ci)-Math.abs(b.j-cj));return out;}
function tlPool(list){if(list.length<3)return null;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const t of list){const T=t.g.T;x0=Math.min(x0,t.i*T);y0=Math.min(y0,t.j*T);x1=Math.max(x1,(t.i+1)*T);y1=Math.max(y1,(t.j+1)*T);}
 const out=[];for(const st of S.doc.strokes){const b=bbox(st);if(b[2]<x0||b[0]>x1||b[3]<y0||b[1]>y1)continue;out.push(st);}return out;}
function tlEvict(g,m){const [i0,j0,i1,j1]=tlRange(g,m);for(const [k,t] of g.tiles)if(t.i<i0||t.i>i1||t.j<j0||t.j>j1){tlFree(t);g.tiles.delete(k);}}
function tlRun(list,attach,t0,budget){const pool=tlPool(list);for(const t of list){if(performance.now()-t0>budget)return false;tlDraw(t,pool,attach);}return true;}
/* the frame loop: what you can see first, then a prepared zoom level, then the margins — within a time budget */
function tlPump(){TL.raf=0;if(!S.doc||!TL.cur)return;const t0=performance.now(),budget=cur?2:LIVECAM?4:8;
 /* zoomed far out mid-gesture: don't flood memory with tiles at the old resolution — the settled zoom brings them */
 const [i0,j0,i1,j1]=tlRange(TL.cur,0),many=(i1-i0+1)*(j1-j0+1)>40;
 let need=tlNeeded(TL.cur,LIVECAM?.15:0);if((TL.next&&!LIVECAM)||many)need=need.filter(t=>t.st===2);if(!tlRun(need,true,t0,budget))return tlSoon();
 if(LIVECAM){let n=0;for(const t of TL.cur.tiles.values())if(t.cv)n++;if(n>30)tlEvict(TL.cur,.5);return;}
 const n=TL.next;if(n){if(!tlRun(tlNeeded(n,0),false,t0,budget))return tlSoon();
  n.el.style.visibility='';tlDrop(TL.cur);TL.cur=n;TL.next=null;}
 if(!tlRun(tlNeeded(TL.cur,.7),true,t0,budget))return tlSoon();tlEvict(TL.cur,1.4);}
function tlSoon(){if(!TL.raf&&S.doc)TL.raf=requestAnimationFrame(tlPump);}
/* bring the visible ink up to date now (page opened, content changed, zoom settled) */
function inkShowNow(){TL.mq=0;if(!S.doc){tlClearAll();return;}
 if(TL.doc!==S.doc.id){tlClearAll();TL.doc=S.doc.id;TL.auto=tlAutoNow();}
 if(!TL.cur)TL.cur=tlGen();
 if(TL.reset){TL.reset=false;tlDrop(TL.next);TL.next=null;const g=TL.cur,[i0,j0,i1,j1]=tlRange(g,0);for(const [k,t] of g.tiles){if(t.i<i0||t.i>i1||t.j<j0||t.j>j1){tlFree(t);g.tiles.delete(k);}else{t.st=0;t.d=null;}}}
 const d=devicePixelRatio||1,g=TL.cur;
 if(!g.tiles.size&&!LIVECAM&&(Math.abs(CAM.z-g.rz)>1e-4||d!==g.dpr)){tlDrop(g);TL.cur=tlGen();}
 else if(!LIVECAM&&(Math.abs(CAM.z-g.rz)>1e-4||d!==g.dpr)){if(!TL.next||Math.abs(TL.next.rz-CAM.z)>1e-4||TL.next.dpr!==d){tlDrop(TL.next);TL.next=tlGen(true);}}
 else if(TL.next){tlDrop(TL.next);TL.next=null;}
 let need=tlNeeded(TL.cur,0);if(TL.next)need=need.filter(t=>t.st===2);tlRun(need,true,performance.now(),24);tlSoon();}
function inkShowSoon(){if(!TL.mq){TL.mq=1;queueMicrotask(inkShowNow);}}
function inkReset(){TL.reset=true;TL.hide=new Set();inkShowSoon();}
function inkDirtyRect(x0,y0,x1,y1){for(const g of [TL.cur,TL.next]){if(!g)continue;const T=g.T;for(const t of g.tiles.values()){const tx=t.i*T,ty=t.j*T;if(tx>x1||tx+T<x0||ty>y1||ty+T<y0)continue;
 if(t.st===1){if(t.cv){t.st=2;t.d=[x0,y0,x1,y1];}else t.st=0;}else if(t.st===2){const r=t.d;t.d=[Math.min(r[0],x0),Math.min(r[1],y0),Math.max(r[2],x1),Math.max(r[3],y1)];}}}inkShowSoon();}
/* a finished stroke is painted straight into the tiles it touches */
function inkAdd(st){if(!S.doc||!TL.cur)return;const b=bbox(st);if(st.t==='hl'||TL.hide.size){inkDirtyRect(b[0],b[1],b[2],b[3]);return;}let more=false;
 for(const g of [TL.cur,TL.next]){if(!g)continue;const T=g.T;for(let j=Math.floor(b[1]/T);j<=Math.floor(b[3]/T);j++)for(let i=Math.floor(b[0]/T);i<=Math.floor(b[2]/T);i++){const t=g.tiles.get(i+','+j);if(!t)continue;
  if(t.cv&&t.st){const ctx=t.ctx;ctx.save();tlClip(ctx);ctx.lineCap='round';ctx.lineJoin='round';drawStroke(ctx,st);ctx.restore();ctx.globalAlpha=1;}else if(!t.cv){t.st=0;more=true;}}}
 if(more)inkShowSoon();}
function renderInk(){ink.innerHTML='<g id="gLive"></g>';inkReset();}
const BB=new WeakMap();
function bbox(st){let b=BB.get(st);if(b)return b;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const p=st.p;for(let i=0;i<p.length;i+=3){if(p[i]<x0)x0=p[i];if(p[i]>x1)x1=p[i];if(p[i+1]<y0)y0=p[i+1];if(p[i+1]>y1)y1=p[i+1];}const h=st.w;b=[x0-h,y0-h,x1+h,y1+h];BB.set(st,b);return b;}
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay;const l=dx*dx+dy*dy;let t=l?((px-ax)*dx+(py-ay)*dy)/l:0;t=clamp(t,0,1);return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));}
function hits(st,x,y,r){const p=st.p;if(p.length===3)return Math.hypot(x-p[0],y-p[1])<=r;for(let i=3;i<p.length;i+=3)if(segDist(x,y,p[i-3],p[i-2],p[i],p[i+1])<=r)return true;return false;}
function densify(p,step){const o=[p[0],p[1],p[2]];for(let i=3;i<p.length;i+=3){const ax=p[i-3],ay=p[i-2],bx=p[i],by=p[i+1];const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/step));for(let k=1;k<=n;k++)o.push(ax+(bx-ax)*k/n,ay+(by-ay)*k/n,p[i+2]);}return o;}
function splitStroke(st,x,y,r){const p=st.s?densify(st.p,3):st.p;let any=false;const parts=[];let run=[];
 for(let i=0;i<p.length;i+=3){if(Math.hypot(p[i]-x,p[i+1]-y)<r){any=true;if(run.length>=6)parts.push(run);run=[];}else run.push(p[i],p[i+1],p[i+2]);}
 if(!any)return null;if(run.length>=6)parts.push(run);return parts.map(q=>({...st,id:uid(),p:q}));}
let cur=null,rafP=0,lastInk=0;
function beginInk(e,tool){pdfInterrupt(true);if(!pdfMode()&&tool!=='eraser'&&tool!=='lasso'){const q=toStage(e.clientX,e.clientY);if(q.x<0||q.y<0||q.x>S.W||q.y>S.H)return;}if(pdfMode()&&tool!=='eraser'&&tool!=='lasso'&&tool!=='marq'){const q=toStage(e.clientX,e.clientY);if(!pdfHit(q.x,q.y))return;}autoHideNav();const p=toStage(e.clientX,e.clientY);cur={tool,pid:e.pointerId,ptype:e.pointerType,before:histSnap()};
 if(tool==='marq'){cur.k='marq';cur.a=p;cur.b=p;cur.sx=e.clientX;cur.sy=e.clientY;cur.el=liveEl();cur.el.setAttribute('class','lassoPath');return;}
 if((tool==='eraser'||tool==='lasso'||tool==='shape')&&e.pointerType!=='touch'){const c=cur;c.sx=e.clientX;c.sy=e.clientY;c.wT=setTimeout(()=>{if(cur!==c||c.changed||c.k==='move'||S.read)return;cancelInk();openWheel(c.sx,c.sy,c.pid);},560);}
 if(tool==='eraser'){cur.k='erase';cur.changed=false;eraseAt(p);}
 else if(tool==='lasso'){if(S.sel&&inBox(p,S.sel.box)){cur.k='move';cur.start=p;cur.tx=0;cur.ty=0;selMoveStart();}else{clearSel();cur.k='lasso';cur.pts=[p.x,p.y];cur.el=liveEl();cur.el.setAttribute('class','lassoPath');}}
 else if(tool==='shape'){const pc=S.set.pens[S.ui.lastPen||0];cur.k='shape';cur.a=p;cur.b=p;cur.cfg={c:pc.c,w:Math.max(1.6,pc.w)};cur.el=liveEl();}
 else{const cfg=toolCfg(tool);const st={id:uid(),t:tool.startsWith('hl')?'hl':'pen',c:cfg.c,w:cfg.w,p:[]};if(e.pointerType!=='pen')st.np=1;
  cur.k='draw';cur.st=st;liveSetup(st.c);cur.edge=R.on?rulerEdge(e.clientX,e.clientY):null;cur.sx=e.clientX;cur.sy=e.clientY;cur.hx=e.clientX;cur.hy=e.clientY;addPt(e);armHold();}
 drawLive();}
const live=$('#live');let LC=null,LIVE={};
function liveSetup(c){const dpr=devicePixelRatio||1;const W=Math.round(vw()*dpr),Hh=Math.round(vh()*dpr);if(live.width!==W||live.height!==Hh){live.width=W;live.height=Hh;}
 if(!LC)LC=live.getContext('2d');const was=LIVE.bb;LIVE={dpr,col:c==='auto'?TL.auto:safeColor(c),bb:was||null};liveClear();}
function liveClear(){if(!LC)return;LC.setTransform(1,0,0,1,0,0);const b=LIVE.bb;if(b)LC.clearRect(b[0],b[1],b[2]-b[0],b[3]-b[1]);LIVE.bb=null;}
function liveDraw(){const st=cur.st,d=LIVE.dpr,z=CAM.z;liveClear();const p=st.s?st.p:polish(st.p);if(p.length<3)return;
 const tx=camTX(),ty=camTY();let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i<p.length;i+=3){const x=p[i],y=p[i+1];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}const pad=st.w*1.7*z+3;
 LIVE.bb=[Math.max(0,Math.floor((x0*z+tx-pad)*d)),Math.max(0,Math.floor((y0*z+ty-pad)*d)),Math.min(live.width,Math.ceil((x1*z+tx+pad)*d)),Math.min(live.height,Math.ceil((y1*z+ty+pad)*d))];
 live.style.opacity=st.t==='hl'?'.38':'';LC.setTransform(d*z,0,0,d*z,d*tx,d*ty);LC.save();if(pdfMode())tlClip(LC);LC.globalAlpha=1;LC.strokeStyle=LIVE.col;LC.lineCap='round';LC.lineJoin='round';
 inkRuns(st,p,(a,b,w,sh)=>{LC.beginPath();inkPath(LC,p,a,b,sh);LC.lineWidth=w;LC.stroke();});LC.restore();LC.globalAlpha=1;}
function liveEl(){const el=document.createElementNS(NS,'path');($('#gLive')||ink).appendChild(el);return el;}
function addPt(e){const st=cur.st;
 if(cur.edge){const a=rulerSnap(cur.edge,cur.sx,cur.sy),b=rulerSnap(cur.edge,e.clientX,e.clientY);const A=toStage(a.x,a.y),B=toStage(b.x,b.y);st.p=[A.x,A.y,.5,B.x,B.y,.5];st.s=1;return;}
 const p=toStage(e.clientX,e.clientY);
 if(cur.straight){st.p.length=3;st.p.push(p.x,p.y,st.p[2]);return;}
 let pr=e.pointerType==='pen'?(e.pressure>0?e.pressure:.5):.5;const n=st.p.length;
  if(n){const lx=st.p[n-3],ly=st.p[n-2],lp=st.p[n-1];const d=Math.hypot(p.x-lx,p.y-ly);if(d<.45/S.zoom)return;const k=clamp(d*S.zoom/5,.35,1);p.x=lx+(p.x-lx)*k;p.y=ly+(p.y-ly)*k;pr=lp+(pr-lp)*.35;}
 else if(e.pointerType==='pen')pr=Math.max(.2,pr);
 st.p.push(p.x,p.y,pr);}
function OneEuro(minCut,beta){let xp=null,dxp=0,tp=0;const al=(c,dt)=>1/(1+1/(2*Math.PI*c*dt));
 return (x,t)=>{if(xp===null){xp=x;tp=t;return x;}const dt=Math.max(.001,(t-tp)/1000);tp=t;const ad=al(1,dt);dxp=ad*((x-xp)/dt)+(1-ad)*dxp;const a=al(minCut+beta*Math.abs(dxp),dt);xp=a*x+(1-a)*xp;return xp;};}
function polish(p){const n=p.length/3;if(n<5)return p;let q=p.slice();for(let k=0;k<1;k++){const o=q.slice();for(let i=1;i<n-1;i++)for(let j=0;j<3;j++)o[i*3+j]=(q[(i-1)*3+j]+2*q[i*3+j]+q[(i+1)*3+j])/4;q=o;}return q;}
/* scribble back and forth over ink to erase it (like crossing out on paper) */
function scribbleOut(st,before){const p=st.p,n=p.length/3;if(n<14||!S.doc)return false;
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i<p.length;i+=3){x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i]);y0=Math.min(y0,p[i+1]);y1=Math.max(y1,p[i+1]);}
 const w=x1-x0,h=y1-y0,span=Math.max(w,h);if(span<12)return false;const L=strokeLen(p);if(L<span*3)return false;
 const rev=ax=>{const sp=ax?h:w;let r=0,dir=0,run=0,last=p[ax];for(let i=1;i<n;i++){const v=p[i*3+ax],d=v-last;if(Math.abs(d)<.6)continue;last=v;const s=d>0?1:-1;if(s===dir)run+=Math.abs(d);else{if(dir&&run>Math.max(5,sp*.45))r++;dir=s;run=Math.abs(d);}}return r;};
 if(!(rev(0)>=3||(rev(1)>=6&&L>span*5)))return false;
 const pad=4,hit=[];
 for(const o of S.doc.strokes){const b=bbox(o);if(b[2]<x0-pad||b[0]>x1+pad||b[3]<y0-pad||b[1]>y1+pad)continue;
  const q=o.p,m=q.length/3,step=Math.max(1,Math.floor(m/24));let tot=0,ins=0,near=0;
  for(let i=0;i<m;i+=step){tot++;const x=q[i*3],y=q[i*3+1];if(x>=x0-pad&&x<=x1+pad&&y>=y0-pad&&y<=y1+pad){ins++;if(!near&&hits(st,x,y,st.w*1.5+o.w+4))near=1;}}
  if(ins/tot>=.6&&near)hit.push(o);}
 if(!hit.length)return false;
 const gone=new Set(hit),U=[1e9,1e9,-1e9,-1e9];for(const o of hit){const b=bbox(o);U[0]=Math.min(U[0],b[0]);U[1]=Math.min(U[1],b[1]);U[2]=Math.max(U[2],b[2]);U[3]=Math.max(U[3],b[3]);}
 S.doc.strokes=S.doc.strokes.filter(o=>!gone.has(o));commitHist(before);inkDirtyRect(U[0]-2,U[1]-2,U[2]+2,U[3]+2);markDoc(S.doc);
 if(!S.ui.scribbleTip){S.ui.scribbleTip=1;saveUI();toast('Scribbled out — Ctrl+Z brings it back');}return true;}
/* ---- tool wheel: hold the pen still on the page and pick another pen, highlighter or eraser ---- */
let WH=null;
function openWheel(x,y,pid){closeWheel();if(S.read)return;const shp=S.tool==='shape',items=shp?[...S.set.pens.map((p,i)=>({t:'sc'+i,c:colOf(p.c),k:'pen',on:(S.ui.lastPen||0)===i})),{t:'pen'+(S.ui.lastPen||0),k:'pencil'},{t:'eraser',k:'eraser'},{t:'lasso',k:'lasso'}]
  :[...S.set.pens.map((p,i)=>({t:'pen'+i,c:colOf(p.c),k:'pen'})),...S.set.hls.map((p,i)=>({t:'hl'+i,c:colOf(p.c),k:'hl'})),{t:'eraser',k:'eraser'},{t:'lasso',k:'lasso'}];
 const el=document.createElement('div');el.id='wheel';const n=items.length,R=Math.max(78,Math.round(n*54/(2*Math.PI)));el.style.setProperty('--wr',(R+30)+'px');
 el.innerHTML=items.map((it,i)=>{const a=-Math.PI/2+i*2*Math.PI/n;return `<button class="wi ${(it.on!=null?it.on:S.tool===it.t)?'on':''}" data-wt="${it.t}" style="left:${(R*Math.cos(a)).toFixed(1)}px;top:${(R*Math.sin(a)).toFixed(1)}px">${it.k==='pen'?`<span class="wdot" style="background:${it.c}"></span>`:it.k==='hl'?`<span class="wdot wh" style="background:${it.c}"></span>`:ic(it.k)}</button>`;}).join('')+`<button class="wc" data-wt="">${shp?ic(S.set.shape):ic('x')}</button>`;if(shp)el.classList.add('shp');
 el.style.left=clamp(x,R+34,innerWidth-R-34)+'px';el.style.top=clamp(y,R+34,innerHeight-R-34)+'px';document.body.appendChild(el);try{navigator.vibrate&&navigator.vibrate(8);}catch{}
 WH={el,pid,cx:parseFloat(el.style.left),cy:parseFloat(el.style.top),items,n,hot:null,moved:false};
 const pick=t=>{if(/^sc\d$/.test(t)){S.ui.lastPen=+t.slice(2);saveUI();renderDraw();toast('Shape colour changed');}else if(t)setTool(t);closeWheel();};
 /* slide to an item and lift, or lift and tap one */
 WH.mv=e=>{if(!WH||e.pointerId!==WH.pid)return;const dx=e.clientX-WH.cx,dy=e.clientY-WH.cy;const d=Math.hypot(dx,dy);let hot=null;if(d>40){WH.moved=true;let a=Math.atan2(dy,dx)+Math.PI/2;if(a<0)a+=2*Math.PI;hot=WH.items[Math.round(a/(2*Math.PI/WH.n))%WH.n].t;}
  if(hot!==WH.hot){WH.hot=hot;for(const b of WH.el.querySelectorAll('.wi'))b.classList.toggle('hot',b.dataset.wt===hot);}};
 WH.up=e=>{if(!WH||e.pointerId!==WH.pid)return;if(WH.hot)pick(WH.hot);else WH.pid=null;};
 WH.down=e=>{if(!WH)return;const b=e.target.closest&&e.target.closest('#wheel [data-wt]');if(b){e.preventDefault();e.stopPropagation();pick(b.dataset.wt);return;}e.preventDefault();e.stopPropagation();closeWheel();};
 addEventListener('pointermove',WH.mv,true);addEventListener('pointerup',WH.up,true);addEventListener('pointerdown',WH.down,true);}
function closeWheel(){if(!WH)return;removeEventListener('pointermove',WH.mv,true);removeEventListener('pointerup',WH.up,true);removeEventListener('pointerdown',WH.down,true);WH.el.remove();WH=null;}
function strokeLen(p){let l=0;for(let i=3;i<p.length;i+=3)l+=Math.hypot(p[i]-p[i-3],p[i+1]-p[i-2]);return l;}
function armHold(){clearTimeout(cur.holdT);const c=cur;c.holdT=setTimeout(()=>{if(cur!==c||c.k!=='draw'||c.edge||c.straight)return;const st=c.st;
 if(c.ptype!=='touch'&&!c.moved&&!S.read){const x=c.sx,y=c.sy;cancelInk();openWheel(x,y,c.pid);return;}if(strokeLen(st.p)<28)return;
 const n=st.p.length;c.straight=true;st.s=1;st.p=[st.p[0],st.p[1],.5,st.p[n-3],st.p[n-2],.5];drawLive();},520);}
function moveInk(e){if(!cur)return;
 if(cur.wT&&Math.hypot(e.clientX-cur.sx,e.clientY-cur.sy)>6){clearTimeout(cur.wT);cur.wT=0;}
 if(cur.k==='draw'){addPt(e);lastInk=performance.now();if(!cur.moved&&Math.hypot(e.clientX-cur.sx,e.clientY-cur.sy)>6)cur.moved=true;if(!cur.straight&&Math.hypot(e.clientX-cur.hx,e.clientY-cur.hy)>4){cur.hx=e.clientX;cur.hy=e.clientY;armHold();}}
 else if(cur.k==='erase'){const p=toStage(e.clientX,e.clientY),l=cur.le||p;const n=Math.min(40,Math.ceil(Math.hypot(p.x-l.x,p.y-l.y)/(4/S.zoom)));for(let i=1;i<=n;i++)eraseAt({x:l.x+(p.x-l.x)*i/n,y:l.y+(p.y-l.y)*i/n});if(!n)eraseAt(p);cur.le=p;}
 else if(cur.k==='lasso'){const p=toStage(e.clientX,e.clientY);cur.pts.push(p.x,p.y);}
 else if(cur.k==='shape'){cur.b=toStage(e.clientX,e.clientY);cur.shift=e.shiftKey;}
 else if(cur.k==='marq'){cur.b=toStage(e.clientX,e.clientY);cur.drag=cur.drag||Math.hypot(e.clientX-cur.sx,e.clientY-cur.sy)>5;}
 else if(cur.k==='move'){const p=toStage(e.clientX,e.clientY);cur.tx=p.x-cur.start.x;cur.ty=p.y-cur.start.y;liveMoveSel(cur.tx,cur.ty);}}
function drawLive(){rafP=0;if(!cur)return;
 if(cur.k==='draw')liveDraw();
 else if(cur.k==='marq'){if(cur.drag){const A=cur.a,B=cur.b;cur.el.setAttribute('d',`M${f1(A.x)},${f1(A.y)}H${f1(B.x)}V${f1(B.y)}H${f1(A.x)}Z`);}}
 else if(cur.k==='lasso'){let d='';for(let i=0;i<cur.pts.length;i+=2)d+=(i?'L':'M')+f1(cur.pts[i])+','+f1(cur.pts[i+1]);cur.el.setAttribute('d',d+'Z');}
 else if(cur.k==='shape'){const parts=shapePts(cur.a,cur.b,S.set.shape,cur.shift);cur.el.setAttribute('d',parts.map(q=>q.map((pt,i)=>(i?'L':'M')+f1(pt[0])+','+f1(pt[1])).join('')).join(''));cur.el.setAttribute('fill','none');cur.el.setAttribute('style','stroke:'+colOf(cur.cfg.c));cur.el.setAttribute('stroke-width',cur.cfg.w);cur.el.setAttribute('stroke-linecap','round');cur.el.setAttribute('stroke-linejoin','round');}}
function schedule(){if(!rafP)rafP=requestAnimationFrame(drawLive);}
function endInk(e){const c=cur;if(!c)return;clearTimeout(c.holdT);clearTimeout(c.wT);cur=null;lastInk=performance.now();if(rafP){cancelAnimationFrame(rafP);rafP=0;}
 try{wrap.releasePointerCapture(c.pid);}catch{}
 if(c.k==='draw'){const st=c.st;if(!c.edge&&!c.straight&&e&&e.type==='pointerup'){const p=toStage(e.clientX,e.clientY);const n=st.p.length;if(n&&Math.hypot(p.x-st.p[n-3],p.y-st.p[n-2])>.7)st.p.push(p.x,p.y,st.p[n-1]);}
  if(st.p.length===3)st.p.push(st.p[0]+.01,st.p[1],st.p[2]);if(!st.s)st.p=polish(st.p);st.p=st.p.map((v,i)=>i%3===2?Math.round(v*100)/100:f1(v));
  if(st.t==='pen'&&!st.s&&S.set.scribble!==false&&scribbleOut(st,c.before)){liveClear();return;}
  S.doc.strokes.push(st);commitHist(c.before);inkAdd(st);liveClear();markDoc(S.doc);sizeStage();}
 else if(c.k==='erase'){if(c.changed){commitHist(c.before);markDoc(S.doc);}}
 else if(c.k==='shape'){c.el.remove();if(Math.hypot(c.b.x-c.a.x,c.b.y-c.a.y)<3)return;const parts=shapePts(c.a,c.b,S.set.shape,c.shift);
  for(const q of parts){const st={id:uid(),t:'pen',c:c.cfg.c,w:c.cfg.w,s:1,p:q.flatMap(pt=>[f1(pt[0]),f1(pt[1]),.5])};S.doc.strokes.push(st);inkAdd(st);}commitHist(c.before);markDoc(S.doc);sizeStage();}
 else if(c.k==='lasso'){c.el.remove();finishLasso(c.pts);}
 else if(c.k==='marq'){c.el.remove();if(c.drag){const A=c.a,B=c.b;finishLasso([A.x,A.y,B.x,A.y,B.x,B.y,A.x,B.y,A.x,A.y]);if(S.sel)toast('Selected — press Delete to remove, or drag to move');}else if(S.selImg)selectImg(null);else if(S.sel)clearSel();else if(S.selBlk)pickBlock(null);else createBlock(c.a.x,c.a.y);}
 else if(c.k==='move'){if(Math.abs(c.tx)+Math.abs(c.ty)>.5){commitMoveSel(c.tx,c.ty);commitHist(c.before);markDoc(S.doc);sizeStage();}else{liveMoveSel(0,0);selMoveEnd();}}}
function cancelInk(){if(!cur)return;clearTimeout(cur.holdT);clearTimeout(cur.wT);if(cur.el)cur.el.remove();if(cur.k==='draw')liveClear();if(cur.k==='move'){liveMoveSel(0,0);selMoveEnd();}cur=null;}
function eraseAt(p){const d=S.doc;const pt=S.set.eraser==='point';const r=(pt?10:6)/S.zoom+(cur&&cur.ptype==='touch'?6/S.zoom:0);let ch=false;const out=[];const U=[1e9,1e9,-1e9,-1e9],grow=b=>{U[0]=Math.min(U[0],b[0]);U[1]=Math.min(U[1],b[1]);U[2]=Math.max(U[2],b[2]);U[3]=Math.max(U[3],b[3]);};
 for(const st of d.strokes){const bb=bbox(st);const pad=r+st.w/2;if(p.x<bb[0]-pad||p.x>bb[2]+pad||p.y<bb[1]-pad||p.y>bb[3]+pad){out.push(st);continue;}
  if(!pt){if(hits(st,p.x,p.y,pad)){ch=true;grow(bb);continue;}out.push(st);}else{const parts=splitStroke(st,p.x,p.y,pad);if(parts===null)out.push(st);else{ch=true;grow(bb);out.push(...parts);}}}
 if(ch){d.strokes=out;cur.changed=true;lastInk=performance.now();inkDirtyRect(U[0]-2,U[1]-2,U[2]+2,U[3]+2);}
 if(S.set.eraser==='all'){/* pictures, templates and text boxes too */
  const keep=[];let gi=false;for(const o of d.images){if(o.lock){keep.push(o);continue;}const q=rotV(p.x-(o.x+o.w/2),p.y-(o.y+o.h/2),-(o.r||0));if(Math.abs(q.x)<=o.w/2+r&&Math.abs(q.y)<=o.h/2+r){const el=$(`.img[data-id="${CSS.escape(o.id)}"]`,imgLayer);if(el)el.remove();if(S.selImg===o.id){S.selImg=null;hideImgBar();}gi=true;}else keep.push(o);}
  if(gi){d.images=keep;cur.changed=true;}
  const kb=[];let gb=false;for(const b of d.blocks){if(p.x>=b.x-r&&p.x<=b.x+b.w+r&&p.y>=b.y-r&&p.y<=b.y+blkH(b.id)+r){const el=blkEl(b.id);if(el)el.remove();gb=true;}else kb.push(b);}
  if(gb){d.blocks=kb;cur.changed=true;}}}
function shapePts(a,b,kind,shift){let x1=a.x,y1=a.y,x2=b.x,y2=b.y;
 if(kind==='line'||kind==='arrow'){if(shift){const ang=Math.atan2(y2-y1,x2-x1),L=Math.hypot(x2-x1,y2-y1),sn=Math.round(ang/(Math.PI/12))*(Math.PI/12);x2=x1+Math.cos(sn)*L;y2=y1+Math.sin(sn)*L;}
  const P=[[x1,y1],[x2,y2]];if(kind==='line')return [P];const ang=Math.atan2(y2-y1,x2-x1),h=clamp(Math.hypot(x2-x1,y2-y1)*.3,8,22);
  return [P,[[x2-h*Math.cos(ang-.45),y2-h*Math.sin(ang-.45)],[x2,y2],[x2-h*Math.cos(ang+.45),y2-h*Math.sin(ang+.45)]]];}
 if(shift){const s=Math.max(Math.abs(x2-x1),Math.abs(y2-y1));x2=x1+(x2>=x1?1:-1)*s;y2=y1+(y2>=y1?1:-1)*s;}
 if(kind==='rect')return [[[x1,y1],[x2,y1],[x2,y2],[x1,y2],[x1,y1]]];
 const cx=(x1+x2)/2,cy=(y1+y2)/2,rx=Math.abs(x2-x1)/2,ry=Math.abs(y2-y1)/2;const o=[];for(let i=0;i<=72;i++){const t=i/72*Math.PI*2;o.push([cx+rx*Math.cos(t),cy+ry*Math.sin(t)]);}return [o];}

/* ---- lasso selection ---- */
function pip(poly,x,y){let inside=false;for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2){const xi=poly[i],yi=poly[i+1],xj=poly[j],yj=poly[j+1];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi+1e-9)+xi))inside=!inside;}return inside;}
const inBox=(p,b)=>b&&p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h;
function finishLasso(poly){if(poly.length<8)return;const d=S.doc;const sel={strokes:new Set(),blocks:new Set(),images:new Set()};
 for(const st of d.strokes){const p=st.p;const n=p.length/3;const step=Math.max(1,Math.floor(n/40));let tot=0,ins=0;for(let i=0;i<n;i+=step){tot++;if(pip(poly,p[i*3],p[i*3+1]))ins++;}if(ins/tot>=.5)sel.strokes.add(st.id);}
 for(const b of d.blocks){const h=blkH(b.id);if(pip(poly,b.x+Math.min(b.w,200)/2,b.y+Math.min(h,60)/2))sel.blocks.add(b.id);}
 for(const o of d.images)if(!o.lock&&pip(poly,o.x+o.w/2,o.y+o.h/2))sel.images.add(o.id);
 if(sel.strokes.size+sel.blocks.size+sel.images.size===0)return;S.sel=sel;updateSelBox();}
function updateSelBox(){const s=S.sel,box=$('#selBox');if(!s){box.style.display='none';$('#selBar').style.display='none';return;}const d=S.doc;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 const add=(a,b,c,e)=>{x0=Math.min(x0,a);y0=Math.min(y0,b);x1=Math.max(x1,c);y1=Math.max(y1,e);};
 for(const st of d.strokes)if(s.strokes.has(st.id)){const b=bbox(st);add(b[0],b[1],b[2],b[3]);}
 for(const b of d.blocks)if(s.blocks.has(b.id))add(b.x,b.y,b.x+b.w,b.y+blkH(b.id));
 for(const o of d.images)if(s.images.has(o.id))add(o.x,o.y,o.x+o.w,o.y+o.h);
 if(x0>x1){clearSel();return;}s.box={x:x0-6,y:y0-6,w:x1-x0+12,h:y1-y0+12};Object.assign(box.style,{display:'block',left:s.box.x+'px',top:s.box.y+'px',width:s.box.w+'px',height:s.box.h+'px',transform:''});
 const bar=$('#selBar');bar.innerHTML=`<button class="tb" data-s="color">${ic('palette')}<span class="lb">Colour</span></button><button class="tb" data-s="dup">${ic('plus')}<span class="lb">Duplicate</span></button><button class="tb" data-s="tpl" title="Keep this as a template">${ic('tpl')}<span class="lb">Template</span></button><button class="tb" data-s="del">${ic('trash')}<span class="lb">Delete</span></button>`;bar.style.display='flex';S.selBarW=bar.offsetWidth;posSelBar();}
function posSelBar(){const s=S.sel;if(!s||!s.box)return;const bar=$('#selBar');if(bar.style.display==='none')return;
 const x=camTX()+s.box.x*CAM.z,y=camTY()+s.box.y*CAM.z;bar.style.left=clamp(x,6,vw()-(S.selBarW||200)-6)+'px';bar.style.top=(y-54>4?y-54:y+s.box.h*S.zoom+8)+'px';}
function clearSel(){S.sel=null;$('#selBox').style.display='none';$('#selBar').style.display='none';}
function selMoveStart(){const s=S.sel;if(!s||!s.strokes.size)return;TL.hide=new Set(s.strokes);const g=$('#gLive',ink);if(g)for(const st of S.doc.strokes)if(TL.hide.has(st.id)){const el=strokeEl(st);el.classList.add('mv');g.appendChild(el);}
 if(s.box)inkDirtyRect(s.box.x,s.box.y,s.box.x+s.box.w,s.box.y+s.box.h);}
function selMoveEnd(){if(!TL.hide.size)return;TL.hide=new Set();for(const el of $$('#gLive .mv',ink))el.remove();const b=S.sel&&S.sel.box;if(b)inkDirtyRect(b.x-2,b.y-2,b.x+b.w+2,b.y+b.h+2);}
function liveMoveSel(tx,ty){const s=S.sel;if(!s)return;const t=`translate(${tx},${ty})`;for(const el of $$('#gLive .mv',ink))el.setAttribute('transform',t);
 for(const b of S.doc.blocks)if(s.blocks.has(b.id)){const el=blkEl(b.id);if(el){el.style.left=(b.x+tx)+'px';el.style.top=(b.y+ty)+'px';}}
 for(const o of S.doc.images)if(s.images.has(o.id)){const el=$(`.img[data-id="${CSS.escape(o.id)}"]`,imgLayer);if(el){el.style.left=(o.x+tx)+'px';el.style.top=(o.y+ty)+'px';}}
 $('#selBox').style.transform=`translate(${tx}px,${ty}px)`;$('#selBar').style.visibility=tx||ty?'hidden':'visible';}
function commitMoveSel(tx,ty){const s=S.sel,d=S.doc;const ob=s.box&&{...s.box};d.strokes=d.strokes.map(st=>s.strokes.has(st.id)?{...st,p:st.p.map((v,i)=>i%3===0?f1(v+tx):i%3===1?f1(v+ty):v)}:st);
 d.blocks.forEach(b=>{if(s.blocks.has(b.id)){b.x=Math.round(b.x+tx);b.y=Math.round(b.y+ty);}});d.images.forEach(o=>{if(s.images.has(o.id)){o.x=Math.round(o.x+tx);o.y=Math.round(o.y+ty);}});
 if(ob)inkDirtyRect(ob.x-2,ob.y-2,ob.x+ob.w+2,ob.y+ob.h+2);d.blocks.forEach(b=>{const el=blkEl(b.id);if(el){el.style.left=b.x+'px';el.style.top=b.y+'px';}});$('#selBar').style.visibility='visible';updateSelBox();selMoveEnd();}
$('#selBar').addEventListener('pointerdown',e=>e.stopPropagation());
$('#selBar').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b||!S.sel)return;const a=b.dataset.s;
 if(a==='del')delSel();
 else if(a==='tpl')saveSelTpl();
 else if(a==='dup'){const before=histSnap();const s=S.sel,d=S.doc,ns={strokes:new Set(),blocks:new Set(),images:new Set()};
  d.strokes.filter(st=>s.strokes.has(st.id)).forEach(st=>{const c={...st,id:uid(),p:st.p.map((v,i)=>i%3===2?v:f1(v+24))};d.strokes.push(c);ns.strokes.add(c.id);});
  d.blocks.filter(x=>s.blocks.has(x.id)).forEach(x=>{const c={...x,id:uid(),x:x.x+24,y:x.y+24};d.blocks.push(c);mountBlock(c);ns.blocks.add(c.id);});
  d.images.filter(x=>s.images.has(x.id)).forEach(x=>{const c={...x,id:uid(),x:x.x+24,y:x.y+24};d.images.push(c);mountImg(c);ns.images.add(c.id);});
  for(const st of d.strokes)if(ns.strokes.has(st.id))inkAdd(st);commitHist(before);S.sel=ns;updateSelBox();markDoc(d);sizeStage();}
 else if(a==='color')openColor(b,{color:S.set.pens[S.ui.lastPen||0].c,title:'Colour of selected ink',onColor:c=>{const before=histSnap();const s=S.sel;if(!s)return;S.doc.strokes=S.doc.strokes.map(st=>s.strokes.has(st.id)?{...st,c}:st);commitHist(before);if(s.box)inkDirtyRect(s.box.x,s.box.y,s.box.x+s.box.w,s.box.y+s.box.h);markDoc(S.doc);}});});
function delSel(){const s=S.sel;if(!s)return;const before=histSnap();const d=S.doc;const ob=s.box&&{...s.box};d.strokes=d.strokes.filter(st=>!s.strokes.has(st.id));d.blocks=d.blocks.filter(b=>{if(s.blocks.has(b.id)){const el=blkEl(b.id);if(el)el.remove();return false;}return true;});
 d.images=d.images.filter(o=>{if(s.images.has(o.id)){const el=$(`.img[data-id="${CSS.escape(o.id)}"]`,imgLayer);if(el)el.remove();return false;}return true;});commitHist(before);clearSel();if(ob)inkDirtyRect(ob.x,ob.y,ob.x+ob.w,ob.y+ob.h);markDoc(d);}

/* ---- pointer routing on the page ---- */
let tapStart=null;
const isBg=t=>t===view||t===sizer||t===stage||t===textLayer||t===imgLayer||t===ink||(t.closest&&(t.closest('#a4')||t.closest('#ink')||t.closest('.pdfpg')||t.id==='pdfLayer'));
wrap.addEventListener('pointerdown',e=>{
 if(!S.doc||e.target===sbV)return;
 const t=e.target,touch=e.pointerType==='touch';
 if(t.closest('#paneBtn,#blkBar,#imgBar,.floatbar,#pdfPager'))return;
 if(!SIDE&&t.closest('#view'))autoHideNav();
 /* reading mode: every pointer just moves the page */
 if(S.read){if(t.closest('a.nlink,a[href]')||(e.pointerType==='mouse'&&e.button!==0))return;e.preventDefault();blurEditor();navDown(e);return;}const navOk=touch&&!t.closest('#selBar,#imgBar,#blkBar,#empty,#ruler,.grip,.wr,.img.picked,#paneBtn');
 if(cur){if(touch&&cur.ptype==='touch'&&navOk){NP.set(cur.pid,NP.get(cur.pid)||{x:e.clientX,y:e.clientY});navDown(e);}return;}
 if(touch&&navOk&&NP.size>=1){navDown(e);return;}if(S.selBlk&&!t.closest('.blk.picked .grip,#blkBar'))pickBlock(null);
 if(t.closest('#selBar,#empty'))return;
 if(t.closest('#pageHead')){if(navOk)navDown(e);return;}
 if(t.closest('#ruler')&&e.pointerType!=='pen')return;
 if(e.pointerType==='mouse'&&e.button!==0)return;
 if(t===view&&(e.offsetX>view.clientWidth||e.offsetY>view.clientHeight))return;
 const pen=e.pointerType==='pen',mouse=e.pointerType==='mouse';let tool=null;
 if(S.tool!=='type'){if(pen||mouse||S.set.touchDraw)tool=S.tool;else if(S.tool==='lasso'&&S.sel&&inBox(toStage(e.clientX,e.clientY),S.sel.box))tool='lasso';}
 else if(S.sel&&inBox(toStage(e.clientX,e.clientY),S.sel.box))tool='lasso';
 else if(pen&&S.set.pencilDraws&&!t.closest('.grip,.wr,.img,.pdfh'))tool=S.ui.lastInk||'pen0';
 else if(mouse&&isBg(t))tool='marq';
 if(tool){e.preventDefault();e.stopPropagation();blurEditor();if(S.selImg&&tool!=='lasso'&&!t.closest('.img.picked'))selectImg(null);try{wrap.setPointerCapture(e.pointerId);}catch{}beginInk(e,tool);if(touch&&navOk)navTrack(e);return;}
 tapStart={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),target:t};if(navOk)navDown(e);},true);
wrap.addEventListener('pointermove',e=>{if(!cur||e.pointerId!==cur.pid)return;e.preventDefault();const evs=e.getCoalescedEvents?e.getCoalescedEvents():[];(evs.length?evs:[e]).forEach(moveInk);schedule();},{passive:false});
wrap.addEventListener('pointerup',e=>{if(cur&&e.pointerId===cur.pid){endInk(e);return;}
 const ts=tapStart;tapStart=null;if(!ts||ts.id!==e.pointerId||!S.doc)return;
 if(Math.hypot(e.clientX-ts.x,e.clientY-ts.y)>8||performance.now()-ts.t>700)return;
 if(!isBg(ts.target))return;if(S.selImg){selectImg(null);return;}if(S.sel){clearSel();return;}
 if(S.tool==='type'){const p=toStage(e.clientX,e.clientY);createBlock(p.x,p.y);}});
wrap.addEventListener('pointercancel',e=>{if(cur&&e.pointerId===cur.pid)endInk(e);tapStart=null;});
const stylusGuard=e=>{for(const t of e.changedTouches){if(t.touchType==='stylus'){const g=e.target;if(!S.doc||!g.closest||!g.closest('#view')||g.closest('button,a,input,select,textarea,label,#pageHead,.rbtns,#selBar,.grip,.wr,.pdfh'))return;if(S.read||S.tool!=='type'||S.set.pencilDraws)e.preventDefault();return;}}};
wrap.addEventListener('touchstart',stylusGuard,{passive:false});wrap.addEventListener('touchmove',stylusGuard,{passive:false});
document.addEventListener('gesturestart',e=>e.preventDefault());

/* ================= ruler ================= */
const R={on:false,x:0,y:0,a:0,len:680,h:88};
function placeRuler(){rulerEl.style.width=R.len+'px';rulerEl.style.height=R.h+'px';rulerEl.style.transform=`translate(${R.x-R.len/2}px,${R.y-R.h/2}px) rotate(${R.a}deg)`;$('#rAng').textContent=(((Math.round(R.a)%180)+180)%180)+'°';}
function drawTicks(){const mm=3.7795*S.zoom,L=R.len,Hh=R.h;let s='';const n=Math.floor((L-24)/mm);const step=mm<2.4?5:1;
 for(let i=0;i<=n;i+=step){const x=(12+i*mm).toFixed(1);const t=i%10===0?16:i%5===0?11:6;s+=`<line x1="${x}" y1="0" x2="${x}" y2="${t}"/><line x1="${x}" y1="${Hh}" x2="${x}" y2="${Hh-t}"/>`;if(i%10===0&&(mm>=2.4||i%20===0))s+=`<text x="${x}" y="29" text-anchor="middle">${i/10}</text>`;}
 $('#rSvg').innerHTML=s;}
function toggleRuler(on){R.on=on==null?!R.on:on;if(R.on&&!R.x){const wr=wrap.getBoundingClientRect();R.len=Math.min(680,wr.width-40);R.x=wr.width/2;R.y=Math.max(120,wr.height*.42);}
 rulerEl.style.display=R.on&&S.doc?'block':'none';if(R.on){drawTicks();placeRuler();}renderDraw();}
function rulerGeom(){const wr=wrap.getBoundingClientRect();const a=R.a*Math.PI/180;return {cx:wr.left+R.x,cy:wr.top+R.y,ux:Math.cos(a),uy:Math.sin(a),nx:-Math.sin(a),ny:Math.cos(a)};}
function rulerEdge(px,py){const g=rulerGeom();const dx=px-g.cx,dy=py-g.cy;const along=dx*g.ux+dy*g.uy,across=dx*g.nx+dy*g.ny;if(Math.abs(along)>R.len/2+30)return null;if(Math.abs(across)>R.h/2+30)return null;return across<0?-1:1;}
function rulerSnap(side,px,py){const g=rulerGeom();const dx=px-g.cx,dy=py-g.cy;const along=dx*g.ux+dy*g.uy;const off=side*(R.h/2+(cur&&cur.st?cur.st.w*S.zoom/2:1));return {x:g.cx+g.ux*along+g.nx*off,y:g.cy+g.uy*along+g.ny*off};}
const rp=new Map();let rStart=null;
const rSnapStart=()=>{rStart={x:R.x,y:R.y,a:R.a,pts:new Map([...rp].map(([k,v])=>[k,{...v}]))};};
rulerEl.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;e.preventDefault();try{rulerEl.setPointerCapture(e.pointerId);}catch{}rp.set(e.pointerId,{x:e.clientX,y:e.clientY});rSnapStart();rulerEl.style.cursor='grabbing';});
rulerEl.addEventListener('pointermove',e=>{if(!rp.has(e.pointerId))return;rp.set(e.pointerId,{x:e.clientX,y:e.clientY});const ids=[...rp.keys()];
 if(ids.length===1){const s=rStart.pts.get(ids[0]);if(!s)return;R.x=rStart.x+(e.clientX-s.x);R.y=rStart.y+(e.clientY-s.y);}
 else{const [i1,i2]=ids;const a0=rStart.pts.get(i1),b0=rStart.pts.get(i2),a1=rp.get(i1),b1=rp.get(i2);if(!a0||!b0)return;
  let a=rStart.a+(Math.atan2(b1.y-a1.y,b1.x-a1.x)-Math.atan2(b0.y-a0.y,b0.x-a0.x))*180/Math.PI;const sn=Math.round(a/15)*15;if(Math.abs(a-sn)<1.6)a=sn;R.a=a;
  R.x=rStart.x+((a1.x+b1.x)-(a0.x+b0.x))/2;R.y=rStart.y+((a1.y+b1.y)-(a0.y+b0.y))/2;}placeRuler();});
const rEnd=e=>{if(!rp.delete(e.pointerId))return;rSnapStart();rulerEl.style.cursor='grab';};
rulerEl.addEventListener('pointerup',rEnd);rulerEl.addEventListener('pointercancel',rEnd);
rulerEl.addEventListener('wheel',e=>{e.preventDefault();R.a+=(e.deltaY>0?1:-1)*(e.shiftKey?15:1);placeRuler();},{passive:false});
rulerEl.addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(!b)return;const r=b.dataset.r;if(r==='x')toggleRuler(false);else if(r==='0')R.a=0;else R.a=Math.round((R.a+ +r)/15)*15;placeRuler();});

/* ================= ribbon ================= */
function ribbon(){$('#tools').innerHTML=`
<div class="tp on" data-tab="home"><button class="tb" data-a="undo" title="Undo (Ctrl+Z)">${ic('undo')}</button><button class="tb" data-a="redo" title="Redo (Ctrl+Y)">${ic('redo')}</button><span class="sep"></span>
 <select class="sel" id="fFam" title="Font">${FONTS.map(f=>`<option value="${esc(f[0])}">${esc(f[1])}</option>`).join('')}</select>
 <select class="sel" id="fSize" title="Font size">${SIZES.map(s=>`<option value="${s}">${s}</option>`).join('')}</select>
 <button class="tb" data-c="bold" title="Bold (Ctrl+B)"><b>B</b></button><button class="tb" data-c="italic" title="Italic (Ctrl+I)"><i style="font-family:serif">I</i></button><button class="tb" data-c="underline" title="Underline (Ctrl+U)"><u>U</u></button><button class="tb" data-c="strikeThrough" title="Strikethrough"><s>S</s></button>
 <button class="tb" data-a="fore" title="Font colour"><span class="glyph">A</span><i class="clrbar" id="foreBar"></i></button><button class="tb" data-a="hili" title="Highlight">${ic('marker')}<i class="clrbar" id="hiliBar"></i></button><span class="sep"></span>
 <button class="tb" data-c="insertUnorderedList" title="Bullets">${ic('ul')}</button><button class="tb" data-c="insertOrderedList" title="Numbering">${ic('ol')}</button><button class="tb" data-c="outdent" title="Decrease indent (Shift+Tab)">${ic('outdent')}</button><button class="tb" data-c="indent" title="Increase indent (Tab)">${ic('indent')}</button>
 <select class="sel" id="fBlock" title="Paragraph style"><option value="div">Normal</option><option value="h1">Heading 1</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option><option value="pre">Code</option><option value="blockquote">Quote</option></select>
 <button class="tb" data-a="todo" title="To-do checkbox">${ic('todo')}</button><span class="sep"></span>
 <button class="tb" data-a="dir-auto" title="Direction follows the first letter (default)"><span class="lb">Auto</span></button><button class="tb" data-a="dir-rtl" title="Right to left"><span class="lb">RTL</span></button><button class="tb" data-a="dir-ltr" title="Left to right"><span class="lb">LTR</span></button>
 <button class="tb" data-a="clear" title="Clear formatting">${ic('clear')}</button><span class="sep"></span>
 <button class="tb" data-a="plink" title="Copy a link to the line your cursor is in">${ic('para')}<span class="lb">Copy link</span></button></div>
<div class="tp" data-tab="insert"><button class="tb" data-a="img">${ic('image')}<span class="lb">Picture</span></button><button class="tb" data-a="pdfins">${ic('pdf')}<span class="lb">PDF printout</span></button><button class="tb" data-a="pastelink">${ic('link')}<span class="lb">Paste copied link</span></button><button class="tb" data-a="plink">${ic('para')}<span class="lb">Copy paragraph link</span></button><button class="tb" data-a="pagelink">${ic('page')}<span class="lb">Copy page link</span></button><button class="tb" data-a="date">${ic('clock')}<span class="lb">Date &amp; time</span></button></div>
<div class="tp" data-tab="draw" id="drawTools"></div>
<div class="tp" data-tab="view"><button class="tb" data-a="rules" id="vRules" title="Rule lines and grids">${ic('rules')}<span class="lb">Rule lines</span>${ic('chev','dd')}</button><button class="tb" data-a="pagecolor" title="Page colour"><span class="pcdot" id="pcDot"></span><span class="lb">Page colour</span>${ic('chev','dd')}</button>
 <button class="tb" data-a="a4" id="vA4" title="Show A4 page edges and print margins on the endless page">${ic('page')}<span class="lb">A4 guides</span></button>
 <select class="sel" id="vOrient" title="A4 orientation"><option value="p">Portrait</option><option value="l">Landscape</option></select>
<span class="sep"></span>
 <button class="tb" data-a="export" title="Print or save as PDF">${ic('print')}<span class="lb">Print / PDF</span></button><span class="sep"></span>
 <button class="tb" data-a="split" id="vSplit" title="Open a second page next to this one">${ic('split')}<span class="lb">Split view</span></button><span class="sep"></span><button class="tb" data-a="zout" title="Zoom out">${ic('zout')}</button><span class="lb" id="zLbl" style="font-size:12.5px;color:var(--mute);min-width:42px;text-align:center">100%</span><button class="tb" data-a="zin" title="Zoom in">${ic('zin')}</button><button class="tb" data-a="zfit" title="Fit page width">${ic('fit')}<span class="lb">Fit</span></button><span class="sep"></span>
 <span class="vsz" title="Text size for typing">${ic('type')}</span><select class="sel" id="vSize" title="Text size for typing">${SIZES.map(s=>`<option value="${s}">${s}</option>`).join('')}</select>
 <button class="tb" data-a="theme" id="vTheme"></button></div>`;
 renderDraw();updateViewTab();paintBars();const fs=$('#fSize');if(fs)fs.value=S.set.size;}
function tbtn(tool,icon,label){return `<button class="tb ${S.tool===tool?'on':''}" data-tool="${tool}" title="${label}">${ic(icon)}<span class="lb">${label}</span></button>`;}
function renderDraw(){const el=$('#drawTools');if(!el)return;const P=S.set.pens,Hl=S.set.hls;
 el.innerHTML=tbtn('type','type','Type')+tbtn('lasso','lasso','Lasso')+`<button class="tb ${S.tool==='eraser'?'on':''}" data-tool="eraser" title="Eraser — tap again to switch: strokes, point, everything">${ic('eraser')}<span class="lb">${erLbl()}</span></button><span class="sep"></span>`+
 P.map((p,i)=>`<button class="tb pen ${S.tool==='pen'+i?'on':''}" data-tool="pen${i}" title="Pen ${i+1} — tap again for colour and thickness"><span class="penwrap"><span class="tint penimg" style="--c:${colOf(p.c)}"><i></i></span></span></button>`).join('')+
 Hl.map((p,i)=>`<button class="tb pen ${S.tool==='hl'+i?'on':''}" data-tool="hl${i}" title="Highlighter ${i+1} — tap again for colour and thickness"><span class="penwrap"><span class="tint penimg mk" style="--c:${colOf(p.c)}"><i></i></span></span></button>`).join('')+
 `<span class="sep"></span><button class="tb ${S.tool==='shape'?'on':''}" data-tool="shape" title="Shapes — tap again to pick line, arrow, rectangle or ellipse">${ic(S.set.shape)}<span class="lb">Shape</span><span class="clrbar" style="background:${colOf((P[S.ui.lastPen||0]||P[0]).c)}"></span></button><button class="tb ${R.on?'on':''}" data-a="ruler" title="Ruler: drag to move, two fingers or mouse wheel to rotate">${ic('ruler')}<span class="lb">Ruler</span></button><button class="tb" data-a="tpl" title="Templates: graphs, K-maps, logic gates — and your own">${ic('tpl')}<span class="lb">Templates</span></button><span class="sep"></span>`+
 `<button class="tb ${S.set.pencilDraws?'on':''}" data-a="pencil" title="Stylus always draws, even in Type mode">${ic('pencil')}<span class="lb">Pen always draws</span></button><button class="tb ${S.set.touchDraw?'on':''}" data-a="finger" title="Draw with your finger (otherwise fingers scroll)">${ic('hand')}<span class="lb">Finger draws</span></button><span class="sep"></span>`+
 `<button class="tb" data-a="undo" title="Undo">${ic('undo')}</button><button class="tb" data-a="redo" title="Redo">${ic('redo')}</button>`;}
function updateViewTab(){const vt=$('#vTheme');if(vt)vt.innerHTML=`${ic('gear')}<span class="lb">Settings</span>`;const vs=$('#vSize');if(vs)vs.value=S.set.size;
 if(!S.doc)return;const p=S.doc.paper;const pd=$('#pcDot');if(pd)pd.style.background=p.bg||'var(--page)';if($('#vOrient'))$('#vOrient').value=p.orient;const a=$('#vA4');if(a)a.classList.toggle('on',!!p.a4);const z=$('#zLbl');if(z)z.textContent=Math.round(S.zoom*100)+'%';}
function paintBars(){const f=$('#foreBar'),h=$('#hiliBar');if(f)f.style.background=S.set.fore;if(h)h.style.background=S.set.hili;}
function syncDraw(){const el=$('#drawTools');if(!el||!el.firstChild){renderDraw();return;}$$('[data-tool]',el).forEach(b=>b.classList.toggle('on',b.dataset.tool===S.tool));
 const r=$('[data-a=ruler]',el);if(r)r.classList.toggle('on',R.on);const pc=$('[data-a=pencil]',el);if(pc)pc.classList.toggle('on',!!S.set.pencilDraws);const fg=$('[data-a=finger]',el);if(fg)fg.classList.toggle('on',!!S.set.touchDraw);
 const er=$('[data-tool=eraser] .lb',el);if(er)er.textContent=erLbl();}
const erLbl=()=>S.set.eraser==='point'?'Point eraser':S.set.eraser==='all'?'Erase all':'Eraser';
function setTool(t){if(!SIDE&&typeof sideDoc!=='undefined'&&sideDoc&&S.tool!==t)toSide({t:'tool',v:t});S.tool=t;if(/^(pen|hl)/.test(t))S.ui.lastInk=t;if(t.startsWith('pen'))S.ui.lastPen=+t.slice(3);saveUI();clearSel();if(t!=='type'){blurEditor();selectImg(null);}
 stage.classList.toggle('inkmode',t!=='type');view.classList.toggle('fingerdraw',t!=='type'&&S.set.touchDraw);syncDraw();}
function pickTool(t,btn){if(S.tool!==t){setTool(t);return;}
 if(t==='eraser'){S.set.eraser=S.set.eraser==='stroke'?'point':S.set.eraser==='point'?'all':'stroke';markSet();syncDraw();toast({point:'Point eraser: rubs out only what you touch',all:'Erase everything: ink, pictures, templates and text boxes',stroke:'Stroke eraser: removes whole strokes'}[S.set.eraser]);}
 else if(t==='shape'){const r=btn.getBoundingClientRect();menu(r.left,r.bottom+6,['line','arrow','rect','ellipse'].map(k=>({label:{line:'Line',arrow:'Arrow',rect:'Rectangle',ellipse:'Ellipse'}[k],icon:k,act:()=>{S.set.shape=k;markSet();renderDraw();}})).concat(['-',{label:'Tip: hold Shift for straight angles, squares and circles',act:()=>{}}]));}
 else if(/^(pen|hl)/.test(t)){const cfg=toolCfg(t),hl=t.startsWith('hl');openColor(btn,{color:cfg.c,width:cfg.w,sizes:hl?[10,16,24]:[1.5,2.5,3.5,5,7],hl,title:hl?'Highlighter':'Pen',onColor:c=>{cfg.c=c;markSet();const pi=$(`#drawTools [data-tool="${t}"] .penimg`);if(pi)pi.style.setProperty('--c',colOf(c));},onWidth:w=>{cfg.w=w;markSet();}});}}
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('.tab');if(!b)return;$$('.tab').forEach(x=>x.classList.toggle('on',x===b));$$('#tools .tp').forEach(p=>p.classList.toggle('on',p.dataset.tab===b.dataset.tab));S.ui.tab=b.dataset.tab;saveUI();$('#tools').scrollLeft=0;
 if(b.dataset.tab==='draw'&&S.tool==='type'&&!S.ui.drawHint){S.ui.drawHint=1;saveUI();toast('Pick a pen. On iPad your Apple Pencil draws and your finger scrolls.');}});
$('#tools').addEventListener('mousedown',e=>{if(e.target.closest('.tb'))e.preventDefault();});
let activeSide=false;
function setActiveSide(v){if(activeSide===v)return;activeSide=v;$('#app').classList.toggle('side-active',v);}
const toSide=m=>{try{sideFrame.contentWindow.postMessage(m,location.origin);}catch{}};
function sideRect(b){const r=b.getBoundingClientRect(),f=sideFrame.getBoundingClientRect();return {left:r.left-f.left,top:r.top-f.top,right:r.right-f.left,bottom:r.bottom-f.top,width:r.width,height:r.height,x:r.left-f.left,y:r.top-f.top};}
const routeSide=()=>!SIDE&&sideDoc&&activeSide;
wrap.addEventListener('pointerdown',()=>{if(!SIDE)setActiveSide(false);},true);$('#secCard').addEventListener('pointerdown',()=>{if(!SIDE)setActiveSide(false);},true);
$('#tools').addEventListener('click',e=>{const b=e.target.closest('.tb');if(!b)return;
 if(routeSide()&&!b.dataset.tool&&!['split','theme','img'].includes(b.dataset.a)){toSide({t:'ribbon',c:b.dataset.c,a:b.dataset.a,rect:sideRect(b)});return;}if(b.dataset.c){cmd(b.dataset.c);return;}if(b.dataset.tool){pickTool(b.dataset.tool,b);return;}if(b.dataset.a)action(b.dataset.a,b);});
$('#tools').addEventListener('change',e=>{const t=e.target;if(routeSide()){toSide({t:'change',id:t.id,value:t.value});return;}
 if(t.id==='fFam')styleSel('font-family',t.value);
 else if(t.id==='fSize')styleSel('font-size',t.value+'px');
 else if(t.id==='fBlock'){const ed=needEd();if(ed){document.execCommand('formatBlock',false,'<'+t.value+'>');fixBlocks(ed);syncBlock(ed.closest('.blk'));}}
 else if(t.id==='vSize'){S.set.size=+t.value;markSet();if(S.doc){applyPaper();sizeStage();}}
 else if(S.doc&&(t.id==='vRule'||t.id==='vRuleC'||t.id==='vOrient')){const p=S.doc.paper;if(t.id==='vRule')p.rule=t.value;if(t.id==='vRuleC')p.color=t.value;if(t.id==='vOrient')p.orient=t.value;markDoc(S.doc);applyPaper();sizeStage();}});
function action(a,btn){switch(a){
 case 'undo':undo();break;case 'redo':redo();break;
 case 'fore':openColor(btn,{color:S.set.fore,noAuto:true,title:'Font colour',keepSel:true,onColor:c=>{S.set.fore=c;markSet();paintBars();cmd('foreColor',c);}});break;
 case 'hili':openColor(btn,{color:S.set.hili,noAuto:true,title:'Highlight colour',keepSel:true,extra:[{label:'No highlight',act:()=>cmd('hiliteColor','transparent')}],onColor:c=>{S.set.hili=c;markSet();paintBars();cmd('hiliteColor',hexA(c,.45));}});break;
 case 'todo':toggleTodo();break;
 case 'dir-auto':setDir('auto');break;case 'dir-rtl':setDir('rtl');break;case 'dir-ltr':setDir('ltr');break;
 case 'clear':{const ed=needEd();if(ed){document.execCommand('removeFormat');document.execCommand('formatBlock',false,'<div>');fixBlocks(ed);syncBlock(ed.closest('.blk'));}break;}
 case 'plink':if(!S.doc)return;copyParaLink();break;
 case 'pagelink':if(S.it)copyLink(S.it.id,'',S.it.title||'Untitled page');break;
 case 'pastelink':{if(!S.doc)return;if(!S.clip){toast('Copy a link first (Home › Copy link)');return;}const ed=edActive()||restoreSel();const h=chipHTML(S.clip.p,S.clip.b,S.clip.label)+'&nbsp;';
  if(ed){insertHTML(h);fixBlocks(ed);syncBlock(ed.closest('.blk'));}else if(S.it.type==='section')addPinned(S.clip.p,S.clip.b);else{const c=viewSpot();if(createBlock(c.x,c.y)){insertHTML(h);syncFocused();}}break;}
 case 'date':{if(!S.doc)return;const txt=fmtDate(now());const ed=edActive()||restoreSel();if(ed){insertHTML(esc(txt));syncBlock(ed.closest('.blk'));}else{const c=viewSpot();if(createBlock(c.x,c.y)){insertHTML(esc(txt));syncFocused();}}break;}
 case 'img':if(S.doc)$('#fileImg').click();else toast('Open a page first');break;
 case 'tpl':openTemplates(btn);break;case 'export':openExport(btn);break;
 case 'ruler':if(!S.doc){toast('Open a page first');return;}toggleRuler();break;
 case 'pencil':S.set.pencilDraws=!S.set.pencilDraws;markSet();syncDraw();toast(S.set.pencilDraws?'Your stylus draws even in Type mode':'Your stylus now works like a finger in Type mode');break;
 case 'finger':S.set.touchDraw=!S.set.touchDraw;markSet();setTool(S.tool);toast(S.set.touchDraw?'Fingers draw now — use two fingers to scroll and zoom':'Fingers scroll again');break;
 case 'a4':if(S.doc){S.doc.paper.a4=!S.doc.paper.a4;markDoc(S.doc);sizeStage();updateViewTab();}break;
 case 'paperDefault':if(S.doc){S.set.paper={...S.doc.paper};markSet();toast('New pages will use this paper');}break;
 case 'zin':setZoom(S.zoom*1.2);break;case 'zout':setZoom(S.zoom/1.2);break;
 case 'split':if(SIDE){toast('Use the main window to split');return;}splitToggle();break;
 case 'pdfins':if(!S.doc){toast('Open a page first');return;}pickPdf(f=>{if(routeSide())toSide({t:'pdf',file:f});else insertPdf(f);});break;
 case 'zfit':if(S.doc){const z=pdfMode()?pdfFit():clamp((vw()-24)/(S.doc.paper.a4?pageW():Math.min(S.W,1000)),.25,4);const c=clampCam(12,CAM.y*z/CAM.z,z);camSpring(c.x,c.y,z);}break;
 case 'theme':openSettings();break;
 case 'rules':openRules(btn);break;case 'pagecolor':openPageColor(btn);break;
 case 'install':installApp();break;
 case 'export':exportBackup();break;case 'import':$('#fileImport').click();break;}}
const hexA=(h,a)=>{const n=parseInt(h.slice(1),16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`;};
const THEMES={night:'Night black',dark:'Graphite',light:'Light'};
const ACCENTS={slate:['#aab3c0','#d4dae3','#111','#55606f'],violet:['#9d6ef0','#b896ff','#fff','#7a4fd6'],blue:['#4f8ff7','#8bb8ff','#fff','#2f6fd8'],teal:['#2fb8b8','#7cdede','#062a2a','#1d8f8f'],green:['#43b874','#86d9a8','#fff','#2e9659'],amber:['#e0a43a','#f2c977','#111','#b57d17'],rose:['#e5677f','#f59bab','#fff','#c94963']};
function applyTheme(){const r=document.documentElement;const t=THEMES[S.set.theme]?S.set.theme:'night';r.dataset.appTheme=t;const A=ACCENTS[S.set.accent]||ACCENTS.slate;const light=t==='light';
 r.style.setProperty('--acc',light?A[3]:A[0]);r.style.setProperty('--acc2',light?A[3]:A[1]);r.style.setProperty('--acc-ink',light?'#fff':A[2]);
 const m=$('meta[name="theme-color"]');if(m)m.content=getComputedStyle(r).getPropertyValue('--rib').trim()||'#0b0b0c';if(S.doc)inkPaperChanged();}
const PALM_OPTS=[['ra','Right hand · hooked above'],['rs','Right hand · beside'],['rb','Right hand · below'],['la','Left hand · hooked above'],['ls','Left hand · beside'],['lb','Left hand · below']];
/* a small picture: the line you write on, the pen tip, and the area that is ignored while you write */
function palmPic(k){const r=k[0]==='r',p=k[1],tx=50,ty=32,hx=r?tx+22:tx-22,hy=p==='a'?ty-16:p==='s'?ty+2:ty+16,
 zone=r?`M${tx-5} ${p==='a'?2:p==='s'?6:ty-10}H98V${p==='a'?ty+12:62}H${tx-5}Z`:`M${tx+5} ${p==='a'?2:p==='s'?6:ty-10}H2V${p==='a'?ty+12:62}H${tx+5}Z`;
 return `<svg viewBox="0 0 100 64" width="100" height="64"><rect x="1" y="1" width="98" height="62" rx="6" fill="none" stroke="currentColor" stroke-opacity=".25"/><path d="${zone}" fill="var(--acc)" fill-opacity=".18"/>
 <path d="M8 ${ty+6}H92" stroke="currentColor" stroke-opacity=".3" stroke-dasharray="3 3"/><path d="M12 ${ty+4}q6-8 12 0t12 0t10-2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-opacity=".7"/>
 <line x1="${tx}" y1="${ty+5}" x2="${hx+(r?14:-14)}" y2="${hy-(p==='a'?-10:16)}" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><ellipse cx="${hx}" cy="${hy}" rx="15" ry="11" fill="currentColor" fill-opacity=".55"/><circle cx="${tx}" cy="${ty+5}" r="2.4" fill="var(--acc)"/></svg>`;}
function openSettings(){const sw=Object.keys(ACCENTS).map(k=>`<button class="sw ${S.set.accent===k?'on':''}" data-acc="${k}" title="${k}" style="background:${ACCENTS[k][0]}"></button>`).join('');
 dialog(`<h3>Settings</h3><div class="setlbl">Theme</div><div class="themes">${Object.keys(THEMES).map(k=>`<button class="themecard ${S.set.theme===k?'on':''}" data-th="${k}"><span class="tc tc-${k}"><i></i><i></i><i></i></span>${THEMES[k]}</button>`).join('')}</div>
 <div class="setlbl">Accent colour</div><div class="accs">${sw}</div>
 <div class="setlbl">Text</div><label class="setrow">Default text size<select class="sel" id="setSize">${SIZES.map(s=>`<option value="${s}" ${s===S.set.size?'selected':''}>${s}</option>`).join('')}</select></label>
 <div class="setlbl">Pen and touch</div><label class="setrow">Stylus always draws, even in Type mode<input type="checkbox" id="setPen" ${S.set.pencilDraws?'checked':''}></label><label class="setrow">Draw with your finger<input type="checkbox" id="setFinger" ${S.set.touchDraw?'checked':''}></label><label class="setrow">Scribble over ink to erase it<input type="checkbox" id="setScribble" ${S.set.scribble!==false?'checked':''}></label>
 <label class="setrow">Ignore my hand while I write<input type="checkbox" id="setPalm" ${S.set.palm!==false?'checked':''}></label>
 <div class="palmq">How do you hold the pen?</div><div class="palmgrid">${PALM_OPTS.map(([k,l])=>`<button class="palmopt ${(S.set.palmHand||'rb')===k?'on':''}" data-palm="${k}" title="${l}">${palmPic(k)}<span>${l}</span></button>`).join('')}</div>
 <div class="setlbl">Sync between your devices</div>${SIDE?'':`<label class="setrow">Server address<input type="text" id="syncUrl" placeholder="my-pc.tailnet.ts.net" value="${esc((S.set.sync||{}).url||'')}" autocapitalize="off" spellcheck="false"></label><label class="setrow">Pairing code<input type="text" id="syncCode" placeholder="123456-654321" value="${esc((S.set.sync||{}).code||'')}" autocapitalize="off" spellcheck="false"></label><div class="setrow"><span id="syncLine">${esc(syncLabel())}</span><button class="mini" data-set="sync">${(S.set.sync||{}).on?'Disconnect':'Connect'}</button></div>`}
 <div class="setlbl">Your notes</div><div class="setrow"><span>${standalone()?'Installed app · saved on this device':'Saved on this device'}</span><span><button class="mini" data-set="export">Export backup</button> <button class="mini" data-set="import">Import</button></span></div>${!standalone()&&(installEvt||isIPad())?'<div class="setrow"><span>Install Shadow Note as an app</span><button class="mini" data-set="install">Install</button></div>':''}
 <div class="btns"><button class="btn pri" data-v="no">Done</button></div>`,d=>{
  d.addEventListener('click',e=>{const th=e.target.closest('[data-th]');if(th){S.set.theme=th.dataset.th;markSet();applyTheme();$$('.themecard',d).forEach(x=>x.classList.toggle('on',x===th));}
   const pm=e.target.closest('[data-palm]');if(pm){S.set.palmHand=pm.dataset.palm;markSet();$$('.palmopt',d).forEach(x=>x.classList.toggle('on',x===pm));return;}
   const ac=e.target.closest('[data-acc]');if(ac){S.set.accent=ac.dataset.acc;markSet();applyTheme();$$('[data-acc]',d).forEach(x=>x.classList.toggle('on',x===ac));}
   const st=e.target.closest('[data-set]');if(st){const k=st.dataset.set;if(k==='sync'){const on=!(S.set.sync&&S.set.sync.on);S.set.sync={url:$('#syncUrl',d).value.trim(),code:$('#syncCode',d).value.trim(),on};if(on&&(!S.set.sync.url||!S.set.sync.code)){S.set.sync.on=false;toast('Enter the server address and pairing code');return;}markSet();st.textContent=on?'Disconnect':'Connect';if(on){SYNC.retry=0;syncConnect();}else syncDisconnect();return;}if(k==='export')exportBackup();else if(k==='install')installApp();else $('#fileImport').click();}});
  d.addEventListener('change',e=>{const t=e.target;if(t.id==='setSize'){S.set.size=+t.value;markSet();if(S.doc){applyPaper();sizeStage();}updateViewTab();}
   if(t.id==='setPen'){S.set.pencilDraws=t.checked;markSet();renderDraw();}if(t.id==='setFinger'){S.set.touchDraw=t.checked;markSet();setTool(S.tool);}if(t.id==='setScribble'){S.set.scribble=t.checked;markSet();}if(t.id==='setPalm'){S.set.palm=t.checked;markSet();}});});}

/* ================= rule lines + page colour popovers ================= */
const PAGE_DARK=['#0f1b2d','#0d1f1f','#12241a','#2a0f10','#141a33','#10191c','#172416','#2e1214','#1b1c38','#14161f','#1f2414','#2a1a17','#251634','#2f1028','#241f12','#261a10'];
const PAGE_LIGHT=['#ffffff','#fdf6e3','#fff4e6','#fdecef','#f1f8e9','#e8f5f3','#e8f0fe','#f3e8fd','#fffde7','#eceff1','#f5f5f5','#fbe9e7'];
function thumb(k){const r=RULES[k];const sp=Math.max(4,Math.round(r.sp/3.2));return `<button class="rthumb ${S.doc&&S.doc.paper.rule===k?'on':''}" data-rule="${k}" title="${RULE_NAMES[k]}"><span class="rt" data-k="${r.k}" style="--tsp:${sp}px;--rule:${RULE_COLORS[S.doc?S.doc.paper.color:'blue']}">${k==='none'?'None':''}</span></button>`;}
function openRules(anchor){if(!S.doc){toast('Open a page first');return;}closePops();const p=S.doc.paper;const pop=document.createElement('div');pop.className='pop rpop';
 pop.innerHTML=`<div class="lbl">Rule lines</div><div class="rgrid">${['none','lines-narrow','lines-college','lines-standard','lines-wide'].map(thumb).join('')}</div><div class="lbl">Grid lines</div><div class="rgrid">${['grid-small','grid-medium','grid-large','dots'].map(thumb).join('')}</div>
 <div class="lbl">Line colour</div><div class="rcols">${Object.keys(RULE_COLORS).map(c=>`<button class="sw ${p.color===c?'on':''}" data-rc="${c}" title="${c}" style="background:${RULE_COLORS[c].replace(/,[.\d]+\)$/,',1)')}"></button>`).join('')}</div>
 <label class="setrow">Red margin line<input type="checkbox" id="rMargin" ${p.margin!==false?'checked':''}></label><label class="setrow">A4 guides<input type="checkbox" id="rA4" ${p.a4?'checked':''}></label>
 <button class="mi" data-def="1">${ic('page')}<span>Always create pages like this</span></button>`;
 document.body.appendChild(pop);const r=anchor.getBoundingClientRect();place(pop,r.left,r.bottom+6);
 const upd=()=>{markDoc(S.doc);applyPaper();sizeStage();updateViewTab();};
 pop.addEventListener('click',e=>{const t=e.target.closest('[data-rule]');if(t){p.rule=t.dataset.rule;$$('.rthumb',pop).forEach(x=>x.classList.toggle('on',x===t));upd();return;}
  const c=e.target.closest('[data-rc]');if(c){p.color=c.dataset.rc;$$('[data-rc]',pop).forEach(x=>x.classList.toggle('on',x===c));$$('.rt',pop).forEach(x=>x.style.setProperty('--rule',RULE_COLORS[p.color]));upd();return;}
  if(e.target.closest('[data-def]')){S.set.paper={...p};markSet();toast('New pages will start like this');closePops();}});
 pop.addEventListener('change',e=>{if(e.target.id==='rMargin')p.margin=e.target.checked;if(e.target.id==='rA4')p.a4=e.target.checked;upd();});}
function openPageColor(anchor){if(!S.doc){toast('Open a page first');return;}closePops();const p=S.doc.paper;const set=S.set.theme==='light'?PAGE_LIGHT:PAGE_DARK;const other=S.set.theme==='light'?PAGE_DARK:PAGE_LIGHT;const pop=document.createElement('div');pop.className='pop rpop';
 const sw=c=>`<button class="pcs ${p.bg===c?'on':''}" data-bg="${c}" style="background:${c}" title="${c}"></button>`;
 pop.innerHTML=`<div class="lbl">Page colour</div><div class="pgrid">${set.map(sw).join('')}</div><div class="lbl">More</div><div class="pgrid">${other.map(sw).join('')}</div>
 <button class="mi" data-bg=""><span class="pcs nocol"></span><span>No colour</span></button><button class="mi" data-more="1">${ic('palette')}<span>More colours…</span></button>`;
 document.body.appendChild(pop);const r=anchor.getBoundingClientRect();place(pop,r.left,r.bottom+6);
 const setBg=c=>{p.bg=c||null;markDoc(S.doc);applyPaper();updateViewTab();};
 pop.addEventListener('click',e=>{const b=e.target.closest('[data-bg]');if(b){setBg(b.dataset.bg);$$('.pcs',pop).forEach(x=>x.classList.toggle('on',x.dataset.bg===b.dataset.bg));return;}
  if(e.target.closest('[data-more]'))openColor(anchor,{color:p.bg||'#1e1e22',noAuto:true,title:'Page colour',onColor:c=>setBg(c)});});}

/* ================= colour picker ================= */
function hsv2hex(h,s,v){const f=n=>{const k=(n+h/60)%6;return v-v*s*Math.max(0,Math.min(k,4-k,1));};return '#'+[f(5),f(3),f(1)].map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('');}
function hex2hsv(hex){const n=parseInt(hex.slice(1),16);const r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;
 if(d){if(mx===r)h=((g-b)/d)%6;else if(mx===g)h=(b-r)/d+2;else h=(r-g)/d+4;h*=60;if(h<0)h+=360;}return {h,s:mx?d/mx:0,v:mx};}
function openColor(anchor,o){closePops();const pop=document.createElement('div');pop.className='pop cpop';
 let color=o.color||'#4f8ff7';let hsv=hex2hsv(color==='auto'?(S.set.theme==='dark'?'#f2f2f2':'#191919'):color);
 const sw=c=>`<button class="sw ${c==='auto'?'auto':''} ${c===color?'on':''}" data-c="${c}" title="${c==='auto'?'Auto: white on dark pages, black on light':c}" style="${c==='auto'?'':'background:'+c}"></button>`;
 const list=SWATCHES.filter(c=>!(o.noAuto&&c==='auto'));
 pop.innerHTML=`<div class="lbl">${esc(o.title||'Colour')}</div><div class="grid">${list.map(sw).join('')}</div>
 <div class="lbl">Custom</div><div class="sv" style="--h:${hsv.h}"><i></i></div><input class="hue" type="range" min="0" max="360" value="${Math.round(hsv.h)}" aria-label="Hue">
 <div class="cprow"><div class="cprev"></div><input type="text" class="hex" value="${color==='auto'?'':color}" placeholder="#rrggbb" maxlength="7" spellcheck="false"><span class="grow"></span><button class="mini" data-fav="1" title="Save this colour">+ Save</button></div>
 ${S.set.recent.length?`<div class="lbl">Recent</div><div class="grid">${S.set.recent.map(sw).join('')}</div>`:''}
 ${S.set.favs.length?`<div class="lbl">Saved — long-press or right-click to remove</div><div class="grid favs">${S.set.favs.map(sw).join('')}</div>`:''}
 ${o.sizes?`<div class="lbl">Thickness</div><div class="sizes">${o.sizes.map(s=>`<button class="szb ${Math.abs(s-o.width)<.01?'on':''}" data-sz="${s}" title="${s}"><i style="width:${Math.min(26,s*(o.hl?1:2.2)+2)}px;height:${Math.min(26,s*(o.hl?1:2.2)+2)}px"></i></button>`).join('')}</div>`:''}
 ${o.extra?o.extra.map((x,i)=>`<button class="mini" data-x="${i}" style="margin-top:10px">${esc(x.label)}</button>`).join(''):''}`;
 document.body.appendChild(pop);const r=anchor.getBoundingClientRect();place(pop,r.left,r.bottom+6);
 const sv=$('.sv',pop),knob=$('.sv i',pop),hue=$('.hue',pop),hexI=$('.hex',pop),prev=$('.cprev',pop),wp=$('.wprev path',pop);
 const paint=()=>{knob.style.left=(hsv.s*100)+'%';knob.style.top=((1-hsv.v)*100)+'%';sv.style.setProperty('--h',hsv.h);const c=colOf(color);prev.style.background=c;$$('.sw',pop).forEach(s=>s.classList.toggle('on',s.dataset.c===color));pop.style.setProperty('--szc',c);
  if(wp){wp.setAttribute('style',`stroke:${c}`);wp.setAttribute('stroke-width',$('.rng',pop).value);wp.setAttribute('opacity',o.hl?'.4':'1');}};
 const choose=(c,remember)=>{color=c;if(c!=='auto'){hsv=hex2hsv(c);hue.value=Math.round(hsv.h);hexI.value=c;}paint();o.onColor&&o.onColor(c);if(remember&&c!=='auto'){S.set.recent=[c,...S.set.recent.filter(x=>x!==c)].slice(0,9);markSet();}};
 pop.addEventListener('mousedown',e=>{if(o.keepSel&&!e.target.closest('input'))e.preventDefault();});
 pop.addEventListener('click',e=>{const sz=e.target.closest('[data-sz]');if(sz){$$('.szb',pop).forEach(x=>x.classList.toggle('on',x===sz));o.width=+sz.dataset.sz;o.onWidth&&o.onWidth(o.width);return;}const s=e.target.closest('.sw');if(s){choose(s.dataset.c,true);return;}
  if(e.target.closest('[data-fav]')&&color!=='auto'){if(!S.set.favs.includes(color)){S.set.favs=[...S.set.favs,color].slice(-18);markSet();openColor(anchor,{...o,color});}return;}
  const x=e.target.closest('[data-x]');if(x){o.extra[+x.dataset.x].act();closePops();}});
 const removeFav=s=>{if(!s||!s.closest('.favs'))return;S.set.favs=S.set.favs.filter(c=>c!==s.dataset.c);markSet();openColor(anchor,{...o,color});};
 pop.addEventListener('contextmenu',e=>{const s=e.target.closest('.favs .sw');if(s){e.preventDefault();removeFav(s);}});
 let lpT=0;pop.addEventListener('pointerdown',e=>{const s=e.target.closest('.favs .sw');if(s){lpT=setTimeout(()=>removeFav(s),600);}});pop.addEventListener('pointerup',()=>clearTimeout(lpT));
 const svPick=e=>{const b=sv.getBoundingClientRect();hsv.s=clamp((e.clientX-b.left)/b.width,0,1);hsv.v=clamp(1-(e.clientY-b.top)/b.height,0,1);color=hsv2hex(hsv.h,hsv.s,hsv.v);hexI.value=color;paint();o.onColor&&o.onColor(color);};
 sv.addEventListener('pointerdown',e=>{e.preventDefault();sv.setPointerCapture(e.pointerId);svPick(e);const mv=ev=>svPick(ev);const upf=()=>{sv.removeEventListener('pointermove',mv);sv.removeEventListener('pointerup',upf);if(color!=='auto'){S.set.recent=[color,...S.set.recent.filter(x=>x!==color)].slice(0,9);markSet();}};sv.addEventListener('pointermove',mv);sv.addEventListener('pointerup',upf);});
 hue.addEventListener('input',()=>{hsv.h=+hue.value;if(hsv.s<.05)hsv.s=1;if(hsv.v<.05)hsv.v=1;color=hsv2hex(hsv.h,hsv.s,hsv.v);hexI.value=color;paint();o.onColor&&o.onColor(color);});
 hexI.addEventListener('input',()=>{let v=hexI.value.trim();if(!v.startsWith('#'))v='#'+v;if(/^#[0-9a-f]{6}$/i.test(v))choose(v.toLowerCase(),true);});
 const rng=$('.rng',pop);if(rng)rng.addEventListener('input',()=>{$('.wv',pop).textContent=rng.value;paint();o.onWidth&&o.onWidth(+rng.value);});
 paint();}

/* ================= menus, dialogs, toast ================= */
function place(el,x,y){const r=el.getBoundingClientRect();el.style.left=clamp(x,8,innerWidth-r.width-8)+'px';el.style.top=(y+r.height>innerHeight-8?Math.max(8,innerHeight-r.height-8):y)+'px';}
function closePops(){$$('.pop.menu,.pop.cpop,.pop.rpop').forEach(p=>p.remove());}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.pop,#dlg'))closePops();},true);
function menu(x,y,items){closePops();const m=document.createElement('div');m.className='pop menu';
 m.innerHTML=items.map((it,i)=>it==='-'?'<div class="msep"></div>':it.colors?`<div class="mcolors">${PALETTE.map(c=>`<button class="sw ${c===it.cur?'on':''}" data-i="${i}" data-c="${c}" style="background:${c}" title="Colour"></button>`).join('')}</div>`:`<button class="mi ${it.danger?'danger':''}" data-i="${i}">${it.icon?ic(it.icon):''}<span>${esc(it.label)}</span></button>`).join('');
 document.body.appendChild(m);place(m,x,y);m.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;const it=items[+b.dataset.i];closePops();it.colors?it.act(b.dataset.c):it.act();});return m;}
function dialog(html,onOpen){return new Promise(res=>{const d=$('#dlg');d.innerHTML=`<div class="dbox" role="dialog" aria-modal="true">${html}</div>`;d.classList.add('on');
 const done=v=>{d.classList.remove('on');d.innerHTML='';res(v);};d.onclick=e=>{if(e.target===d)done(null);const b=e.target.closest('[data-v]');if(b)done(b.dataset.v==='ok'?(d.querySelector('input')?d.querySelector('input').value:true):b.dataset.v==='no'?null:b.dataset.v);};
 d.onkeydown=e=>{if(e.key==='Escape')done(null);if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();done(e.target.value);}};onOpen&&onOpen(d);});}
function ask(title,value='',ok='Save'){return dialog(`<h3>${esc(title)}</h3><input type="text" value="${esc(value)}" maxlength="120"><div class="btns"><button class="btn" data-v="no">Cancel</button><button class="btn pri" data-v="ok">${esc(ok)}</button></div>`,d=>{const i=d.querySelector('input');setTimeout(()=>{i.focus();i.select();},30);});}
function confirmBox(title,msg,ok='Delete'){return dialog(`<h3>${esc(title)}</h3><p>${esc(msg)}</p><div class="btns"><button class="btn" data-v="no">Cancel</button><button class="btn dng" data-v="ok">${esc(ok)}</button></div>`);}
function choose(title,opts){return dialog(`<h3>${esc(title)}</h3>${opts.map(o=>`<button class="opt" data-v="${esc(o.id)}"><span style="--c:${safeColor(o.color)}">${o.icon||''}</span><span>${esc(o.label)}${o.sub?` <small>${esc(o.sub)}</small>`:''}</span></button>`).join('')||'<p>Nowhere to move it.</p>'}<div class="btns"><button class="btn" data-v="no">Cancel</button></div>`);}
let toastT=0;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2800);}

/* ================= creating, renaming, moving, deleting ================= */
async function newBag(){const v=await ask('New bag','','Create');if(v==null)return;const b=addItem('bag',null,{title:v.trim()||'New bag',color:nextColor()});renderAll();if(!S.doc)renderPage();return b;}
async function newGroup(pid){const v=await ask('New book group','','Create');if(v==null)return;const par=S.items.get(pid);if(par.collapsed){par.collapsed=false;markItem(par);}addItem('group',pid,{title:v.trim()||'Book group',color:nextColor()});renderAll();}
async function newBook(parentId){const v=await ask('New book','','Create');if(v==null)return;const par=S.items.get(parentId);if(par&&par.collapsed){par.collapsed=false;markItem(par);}
 const b=addItem('book',parentId,{title:v.trim()||'New book',color:nextColor()});const s=addItem('section',b.id,{title:'General',color:'#f2c94c'});const p=addItem('page',s.id,{title:''});S.docs.set(p.id,newDoc(p.id));markDoc(S.docs.get(p.id));S.book=b.id;await openDoc(p.id,{focusTitle:true});}
async function newSection(bookId){const v=await ask('New section','','Create');if(v==null)return;const s=addItem('section',bookId,{title:v.trim()||'New section',color:PALETTE[(kids(bookId,['section']).length+5)%PALETTE.length]});const d=newDoc(s.id);S.docs.set(s.id,d);markDoc(d);
 const p=addItem('page',s.id,{title:''});S.docs.set(p.id,newDoc(p.id));markDoc(S.docs.get(p.id));await openDoc(p.id,{focusTitle:true});}
async function newPage(secId){const sec=S.items.get(secId);if(sec&&sec.collapsed){sec.collapsed=false;markItem(sec);}const p=addItem('page',secId,{title:''});const d=newDoc(p.id);S.docs.set(p.id,d);markDoc(d);await openDoc(p.id,{focusTitle:true});}
function targetSection(){const b=S.items.get(S.book);if(!b)return null;let sec=S.it&&S.it.type==='section'?S.it:S.it&&S.it.type==='page'?S.items.get(S.it.parentId):null;
 if(!sec||up(sec,'book')!==b){const all=kids(b.id,['section']);sec=all[all.length-1];}if(!sec){sec=addItem('section',b.id,{title:'New section',color:'#f2c94c'});S.docs.set(sec.id,newDoc(sec.id));}return sec;}
async function addPageBtn(){const b=S.items.get(S.book);if(!b)return;let sec=S.it&&S.it.type==='section'?S.it:S.it&&S.it.type==='page'?S.items.get(S.it.parentId):null;
 if(!sec||up(sec,'book')!==b){const all=kids(b.id,['section']);sec=all[all.length-1];}
 if(!sec){sec=addItem('section',b.id,{title:'New section',color:'#f2c94c'});S.docs.set(sec.id,newDoc(sec.id));}newPage(sec.id);}
async function rename(it){const v=await ask(`Rename ${NAME[it.type]}`,it.title||'');if(v==null)return;it.title=v.trim();markItem(it);renderAll();if(S.it===it)$('#pageTitle').value=it.title;}
function nudge(it,dir){const sib=kids(it.parentId,it.type==='book'||it.type==='group'?['book','group']:[it.type]);const i=sib.indexOf(it),j=i+dir;if(j<0||j>=sib.length)return;const o=sib[j].order;flip(()=>{sib[j].order=it.order;it.order=o;markItem(sib[j]);markItem(it);renderAll();});}
function placeAt(it,parentId,target,after){const sib=kids(parentId).filter(x=>x.id!==it.id);let order;
 if(!target)order=(sib.length?sib[sib.length-1].order:0)+1;else{const i=sib.indexOf(target);const nb=after?sib[i+1]:sib[i-1];order=nb?(target.order+nb.order)/2:target.order+(after?1:-1);}
 it.parentId=parentId;it.order=order;markItem(it);}
async function moveTo(it){let opts=[];
 if(it.type==='book'||it.type==='group'){const walk=(pid,depth,bagT)=>{for(const g of kids(pid,['group'])){if(g.id===it.id||isInside(g,it))continue;opts.push({id:g.id,label:'\u00a0'.repeat(depth*3)+(g.title||'Book group'),sub:'group in '+bagT,color:g.color,icon:groupIcon(false)});walk(g.id,depth+1,bagT);}};
  for(const b of kids(null,['bag'])){opts.push({id:b.id,label:b.title||'Untitled bag',color:b.color,icon:bagIcon()});walk(b.id,1,b.title||'bag');}}
 else if(it.type==='section'){for(const b of [...S.items.values()].filter(x=>x.type==='book'&&!x.deleted))opts.push({id:b.id,label:b.title||'Untitled book',sub:(up(b,'bag')||{}).title||'',color:b.color,icon:bookIcon()});}
 else if(it.type==='page'){for(const s of [...S.items.values()].filter(x=>x.type==='section'&&!x.deleted)){const bk=up(s,'book');if(!bk||bk.deleted)continue;opts.push({id:s.id,label:s.title||'Untitled section',sub:bk.title||'',color:s.color,icon:'<span style="display:inline-block;width:6px;height:18px;border-radius:3px;background:var(--c)"></span>'});}}
 opts=opts.filter(o=>o.id!==it.parentId&&o.id!==it.id);const v=await choose(`Move “${it.title||'Untitled'}” to…`,opts);if(!v)return;placeAt(it,v,null);
 if(it.type==='section'||it.type==='page'){const bk=up(it,'book');if(bk&&S.it&&(S.it===it||up(S.it,'section')===it))S.book=bk.id;}renderAll();toast('Moved');}
function ungroup(g){for(const b of kids(g.id,['book','group']))placeAt(b,g.parentId,null);delItem(g.id);renderAll();}
async function delAsk(it){const n=it.type==='page'?0:[...S.items.values()].filter(x=>!x.deleted&&x.id!==it.id&&isInside(x,it)).length;
 const ok=await confirmBox(`Delete ${NAME[it.type]} “${it.title||'Untitled'}”?`,n?`This also deletes ${n} thing${n===1?'':'s'} inside it. It can't be undone.`:"This can't be undone.");if(!ok)return;
 delItem(it.id);if(S.it&&(S.it===it||isInside(S.it,it))){S.doc=null;S.it=null;}if(S.book&&(S.book===it.id||isInside(S.items.get(S.book),it)))S.book=null;
 renderAll();if(!S.doc){if(S.book)openBook(S.book);else renderPage();}}
const isInside=(x,anc)=>{let p=x&&S.items.get(x.parentId);while(p){if(p.id===anc.id)return true;p=S.items.get(p.parentId);}return false;};
function itemMenu(it,e){const row=e.target.closest('.row');const r=row.getBoundingClientRect();const x=e.type==='contextmenu'?e.clientX:r.right-30,y=e.type==='contextmenu'?e.clientY:r.bottom;const L=[];const T=it.type;
 if(T==='bag')L.push({label:'New book',icon:'plus',act:()=>newBook(it.id)},{label:'New book group',icon:'plus',act:()=>newGroup(it.id)},'-');
 if(T==='group')L.push({label:'New book in this group',icon:'plus',act:()=>newBook(it.id)},{label:'New group inside',icon:'plus',act:()=>newGroup(it.id)},'-');
 if(T==='section')L.push({label:'Open summary',icon:'page',act:()=>openDoc(it.id)},{label:'New page here',icon:'plus',act:()=>newPage(it.id)},{label:'New PDF here',icon:'pdf',act:()=>pickPdf(f=>newPdfPage(it.id,f))},'-');
 if(T==='page'||T==='section'){if(!SIDE)L.push({label:'Open on the right (split)',icon:'split',act:()=>openSide(it.id)});}
 if(T==='page')L.push({label:'Copy link to page',icon:'link',act:()=>copyLink(it.id,'',it.title||'Untitled page')});
 L.push({label:'Rename',icon:'pencil',act:()=>rename(it)});
 if(T!=='page')L.push({colors:true,cur:it.color,act:c=>{it.color=c;markItem(it);renderAll();}});
 L.push({label:'Move up',icon:'up',act:()=>nudge(it,-1)},{label:'Move down',icon:'down',act:()=>nudge(it,1)});
 if(T==='book'||T==='group'||T==='section'||T==='page')L.push({label:'Move to…',icon:'move',act:()=>moveTo(it)});
 if(T==='group')L.push({label:'Ungroup (keep the books)',icon:'chev',act:()=>ungroup(it)});
 L.push('-',{label:`Delete ${NAME[T]}`,icon:'trash',danger:true,act:()=>delAsk(it)});menu(x,y,L);}

/* ---- list interactions + drag and drop ---- */
function listClick(e){if(noClick)return;const row=e.target.closest('.row');if(!row)return;const it=S.items.get(row.dataset.id);if(!it)return;const act=e.target.closest('[data-act]');
 if(act&&act.dataset.act==='menu'){itemMenu(it,e);return;}
 if(act&&act.dataset.act==='toggle'){flip(()=>{it.collapsed=!it.collapsed;markItem(it);renderTree();renderBook();});return;}
 if(it.type==='book')openBook(it.id);else if(it.type==='section'||it.type==='page')openDoc(it.id);else{flip(()=>{it.collapsed=!it.collapsed;markItem(it);renderTree();});}}
function listCtx(e){const row=e.target.closest('.row');if(!row)return;const it=S.items.get(row.dataset.id);if(!it)return;e.preventDefault();itemMenu(it,e);}
for(const id of ['#tree','#secList']){const el=$(id);el.addEventListener('click',listClick);el.addEventListener('contextmenu',listCtx);
 el.addEventListener('pointerdown',rowDown);el.addEventListener('touchmove',e=>{if(RD&&RD.active&&e.cancelable)e.preventDefault();},{passive:false});}
const clearDrop=()=>$$('.row.db,.row.da,.row.di').forEach(r=>r.classList.remove('db','da','di'));
function flip(fn){const sel='#tree .row[data-id],#secList .row[data-id]';const before=new Map();$$(sel).forEach(r=>before.set(r.dataset.id,r.getBoundingClientRect().top));fn();
 $$(sel).forEach(r=>{const b=before.get(r.dataset.id);try{if(b==null){r.animate([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.8,.3,1)'});return;}const dy=b-r.getBoundingClientRect().top;if(Math.abs(dy)>1)r.animate([{transform:`translateY(${dy}px)`},{transform:'none'}],{duration:280,easing:'cubic-bezier(.2,.8,.3,1)'});}catch{}});}
let RD=null,noClick=false;
function rowDown(e){const row=e.target.closest('.row');if(!row||e.target.closest('button')||(e.pointerType==='mouse'&&e.button!==0))return;
 RD={row,list:row.closest('#tree,#secList'),id:row.dataset.id,pid:e.pointerId,sx:e.clientX,sy:e.clientY,x:e.clientX,y:e.clientY,type:e.pointerType,active:false};
 if(e.pointerType!=='mouse')RD.timer=setTimeout(()=>{if(RD&&!RD.active)rdStart();},360);
 addEventListener('pointermove',rowMove,{passive:false});addEventListener('pointerup',rowUp);addEventListener('pointercancel',rowEnd);}
function rdStart(){const r=RD.row.getBoundingClientRect();RD.active=true;clearTimeout(RD.timer);RD.ox=RD.sx-r.left;RD.oy=RD.sy-r.top;
 const g=RD.row.cloneNode(true);g.classList.add('ghost');g.classList.remove('act');Object.assign(g.style,{width:r.width+'px',left:'0px',top:'0px'});document.body.appendChild(g);RD.ghost=g;RD.row.classList.add('dragging');
 try{navigator.vibrate&&navigator.vibrate(8);}catch{}rdPaint();RD.raf=requestAnimationFrame(rdTick);}
function rdPaint(){RD.ghost.style.transform=`translate(${RD.x-RD.ox}px,${RD.y-RD.oy}px) scale(1.03)`;}
function rdTick(){if(!RD||!RD.active)return;const lr=RD.list.getBoundingClientRect();if(RD.y<lr.top+44)RD.list.scrollTop-=10;else if(RD.y>lr.bottom-44)RD.list.scrollTop+=10;rdTarget();RD.raf=requestAnimationFrame(rdTick);}
function rdTarget(){clearDrop();RD.drop=null;const el=document.elementFromPoint(RD.x,RD.y);const t=el&&el.closest&&el.closest('.row');if(!t||t===RD.row||!RD.list.contains(t))return;
 const A=S.items.get(RD.id),B=S.items.get(t.dataset.id);const m=dropMode(A,B,{clientY:RD.y},t);if(!m)return;t.classList.add(m==='in'?'di':m==='after'?'da':'db');RD.drop={b:B,m};}
function rowMove(e){if(!RD||e.pointerId!==RD.pid)return;RD.x=e.clientX;RD.y=e.clientY;const d=Math.hypot(RD.x-RD.sx,RD.y-RD.sy);
 if(!RD.active){if(RD.type==='mouse'&&d>6)rdStart();else if(RD.type!=='mouse'&&d>10)rowEnd();return;}e.preventDefault();rdPaint();rdTarget();}
function rowUp(e){if(!RD||e.pointerId!==RD.pid)return;const r=RD;if(r.active){noClick=true;setTimeout(()=>noClick=false,50);const dr=r.drop;rowEnd();if(dr){const A=S.items.get(r.id),B=dr.b;
  flip(()=>{if(dr.m==='in'){placeAt(A,B.id,null);if(B.collapsed){B.collapsed=false;markItem(B);}}else placeAt(A,B.parentId,B,dr.m==='after');renderAll();});}}else rowEnd();}
function rowEnd(){if(!RD)return;clearTimeout(RD.timer);cancelAnimationFrame(RD.raf);if(RD.ghost)RD.ghost.remove();RD.row.classList.remove('dragging');clearDrop();RD=null;
 removeEventListener('pointermove',rowMove);removeEventListener('pointerup',rowUp);removeEventListener('pointercancel',rowEnd);}
function dropMode(a,b,e,row){if(!a||!b||a.id===b.id||isInside(b,a))return null;const r=row.getBoundingClientRect();const f=(e.clientY-r.top)/r.height;const ba=f>.5?'after':'before';const d=a.type,t=b.type;
 if(d==='bag')return t==='bag'?ba:null;
 if(d==='group'){if(t==='bag')return 'in';if(t==='group')return f<.28?'before':f>.72?'after':'in';if(t==='book')return ba;return null;}
 if(d==='book'){if(t==='book')return ba;if(t==='group'||t==='bag')return 'in';return null;}
 if(d==='section')return t==='section'?ba:null;
 if(d==='page')return t==='page'?ba:t==='section'?'in':null;return null;}

function elastic(el){let base=null,pull=0;const reset=()=>{if(!pull)return;const from=pull;pull=0;el.style.transform='';try{el.animate([{transform:`translateY(${from}px)`},{transform:'none'}],{duration:560,easing:'cubic-bezier(.16,.84,.3,1)'});}catch{}};
 el.addEventListener('touchstart',e=>{base=null;pull=0;},{passive:true});
 el.addEventListener('touchmove',e=>{if(e.touches.length!==1||(RD&&RD.active))return;const y=e.touches[0].clientY;const atTop=el.scrollTop<=0,atBot=el.scrollTop+el.clientHeight>=el.scrollHeight-1;
  if(base===null){base=y;return;}const dy=y-base;if(atTop&&dy>8){if(e.cancelable)e.preventDefault();pull=Math.min(140,Math.pow(dy-8,.78));el.style.transform=`translateY(${pull}px)`;}else{if(pull){pull=0;el.style.transform='';}if(!atTop||dy<0)base=y;}},{passive:false});
 el.addEventListener('touchend',()=>{base=null;reset();});el.addEventListener('touchcancel',()=>{base=null;reset();});}
elastic($('#tree'));elastic($('#secList'));
$('#addBag').addEventListener('click',newBag);
$('#readBtn').addEventListener('click',()=>setRead(!S.read));$('#readPill').addEventListener('click',()=>setRead(false));
$('#addSec').addEventListener('click',()=>{if(S.book)newSection(S.book);});
$('#addPage').addEventListener('click',addPageBtn);
$('#addPdf').addEventListener('click',()=>{if(!S.book){toast('Pick a book first');return;}pickPdf(f=>{const sec=targetSection();if(sec)newPdfPage(sec.id,f);});});
$('#setBtn').addEventListener('click',openSettings);
function setPanes(nav,book){const a=$('#app');a.classList.toggle('no-nav',!nav);a.classList.toggle('no-book',!book);S.ui.noNav=!nav;S.ui.noBook=!book;saveUI();setTimeout(()=>{if(S.doc)sizeStage();if(R.on)placeRuler();posImgBar();posSelBar();},320);}
const navOpen=()=>!$('#app').classList.contains('no-nav'),bookOpen=()=>!$('#app').classList.contains('no-book');
$('#navBtn').addEventListener('click',async()=>{if(SIDE){const v=await pickPage('Open which page here?',S.it&&S.it.id);if(v)openDoc(v);return;}const a=$('#app');if(innerWidth<=900){a.classList.toggle('drawer');return;}if(navOpen()&&bookOpen())setPanes(false,true);else setPanes(true,true);});
$('#paneBtn').addEventListener('click',()=>{const a=$('#app');if(innerWidth<=900){a.classList.toggle('drawer');return;}if(bookOpen())setPanes(false,false);else setPanes(false,true);});
/* reading mode: browse and read without changing anything */
function applyRead(){const v=!!S.read;$('#app').classList.toggle('reading',v);for(const ed of textLayer.querySelectorAll('.ed'))ed.contentEditable=v?'false':'true';const ti=$('#pageTitle');if(ti)ti.readOnly=v;const rb=$('#readBtn');if(rb)rb.classList.toggle('on',v);}
function setRead(v){v=!!v;if(S.read===v)return;S.read=v;S.ui.read=v;saveUI();if(v){if(cur)cancelInk();blurEditor();clearSel();pickBlock(null);selectImg(null);closePops();}applyRead();
 if(!SIDE&&typeof sideDoc!=='undefined'&&sideDoc)toSide({t:'read',v});if(!SIDE)toast(v?'Reading mode — pages are locked. Swipe with your finger or pen.':'Editing again');}
function autoHideNav(){if(!SIDE&&innerWidth>900&&navOpen()&&S.book)setPanes(false,bookOpen());}
$('#scrim').addEventListener('click',()=>$('#app').classList.remove('drawer'));
$('#empty').addEventListener('click',e=>{const b=e.target.closest('[data-e]');if(!b)return;if(b.dataset.e==='bag')newBag();else if(b.dataset.e==='sec'&&S.book)newSection(S.book);else $('#app').classList.add('drawer');});
const titleI=$('#pageTitle');
titleI.addEventListener('input',()=>{if(!S.it)return;S.it.title=titleI.value;markItem(S.it);clearTimeout(titleI._t);titleI._t=setTimeout(()=>{renderBook();crumbs();renderTree();renderSecCard();},250);});
titleI.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();titleI.blur();}});

/* ---- keyboard ---- */
document.addEventListener('keydown',e=>{const t=e.target;const inEd=!!(t.closest&&t.closest('.ed')),inInput=/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName);
 if(e.key==='Escape'){if($('#dlg').classList.contains('on'))return;closePops();if(S.selBlk)pickBlock(null);else if(S.sel)clearSel();else if(inEd)t.blur();else if(S.selImg)selectImg(null);else if(S.tool!=='type')setTool('type');return;}
 if(inInput||$('#dlg').classList.contains('on'))return;if(S.read)return;const mod=e.ctrlKey||e.metaKey;
 if(mod&&!inEd&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo();return;}
 if(mod&&!inEd&&e.key.toLowerCase()==='y'){e.preventDefault();redo();return;}
 if(inEd)return;
 if((e.key==='Delete'||e.key==='Backspace')&&(S.sel||S.selImg||S.selBlk)){e.preventDefault();if(S.selBlk)delBlock(S.selBlk);else S.sel?delSel():delImg();}});

let dirCombo=null;
document.addEventListener('keydown',e=>{if(e.key==='Shift'||e.key==='Control'){if((e.key==='Shift'&&e.ctrlKey)||(e.key==='Control'&&e.shiftKey))dirCombo=e.location===2?'rtl':'ltr';}else dirCombo=null;},true);
document.addEventListener('keyup',e=>{if((e.key==='Shift'||e.key==='Control')&&dirCombo){const d=dirCombo;dirCombo=null;if(edActive()){setDir(d);toast(d==='rtl'?'Right to left (Right Ctrl + Shift)':'Left to right (Left Ctrl + Shift)');}}},true);

/* ================= backup ================= */
const dlReady=(async()=>{try{if(!window.claude||!window.claude.use)return null;return await Promise.race([window.claude.use('downloads'),new Promise(r=>setTimeout(()=>r(null),15000))]);}catch{return null;}})();
async function exportBackup(){await flush(true);let docs=[...S.docs.values()];if(DB.ok){try{const all=await dbAll('docs');const m=new Map(all.map(d=>[d.id,d]));for(const d of docs)m.set(d.id,d);docs=[...m.values()];}catch{}}
 let files=[];if(DB.ok){try{const fs=await dbAll('files');files=await Promise.all(fs.map(f=>new Promise(res=>{const r=new FileReader();r.onload=()=>res({id:f.id,name:f.name,type:f.type,data:String(r.result).split(',')[1]});r.onerror=()=>res(null);r.readAsDataURL(f.blob);})));files=files.filter(Boolean);}catch{}}
 const data=JSON.stringify({app:'satchel-notes',v:2,at:new Date().toISOString(),device:DEVICE,items:[...S.items.values()],docs,files,settings:S.set});const name=`shadow-note-backup-${ymd()}.json`;
 const dl=await Promise.race([dlReady,new Promise(r=>setTimeout(()=>r(null),1500))]);
 if(dl){try{await dl.save({filename:name,data});toast('Backup saved');return;}catch(err){const m=String(err&&(err.code||err.message)||'');if(/cancel|declin|denied|abort/i.test(m)){toast('Export cancelled');return;}}}
 try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);toast('Backup downloaded');}catch{toast('Export is blocked here');}}
function sanitizeItem(it){const o={id:cleanId(it.id),type:it.type,parentId:it.parentId?cleanId(it.parentId):null,order:+it.order||0,title:String(it.title||'').slice(0,200),color:it.color?safeColor(it.color):null,collapsed:!!it.collapsed,deleted:!!it.deleted,createdAt:+it.createdAt||now(),updatedAt:+it.updatedAt||now()};
 if(it.kind==='pdf')o.kind='pdf';if(Array.isArray(it.links))o.links=it.links.slice(0,200).map(l=>({id:cleanId(l.id)||uid(),p:cleanId(l.p),b:cleanId(l.b),label:String(l.label||'').slice(0,120)}));return o;}
function sanitizeDoc(d){const num=v=>Number.isFinite(+v)?+v:0;const o={id:cleanId(d.id),updatedAt:+d.updatedAt||now(),paper:{rule:RULES[d.paper&&d.paper.rule]?d.paper.rule:'lines-college',color:RULE_COLORS[d.paper&&d.paper.color]?d.paper.color:'blue',a4:!!(d.paper&&d.paper.a4),orient:d.paper&&d.paper.orient==='l'?'l':'p',margin:!(d.paper&&d.paper.margin===false),bg:d.paper&&/^#[0-9a-f]{6}$/i.test(d.paper.bg||'')?d.paper.bg:null}};
 o.blocks=(d.blocks||[]).map(b=>({id:cleanId(b.id)||uid(),x:num(b.x),y:num(b.y),w:Math.max(60,num(b.w)),html:clean(String(b.html||''),'store')}));
 o.strokes=(d.strokes||[]).filter(s=>Array.isArray(s.p)&&s.p.length>=3).map(s=>{const c={id:cleanId(s.id)||uid(),t:s.t==='hl'?'hl':'pen',c:safeColor(s.c),w:clamp(num(s.w)||2,.3,60),p:s.p.map(num)};if(s.s)c.s=1;if(s.np)c.np=1;return c;});
 o.pdfs=(d.pdfs||[]).filter(p=>p&&typeof p.file==='string'&&Array.isArray(p.pages)).map(p=>({id:cleanId(p.id)||uid(),file:cleanId(p.file),name:String(p.name||'').slice(0,120),x:num(p.x),y:num(p.y),w:Math.max(100,num(p.w)),pages:p.pages.slice(0,2000).map(q=>[Math.max(1,num(q[0])),Math.max(1,num(q[1]))])}));
 o.images=(d.images||[]).filter(i=>/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(i.src||'')||(i.tpl&&/^data:image\/svg\+xml;base64,/i.test(i.src||''))).map(i=>{const m={id:cleanId(i.id)||uid(),x:num(i.x),y:num(i.y),w:Math.max(10,num(i.w)),h:Math.max(10,num(i.h)),r:num(i.r)%360,back:!!i.back,src:i.src};if(i.tpl)m.tpl=1;if(i.keep)m.keep=1;if(i.lock)m.lock=1;if(i.name)m.name=String(i.name).slice(0,80);if(i.gone)m.gone=1;return m;});
 if(Array.isArray(d.tl))o.tl=d.tl.filter(x=>typeof x==='string').slice(0,300);return o;}
$('#fileImport').addEventListener('change',async()=>{const f=$('#fileImport').files[0];$('#fileImport').value='';if(!f)return;
 try{const o=JSON.parse(await f.text());if(o.app!=='satchel-notes'||!Array.isArray(o.items))throw 0;let n=0;
  for(const raw of o.items){if(!raw||typeof raw.id!=='string'||!TYPES.has(raw.type))continue;const it=sanitizeItem(raw);const ex=S.items.get(it.id);const revive=ex&&ex.deleted&&!it.deleted;if(!ex||revive||it.updatedAt>(ex.updatedAt||0)){if(revive)it.updatedAt=now();S.items.set(it.id,it);dirty.items.add(it.id);n++;}}
  if(DB.ok&&Array.isArray(o.files)){for(const f of o.files){if(!f||typeof f.id!=='string'||typeof f.data!=='string')continue;try{const ex=await dbGet('files',cleanId(f.id));if(ex)continue;const bin=atob(f.data);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);await dbPut('files',[{id:cleanId(f.id),name:String(f.name||'file.pdf').slice(0,200),type:'application/pdf',size:u.length,blob:new Blob([u],{type:'application/pdf'}),createdAt:now()}]);}catch{}}}
  for(const raw of o.docs||[]){if(!raw||typeof raw.id!=='string')continue;const d=sanitizeDoc(raw);let ex=S.docs.get(d.id);if(!ex&&DB.ok){try{ex=await dbGet('docs',d.id);}catch{}}if(!ex||d.updatedAt>(ex.updatedAt||0)){S.docs.set(d.id,d);dirty.docs.add(d.id);}}
  queue();if(S.doc){S.doc=S.docs.get(S.doc.id)||S.doc;S.it=S.items.get(S.doc.id)||S.it;renderPage();}renderAll();if(!S.doc&&S.book)openBook(S.book);toast(`Imported ${n} item${n===1?'':'s'} — deleted ones are back, newer copies win`);}
 catch{toast("That file isn't a Shadow Note backup");}});

/* ================= PDF: stored files + rendered pages ================= */
const PDF={lib:null,docs:new Map(),order:[]};
const pdfLayer=document.createElement('div');pdfLayer.id='pdfLayer';stage.insertBefore(pdfLayer,imgLayer);
const pdfHeight=o=>{const s=o.w/(o.pages[0]?o.pages[0][0]:595);return o.pages.reduce((h,p)=>h+p[1]*(o.w/p[0])+PDF_GAP,0);};
const PDF_GAP=22;
async function pdfLib(){if(PDF.lib)return PDF.lib;const m=await import(new URL('./pdfjs/pdf.min.js',location.href).href);m.GlobalWorkerOptions.workerSrc=new URL('./pdfjs/pdf.worker.min.js',location.href).href;PDF.lib=m;return m;}
async function pdfOpen(fileId){if(PDF.docs.has(fileId))return PDF.docs.get(fileId);const p=(async()=>{const rec=await dbGet('files',fileId);if(!rec)throw new Error('missing');const lib=await pdfLib();
 return lib.getDocument({data:new Uint8Array(await rec.blob.arrayBuffer()),isEvalSupported:false}).promise;})();PDF.docs.set(fileId,p);PDF.order.push(fileId);
 while(PDF.order.length>3){const old=PDF.order.shift();const d=PDF.docs.get(old);PDF.docs.delete(old);d&&d.then(x=>x.destroy()).catch(()=>{});}p.catch(()=>PDF.docs.delete(fileId));return p;}
function pickPdf(cb){const i=document.createElement('input');i.type='file';i.accept='application/pdf,.pdf';i.onchange=()=>{const f=i.files[0];if(f)cb(f);};i.click();}
async function storePdf(file){if(!DB.ok)throw new Error('storage');const id='f'+uid();const blob=new Blob([await file.arrayBuffer()],{type:'application/pdf'});
 await dbPut('files',[{id,name:file.name,type:'application/pdf',size:blob.size,blob,createdAt:now()}]);const lib=await pdfLib();const doc=await lib.getDocument({data:new Uint8Array(await blob.arrayBuffer()),isEvalSupported:false}).promise;
 const pages=[];for(let i=1;i<=doc.numPages;i++){const pg=await doc.getPage(i);const v=pg.getViewport({scale:1});pages.push([Math.round(v.width*10)/10,Math.round(v.height*10)/10]);}
 PDF.docs.set(id,Promise.resolve(doc));PDF.order.push(id);syncQueue('files',[id]);return {id,pages,name:file.name.replace(/\.pdf$/i,'')};}
async function newPdfPage(secId,file){toast('Reading the PDF…');try{const r=await storePdf(file);const sec=S.items.get(secId);if(sec&&sec.collapsed){sec.collapsed=false;markItem(sec);}
 const p=addItem('page',secId,{title:r.name,kind:'pdf'});const d=newDoc(p.id);d.paper={...d.paper,rule:'none',a4:false,margin:false};d.pdfs=[{id:uid(),file:r.id,name:r.name,x:40,y:110,w:794,pages:r.pages}];
 S.docs.set(p.id,d);markDoc(d);await openDoc(p.id);toast(`${r.pages.length} page${r.pages.length===1?'':'s'} added`);}catch(e){console.warn(e);toast("Couldn't open that PDF");}}
async function insertPdf(file){if(!S.doc)return;toast('Reading the PDF…');try{const r=await storePdf(file);const c=viewSpot();const before=histSnap();S.doc.pdfs=S.doc.pdfs||[];
 S.doc.pdfs.push({id:uid(),file:r.id,name:r.name,x:Math.round(c.x),y:Math.round(c.y),w:Math.min(794,Math.max(320,pageW()-MARGIN.l-MARGIN.r)),pages:r.pages});commitHist(before);mountPdfs();markDoc(S.doc);sizeStage();toast(`Inserted ${r.pages.length} PDF page${r.pages.length===1?'':'s'} — write on them with any pen`);}catch(e){console.warn(e);toast("Couldn't open that PDF");}}
function mountPdfs(){pdfLayer.innerHTML='';PDF.rects=null;pdfJob++;pdfInterrupt(true);const d=S.doc;if(!d||!d.pdfs)return;const hdr=S.it&&S.it.kind==='pdf'?0:36;
 for(const o of d.pdfs){const box=document.createElement('div');box.className='pdfa';box.dataset.id=o.id;Object.assign(box.style,{left:o.x+'px',top:o.y+'px',width:o.w+'px'});
  box.innerHTML=`<div class="pdfh"><span class="pdfbadge">PDF</span><span class="pdfn">${esc(o.name||'Document')}</span><span class="pdfc">${o.pages.length} page${o.pages.length===1?'':'s'}</span><button class="iconbtn" data-pdel title="Remove this PDF">${ic('trash')}</button></div>`+
  o.pages.map((p,i)=>`<div class="pdfpg" data-n="${i+1}" style="height:${(p[1]*o.w/p[0]).toFixed(1)}px"><img alt="" draggable="false" decoding="async"><span class="pdfnum">${i+1}</span></div>`).join('');pdfLayer.appendChild(box);
  /* page positions in page coordinates, worked out once: no layout reads while scrolling */
  let y=o.y+hdr;box._pg=[...box.querySelectorAll('.pdfpg')].map((el,i)=>{const h=o.pages[i][1]*o.w/o.pages[i][0];const r={el,n:i+1,y,h};y+=h+PDF_GAP;return r;});box._o=o;}
 pdfSoon();}
/* page rectangles of the PDF document (page coordinates) — ink and text stay inside them */
function pdfRects(){if(PDF.rects)return PDF.rects;const d=S.doc;const box=pdfLayer.firstElementChild;if(!d||!d.pdfs||!d.pdfs[0]||!box||!box._pg)return [];const o=d.pdfs[0];PDF.rects=box._pg.map(g=>({x:o.x,y:g.y,w:o.w,h:g.h}));return PDF.rects;}
function pdfHit(x,y){return pdfRects().some(q=>x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h);}
pdfLayer.addEventListener('click',async e=>{const b=e.target.closest('[data-pdel]');if(!b||!S.doc)return;const box=b.closest('.pdfa');const ok=await confirmBox('Remove this PDF from the page?','Your ink and text on the page stay. You can undo this.','Remove');if(!ok)return;
 const before=histSnap();S.doc.pdfs=S.doc.pdfs.filter(o=>o.id!==box.dataset.id);commitHist(before);mountPdfs();markDoc(S.doc);sizeStage();});
let pdfT=0,pdfJob=0;const pdfSoon=()=>{clearTimeout(pdfT);pdfT=setTimeout(pdfRender,70);};
/* rendered pages are kept as PNG images on this device: reopening a PDF or scrolling back is instant */
const PC={urls:new Map(),order:[],widths:new Map(),idx:null,puts:0};
const pdfDpr=()=>Math.min(2,devicePixelRatio||1);
const pgKey=(o,n)=>o.file+'|'+n,pcKey=(o,n,px)=>pgKey(o,n)+'|w'+px;
/* pixel width a page needs at zoom z, in steps of 256 px, capped at ~9 megapixels */
function pdfPx(o,n,z){const [pw0,ph0]=o.pages[n-1];const cap=Math.floor(Math.sqrt(9e6*pw0/ph0)/256)*256;return Math.max(256,Math.min(cap,Math.ceil(o.w*pdfDpr()*z/256)*256));}
const pdfZ=()=>Math.max(CAM.z,pdfMode()?pdfFit():1);
function pcIndex(){if(!PC.idx)PC.idx=(async()=>{if(!DB.ok)return;try{for(const k of await dbKeys('pcache')){const m=/^(.*\|\d+)\|w(\d+)$/.exec(k);if(m)pcNote(m[1],+m[2]);}}catch{}})();return PC.idx;}
function pcNote(pk,px){let s=PC.widths.get(pk);if(!s)PC.widths.set(pk,s=new Set());s.add(px);}
function pcRemember(k,u){if(PC.urls.has(k))return;PC.urls.set(k,u);PC.order.push(k);while(PC.order.length>260){const old=PC.order.shift();const x=PC.urls.get(old);PC.urls.delete(old);if(x)setTimeout(()=>URL.revokeObjectURL(x),4000);}}
async function pcGet(k){if(PC.urls.has(k))return PC.urls.get(k);if(!DB.ok)return null;try{const r=await dbGet('pcache',k);if(r&&r.blob){const u=URL.createObjectURL(r.blob);pcRemember(k,u);return u;}}catch{}return null;}
async function pcPut(k,blob){if(!DB.ok)return;try{await dbPut('pcache',[{id:k,blob,at:now()}]);if(++PC.puts%25===0)pcPrune();}catch{}}
async function pcPrune(){try{const keys=await dbKeys('pcache');if(keys.length<=900)return;const recs=await tx('pcache','readonly',os=>os.getAll());recs.sort((a,b)=>a.at-b.at);const drop=recs.slice(0,recs.length-700).map(r=>r.id);
 await tx('pcache','readwrite',os=>{drop.forEach(k=>os.delete(k));});for(const k of drop){const m=/^(.*\|\d+)\|w(\d+)$/.exec(k);if(m){const s=PC.widths.get(m[1]);if(s)s.delete(+m[2]);}}}catch{}}
/* best cached copy: the smallest one that is sharp enough, otherwise the largest smaller one */
function pcBest(o,n,px){const s=PC.widths.get(pgKey(o,n));if(!s||!s.size)return [0,0];let up=0,down=0;for(const w of s){if(w>=px*.96){if(!up||w<up)up=w;}else if(w>down)down=w;}return [up,down];}
/* PNG encoding runs in a worker when the browser allows it, so it never stalls the page */
let ENC=null;
function encWorker(){if(ENC!==null)return ENC;try{if(typeof OffscreenCanvas==='undefined'||!window.createImageBitmap)throw 0;
 const src="onmessage=async e=>{const d=e.data;try{const c=new OffscreenCanvas(d.b.width,d.b.height);c.getContext('2d').drawImage(d.b,0,0);if(d.b.close)d.b.close();postMessage({id:d.id,blob:await c.convertToBlob({type:'image/png'})});}catch(err){postMessage({id:d.id,blob:null});}}";
 const w=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));w.cb=new Map();w.n=0;w.onmessage=e=>{const f=w.cb.get(e.data.id);w.cb.delete(e.data.id);if(f)f(e.data.blob);};
 w.onerror=()=>{ENC=false;for(const f of w.cb.values())f(null);w.cb.clear();};ENC=w;}catch{ENC=false;}return ENC;}
async function canvasPng(c){const w=encWorker();if(w){try{const b=await createImageBitmap(c);const blob=await new Promise(res=>{const id=++w.n;w.cb.set(id,res);w.postMessage({id,b},[b]);});if(blob)return blob;}catch{}}
 return await new Promise(r=>c.toBlob(r,'image/png'));}
/* rendering a page is paused while you touch, scroll or write, and picked up again afterwards */
const PR={task:null,pre:false};
function pdfInterrupt(all){if(PR.task&&(all||LIVECAM||PR.pre)){try{PR.task.cancel();}catch{}PR.task=null;}}
async function pdfRaster(o,n,px,pre){const pw0=o.pages[n-1][0];const doc=await pdfOpen(o.file);const pg=await doc.getPage(n);const vp=pg.getViewport({scale:px/pw0});
 const c=document.createElement('canvas');c.width=Math.ceil(vp.width);c.height=Math.ceil(vp.height);const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
 const task=pg.render({canvasContext:ctx,viewport:vp});PR.task=task;PR.pre=!!pre;
 try{await task.promise;}catch(e){c.width=c.height=0;return null;}finally{if(PR.task===task)PR.task=null;try{pg.cleanup();}catch{}}
 const blob=await canvasPng(c);c.width=c.height=0;return blob;}
function pdfSet(el,u,px){const img=el.firstElementChild;if(+el.dataset.t>=px&&(img.getAttribute('src')||el._pend))return;el.dataset.t=px;el._pend=1;const tok=el._tok=(el._tok||0)+1;
 const im=new Image();im.alt='';im.draggable=false;im.decoding='async';im.src=u;
 const put=()=>{if(el._tok!==tok)return;el._pend=0;const c=el.firstElementChild;if(c&&c.tagName==='IMG')el.replaceChild(im,c);else el.prepend(im);el.classList.add('ready');};
 if(im.decode)im.decode().then(put,put);else im.onload=put;}
async function pdfShow(el,o,n,px){await pcIndex();const [up,down]=pcBest(o,n,px);
 if(up){const u=await pcGet(pcKey(o,n,up));if(u){pdfSet(el,u,up);return;}}
 if(down&&(+el.dataset.t||0)<down){const u=await pcGet(pcKey(o,n,down));if(u)pdfSet(el,u,down);}
 const blob=await pdfRaster(o,n,px);if(!blob){if(!el.dataset.t&&!PR.task)pdfSoon();return;}const k=pcKey(o,n,px);pcNote(pgKey(o,n),px);pcPut(k,blob);const u=URL.createObjectURL(blob);pcRemember(k,u);pdfSet(el,u,px);}
/* page geometry on screen, from the camera alone */
function pdfVis(g,m){const H=vh(),top=CAM.y+g.y*CAM.z,bot=top+g.h*CAM.z;return bot>-m*H&&top<H*(1+m);}
let pqT=0;function pdfQuick(){const t=performance.now();if(t-pqT<110)return;pqT=t;if(!S.doc||!S.doc.pdfs)return;
 for(const box of pdfLayer.children){const o=box._o;if(!o)continue;for(const g of box._pg){if(!pdfVis(g,2))continue;const el=g.el,img=el.firstElementChild;if(img.getAttribute('src')||el._q)continue;
  const s=PC.widths.get(pgKey(o,g.n));if(!s||!s.size)continue;let best=0;for(const w of s)if(PC.urls.has(pcKey(o,g.n,w))&&w>best)best=w;
  if(best)pdfSet(el,PC.urls.get(pcKey(o,g.n,best)),best);else if(!el._q){el._q=1;const w=Math.max(...s);pcGet(pcKey(o,g.n,w)).then(u=>{el._q=0;if(u&&!img.getAttribute('src'))pdfSet(el,u,w);});}}}}
async function pdfRender(){const d=S.doc;if(!d||!d.pdfs||!d.pdfs.length||LIVECAM)return;if(cur||performance.now()-lastInk<900){clearTimeout(pdfT);pdfT=setTimeout(pdfRender,450);return;}const job=++pdfJob;await pcIndex();if(job!==pdfJob)return;const z=pdfZ(),todo=[];
 for(const box of pdfLayer.children){const o=box._o;if(!o)continue;
  for(const g of box._pg){const el=g.el,img=el.firstElementChild;
   if(!pdfVis(g,3)){if(img.getAttribute('src')||el._pend){el._tok=(el._tok||0)+1;el._pend=0;img.removeAttribute('src');el.dataset.t='';el.classList.remove('ready');}continue;}
   const vis=pdfVis(g,0),near=pdfVis(g,1.5);const px=pdfPx(o,g.n,near?z:pdfMode()?pdfFit():1);
   if(+el.dataset.t>=px*.96&&img.getAttribute('src'))continue;todo.push({el,o,n:g.n,px,pri:vis?0:near?1:2,dist:Math.abs(CAM.y+(g.y+g.h/2)*CAM.z-vh()/2)});}}
 todo.sort((a,b)=>a.pri-b.pri||a.dist-b.dist);
 for(const t of todo){if(job!==pdfJob||S.doc!==d||LIVECAM||cur)return;if(t.pri===2&&!pcBest(t.o,t.n,1)[0]&&!pcBest(t.o,t.n,1)[1])continue;await pdfShow(t.el,t.o,t.n,t.px);}
 if(job===pdfJob&&S.doc===d)pdfPrefetch(d,job);}
/* quietly prepare the pages around the one you are reading, so scrolling on is instant */
async function pdfPrefetch(d,job){const box=pdfLayer.firstElementChild;if(!box||!box._o)return;const o=box._o;
 const mid=box._pg.reduce((b,g)=>Math.abs(CAM.y+(g.y+g.h/2)*CAM.z-vh()/2)<Math.abs(CAM.y+(b.y+b.h/2)*CAM.z-vh()/2)?g:b,box._pg[0]);
 const order=box._pg.map(g=>g.n).sort((a,b)=>Math.abs(a-mid.n)-Math.abs(b-mid.n)).slice(0,25);const z=pdfMode()?pdfFit():1;
 for(const n of order){if(job!==pdfJob||S.doc!==d)return;const px=pdfPx(o,n,z);if(pcBest(o,n,px)[0])continue;
  while(cur||NAV||LIVECAM||camRaf||performance.now()-lastInk<900){await new Promise(r=>setTimeout(r,300));if(job!==pdfJob||S.doc!==d)return;}
  let blob=null;try{blob=await pdfRaster(o,n,px,true);}catch{}if(!blob)continue;const k=pcKey(o,n,px);pcNote(pgKey(o,n),px);await pcPut(k,blob);await new Promise(r=>setTimeout(r,60));}}

/* ================= sync with your own server ================= */
const SYNC={ws:null,st:'off',msg:'',retry:0,t:0,rev:0,once:false,q:{items:new Set(),docs:new Set(),files:new Set()},sent:new Map(),busy:false,loaded:false};
const syncOn=()=>!SIDE&&DB.ok&&S.set.sync&&S.set.sync.on&&S.set.sync.url;
async function syncLoad(){if(SYNC.loaded||!DB.ok)return;SYNC.loaded=true;try{const r=await dbGet('meta','sync');if(r){SYNC.rev=r.rev||0;SYNC.once=!!r.once;for(const k of ['items','docs','files'])(r.q&&r.q[k]||[]).forEach(id=>SYNC.q[k].add(id));}}catch{}}
let syncSaveT=0;function syncSave(){clearTimeout(syncSaveT);syncSaveT=setTimeout(()=>{if(DB.ok)dbPut('meta',[{id:'sync',rev:SYNC.rev,once:SYNC.once,q:{items:[...SYNC.q.items],docs:[...SYNC.q.docs],files:[...SYNC.q.files]}}]).catch(()=>{});},300);}
function syncQueue(kind,ids){if(!syncOn()||!ids.length)return;ids.forEach(id=>SYNC.q[kind].add(id));syncSave();clearTimeout(SYNC.pt);SYNC.pt=setTimeout(syncPush,900);}
function syncState(st,msg){SYNC.st=st;SYNC.msg=msg||'';const el=$('#syncDot');if(el){el.className=st;el.hidden=st==='off';el.title={ok:'Synced with your server',syncing:'Syncing…',connecting:'Connecting to your server…',offline:'Server not reachable — changes are kept and sent later',error:'Sync error: '+(msg||'')}[st]||'';}
 const ln=$('#syncLine');if(ln)ln.textContent=syncLabel();}
const syncLabel=()=>({off:'Not connected',ok:'Synced',syncing:'Syncing…',connecting:'Connecting…',offline:'Server not reachable (will retry)',error:'Error: '+SYNC.msg}[SYNC.st]||'');
function syncUrl(u){u=String(u||'').trim();if(!u)return '';if(/^wss?:\/\//i.test(u))return u;u=u.replace(/^https?:\/\//i,m=>m.toLowerCase()==='https://'?'wss://':'ws://');if(!/^wss?:/.test(u))u=(location.protocol==='https:'?'wss://':'ws://')+u;return u;}
async function syncConnect(){clearTimeout(SYNC.t);if(!syncOn()){syncState('off');return;}await syncLoad();const url=syncUrl(S.set.sync.url);
 if(location.protocol==='https:'&&url.startsWith('ws://')){syncState('error','this app is https, so the server needs an https address (use Tailscale)');return;}
 if(SYNC.ws){try{SYNC.ws.onclose=null;SYNC.ws.close();}catch{}SYNC.ws=null;}
 let ws;try{ws=new WebSocket(url);}catch(e){syncState('error','bad address');return;}SYNC.ws=ws;SYNC.busy=false;syncState('connecting');
 ws.onopen=()=>ws.send(JSON.stringify({t:'hello',code:String(S.set.sync.code||'').trim(),dev:DEVICE,since:SYNC.rev}));
 ws.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch{return;}syncMsg(m).catch(err=>console.warn(err));};
 ws.onerror=()=>{};
 ws.onclose=()=>{if(SYNC.ws!==ws)return;SYNC.ws=null;SYNC.busy=false;if(SYNC.st==='error')return;syncState(syncOn()?'offline':'off');if(syncOn()){const d=Math.min(30000,1500*Math.pow(2,SYNC.retry++));SYNC.t=setTimeout(syncConnect,d);}};}
function syncDisconnect(){clearTimeout(SYNC.t);if(SYNC.ws){try{SYNC.ws.onclose=null;SYNC.ws.close();}catch{}}SYNC.ws=null;syncState('off');}
const syncSend=m=>{if(SYNC.ws&&SYNC.ws.readyState===1){SYNC.ws.send(typeof m==='string'?m:JSON.stringify(m));return true;}return false;};
const SJ=new WeakMap(),stJSON=st=>{let s=SJ.get(st);if(s===undefined){s=JSON.stringify(st);SJ.set(st,s);}return s;};
function docJSON(d){const {strokes,...rest}=d;const r=JSON.stringify(rest);return (r.length>2?r.slice(0,-1)+',':'{')+'"strokes":['+(strokes||[]).map(stJSON).join(',')+']}';}
const newerRec=(a,b)=>{if(!b)return true;const ua=+a.updatedAt||0,ub=+b.updatedAt||0;return ua>ub||(ua===ub&&String(a.dev||'')>String(b.dev||''));};
async function syncMsg(m){
 if(m.t==='error'){syncState('error',m.msg||'refused');try{SYNC.ws.close();}catch{}toast('Sync: '+(m.msg||'refused'));return;}
 if(m.t==='batch'||m.t==='changes'){await syncApply(m);if(m.rev){SYNC.rev=Math.max(SYNC.rev,m.rev);syncSave();}return;}
 if(m.t==='welcome'){SYNC.retry=0;SYNC.rev=Math.max(SYNC.rev,m.rev||0);
  if(!SYNC.once){for(const it of S.items.values())SYNC.q.items.add(it.id);try{for(const id of await dbKeys('docs'))SYNC.q.docs.add(id);for(const f of await dbAll('files'))SYNC.q.files.add(f.id);}catch{}SYNC.once=true;}
  syncSave();syncState('ok');syncPush();return;}
 if(m.t==='ack'){SYNC.busy=false;for(const k of ['items','docs','files'])for(const id of (m.done&&m.done[k])||[]){const sent=SYNC.sent.get(k+':'+id);const curT=k==='items'?(S.items.get(id)||{}).updatedAt:k==='docs'?(S.docs.get(id)||{}).updatedAt:sent;if(sent===undefined||curT===undefined||curT===sent)SYNC.q[k].delete(id);SYNC.sent.delete(k+':'+id);}
  if(m.newer)await syncApply(m.newer);if(m.rev)SYNC.rev=Math.max(SYNC.rev,m.rev);syncSave();const left=SYNC.q.items.size+SYNC.q.docs.size+SYNC.q.files.size;syncState(left?'syncing':'ok');if(left)syncPush();return;}
 if(m.t==='file'&&m.id&&m.data){try{const bin=atob(m.data);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);await dbPut('files',[{id:cleanId(m.id),name:String(m.name||'file.pdf'),type:m.type||'application/pdf',size:u.length,blob:new Blob([u],{type:m.type||'application/pdf'}),createdAt:now()}]);
  PDF.docs.delete(m.id);if(S.doc&&(S.doc.pdfs||[]).some(p=>p.file===m.id)){mountPdfs();}}catch{}}}
async function syncApply(m){const wi=[],wd=[];let cur=false;
 for(const raw of m.items||[]){if(!raw||!TYPES.has(raw.type))continue;const rec=sanitizeItem(raw);rec.dev=raw.dev||'';const loc=S.items.get(rec.id);if(!newerRec(rec,loc))continue;if(dirty.items.has(rec.id))continue;
  S.items.set(rec.id,rec);wi.push(rec);if(S.it&&S.it.id===rec.id){S.it=rec;if(document.activeElement!==$('#pageTitle'))$('#pageTitle').value=rec.title||'';}}
 for(const raw of m.docs||[]){if(!raw||typeof raw.id!=='string')continue;const rec=sanitizeDoc(raw);rec.dev=raw.dev||'';let loc=S.docs.get(rec.id);if(!loc){try{loc=await dbGet('docs',rec.id);}catch{}}if(!newerRec(rec,loc))continue;
  if(S.doc&&S.doc.id===rec.id){if(dirty.docs.has(rec.id)||edActive()||cur)continue;fixDoc(rec);S.docs.set(rec.id,rec);S.doc=rec;cur=true;}else{fixDoc(rec);S.docs.set(rec.id,rec);}wd.push(rec);}
 if(wi.length)await dbPut('items',wi);if(wd.length)await dbPut('docs',wd);
 for(const f of m.files||[]){if(!f||!f.id)continue;let have=null;try{have=await dbGet('files',cleanId(f.id));}catch{}if(!have)syncSend({t:'getfile',id:f.id});}
 if(cur)renderContent();if(wi.length||wd.length){renderAll();if(!S.doc&&S.book)openBook(S.book);bcast({t:'saved',items:wi.map(x=>x.id),docs:wd.map(x=>x.id)});}}
async function syncPush(){if(cur||performance.now()-lastInk<1100){clearTimeout(SYNC.pt);SYNC.pt=setTimeout(syncPush,500);return;}if(!syncOn()||SYNC.busy||!SYNC.ws||SYNC.ws.readyState!==1||SYNC.st==='connecting')return;
 const items=[],docs=[],files=[];let bytes=0;
 for(const id of [...SYNC.q.items].slice(0,300)){const it=S.items.get(id);if(it){items.push(it);SYNC.sent.set('items:'+id,it.updatedAt);}else SYNC.q.items.delete(id);}
 for(const id of [...SYNC.q.docs]){let d=S.docs.get(id);if(!d){try{d=await dbGet('docs',id);}catch{}}if(!d){SYNC.q.docs.delete(id);continue;}docs.push(d);SYNC.sent.set('docs:'+id,d.updatedAt);bytes+=(d.strokes||[]).length+(d.blocks||[]).length;if(docs.length>=20||bytes>4000)break;}
 for(const id of [...SYNC.q.files].slice(0,2)){try{const f=await dbGet('files',id);if(!f){SYNC.q.files.delete(id);continue;}const data=await new Promise(res=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=()=>res(null);r.readAsDataURL(f.blob);});if(data)files.push({id:f.id,name:f.name,type:f.type,data});}catch{}}
 if(!items.length&&!docs.length&&!files.length){syncState('ok');return;}
 SYNC.busy=true;syncState('syncing');if(!syncSend('{"t":"push","items":'+JSON.stringify(items)+',"docs":['+docs.map(docJSON).join(',')+'],"files":'+JSON.stringify(files)+'}'))SYNC.busy=false;setTimeout(()=>{if(SYNC.busy){SYNC.busy=false;syncPush();}},30000);}
addEventListener('online',()=>{if(syncOn()&&!SYNC.ws)syncConnect();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&syncOn()&&!SYNC.ws){SYNC.retry=0;syncConnect();}});

/* ================= split view ================= */
let sideDoc=null;
const sideFrame=$('#sideFrame');
function openSide(id){if(SIDE)return;const it=S.items.get(id);if(!it||it.deleted)return;if(S.it&&S.it.id===id){toast('That page is already open on the left');return;}
 flush(true);sideDoc=id;$('#app').classList.add('split');
 if(sideFrame.dataset.ready==='1')sideFrame.contentWindow.postMessage({t:'open',id},location.origin);else{sideFrame.src='index.html#side-'+id;}
 if(innerWidth>900&&navOpen())setPanes(false,bookOpen());setTimeout(()=>{if(S.doc)sizeStage();},320);syncSplitBtn();}
function closeSide(){sideDoc=null;setActiveSide(false);$('#app').classList.remove('split');setTimeout(()=>{if(S.doc)sizeStage();},60);syncSplitBtn();}
function syncSplitBtn(){const b=$('#vSplit');if(b)b.classList.toggle('on',!!sideDoc);}
async function splitToggle(){if(sideDoc){closeSide();return;}if(!S.it){toast('Open a page first');return;}
 const sib=S.it.type==='page'?kids(S.it.parentId,['page']):[];const i=sib.indexOf(S.it);const next=sib[i+1]||sib[i-1];
 if(next)openSide(next.id);else{const v=await pickPage('Open which page on the right?',S.it.id);if(v)openSide(v);}}
async function pickPage(title,exclude){const opts=[];for(const b of [...S.items.values()].filter(x=>x.type==='book'&&!x.deleted)){for(const s of kids(b.id,['section'])){opts.push({id:s.id,label:(s.title||'Untitled section')+' (summary)',sub:b.title||'',color:s.color,icon:'<span style="display:inline-block;width:6px;height:18px;border-radius:3px;background:var(--c)"></span>'});
  for(const p of kids(s.id,['page']))opts.push({id:p.id,label:'\u00a0\u00a0\u00a0'+(p.title||'Untitled page'),sub:b.title||'',color:s.color,icon:ic('page')});}}
 return choose(title,opts.filter(o=>o.id!==exclude));}
addEventListener('message',async e=>{if(e.origin!==location.origin)return;const m=e.data||{};
 if(!SIDE){if(m.t==='side-ready'){sideFrame.dataset.ready='1';toSide({t:'tool',v:S.tool});if(S.read)toSide({t:'read',v:true});if(sideDoc&&m.id!==sideDoc)sideFrame.contentWindow.postMessage({t:'open',id:sideDoc},location.origin);}
  else if(m.t==='side-opened')sideDoc=m.id;
  else if(m.t==='side-active'){setActiveSide(true);autoHideNav();}
  else if(m.t==='side-close')closeSide();
  else if(m.t==='side-swap'){const left=S.it&&S.it.id;sideDoc=null;await flush(true);S.docs.delete(m.id);await openDoc(m.id);if(left){sideDoc=left;$('#app').classList.add('split');syncSplitBtn();sideFrame.contentWindow.postMessage({t:'open',id:left},location.origin);}}}
 else{if(m.t==='open'){S.docs.delete(m.id);await flush(true);await openDoc(m.id);}
  else if(m.t==='tool'){if(S.tool!==m.v)setTool(m.v);}
  else if(m.t==='read'){S.read=!!m.v;applyRead();}
  else if(m.t==='ribbon'){const anchor={getBoundingClientRect:()=>m.rect};if(m.c)cmd(m.c);else if(m.a)action(m.a,anchor);}
  else if(m.t==='change'){const el=document.getElementById(m.id);if(el){el.value=m.value;el.dispatchEvent(new Event('change',{bubbles:true}));}}
  else if(m.t==='pdf'){insertPdf(m.file);}
  else if(m.t==='files'){const c=viewSpot();(m.files||[]).forEach((f,i)=>addImageFile(f,c.x+i*28,c.y+i*28));}}});
if(SIDE){const ping=()=>parent.postMessage({t:'side-active'},location.origin);document.addEventListener('pointerdown',ping,true);document.addEventListener('focusin',ping,true);}
if(!SIDE){const bar=$('#splitBar');bar.addEventListener('pointerdown',e=>{e.preventDefault();const app=$('#app');app.classList.add('resizing');const w0=$('#split').offsetWidth,x0=e.clientX;
 const mv=ev=>{const w=clamp(w0-(ev.clientX-x0),280,innerWidth-360);document.documentElement.style.setProperty('--splitw',w+'px');};
 const upf=()=>{app.classList.remove('resizing');removeEventListener('pointermove',mv);removeEventListener('pointerup',upf);S.ui.splitw=$('#split').offsetWidth;saveUI();if(S.doc)sizeStage();};
 addEventListener('pointermove',mv);addEventListener('pointerup',upf);});
 if(S.ui.splitw)document.documentElement.style.setProperty('--splitw',S.ui.splitw+'px');}
if(SIDE){const chip=document.createElement('div');chip.id='sideChip';chip.append($('#navBtn'),$('#sideSwap'),$('#sideClose'));wrap.appendChild(chip);
 $('#sideClose').addEventListener('click',async()=>{await flush(true);parent.postMessage({t:'side-close'},location.origin);});
 $('#sideSwap').addEventListener('click',async()=>{if(!S.it)return;await flush(true);parent.postMessage({t:'side-swap',id:S.it.id},location.origin);});}

/* ================= installable app ================= */
let installEvt=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIPad=()=>/iPad/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;const b=$('#instBtn');if(b)b.hidden=false;});
addEventListener('appinstalled',()=>{installEvt=null;const b=$('#instBtn');if(b)b.hidden=true;toast('Installed. Open Shadow Note from your Start menu or desktop.');});
async function installApp(){if(installEvt){installEvt.prompt();try{await installEvt.userChoice;}catch{}installEvt=null;}
 else if(isIPad())dialog(`<h3>Install on iPad</h3><p>In Safari, tap the Share button, then <b>Add to Home Screen</b>. Shadow Note then opens full screen from its own icon and works without internet.</p><div class="btns"><button class="btn pri" data-v="no">OK</button></div>`);}
function setupApp(){const note=$('#fileNote'),b=$('#instBtn');
 if(standalone()){if(note)note.textContent='Installed app · works offline · notes are saved on this device. Export a backup now and then.';}
 else if(isIPad()&&location.protocol==='https:'&&!/claude\.ai|claudeusercontent/.test(location.hostname)){if(b)b.hidden=false;}
 try{if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1'))navigator.serviceWorker.register('sw.js').catch(()=>{});}catch{}
 try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persisted().then(p=>{if(!p)navigator.storage.persist().catch(()=>{});}).catch(()=>{});}catch{}}

/* ================= sample content ================= */
function seed(){const P=(h,id)=>`<div dir="auto" data-id="${id||uid()}">${h}</div>`;const T=(on,h)=>`<div dir="auto" data-id="${uid()}"><span class="todo" contenteditable="false" data-on="${on}"></span>${h}</div>`;
 const bag=addItem('bag',null,{title:'Start here',color:'#9d6ef0'});const grp=addItem('group',bag.id,{title:'Guides',color:'#43c6cf'});
 const book=addItem('book',grp.id,{title:'How Shadow Note works',color:'#f2c94c'});const sec=addItem('section',book.id,{title:'Basics',color:'#f2c94c'});
 const p1=addItem('page',sec.id,{title:'Welcome'});const p2=addItem('page',sec.id,{title:'Pen, ruler and shapes'});
 const sec2=addItem('section',book.id,{title:'Try it',color:'#4f8ff7'});const p3=addItem('page',sec2.id,{title:'Scratch page'});
 const bidi=uid(),penId=uid();
 const d1=newDoc(p1.id);d1.blocks=[{id:uid(),x:104,y:146,w:640,html:`<h1 dir="auto" data-id="${uid()}">Welcome to Shadow Note</h1>`+P('Bags hold books, books hold coloured sections, and sections hold pages. Same idea as OneNote, one level deeper.')+P('اكتب بالعربي وبيصير السطر على اليمين لحاله.',bidi)+P('English lines stay on the left, even inside the same box.')+P('<br>')+`<h3 dir="auto" data-id="${uid()}">Try these</h3>`+T(1,'Tap a book to open its sections and pages')+T(0,'Click a section’s name to open its summary and pinned links')+T(0,'Put the cursor in a line, press Home › Copy link, then paste it in a summary')+T(0,'Draw › pick a pen. Hold the pen still at the end of a line to straighten it')+T(0,'View › rule lines and A4 guides')+P('<br>')+P('This bag is a sample guide. Delete it whenever you like.')}];
 d1.strokes=[{id:uid(),t:'hl',c:'#ffe14d',w:22,p:[104,175,.5,240,174,.5,370,175,.5,486,174,.5]}];
 const d2=newDoc(p2.id);const wave=[];for(let i=0;i<=60;i++){const x=72+i*8;wave.push(x,f1(420+Math.sin(i/5)*16),Math.round((.35+.45*Math.sin(i/60*Math.PI))*100)/100);}
 d2.blocks=[{id:uid(),x:104,y:146,w:640,html:`<h2 dir="auto" data-id="${penId}">Pen, ruler and shapes</h2>`+P('On iPad your Apple Pencil always draws and your finger scrolls. Pinch with two fingers to zoom.')+P('Hold the pen still for half a second at the end of a stroke and it snaps into a straight line.')+P('Draw › Ruler puts a ruler on the page. Drag it with a finger, turn it with two fingers or the mouse wheel. Draw along its edge for a perfectly straight line.')+P('Tap a pen you have already chosen to change its colour and thickness.')}];
 d2.strokes=[{id:uid(),t:'pen',c:'#4f8ff7',w:2.6,p:wave},{id:uid(),t:'pen',c:'#e5534b',w:2.2,s:1,p:[72,500,.5,560,500,.5]},{id:uid(),t:'pen',c:'auto',w:2,s:1,p:[600,380,.5,700,380,.5,700,470,.5,600,470,.5,600,380,.5]}];
 const ds=newDoc(sec.id);ds.blocks=[{id:uid(),x:104,y:146,w:640,html:P('<b>Summary</b>')+P('This section explains how the satchel is organised and how to write with the pen. The pinned link above jumps straight to the Arabic line on the Welcome page.')}];
 sec.links=[{id:uid(),p:p1.id,b:bidi,label:'اكتب بالعربي وبيصير السطر على اليمين لحاله.'}];markItem(sec);
 for(const d of [d1,d2,ds,newDoc(p3.id),newDoc(sec2.id)]){S.docs.set(d.id,d);markDoc(d);}
 S.ui.book=book.id;S.ui.doc=p1.id;saveUI();}

/* ================= start ================= */
(async function init(){S.set.theme=lsGet('sn-theme',S.set.theme)||'night';if(S.set.theme==='dark'&&!lsGet('sn-v2',false))S.set.theme='night';lsSet('sn-v2',true);applyTheme();ribbon();
 try{DB.db=await idbOpen();DB.ok=true;}catch(e){DB.ok=false;}
 if(DB.ok){try{const [items,meta]=await Promise.all([dbAll('items'),dbAll('meta')]);for(const it of items)S.items.set(it.id,it);const st=meta.find(m=>m.id==='settings');if(st&&st.v){S.set=Object.assign(JSON.parse(JSON.stringify(DEF)),st.v,{paper:Object.assign({...DEF.paper},st.v.paper||{})});if(!st.v.v2){S.set.theme='night';S.set.accent='slate';S.set.v2=true;markSet();}if(!st.v.v3){S.set.pens.forEach(p=>{if(p.w<3)p.w=3.5;else if(p.w<4.5)p.w=5;});S.set.v3=true;markSet();}}}catch(e){console.warn(e);}}
 applyTheme();
 if(!SIDE&&![...S.items.values()].some(i=>!i.deleted))seed();
 ribbon();
 const tab=['home','insert','draw','view'].includes(S.ui.tab)?S.ui.tab:'home';$$('.tab').forEach(x=>x.classList.toggle('on',x.dataset.tab===tab));$$('#tools .tp').forEach(p=>p.classList.toggle('on',p.dataset.tab===tab));
 if(!SIDE&&innerWidth>900){$('#app').classList.toggle('no-nav',!!S.ui.noNav);$('#app').classList.toggle('no-book',!!S.ui.noBook);}
 status(DB.ok?'ok':'mem');if(!DB.ok)setTimeout(()=>toast('This browser blocked storage here — notes will be lost on reload. Use File › Export backup.'),800);
 S.book=S.ui.book&&S.items.get(S.ui.book)&&!S.items.get(S.ui.book).deleted?S.ui.book:null;
 const want=SIDE?location.hash.slice(6):S.ui.doc;const docId=want&&S.items.get(want)&&!S.items.get(want).deleted?want:null;
 renderAll();if(docId)await openDoc(docId);else if(S.book)openBook(S.book);else renderPage();
 if(!SIDE&&innerWidth<=900&&!S.doc)$('#app').classList.add('drawer');
 S.read=!SIDE&&!!S.ui.read;applyRead();setTool('type');if(!SIDE){setupApp();if(syncOn())syncConnect();}renderNavBtn();window.__sn={TPLS,S,DB,CAM,dbg:()=>[vw(),vh(),zLim()],openDoc,flush,undo,setZoom,newDoc,addItem,markDoc,uid,renderContent};if(SIDE)parent.postMessage({t:'side-ready',id:docId},location.origin);})();
}
