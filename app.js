const $=id=>document.getElementById(id);
const cam=$('cam'),work=$('work'),frameEl=$('frame'),hint=$('hint'),scanBtn=$('scan');
let stream=null,zoom=1,frame=null,stillImg=null,lastShot=null,look='Original',suggestions=[],sugIdx=0,ratio=4/3,facing='environment',exposure=1,adj={b:100,c:100,s:100},frameStyle='branca';
const LOOKS={Original:'none',CINE:'contrast(1.15) saturate(.85) sepia(.25) hue-rotate(-8deg)',HONEY:'sepia(.45) saturate(1.2) brightness(1.05) contrast(1.05)',SIENNA:'sepia(.7) contrast(1.1) brightness(.95)',ARC:'saturate(1.5) contrast(1.2) hue-rotate(10deg) brightness(1.08)'};
const ZOOMS=[.5,1,2,4.5,9];
ZOOMS.forEach(z=>{const b=document.createElement('button');b.textContent=z+'x';if(z===1)b.className='on';b.onclick=()=>setZoom(z,b);$('zooms').appendChild(b)});
function setZoom(z,btn){zoom=z;cam.style.transform=`scale(${Math.max(1,z)})`;document.querySelectorAll('#zooms button').forEach(b=>b.classList.toggle('on',b===btn));if(frame)drawFrame()}
$('startBtn').onclick=async()=>{try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1920},height:{ideal:1440}},audio:false});cam.srcObject=stream;$('start').style.display='none';hint.textContent='Toque em ✦ para escanear uma nova cena'}catch(e){hint.textContent='Sem acesso à câmera. Teste com uma foto.';alert('Não consegui abrir a câmera: '+e.message)}};
$('file').onchange=e=>{const f=e.target.files[0];if(!f)return;const img=new Image();img.onload=()=>{stillImg=img;cam.style.display='none';$('start').style.display='none';document.body.style.background=`url(${img.src}) center/cover`;scan()};img.src=URL.createObjectURL(f)};
function grab(w=160){const vw=stillImg?stillImg.naturalWidth:cam.videoWidth,vh=stillImg?stillImg.naturalHeight:cam.videoHeight;if(!vw)return null;work.width=w;work.height=Math.round(w*vh/vw);work.getContext('2d').drawImage(stillImg||cam,0,0,work.width,work.height);return work}
function analyze(){const c=grab(120);if(!c)return null;const ctx=c.getContext('2d'),{width:W,height:H}=c,d=ctx.getImageData(0,0,W,H).data;
 const lum=(x,y)=>{const i=(y*W+x)*4;return .299*d[i]+.587*d[i+1]+.114*d[i+2]};
 // horizon: row with strongest horizontal edge in upper 2/3
 let bestY=H*.4,best=-1;for(let y=4;y<H*.7;y++){let s=0;for(let x=2;x<W-2;x+=2)s+=Math.abs(lum(x,y)-lum(x,y-3));if(s>best){best=s;bestY=y}}
 // salient cell: 6x8 grid, score = edge density + color variance, prefer upper-right/center thirds
 const cols=6,rows=8;let cell={x:4,y:2},bs=-1;const all=[];
 for(let gy=0;gy<rows;gy++)for(let gx=0;gx<cols;gx++){let s=0,n=0;const x0=gx*W/cols,x1=(gx+1)*W/cols,y0=gy*H/rows,y1=(gy+1)*H/rows;
  for(let y=y0+2;y<y1-2;y+=2)for(let x=x0+2;x<x1-2;x+=2){s+=Math.abs(lum(x,y)-lum(x+2,y))+Math.abs(lum(x,y)-lum(x,y+2));n++}
  s/=n;const thirdBonus=1-Math.abs(gx/cols-.66)*.6;s*=thirdBonus;if(gy>5)s*=.55;all.push({x:gx,y:gy,score:s});if(s>bs){bs=s;cell={x:gx,y:gy}}}
 all.sort((a,b)=>b.score-a.score);const top=[];for(const c of all){if(top.every(t=>Math.abs(t.x-c.x)+Math.abs(t.y-c.y)>1))top.push(c);if(top.length===3)break}return{horizon:bestY/H,cell,cols,rows,top}}
function scan(){scanBtn.classList.add('busy');hint.textContent='Escaneando a cena…';hint.className='';
 setTimeout(()=>{const a=analyze();scanBtn.classList.remove('busy');if(!a){hint.textContent='Não consegui ler a cena. Tenta de novo.';return}
  $('horizon').style.top=(a.horizon*100)+'%';
  suggestions=a.top;sugIdx=0;placeFrame(a);$('altBtn').hidden=false;
  hint.textContent='Ajuste o tamanho da moldura. Ela trava quando você soltar.';hint.className='yellow';
  scanBtn.textContent='✕';},650)}
scanBtn.onclick=()=>{if(frame){frame=null;frameEl.style.display='none';scanBtn.textContent='✦';hint.textContent='Toque em ✦ para escanear uma nova cena';hint.className=''}else scan()};
function drawFrame(){if(!frame)return;Object.assign(frameEl.style,{left:frame.x+'px',top:frame.y+'px',width:frame.w+'px',height:frame.h+'px'})}
let drag=null;
frameEl.addEventListener('pointerdown',e=>{drag={mode:e.target.id==='handle'?'resize':'move',sx:e.clientX,sy:e.clientY,f:{...frame}};frameEl.setPointerCapture(e.pointerId)});
frameEl.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;
 if(drag.mode==='move'){frame.x=Math.max(0,Math.min(innerWidth-frame.w,drag.f.x+dx));frame.y=Math.max(40,Math.min(innerHeight-frame.h-110,drag.f.y+dy))}
 else{frame.w=Math.max(70,Math.min(innerWidth-frame.x,drag.f.w+dx));frame.h=frame.w*ratio;if(frame.y+frame.h>innerHeight-110){frame.h=innerHeight-110-frame.y;frame.w=frame.h/ratio}}
 drawFrame()});
frameEl.addEventListener('pointerup',()=>{drag=null;hint.textContent='Moldura travada. Aperte o botão pra fotografar.'});
$('gridBtn').onclick=()=>{const g=$('grid');g.style.display=g.style.display==='none'?'block':'none'};
$('shot').onclick=()=>{const src=stillImg||cam,vw=stillImg?stillImg.naturalWidth:cam.videoWidth,vh=stillImg?stillImg.naturalHeight:cam.videoHeight;if(!vw){alert('Abra a câmera primeiro.');return}
 // map screen frame -> source pixels (object-fit cover + digital zoom)
 const scale=Math.max(innerWidth/vw,innerHeight/vh)*Math.max(1,zoom);
 const offX=(innerWidth-vw*scale)/2,offY=(innerHeight-vh*scale)/2;
 let sx,sy,sw,sh;
 if(frame){sx=(frame.x-offX)/scale;sy=(frame.y-offY)/scale;sw=frame.w/scale;sh=frame.h/scale}
 else{sw=vw/Math.max(1,zoom);sh=sw*4/3;if(sh>vh){sh=vh;sw=sh*3/4}sx=(vw-sw)/2;sy=(vh-sh)/2}
 sx=Math.max(0,sx);sy=Math.max(0,sy);sw=Math.min(sw,vw-sx);sh=Math.min(sh,vh-sy);
 const out=document.createElement('canvas');out.width=900;out.height=Math.round(900*sh/sw);
 const octx=out.getContext('2d');octx.filter=`brightness(${exposure})`;octx.drawImage(src,sx,sy,sw,sh,0,0,out.width,out.height);
 lastShot=out;$('thumb').style.backgroundImage=`url(${out.toDataURL('image/jpeg',.6)})`;openEditor()};
function renderPhoto(){const p=$('photo');p.width=lastShot.width;p.height=lastShot.height;const ctx=p.getContext('2d');ctx.filter=(LOOKS[look]==='none'?'':LOOKS[look]+' ')+`brightness(${adj.b}%) contrast(${adj.c}%) saturate(${adj.s}%)`;ctx.drawImage(lastShot,0,0);ctx.filter='none';
 $('caption').textContent=`Shot on FrameFinder · ${lastShot.width}×${lastShot.height}`}
function openEditor(){$('editor').hidden=false;look='Original';renderPhoto();const box=$('looks');box.innerHTML='';
 Object.keys(LOOKS).forEach(name=>{const div=document.createElement('div');div.className='look'+(name===look?' on':'');
  const c=document.createElement('canvas');c.width=128;c.height=168;const ctx=c.getContext('2d');ctx.filter=LOOKS[name];
  const s=Math.max(128/lastShot.width,168/lastShot.height);ctx.drawImage(lastShot,(128-lastShot.width*s)/2,(168-lastShot.height*s)/2,lastShot.width*s,lastShot.height*s);
  div.appendChild(c);div.append(name);div.onclick=()=>{look=name;document.querySelectorAll('.look').forEach(l=>l.classList.toggle('on',l===div));renderPhoto()};box.appendChild(div)})}
$('del').onclick=()=>{$('editor').hidden=true};
$('save').onclick=()=>{const wrap=document.createElement('canvas');wrap.width=lastShot.width+40;wrap.height=lastShot.height+110;const ctx=wrap.getContext('2d');
 ctx.fillStyle=frameStyle==='preta'?'#111':'#fff';ctx.fillRect(0,0,wrap.width,wrap.height);ctx.filter=(LOOKS[look]==='none'?'':LOOKS[look]+' ')+`brightness(${adj.b}%) contrast(${adj.c}%) saturate(${adj.s}%)`;ctx.drawImage(lastShot,20,20);ctx.filter='none';
 ctx.fillStyle=frameStyle==='preta'?'#aaa':'#888';ctx.font='24px system-ui';ctx.textAlign='center';ctx.fillText('Shot on FrameFinder',wrap.width/2,wrap.height-38);
 const a=document.createElement('a');a.download='framefinder-'+Date.now()+'.jpg';a.href=wrap.toDataURL('image/jpeg',.92);a.click()};
// --- Melhorias 10x (reclamações do Framed: scan caía, assinatura pra salvar, foco aleatório) ---
function placeFrame(a){const cell=suggestions[sugIdx]||a.cell;const vw=innerWidth,vh=innerHeight,fw=vw*.26,fh=fw*ratio;
 let x=(cell.x+.5)/a.cols*vw-fw/2,y=(cell.y+.5)/a.rows*vh-fh/2;
 x=Math.max(8,Math.min(vw-fw-8,x));y=Math.max(60,Math.min(vh-fh-170,y));
 frame={x,y,w:fw,h:fh};drawFrame();frameEl.style.display='block'}
$('altBtn').onclick=()=>{if(!suggestions.length)return;sugIdx=(sugIdx+1)%suggestions.length;const a=analyze();if(a)placeFrame(a);hint.textContent=`Sugestão ${sugIdx+1} de ${suggestions.length}. Arraste pra ajustar.`};
const RATIOS=[['3:4',4/3],['4:5',5/4],['1:1',1],['9:16',16/9]];let ratioIdx=0;
$('ratio').onclick=()=>{ratioIdx=(ratioIdx+1)%RATIOS.length;ratio=RATIOS[ratioIdx][1];$('ratio').textContent=RATIOS[ratioIdx][0]+' ▾';if(frame){frame.h=frame.w*ratio;drawFrame()}};
$('flipBtn').onclick=async()=>{facing=facing==='environment'?'user':'environment';if(stream)stream.getTracks().forEach(t=>t.stop());
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing},audio:false});cam.srcObject=stream;cam.style.transform=`scale(${Math.max(1,zoom)}) ${facing==='user'?'scaleX(-1)':''}`}catch(e){alert('Não consegui trocar de câmera.')}};
$('exp').oninput=e=>{exposure=e.target.value/100;cam.style.filter=`brightness(${exposure})`};
function buildAdjust(){const box=$('adjust');box.innerHTML='';[['b','Brilho'],['c','Contraste'],['s','Cor']].forEach(([k,label])=>{
 const l=document.createElement('label');l.textContent=label+' ';const r=document.createElement('input');r.type='range';r.min=50;r.max=150;r.value=adj[k];
 r.oninput=()=>{adj[k]=r.value;renderPhoto()};l.appendChild(r);box.appendChild(l)});
 const fr=$('framesRow');fr.innerHTML='';[['branca','Moldura branca'],['preta','Preta'],['sem','Sem moldura']].forEach(([v,label])=>{
 const b=document.createElement('button');b.textContent=label;if(v===frameStyle)b.className='on';
 b.onclick=()=>{frameStyle=v;fr.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  $('photoWrap').style.background=v==='preta'?'#111':v==='sem'?'transparent':'#fff';$('caption').style.display=v==='sem'?'none':'block'};fr.appendChild(b)})}
const _openEditor=openEditor;openEditor=function(){_openEditor();adj={b:100,c:100,s:100};buildAdjust()};
$('saveOrig').onclick=()=>{const c=document.createElement('canvas');c.width=lastShot.width;c.height=lastShot.height;const ctx=c.getContext('2d');
 ctx.filter=(LOOKS[look]==='none'?'':LOOKS[look]+' ')+`brightness(${adj.b}%) contrast(${adj.c}%) saturate(${adj.s}%)`;ctx.drawImage(lastShot,0,0);
 const a=document.createElement('a');a.download='framefinder-original-'+Date.now()+'.jpg';a.href=c.toDataURL('image/jpeg',.95);a.click()};

// --- Motor de animação fluida (spring physics, estilo iOS) ---
const sweep=document.createElement('div');sweep.id='sweep';$('app').appendChild(sweep);
const flashEl=document.createElement('div');flashEl.id='flash';$('app').appendChild(flashEl);
let rend=null,vel={x:0,y:0,w:0,h:0},rafId=null,lastT=0;
function springStep(t){if(!frame||!rend){rafId=null;return}
 const dt=Math.min(.032,(t-lastT)/1000||.016);lastT=t;
 const k=210,c=24;let moving=false; // rigidez/amortecimento ~ spring do iOS
 for(const key of['x','y','w','h']){const d=frame[key]-rend[key];vel[key]+=(k*d-c*vel[key])*dt;rend[key]+=vel[key]*dt;
  if(Math.abs(d)>.4||Math.abs(vel[key])>4)moving=true}
 frameEl.style.transform=`translate3d(${rend.x}px,${rend.y}px,0)`;
 frameEl.style.width=rend.w+'px';frameEl.style.height=rend.h+'px';
 rafId=moving?requestAnimationFrame(springStep):null;
 if(!moving){rend={...frame};vel={x:0,y:0,w:0,h:0};
  frameEl.style.transform=`translate3d(${frame.x}px,${frame.y}px,0)`;
  frameEl.style.width=frame.w+'px';frameEl.style.height=frame.h+'px'}}
function kickSpring(){if(!rafId){lastT=performance.now();rafId=requestAnimationFrame(springStep)}}
drawFrame=function(){if(!frame)return;
 if(!rend)rend={x:innerWidth/2,y:innerHeight/2,w:10,h:10}; // nasce do centro e abre com spring
 frameEl.style.left='0';frameEl.style.top='0';kickSpring()};
const _placeFrame=placeFrame;
placeFrame=function(a){const wasHidden=frameEl.style.display!=='block';
 if(wasHidden)rend=null;_placeFrame(a)};
const _scan=scan;
scan=function(){sweep.classList.remove('go');void sweep.offsetWidth;sweep.classList.add('go');_scan()};
// zoom suave interpolado
let zoomAnim=null,zoomCur=1;
const _setZoom=setZoom;
setZoom=function(z,btn){zoom=z;document.querySelectorAll('#zooms button').forEach(b=>b.classList.toggle('on',b===btn));
 cancelAnimationFrame(zoomAnim);const from=zoomCur,to=Math.max(1,z),t0=performance.now();
 const step=t=>{const p=Math.min(1,(t-t0)/420),e=1-Math.pow(1-p,3);zoomCur=from+(to-from)*e;
  cam.style.transform=`scale(${zoomCur}) ${facing==='user'?'scaleX(-1)':''}`;
  if(p<1)zoomAnim=requestAnimationFrame(step)};zoomAnim=requestAnimationFrame(step)};
// flash do obturador + editor deslizando
const _shotClick=$('shot').onclick;
$('shot').onclick=e=>{flashEl.classList.remove('go');void flashEl.offsetWidth;flashEl.classList.add('go');_shotClick(e)};
const _openEd2=openEditor;
openEditor=function(){_openEd2();requestAnimationFrame(()=>$('editor').classList.add('open'))};
const _delClick=$('del').onclick;
$('del').onclick=()=>{$('editor').classList.remove('open');setTimeout(_delClick,480)};
