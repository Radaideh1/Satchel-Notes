/* ================= print and PDF =================
   Uses the A4 grid: only A4 pages with something on them are kept, in order down each
   column and then across (1 3 5 / 2 4 6). A PDF page document prints all its pages with your notes. */
const XK=2;
function xCells(){const d=S.doc;if(!d)return [];
 if(pdfMode()){const o=d.pdfs[0];return pdfRects().map((q,i)=>({x:q.x,y:q.y,w:q.w,h:q.h,pw:o.pages[i][0],ph:o.pages[i][1],n:i+1,pdf:1}));}
 const pw=pageW(),ph=pageH(),cols=Math.ceil(S.W/pw),rows=Math.ceil(S.H/ph),used=new Set();
 const add=(x0,y0,x1,y1)=>{if(x1<=x0||y1<=y0)return;const c0=Math.max(0,Math.floor(x0/pw)),c1=Math.min(cols-1,Math.floor((x1-.01)/pw)),r0=Math.max(0,Math.floor(y0/ph)),r1=Math.min(rows-1,Math.floor((y1-.01)/ph));
  for(let c=c0;c<=c1;c++)for(let r=r0;r<=r1;r++)used.add(c*rows+r);};
 for(const st of d.strokes){const b=bbox(st);add(b[0],b[1],b[2],b[3]);}
 for(const b of d.blocks){const el=blkEl(b.id);if(el&&!el.textContent.trim()&&!el.querySelector('.todo,img'))continue;add(b.x,b.y,b.x+b.w,b.y+blkH(b.id));}
 for(const o of d.images){const r=rotBB(o);add(r[0],r[1],r[2],r[3]);}
 for(const o of d.pdfs||[])add(o.x,o.y,o.x+o.w,o.y+pdfHeight(o)+36);
 const out=[],pt=pw>ph?[PTA.h,PTA.w]:[PTA.w,PTA.h];
 for(let c=0;c<cols;c++)for(let r=0;r<rows;r++){const i=c*rows+r;if(used.has(i))out.push({x:c*pw,y:r*ph,w:pw,h:ph,pw:pt[0],ph:pt[1],n:i+1});}
 return out;}
const PTA={w:595.28,h:841.89};
function rotBB(o){if(!o.r)return [o.x,o.y,o.x+o.w,o.y+o.h];const a=o.r*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a)),cx=o.x+o.w/2,cy=o.y+o.h/2,hw=(o.w*c+o.h*s)/2,hh=(o.w*s+o.h*c)/2;return [cx-hw,cy-hh,cx+hw,cy+hh];}
const xHit=(b,c)=>b[0]<c.x+c.w&&b[2]>c.x&&b[1]<c.y+c.h&&b[3]>c.y;
/* colours on white paper: light greys and white turn dark, everything else stays */
function rgbOf(s){const m=/rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+))?/.exec(s);if(m)return [+m[1],+m[2],+m[3],m[4]==null?1:+m[4]];if(/^#[0-9a-f]{6}$/i.test(s)){const n=parseInt(s.slice(1),16);return [n>>16&255,n>>8&255,n&255,1];}return null;}
function inkFor(c,white){if(!white)return c;const v=rgbOf(c);if(!v)return c;const [r,g,b,a]=v,mx=Math.max(r,g,b)/255,mn=Math.min(r,g,b)/255,L=(mx+mn)/2,sat=mx===mn?0:(mx-mn)/(1-Math.abs(2*L-1));
 if(L>.7&&sat<.35)return a<1?`rgba(29,29,31,${a})`:'#1d1d1f';if(L>.78){const k=.55;return `rgba(${Math.round(r*k)},${Math.round(g*k)},${Math.round(b*k)},${a})`;}return c;}
/* the maths templates are drawn for dark paper: on white they are turned round like the screen does */
const HUE=[-.574,1.43,.144,.426,.43,.144,.426,1.43,-.856];
function invCol(r,g,b){r=255-r;g=255-g;b=255-b;return [HUE[0]*r+HUE[1]*g+HUE[2]*b,HUE[3]*r+HUE[4]*g+HUE[5]*b,HUE[6]*r+HUE[7]*g+HUE[8]*b].map(v=>Math.round(clamp(v,0,255)));}
function invSvg(src){let s;try{s=decodeURIComponent(escape(atob(src.split(',')[1])));}catch{return src;}
 s=s.replace(/#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z])/gi,(m,h)=>{if(h.length===3)h=h.replace(/./g,x=>x+x);const n=parseInt(h,16),c=invCol(n>>16&255,n>>8&255,n&255);return '#'+((1<<24)|(c[0]<<16)|(c[1]<<8)|c[2]).toString(16).slice(1);})
  .replace(/(rgba?\()\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/gi,(m,p,r,g,b)=>p+invCol(+r,+g,+b).join(','));return svgUrl(s);}
async function xImg(src,cache){let p=cache.get(src);if(!p){p=(async()=>{const im=new Image();im.src=src;try{await im.decode();}catch{}return im;})();cache.set(src,p);}return p;}
function xRules(ctx,c){const p=S.doc.paper,r=RULES[p.rule]||RULES.none;if(!r.k)return;const sp=r.sp,col=RULE_COLORS[p.color]||RULE_COLORS.blue;ctx.fillStyle=col;
 const y0=Math.floor(c.y/sp)*sp,x0=Math.floor(c.x/sp)*sp;
 if(r.k==='dots'){for(let y=y0;y<c.y+c.h;y+=sp)for(let x=x0;x<c.x+c.w;x+=sp){ctx.beginPath();ctx.arc(x+1.5,y+1.5,1.5,0,7);ctx.fill();}return;}
 for(let y=y0;y<c.y+c.h;y+=sp)ctx.fillRect(c.x,y+sp-1,c.w,1);
 if(r.k==='grid')for(let x=x0;x<c.x+c.w;x+=sp)ctx.fillRect(x+sp-1,c.y,1,c.h);
 if(r.k==='lines'&&p.margin!==false&&!p.a4){ctx.fillStyle='rgba(229,83,75,.5)';ctx.fillRect(52,c.y,1.5,c.h);}}
async function xPdfs(ctx,c,k,job){const d=S.doc;const hdr=S.it&&S.it.kind==='pdf'?0:36;
 for(const o of d.pdfs||[]){let y=o.y+hdr;for(let i=0;i<o.pages.length;i++){const h=o.pages[i][1]*o.w/o.pages[i][0];const b=[o.x,y,o.x+o.w,y+h];y+=h+PDF_GAP;if(!xHit(b,c))continue;
  const key=o.file+'|'+i;let cv=job.pdf.get(key);
  if(!cv){try{const doc=await pdfOpen(o.file),pg=await doc.getPage(i+1),vp=pg.getViewport({scale:o.w*k/o.pages[i][0]});cv=document.createElement('canvas');cv.width=Math.ceil(vp.width);cv.height=Math.ceil(vp.height);
    await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;}catch(e){console.warn(e);cv=null;}
   job.pdf.set(key,cv);if(job.pdf.size>3)job.pdf.delete(job.pdf.keys().next().value);}
  ctx.fillStyle='#fff';ctx.fillRect(b[0],b[1],o.w,h);if(cv)ctx.drawImage(cv,b[0],b[1],o.w,h);}}}
async function xImages(ctx,c,back,white,job){const light=white||view.classList.contains('lightpaper');
 for(const o of S.doc.images){if(!!o.back!==back||!xHit(rotBB(o),c))continue;let src=o.src;if(o.tpl&&!o.keep&&light)src=invSvg(src);const im=await xImg(src,job.img);if(!im.naturalWidth&&!/svg/.test(src.slice(0,30)))continue;
  ctx.save();ctx.translate(o.x+o.w/2,o.y+o.h/2);if(o.r)ctx.rotate(o.r*Math.PI/180);try{ctx.drawImage(im,-o.w/2,-o.h/2,o.w,o.h);}catch{}ctx.restore();}}
/* text is drawn word by word where the page lays it out, so wrapping, lists and headings match the screen */
function xTexts(ctx,c,white){const sr=stage.getBoundingClientRect(),z=sr.width/(stage.offsetWidth||1)||CAM.z;const at=r=>({x:(r.left-sr.left)/z,y:(r.top-sr.top)/z,w:r.width/z,h:r.height/z});
 const CS=new Map(),cs=el=>{let s=CS.get(el);if(!s){s=getComputedStyle(el);CS.set(el,s);}return s;};const rg=document.createRange();
 const word=(node,i,j,st)=>{rg.setStart(node,i);rg.setEnd(node,j);const rs=rg.getClientRects();if(!rs.length)return null;
  if(rs.length>1&&j-i>1){/* mixed Arabic and Latin, or a word broken over two lines: split into runs so Arabic letters stay joined */
   const s=node.data.slice(i,j),RE=/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]+|[^\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]+/g;let m,runs=[];while((m=RE.exec(s)))runs.push([i+m.index,i+m.index+m[0].length]);
   if(runs.length>1){for(const [a,b] of runs)word(node,a,b,st);return null;}if(/[\u0590-\u08ff]/.test(s)){rg.setStart(node,i);rg.setEnd(node,j);}else{for(let q=i;q<j;q++)word(node,q,q+1,st);return null;}}
  const r=at(rs[0]);if(r.x>c.x+c.w||r.x+r.w<c.x||r.y>c.y+c.h||r.y+r.h<c.y)return r;const t=node.data.slice(i,j),m=ctx.measureText(t),asc=m.fontBoundingBoxAscent||st.sz*.8,dsc=m.fontBoundingBoxDescent||st.sz*.22;
  const by=r.y+(r.h-(asc+dsc))/2+asc;if(st.bg){ctx.fillStyle=st.bg;ctx.fillRect(r.x,r.y,r.w,r.h);ctx.fillStyle=st.col;}
  const sx=m.width>0&&Math.abs(m.width-r.w)>1?r.w/m.width:1;if(sx!==1){ctx.save();ctx.translate(r.x,by);ctx.scale(sx,1);ctx.fillText(t,0,0);ctx.restore();}else ctx.fillText(t,r.x,by);
  if(st.ul||st.lt){ctx.fillRect(r.x,st.ul?by+st.sz*.12:by-st.sz*.3,r.w,Math.max(1,st.sz/16));}return r;};
 const run=root=>{const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while((n=tw.nextNode())){if(!/\S/.test(n.data))continue;const el=n.parentElement;const s=cs(el);
  const st={sz:parseFloat(s.fontSize)||16,col:inkFor(s.color,white),ul:/underline/.test(s.textDecorationLine),lt:/line-through/.test(s.textDecorationLine),bg:(el.tagName==='MARK'||el.style.backgroundColor)&&!/transparent|rgba\(0, 0, 0, 0\)/.test(s.backgroundColor)?s.backgroundColor:null};
  ctx.font=`${s.fontStyle} ${s.fontWeight} ${st.sz}px ${s.fontFamily}`;ctx.fillStyle=st.col;const re=/\S+/g;let m;while((m=re.exec(n.data)))word(n,m.index,m.index+m[0].length,st);}
  /* list markers, to-do boxes and quote bars */
  root.querySelectorAll('li').forEach(li=>{const s=cs(li),tw2=document.createTreeWalker(li,NodeFilter.SHOW_TEXT);let t;while((t=tw2.nextNode())&&!/\S/.test(t.data));const lr=at(li.getBoundingClientRect());let by=lr.y+parseFloat(s.lineHeight||28)*.72;
   if(t){const k=t.data.search(/\S/);rg.setStart(t,k);rg.setEnd(t,k+1);const rr=rg.getClientRects()[0];if(rr){const q=at(rr);by=q.y+q.h*.78;}}
   const ol=li.parentElement&&li.parentElement.tagName==='OL',rtl=s.direction==='rtl',sz=parseFloat(s.fontSize)||16;ctx.font=`400 ${sz}px ${s.fontFamily}`;ctx.fillStyle=inkFor(s.color,white);
   const mk=ol?[...li.parentElement.children].indexOf(li)+1+'.':'•';ctx.textAlign=rtl?'left':'right';ctx.fillText(mk,rtl?lr.x+lr.w+sz*.35:lr.x-sz*.35,by);ctx.textAlign='left';});
  root.querySelectorAll('.todo').forEach(el=>{const r=at(el.getBoundingClientRect()),on=el.dataset.on==='1';ctx.lineWidth=1.6;ctx.strokeStyle=inkFor(cs(el).borderTopColor,white);ctx.beginPath();ctx.roundRect?ctx.roundRect(r.x,r.y,r.w,r.h,3):ctx.rect(r.x,r.y,r.w,r.h);
   if(on){ctx.fillStyle=cs(el).backgroundColor;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(r.x+r.w*.22,r.y+r.h*.53);ctx.lineTo(r.x+r.w*.42,r.y+r.h*.72);ctx.lineTo(r.x+r.w*.8,r.y+r.h*.3);}ctx.stroke();});
  root.querySelectorAll('blockquote').forEach(el=>{const r=at(el.getBoundingClientRect()),s=cs(el);ctx.fillStyle=s.borderInlineStartColor||s.borderLeftColor;ctx.fillRect(s.direction==='rtl'?r.x+r.w-3:r.x,r.y,3,r.h);});};
 ctx.textBaseline='alphabetic';ctx.textAlign='left';ctx.direction='ltr';
 for(const b of S.doc.blocks){if(!xHit([b.x,b.y,b.x+b.w,b.y+blkH(b.id)],c))continue;const el=blkEl(b.id);const ed=el&&el.querySelector('.ed');if(ed)run(ed);}
 if(!view.classList.contains('pdfdoc')){const ph=$('#pageHead');if(ph&&ph.offsetParent){const r=at(ph.getBoundingClientRect());if(xHit([r.x,r.y,r.x+r.w,r.y+r.h],c)){const ti=$('#pageTitle');
  if(ti&&ti.value.trim()){const s=cs(ti),ir=at(ti.getBoundingClientRect()),sz=parseFloat(s.fontSize)||24;ctx.font=`${s.fontStyle} ${s.fontWeight} ${sz}px ${s.fontFamily}`;ctx.fillStyle=inkFor(s.color,white);
   const rtl=getComputedStyle(ti).direction==='rtl'||/[֐-ࣿ]/.test(ti.value.trim()[0]);ctx.textAlign=rtl?'right':'left';ctx.fillText(ti.value,rtl?ir.x+ir.w-parseFloat(s.paddingRight||0):ir.x+parseFloat(s.paddingLeft||0),ir.y+ir.h/2+sz*.35);ctx.textAlign='left';}
  const dt=$('#pageDate');if(dt)run(dt);}}}}
function xInk(ctx,c,white){const list=[];for(const st of S.doc.strokes){if(!xHit(bbox(st),c))continue;if(white&&st.c!=='auto'){const m=inkFor(safeColor(st.c),true);list.push(m!==safeColor(st.c)?{...st,c:m}:st);}else list.push(st);}
 if(!list.length)return;const was=TL.auto;if(white)TL.auto='#1d1d1f';try{tlPaint(ctx,list);}finally{TL.auto=was;ctx.globalAlpha=1;}}
async function xPage(c,o,job){const k=c.pdf?XK*794/c.w:XK;
 const cv=document.createElement('canvas');cv.width=Math.round(c.w*k);cv.height=Math.round(c.h*k);const ctx=cv.getContext('2d');
 ctx.fillStyle=o.white?'#ffffff':(getComputedStyle(view).backgroundColor||'#1e1e1e');ctx.fillRect(0,0,cv.width,cv.height);
 ctx.setTransform(k,0,0,k,-c.x*k,-c.y*k);ctx.save();ctx.beginPath();ctx.rect(c.x,c.y,c.w,c.h);ctx.clip();
 if(o.rules&&!c.pdf)xRules(ctx,c);await xPdfs(ctx,c,k,job);await xImages(ctx,c,true,o.white,job);xTexts(ctx,c,o.white);await xImages(ctx,c,false,o.white,job);xInk(ctx,c,o.white);ctx.restore();return cv;}
/* a small PDF writer: one JPEG picture per page */
function pdfStr(s){let h='FEFF';for(const ch of s){const u=ch.codePointAt(0);if(u>0xffff){const v=u-0x10000;h+=(0xd800+(v>>10)).toString(16).padStart(4,'0')+(0xdc00+(v&1023)).toString(16).padStart(4,'0');}else h+=u.toString(16).padStart(4,'0');}return '<'+h.toUpperCase()+'>';}
async function makePdf(pages,title){const enc=new TextEncoder(),parts=[],offs=[];let len=0;const push=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);len+=b.length;};
 const obj=(n,body,stream)=>{offs[n]=len;push(`${n} 0 obj\n`);push(body);if(stream){push('\nstream\n');push(stream);push('\nendstream');}push('\nendobj\n');};
 push('%PDF-1.4\n');push(new Uint8Array([37,226,227,207,211,10]));const N=pages.length,f=v=>(+v).toFixed(2);
 obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${N}/Kids[${pages.map((p,i)=>`${4+i*3} 0 R`).join(' ')}]>>`);obj(3,`<</Title ${pdfStr(title||'Shadow Note')}/Producer (Shadow Note)>>`);
 for(let i=0;i<N;i++){const p=pages[i],a=4+i*3,jpg=new Uint8Array(await p.blob.arrayBuffer()),cs=enc.encode(`q ${f(p.pw)} 0 0 ${f(p.ph)} 0 0 cm /Im0 Do Q`);
  obj(a,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${f(p.pw)} ${f(p.ph)}]/Resources<</XObject<</Im0 ${a+2} 0 R>>/ProcSet[/PDF/ImageC]>>/Contents ${a+1} 0 R>>`);
  obj(a+1,`<</Length ${cs.length}>>`,cs);obj(a+2,`<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>`,jpg);}
 const n=4+N*3,x=len;let t=`xref\n0 ${n}\n0000000000 65535 f \n`;for(let i=1;i<n;i++)t+=String(offs[i]).padStart(10,'0')+' 00000 n \n';push(t+`trailer\n<</Size ${n}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF\n`);
 return new Blob(parts,{type:'application/pdf'});}
const isTouchDev=()=>/iPad|iPhone|Android/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let XP=null;
function xClear(){if(!XP)return;XP.job.dead=true;for(const u of XP.urls)URL.revokeObjectURL(u);const pr=$('#printRoot');if(pr)pr.remove();XP=null;}
async function openExport(anchor){if(!S.doc){toast('Open a page first');return;}closePops();xClear();await (typeof flush==='function'?flush(true):0);
 const o={white:S.ui.xWhite!==false,rules:S.ui.xRules!==false};const pop=document.createElement('div');pop.className='pop rpop xpop';document.body.appendChild(pop);
 const title=(S.it&&S.it.title||'').trim()||'Shadow Note';
 pop.innerHTML=`<div class="lbl">Print or save as PDF</div><div class="xinfo"></div>
  <label class="xrow"><input type="checkbox" data-xo="white"${o.white?' checked':''}><span>White paper, dark ink</span></label>${pdfMode()?'':`<label class="xrow"><input type="checkbox" data-xo="rules"${o.rules?' checked':''}><span>Rule lines</span></label>`}
  <div class="xthumbs"></div><div class="xbar"><i></i></div><div class="xst"></div>
  <div class="xbtns"><button class="btn" data-x="print" disabled>Print</button><button class="btn pri" data-x="pdf" disabled>Save PDF</button></div>`;
 const r=anchor.getBoundingClientRect();place(pop,Math.max(8,r.left-120),r.bottom+6);
 const go=async()=>{if(XP)XP.job.dead=true;for(const u of (XP&&XP.urls)||[])URL.revokeObjectURL(u);const pr=$('#printRoot');if(pr)pr.remove();
  const cells=xCells(),job={pdf:new Map(),img:new Map(),dead:false};XP={job,urls:[],pdf:null,pages:[],title};const info=$('.xinfo',pop),st=$('.xst',pop),bar=$('.xbar i',pop),th=$('.xthumbs',pop);
  $$('[data-x]',pop).forEach(b=>b.disabled=true);th.innerHTML='';bar.style.width='0';
  if(!cells.length){info.textContent='Nothing written on the A4 pages yet.';st.textContent='';return;}
  info.innerHTML=pdfMode()?`All <b>${cells.length}</b> page${cells.length>1?'s':''} of this PDF, with your notes.`:`<b>${cells.length}</b> A4 page${cells.length>1?'s':''} with writing, in order down each column: 1 3 5 / 2 4 6. Empty pages are left out.`;
  for(let i=0;i<cells.length;i++){if(job.dead||!pop.isConnected){job.dead=true;return;}st.textContent=`Preparing page ${i+1} of ${cells.length}…`;
   const cv=await xPage(cells[i],o,job);if(job.dead)return;const blob=await new Promise(res=>cv.toBlob(res,'image/jpeg',.9));
   XP.pages.push({blob,w:cv.width,h:cv.height,pw:cells[i].pw,ph:cells[i].ph});
   const t=document.createElement('canvas'),tw=74;t.width=tw;t.height=Math.round(tw*cv.height/cv.width);t.getContext('2d').drawImage(cv,0,0,t.width,t.height);cv.width=cv.height=0;
   const f=document.createElement('div');f.className='xth';f.innerHTML=`<img alt="" src="${t.toDataURL('image/jpeg',.7)}"><span>${i+1}${pdfMode()?'':` <i>· A4 ${cells[i].n}</i>`}</span>`;th.appendChild(f);bar.style.width=((i+1)/cells.length*100)+'%';
   await new Promise(r=>setTimeout(r,0));}
  if(job.dead)return;st.textContent='Making the PDF…';bar.style.width='100%';XP.pdf=await makePdf(XP.pages,title);if(job.dead)return;
  /* pictures for printing, ready before the button is pressed */
  const root=document.createElement('div');root.id='printRoot';for(const p of XP.pages){const u=URL.createObjectURL(p.blob);XP.urls.push(u);const im=document.createElement('img');im.src=u;root.appendChild(im);}document.body.appendChild(root);
  const ps=$('#printPage')||document.head.appendChild(Object.assign(document.createElement('style'),{id:'printPage'}));const l=XP.pages[0].pw>XP.pages[0].ph;ps.textContent=`@page{size:${pdfMode()?'auto':'A4 '+(l?'landscape':'portrait')};margin:0}`;
  await Promise.all([...root.querySelectorAll('img')].map(im=>im.decode().catch(()=>{})));
  st.textContent=`Ready · ${XP.pages.length} page${XP.pages.length>1?'s':''} · ${XP.pdf.size<1048576?Math.max(1,Math.round(XP.pdf.size/1024))+' KB':(Math.round(XP.pdf.size/104857.6)/10)+' MB'}`;$$('[data-x]',pop).forEach(b=>b.disabled=false);};
 pop.addEventListener('change',e=>{const x=e.target.closest('[data-xo]');if(!x)return;o[x.dataset.xo]=x.checked;if(x.dataset.xo==='white')S.ui.xWhite=x.checked;else S.ui.xRules=x.checked;saveUI();go();});
 pop.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b||b.disabled||!XP||!XP.pdf)return;
  if(b.dataset.x==='print'){try{window.print();}catch{toast('Printing is not available here — use Save PDF and print from there');}return;}
  const name=(XP.title.replace(/[\\/:*?"<>|#%&{}$!'@+`=]/g,' ').replace(/\s+/g,' ').trim()||'Shadow Note')+'.pdf',file=new File([XP.pdf],name,{type:'application/pdf'});
  const dl=()=>{const u=URL.createObjectURL(XP.pdf);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);toast('PDF saved');};
  if(isTouchDev()&&navigator.canShare&&navigator.canShare({files:[file]})){navigator.share({files:[file],title:XP.title}).catch(err=>{if(err&&err.name!=='AbortError')dl();});}else dl();});
 go();}
