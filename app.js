"use strict";
/* ===== форматы, размеры в миллиметрах ===== */
const FM={
  booth:{key:"booth",name:"Полоска 5×15",n:4,size:[50,150],slots:[0,1,2,3].map(i=>({x:3,y:3+i*36,w:44,h:33.6})),paper:"#fbf6ea",filter:"bw",bg:"slot"},
  polaroid:{key:"polaroid",name:"Полароид 8,8×10,7",n:1,size:[88,107],slots:[{x:4.5,y:6,w:79,h:79}],paper:"#fbf8f0",filter:"film",bg:"polar"},
  photo:{key:"photo",name:"Фото 10×15",n:1,size:[100,150],slots:[{x:0,y:0,w:100,h:150}],paper:"#ffffff",filter:"none",bg:"comp_front"}};
const FILTERS=[["none","Как есть"],["bw","Чёрно-белое"],["film","Плёнка"],["flash","Вспышка 2000-х"]];
const PAPERS=[["Белая","#fbf6ea"],["Чёрная","#15110f"],["Красная","#a80d16"],["Розовая","#f6b6cb"]];
const STICKERS={"Стразы":["gem_clear","gem_pink","gem_heart","gem_blue","pearl"],"Блеск":["star_gold","star_silver","spark","heart_chrome","disco","butter"],"Сладкое":["bow","cherry","tomato","heart_red","daisy","smile"]};
const ST_NAME={gem_clear:"Прозрачный страз",gem_pink:"Розовый страз",gem_heart:"Страз-сердце",gem_blue:"Голубой страз",pearl:"Жемчужина",star_gold:"Золотая звезда",star_silver:"Серебряная звезда",spark:"Блик",heart_chrome:"Хромовое сердце",disco:"Диско-шар",butter:"Бабочка",bow:"Бант",cherry:"Вишня",tomato:"Томат",heart_red:"Красное сердце",daisy:"Ромашка",smile:"Смайл"};
/* места на рендерах, в процентах кадра */
const AT={screen:[16.58,35.65,66.84,28.7],btn:[40.1,76.08,19.8,11.14],open:[23.26,19.5,53.49,74.38],polarLens:[50,27.855],polarSlot:45.9,compLens:[58.79,51.545],compPatch:[61.98,51.53],lcd:[9.39,39.32,60.125,22.55],page:[10.67,15.13,84,69.75]};

const $=s=>document.querySelector(s),mk=(t,c,p)=>{const e=document.createElement(t);if(c)e.className=c;if(p)p.append(e);return e};
const CALM=matchMedia("(prefers-reduced-motion:reduce)").matches;
const S={f:null,shots:[],stickers:[],sel:-1,cur:0,filter:"none",paper:"#fff",land:false,frame:null,step:0,from:""};
let run=0,stream=null,liveRaf=0,sound=true;const STOP=Symbol();
const toast=t=>{const e=$("#toast");e.textContent=t;e.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove("on"),3200)};
/* сценарий прерывается сам, если человек вышел */
const script=fn=>async(...a)=>{const t=++run,w=async p=>{const v=await p;if(t!==run)throw STOP;return v};try{await fn(w,...a)}catch(e){if(e!==STOP){console.error(e);toast("Сцена не загрузилась, попробуйте ещё раз")}}};
const wait=ms=>new Promise(r=>setTimeout(r,CALM?Math.min(ms,300):ms));
const A=(el,kf,ms,ease="ease",o={})=>{const a=el.animate(kf,{duration:CALM?1:ms,easing:ease,fill:"forwards",...o});return a.finished.then(()=>{try{a.commitStyles();a.cancel()}catch(e){}},()=>{})};
const cache={};const img=n=>cache[n]||(cache[n]=new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>{delete cache[n];j(new Error(n))};i.src=n}));
/* широкий экран: у сцен есть вторая версия 16:9. Середина в ней та же, что у телефонной, поэтому все координаты общие */
let wideOn=false;const wideNow=()=>innerWidth/innerHeight>.6,ver=n=>wideOn&&/^(hero|inside|slot|polar|comp_front|comp_back|curtain|album_open|album_closed|seq\d+)$/.test(n)?"w_"+n:n;
const pic=(n,p,c="full")=>{const v=c==="full"?ver(n):n,i=mk("img",c+(v!==n?" wd":""),p);i.alt="";i.src=`img/${v}.webp`;i.draggable=false;return i};
const box=(el,[x,y,w,h])=>{el.style.cssText+=`;left:${x}%;top:${y}%;width:${w}%;height:${h}%`;return el};

/* ===== звук ===== */
let AC=null;const ac=()=>{if(!sound)return null;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume();return AC}catch(e){return null}};
function noise(d,f,g,q=1,type="bandpass"){const c=ac();if(!c)return;const n=c.sampleRate*d,b=c.createBuffer(1,n,c.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);const s=c.createBufferSource(),fl=c.createBiquadFilter(),v=c.createGain();s.buffer=b;fl.type=type;fl.frequency.value=f;fl.Q.value=q;v.gain.value=g;s.connect(fl).connect(v).connect(c.destination);s.start()}
function tone(f,d,g,type="sine",f2){const c=ac();if(!c)return;const o=c.createOscillator(),v=c.createGain(),t=c.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.linearRampToValueAtTime(f2,t+d);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.02);v.gain.setValueAtTime(g,t+d-.04);v.gain.linearRampToValueAtTime(0,t+d);o.connect(v).connect(c.destination);o.start();o.stop(t+d)}
const SND={beep:()=>tone(880,.09,.08),shot:()=>{noise(.05,3200,.7);setTimeout(()=>noise(.09,1800,.5),60)},cloth:()=>noise(.7,900,.22,.6),motor:d=>{tone(92,d,.05,"sawtooth",98);tone(184,d,.018,"square",190)},drop:()=>{noise(.06,1400,.5);setTimeout(()=>noise(.05,1700,.2),190)},page:()=>noise(.45,2400,.2,.5)};

/* ===== камера ===== */
async function openCam(){if(stream)return true;if(!navigator.mediaDevices?.getUserMedia)return false;const t=run;
  try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:1920},height:{ideal:1440}},audio:false});if($("#app").hidden||t!==run){s.getTracks().forEach(x=>x.stop());return false}stream=s;const v=$("#vid");v.srcObject=s;await v.play().catch(()=>{});for(let i=0;i<40&&!v.videoWidth;i++)await new Promise(r=>setTimeout(r,50));return !!v.videoWidth}catch(e){return false}}
function closeCam(){cancelAnimationFrame(liveRaf);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;$("#vid").srcObject=null}
const cover=(w,h,W,H,z=1,ox=0,oy=0)=>{const k=Math.max(W/w,H/h)*z,dw=w*k,dh=h*k;return[(W-dw)/2+ox*(dw-W)/2,(H-dh)/2+oy*(dh-H)/2,dw,dh]};
function live(cv){const v=$("#vid"),x=cv.getContext("2d");cancelAnimationFrame(liveRaf);(function f(){liveRaf=requestAnimationFrame(f);if(!v.videoWidth)return;const[a,b,c,d]=cover(v.videoWidth,v.videoHeight,cv.width,cv.height);x.setTransform(-1,0,0,1,cv.width,0);x.drawImage(v,a,b,c,d);x.setTransform(1,0,0,1,0,0);if(S.f.filter==="bw"){x.globalCompositeOperation="saturation";x.fillStyle="#000";x.fillRect(0,0,cv.width,cv.height);x.globalCompositeOperation="source-over"}})()}
function grab(asp){const v=$("#vid"),W=v.videoWidth,H=v.videoHeight,w=Math.min(W,H*asp),h=w/asp,c=document.createElement("canvas");c.width=Math.round(w);c.height=Math.round(h);const x=c.getContext("2d");x.translate(c.width,0);x.scale(-1,1);x.drawImage(v,(W-w)/2,(H-h)/2,w,h,0,0,c.width,c.height);return{img:c,z:1,ox:0,oy:0}}
function flash(){SND.shot();A($("#flash"),[{opacity:1},{opacity:1,offset:.15},{opacity:0}],650,"ease-out")}
/* ===== загрузка с телефона ===== */
function pick(){return new Promise(res=>{const i=$("#file");i.multiple=shotN()>1;i.value="";i.onchange=async()=>{const out=[];for(const f of[...i.files].slice(0,shotN()))try{const u=URL.createObjectURL(f),im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=j;im.src=u});const k=Math.min(1,2400/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=im.width*k;c.height=im.height*k;c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);out.push({img:c,z:1,ox:0,oy:0})}catch(e){toast("Один файл не открылся, попробуйте JPG или PNG")}res(out)};i.click()})}
async function upload(then){const o=await pick();if(!o.length)return;const n=o.length;while(o.length<shotN())o.push({...o[o.length%n]});if(n<shotN())toast(`Выбрано ${n} из ${shotN()}, кадры повторим`);S.shots=o;S.from="upload";if(S.f===FM.photo)S.land=o[0].img.width>o[0].img.height;closeCam();then()}

/* ===== печать: один рисунок для сцены, редактора и рамки ===== */
/* раскладка будки: сколько кадров и как стоят. grid: две сверху, две снизу, печатается квадратом 10×10 */
const LAY=[[2,0,"2 фото"],[3,0,"3 фото"],[4,0,"4 фото"],[4,1,"2 на 2"]],inB=()=>S.f===FM.booth,grid=()=>inB()&&!!S.grid&&S.cnt===4,shotN=()=>inB()?S.cnt||4:1;
const layIcon=(p,n,g)=>{const i=mk("i","lay"+(g?" g":""),p);for(let k=0;k<n;k++)mk("i","",i);return i};
/* смена раскладки в редакторе: наклейки едут вместе с листом, подпись встаёт на своё место */
function setLay(n,g){const[a,b]=size();S.cnt=n;S.grid=!!g;const[c,d]=size();S.cur=Math.min(S.cur,n-1);S.shots.forEach(q=>Object.assign(q,{ox:0,oy:0,z:1}));if(a!==c||b!==d)for(const t of S.stickers){t.x*=c/a;t.y*=d/b}S.trio=[0,1,2,3];const t=firstT();if(t){[t.x,t.y]=cap();t.r=0;if(t.fit)fitT(t)}}
const size=()=>grid()?[100,100]:S.land&&S.f===FM.photo?[150,100]:S.f.size;
/* на чистой бумаге кадры стоят как в настоящей будке, на фоне они меньше, чтобы осталось место рисунку и надписи */
/* поле снизу под подпись: включается отдельно от текста. По умолчанию есть везде, кроме чистого 10×15, там снимок в край */
const foot=()=>S.foot??!(S.f===FM.photo&&S.bg==="none");
const slots=()=>{const L=S.land&&S.f===FM.photo,N=S.bg==="none",F=foot();let o;
  if(grid()){const m=N?3:6,g=N?2.4:3,w=(100-2*m-g)/2,h=F?(N?43.8:39.5):w;o=[0,1,2,3].map(i=>({x:m+(i%2)*(w+g),y:m+(i>>1)*(h+g),w,h}))}
  else if(inB()){const n=S.cnt||4,m=N?3:5,g=N?2.4:n===4?2:3.4,b=F?(N?132:127):150-m,h=(b-m-g*(n-1))/n;o=Array.from({length:n},(_,i)=>({x:m,y:m+i*(h+g),w:50-2*m,h}))}
  else if(S.f===FM.polaroid)o=[N?{x:4.5,y:F?6:4.5,w:79,h:F?79:98}:{x:8,y:F?7:8,w:72,h:F?72:91}];
  else o=[L?(N?(F?{x:5,y:5,w:140,h:78}:{x:0,y:0,w:150,h:100}):{x:8,y:F?7:8,w:134,h:F?72:84}):N?(F?{x:5,y:5,w:90,h:122}:{x:0,y:0,w:100,h:150}):{x:8,y:8,w:84,h:F?110:134}];
  const m=Paper.BG[S.bg].mx?size()[0]*.075:0;return m?o.map(s=>({...s,x:s.x+m,w:s.w-2*m})):o};
/* куда встаёт надпись: центр, кегль, наибольшая ширина */
const cap=()=>grid()?[50,S.bg==="none"?96.4:93.8,S.bg==="none"?4.6:7,78]:S.f===FM.booth?[25,S.bg==="none"?141:138,6.4,38]:S.f===FM.polaroid?[44,S.bg==="none"?95:92.5,9.5,68]:S.land?[75,89.5,9,110]:[50,134,11.5,76];
const isT=t=>"txt" in t,firstT=()=>S.stickers.find(isT);
function fitT(t){if(!t.fit)return;const[,,f,m]=cap();t.s=f;const w=Paper.box(t)[0];if(w>m)t.s=f*m/w}
function addText(txt){const B=Paper.BG[S.bg],[x,y]=cap(),n=S.stickers.filter(isT).length,dark=S.bg==="none"&&S.f===FM.photo;const t={txt,x,y:y-n*14,r:0,s:8,f:B.f,c:dark?"#fffaf0":B.t,p:B.p,pc:B.pc||"#fffaf0",fit:true};fitT(t);S.stickers.push(t);return t}
function applyBg(k){S.bg=k;const B=Paper.BG[k];S.ln=B.e?1:0;S.lc="";S.win=B.w;S.art=true;S.bz=1;S.bc=[];S.cur=Math.min(S.cur,slots().length-1);/* надпись сама не появляется. Если человек её уже добавил, подгоняем под новый фон */const t=firstT();
  if(t){const[x,y]=cap();Object.assign(t,{x,y,r:0,f:B.f,c:B.t,p:B.p,pc:B.pc||"#fffaf0",fit:true});fitT(t)}S.sel=-1;for(const q of S.shots)if(q)Object.assign(q,{ox:0,oy:0})}
let grainCv=null;function grain(){if(grainCv)return grainCv;const c=grainCv=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d"),d=x.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=26}x.putImageData(d,0,0);return c}
function tint(x,X,Y,W,H,f){if(f==="none")return;const m=(op,c)=>{x.globalCompositeOperation=op;x.fillStyle=c;x.fillRect(X,Y,W,H)};
  if(f==="bw"){m("saturation","#000");m("overlay","rgba(128,128,128,.0)");m("soft-light","rgba(255,255,255,.28)");m("multiply","#f6efe2")}
  if(f==="film"){m("soft-light","rgba(255,190,120,.34)");m("lighten","#2a2436");m("multiply","#fdf1dc")}
  if(f==="flash"){m("soft-light","rgba(255,255,255,.42)");m("saturation","rgba(255,0,80,.0)");m("multiply","#eaf3ff")}
  x.globalCompositeOperation="source-over";
  if(f!=="flash"){const g=x.createRadialGradient(X+W/2,Y+H/2,Math.min(W,H)*.35,X+W/2,Y+H/2,Math.hypot(W,H)*.58);g.addColorStop(0,"rgba(20,8,0,0)");g.addColorStop(1,"rgba(20,8,0,.38)");x.fillStyle=g;x.fillRect(X,Y,W,H);x.globalCompositeOperation="overlay";x.fillStyle=x.createPattern(grain(),"repeat");x.fillRect(X,Y,W,H);x.globalCompositeOperation="source-over"}}
const stImg={};
function render(pw,o={}){const[W,H]=size(),k=pw/W,c=o.cv||document.createElement("canvas");c.width=Math.round(W*k);c.height=Math.round(H*k);const x=c.getContext("2d"),B=Paper.BG[S.bg],on=S.bg!=="none",T=firstT();x.imageSmoothingQuality="high";x.fillStyle=S.paper;x.fillRect(0,0,c.width,c.height);const mm=f=>{x.save();x.scale(k,k);f();x.restore()};
  if(on){mm(()=>Paper.back(x,S.bg,W,H,slots(),T&&T.txt,T&&T.f,()=>{drawEd();if(S.step>1)build3()},S.bz,S.bc));x.save();x.globalCompositeOperation="overlay";x.fillStyle=x.createPattern(grain(),"repeat");x.fillRect(0,0,c.width,c.height);x.restore()}
  slots().forEach((s,i)=>{const sh=S.shots[i];if(!sh)return;const X=s.x*k,Y=s.y*k,w=s.w*k,h=s.h*k,p=Paper.pts(o.plain?"rect":S.win,s);if(!o.plain)mm(()=>Paper.rim(x,B,p,s,S.ln,S.lc,1));x.save();mm(()=>Paper.path(x,p));x.clip();const[a,b,d,e]=cover(sh.img.width,sh.img.height,w,h,sh.z,sh.ox,sh.oy);x.fillStyle="#fbfaf7";x.fillRect(X,Y,w,h);x.drawImage(sh.img,X+a,Y+b,d,e);tint(x,X,Y,w,h,S.filter);x.restore();if(!o.plain)mm(()=>Paper.rim(x,B,p,s,S.ln,S.lc))});
  if(on&&S.art&&!o.plain)mm(()=>Paper.draw(x,S.bg,W,H,slots()));
  S.stickers.forEach((t,i)=>{const tx=isT(t),im=!tx&&stImg[t.k];if(tx?o.plain:!im)return;const[bw,bh]=Paper.box(t).map(v=>v*k),r=t.s*k;x.save();x.translate(t.x*k,t.y*k);x.rotate(t.r);if(tx)mm(()=>Paper.text(x,t));else{x.shadowColor="rgba(20,5,0,.5)";x.shadowBlur=r*.07;x.shadowOffsetX=r*.02;x.shadowOffsetY=r*.05;x.drawImage(im,-r/2,-r/2,r,r);x.shadowColor="transparent"}
    if(o.ui&&i===S.sel){for(const[w,q]of[[4,"#fff"],[2,"#a80d12"]]){x.strokeStyle=q;x.lineWidth=w;x.strokeRect(-bw/2,-bh/2,bw,bh)}x.fillStyle="#a80d12";x.beginPath();x.arc(bw/2,bh/2,11*o.ui,0,7);x.fill();x.strokeStyle="#fff";x.lineWidth=2*o.ui;x.beginPath();x.arc(bw/2,bh/2,5*o.ui,.6,5.4);x.stroke()}x.restore()});return c}
function roundCut(i=S.cur,asp=1){const s=slots()[i]||slots()[0],p=render(size()[0]*12,{plain:1}),k=12,cw=Math.min(s.w,s.h*asp)*k,ch=cw/asp,c=document.createElement("canvas");c.width=900;c.height=Math.round(900/asp);c.getContext("2d").drawImage(p,s.x*k+(s.w*k-cw)/2,s.y*k+(s.h*k-ch)/2,cw,ch,0,0,c.width,c.height);return c}
/* фото для грозди: в полоске это три кадра на выбор, в остальных форматах своё фото плюс догруженные */
function trioCuts(){return Array.from({length:shotN()},(_,i)=>roundCut(S.trio[i]%slots().length))}

/* ===== сцена ===== */
let film,camEl;
function fit(){const f=$("#film"),W=innerWidth,H=innerHeight,k=wideNow()?Math.max(H/16,W/(256/9)):Math.max(W/9,H/16);f.style.width=k*9+"px";f.style.height=k*16+"px";f.style.margin=`${-k*8}px 0 0 ${-k*4.5}px`}
addEventListener("resize",()=>{fit();if(S.step===0&&S.f&&!$("#app").hidden&&wideNow()!==wideOn&&!stream)start(S.f.key);if(S.step===1)drawSoon()});
function stage(bg){film=$("#film");wideOn=wideNow();$("#scene").classList.toggle("wide",wideOn);film.innerHTML="";camEl=mk("div","cam",film);$("#blur").style.backgroundImage=`url(img/${bg}.webp)`;fit();return camEl}
const say=(t,...b)=>{$("#pick").innerHTML="";$("#say").textContent=t||"";$(".hud").classList.toggle("off",!t&&!b.length);const a=$("#acts");a.innerHTML="";b.forEach(([l,fn,g])=>{const e=mk("button","btn"+(g?" ghost":""),a);e.textContent=l;e.onclick=fn})};
/* наезд: точка px,py (в процентах) уходит в центр кадра */
const zoomKf=(px,py,k,cy=46)=>`translate(${50-px*k}%,${cy-py*k}%) scale(${k})`;
const Z0="translate(0%,0%) scale(1)";
const uploadBtn=then=>["Загрузить фото",()=>upload(then),1];
function noCam(then){say("Камера здесь недоступна. Возьмите фото из телефона",["Загрузить фото",()=>upload(then)])}

/* 1. будка */
const SEQ=20;
const booth=script(async(w)=>{const c=stage("hero");const h=pic("hero",c);const lay=()=>{say(S.mini?"Брелок · 4 кадра на полоске 20 × 60 мм":"Сколько фото на ленте?",["Зайти внутрь",enter],uploadBtn(slotDrop));if(S.mini)return;LAY.forEach(([n,g,t])=>{const b=mk("button","",$("#pick"));layIcon(b,n,g);mk("span","",b).textContent=t;b.setAttribute("aria-pressed",shotN()===n&&grid()===!!g);b.setAttribute("aria-label",g?"4 фото, две сверху и две снизу":t+" вертикально");b.onclick=()=>{S.cnt=n;S.grid=!!g;lay()}})};lay();for(let i=1;i<=SEQ;i++)img(`img/${ver("seq"+String(i).padStart(2,"0"))}.webp`).catch(()=>{});["inside","curtain","slot"].forEach(n=>img(`img/${ver(n)}.webp`).catch(()=>{}))});
const enter=script(async(w)=>{const cam=openCam();say();const c=stage("inside"),F=await w(Promise.all([`img/${ver("hero")}.webp`,...Array.from({length:SEQ},(_,i)=>`img/${ver("seq"+String(i+1).padStart(2,"0"))}.webp`)].map(img)));
  const ins=mk("div","full ab",c);ins.style.inset=0;pic("inside",ins);const sc=box(mk("div","ab",ins),AT.screen);sc.style.borderRadius="3.5%/5%";sc.style.overflow="hidden";const lv=mk("canvas","live",sc);lv.width=704;lv.height=538;const cnt=mk("div","count",sc);cnt.style.fontSize="28vmin";const pips=mk("div","pips",sc);for(let i=0;i<shotN();i++)mk("i","",pips);
  /* затемняем то, что не войдёт в кадр при выбранной раскладке */const sl=slots()[0],side=Math.max(0,(1-sl.w/sl.h/(704/538))/2*100);if(side>1)for(const q of["left","right"]){const e=mk("div","ab",sc);e.style.cssText+=`;${q}:0;top:0;bottom:0;width:${side}%;background:rgba(10,3,3,.62)`}
  const cu=pic("curtain",c);cu.style.transformOrigin="100% 40%";const cv=mk("canvas","full"+(wideOn?" wd":""),c),CW=wideOn?2048:648;cv.width=CW;cv.height=1152;const x=cv.getContext("2d"),V=p=>{const wv=1.95*Math.pow(.27/1.95,p/SEQ),e=(1.95-wv)/1.68;return[wv,.385*e,1.36-.01*e]},
    /* между готовыми кадрами текущий плавно дотягивается до следующего, поэтому наезд без рывков */
    D=(i,p)=>{const[a,ax,az]=V(i),[b,bx,bz]=V(p),k=a/b,W=CW*k,H=1152*k;x.drawImage(F[i],CW/2+(ax-bx)/b*648-W/2,576-(az-bz)/b*648-H/2,W,H)};D(0,0);
  SND.cloth();await w(new Promise(r=>{const t0=performance.now(),T=CALM?1:2100,t=run;(function f(n){if(t!==run)return r();const u=Math.min(1,(n-t0)/T),e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2,p=Math.max(0,e*SEQ),i=Math.floor(p);D(i,p);u<1?requestAnimationFrame(f):r()})(t0)}));
  await w(A(cv,[{opacity:1},{opacity:0}],160,"linear"));cv.remove();SND.cloth();await w(A(cu,[{transform:"none"},{transform:"scaleX(.3)",offset:.72},{transform:"translateX(34%) scaleX(.16)"}],1050,"cubic-bezier(.45,0,.2,1)"));cu.style.visibility="hidden";
  const ok=await w(cam);if(ok){live(lv);const b=box(mk("button","hot",ins),AT.btn);b.setAttribute("aria-label","Пуск");b.onclick=()=>boothShoot(sc,cnt,pips,cu);say(["","","Два","Три","Четыре"][shotN()]+" кадра, по три секунды на позу",["Пуск",b.onclick],uploadBtn(slotDrop))}else noCam(slotDrop)});
const boothShoot=script(async(w,sc,cnt,pips,cu)=>{say();S.shots=[];S.from="cam";const s=FM.booth.slots[0];for(let i=0;i<shotN();i++){for(const n of[3,2,1]){cnt.textContent=n;SND.beep();await w(wait(i?720:850))}cnt.textContent="";S.shots.push(grab(s.w/s.h));flash();pips.children[i].className="on";await w(wait(700))}
  cu.style.visibility="";SND.cloth();await w(A(cu,[{transform:"translateX(34%) scaleX(.16)"},{transform:"none"}],700,"cubic-bezier(.4,0,.3,1)"));closeCam();slotDrop()});
const slotDrop=script(async(w)=>{const c=stage("slot");pic("slot",c);const o=box(mk("div","ab",c),AT.open);o.style.overflow="hidden";o.style.borderRadius="2%/1%";const p=render(700),st=mk("div","ab",o);st.style.cssText+=(grid()?";width:80%;left:10%":";width:69%;left:15.5%")+";bottom:2.2%;transform:translateY(-125%)";p.style.cssText="width:100%;display:block;filter:brightness(.93) contrast(1.02) drop-shadow(5px 8px 7px rgba(10,2,0,.6))";st.append(p);
  const sh=mk("div","ab",o);sh.style.cssText+=";inset:0;pointer-events:none;background:linear-gradient(rgba(8,3,2,.85),rgba(8,3,2,.25) 9%,transparent 20%),linear-gradient(90deg,rgba(8,3,2,.4),transparent 9%,transparent 91%,rgba(8,3,2,.4))";
  A(c,[{opacity:0},{opacity:1}],350);say("Печатаем…");SND.motor(1.7);await w(wait(1800));say();A(c,[{transform:Z0},{transform:'translate(0%,-8%) scale(1)'}],900,'cubic-bezier(.4,0,.2,1)');SND.drop();
  await w(A(st,[{transform:"translateY(-125%) rotate(0deg)",easing:"cubic-bezier(.5,0,.9,.6)"},{transform:"translateY(0) rotate(0deg)",offset:.42,easing:"ease-out"},{transform:"translateY(-7%) rotate(-1.4deg)",offset:.6,easing:"ease-in"},{transform:"translateY(0) rotate(1.6deg)",offset:.76,easing:"ease-out"},{transform:"translateY(-1.4%) rotate(3.4deg)",offset:.88,easing:"ease-in"},{transform:"translateY(-.4%) rotate(4.4deg)"}],1150,"linear"));
  say("Готово, забирайте",["Забрать",()=>take(st)],["Ещё раз",booth,1]);p.style.cursor="pointer";p.onclick=()=>take(st)});
/* снимок летит к зрителю, дальше стикеры */
const take=script(async(w,el)=>{say();const src=el.matches("canvas")?el:el.querySelector("canvas"),r=src.getBoundingClientRect(),f=render(1000);f.style.cssText="position:fixed;z-index:25;left:0;top:0;transform-origin:0 0;box-shadow:0 24px 60px rgba(0,0,0,.6)";const[W,H]=size(),k=Math.min(innerWidth*.86/W,innerHeight*.74/H),fw=W*k,fh=H*k;f.style.width=fw+"px";f.style.height=fh+"px";el.style.visibility="hidden";$("#app").append(f);SND.page();
  const s=r.width/fw;await w(A(f,[{transform:`translate(${r.left}px,${r.top}px) scale(${s})`},{transform:`translate(${(innerWidth-fw)/2}px,${(innerHeight-fh)/2}px) scale(1)`}],750,"cubic-bezier(.2,.8,.2,1)"));await w(wait(350));studio(1);A(f,[{opacity:1},{opacity:0}],300).then(()=>f.remove())});

/* общий кусок: объектив с живой картинкой */
function lensView(c,name,[px,py],k,dia,[qx,qy]=[px,py]){const h=pic(name,c,"ab lens");h.style.cssText+=`;left:${qx-50/k}%;top:${qy-50/k}%;width:${100/k}%;height:${100/k}%`;const g=mk("div","ab",c);g.style.cssText+=`;left:${px-dia/2}%;top:${py-dia/2*9/16}%;width:${dia}%;aspect-ratio:1;border-radius:50%;overflow:hidden;opacity:0`;const lv=mk("canvas","live",g);lv.width=lv.height=560;mk("div","glass",g);const n=mk("div","count",g);n.style.fontSize=film.clientWidth*dia/100*.5+"px";return{g,lv,n}}
async function countdown(w,n){for(const t of[3,2,1]){n.textContent=t;SND.beep();await w(wait(800))}n.textContent=""}

/* 2. полароид */
const polaroid=script(async(w)=>{const c=stage("polar");pic("polar",c);const L=lensView(c,"polar_lens",AT.polarLens,2.6,24.7);say("Смотрите в объектив",["Навести на себя",async()=>polAim(c,L)],uploadBtn(()=>polOut(c)))});
const polAim=script(async(w,c,L)=>{const cam=openCam();say();await w(A(c,[{transform:Z0},{transform:zoomKf(...AT.polarLens,2.6)}],900,"cubic-bezier(.5,0,.2,1)"));if(await w(cam)){live(L.lv);A(L.g,[{opacity:0},{opacity:1}],400);say("Смотрите в объектив",["Снять",()=>polShoot(c,L)],uploadBtn(()=>polOut(c)))}else noCam(()=>polOut(c))});
const polShoot=script(async(w,c,L)=>{say();await countdown(w,L.n);S.shots=[grab(1)];S.from="cam";flash();await w(wait(600));closeCam();polOut(c)});
const polOut=script(async(w,c)=>{say();c.querySelectorAll(".count").forEach(e=>e.parentNode.style.opacity=0);if(c.style.transform&&c.style.transform!==Z0)await w(A(c,[{transform:c.style.transform},{transform:Z0}],800,"cubic-bezier(.5,0,.2,1)"));
  const clip=mk("div","ab",c);clip.style.cssText+=`;left:0;right:0;top:${AT.polarSlot}%;bottom:0;overflow:hidden`;const ph=mk("div","ab",clip);ph.style.cssText+=";width:51.8%;left:24.1%;top:0;transform:translateY(-101%);filter:drop-shadow(0 3px 2px rgba(40,20,10,.35)) drop-shadow(6px 16px 14px rgba(40,20,10,.38))";const p=render(900);p.style.cssText="width:100%;display:block";ph.append(p);
  const s=S.f.slots[0],[W,H]=S.f.size,em=mk("div","ab",ph);em.style.cssText+=`;left:${s.x/W*100-.2}%;top:${s.y/H*100-.2}%;width:${s.w/W*100+.4}%;height:${s.h/H*100+.4}%;background:linear-gradient(160deg,#4a5650,#2b322f 55%,#3a4440)`;
  const top=mk("div","ab",clip);top.style.cssText+=";left:22%;width:56%;top:0;height:5%;background:linear-gradient(rgba(10,4,2,.55),transparent)";SND.motor(1.9);await w(A(ph,[{transform:"translateY(-101%)"},{transform:"translateY(-2%)"}],2000,"linear"));await w(A(ph,[{transform:"translateY(-2%)"},{transform:"translateY(5%) rotate(-2deg)"}],280,"ease-out"));
  say("Проявляется…");await w(A(em,[{opacity:1,filter:"none"},{opacity:.9,offset:.25},{opacity:0}],3800,"ease-in-out"));say("Готово",["Забрать",()=>take(ph)],["Ещё раз",polaroid,1]);p.onclick=()=>take(ph)});

/* 3. мыльница, а для загруженного фото альбом */
const CSEQ=13;
const photo=script(async(w)=>{const c=stage("comp_front");pic("comp_front",c);const L=lensView(c,"comp_lens",AT.compLens,2.1,15.4,AT.compPatch);for(let i=1;i<=CSEQ;i++)img(`img/comp${String(i).padStart(2,"0")}.webp`).catch(()=>{});img("img/comp_back.webp").catch(()=>{});say("Снимите новое или достаньте готовое из альбома",["Снять",()=>compAim(c,L)],["Открыть альбом",()=>upload(album),1])});
const compAim=script(async(w,c,L)=>{const cam=openCam();say();await w(A(c,[{transform:Z0},{transform:zoomKf(...AT.compLens,3.2)}],900,"cubic-bezier(.5,0,.2,1)"));if(await w(cam)){live(L.lv);A(L.g,[{opacity:0},{opacity:1}],400);say("Смотрите в объектив",["Снять",()=>compShoot(c,L)],["Из альбома",()=>upload(album),1])}else noCam(album)});
const compShoot=script(async(w,c,L)=>{say();await countdown(w,L.n);const v=$("#vid");S.land=v.videoWidth>v.videoHeight;S.shots=[grab(S.land?1.5:2/3)];S.from="cam";flash();await w(wait(600));closeCam();L.g.style.opacity=0;
  await w(A(c,[{transform:c.style.transform},{transform:Z0}],700,"cubic-bezier(.5,0,.2,1)"));const F=await w(Promise.all(["img/comp_front.webp",...Array.from({length:CSEQ},(_,i)=>`img/comp${String(i+1).padStart(2,"0")}.webp`),"img/comp_back.webp"].map(img)));
  const cv=mk("canvas","full"+(wideOn?" soft":""),c);cv.width=648;cv.height=1152;const x=cv.getContext("2d");x.drawImage(F[0],0,0,648,1152);SND.page();await w(new Promise(r=>{const t0=performance.now(),T=CALM?1:1050,t=run;(function f(n){if(t!==run)return r();const u=Math.min(1,(n-t0)/T),i=Math.round(u*(F.length-1));x.drawImage(F[i],0,0,648,1152);u<1?requestAnimationFrame(f):r()})(t0)}));
  pic("comp_back",c);const l=box(mk("div","ab",c),AT.lcd);l.style.cssText+=";background:#050505;overflow:hidden;opacity:0;border-radius:1%";const p=render(900);p.style.cssText="position:absolute;inset:0;margin:auto;max-width:100%;max-height:100%;"+(S.land?"width:100%":"height:100%");l.append(p);const d=mk("div","ab",l);d.textContent=new Date().toLocaleDateString("ru-RU",{day:"2-digit",month:"2-digit",year:"2-digit"}).replace(/\//g,".");d.style.cssText+=`;right:4%;bottom:4%;color:#ffb32e;font-size:${film.clientWidth*.036}px;letter-spacing:.02em;text-shadow:0 0 6px rgba(255,90,0,.8)`;
  const g=mk("div","ab",l);g.style.cssText+=";inset:0;background:linear-gradient(125deg,rgba(255,255,255,.16),transparent 38%)";cv.remove();A(l,[{opacity:0},{opacity:.4,offset:.3},{opacity:.1,offset:.45},{opacity:1}],420,"linear");await w(A(c,[{transform:Z0},{transform:zoomKf(39.5,50.6,1.45)}],900,"cubic-bezier(.4,0,.2,1)"));say("Вот что получилось",["Забрать",()=>take(p)],["Ещё раз",photo,1])});
const album=script(async(w)=>{const c=stage("album_open");say();c.style.perspective="1400px";const cl=pic("album_closed",c),op=pic("album_open",c),gut=wideOn?(AT.page[0]-1.2+108.02)/316.05*100:0;op.style.clipPath=`inset(0 0 0 ${gut}%)`;op.style.opacity=0;await w(Promise.all([img(`img/${ver("album_open")}.webp`),img(`img/${ver("album_closed")}.webp`),img("memories.svg")]));const[px,py,pw,phh]=AT.page;
  const full={remove(){op.style.opacity=1}},page=box(mk("div","ab",c),AT.page);const m=mk("img","ab",page);m.src="memories.svg";m.alt="memories";m.style.cssText+=";left:27%;width:46%;top:4.5%;transform:rotate(-4deg);clip-path:inset(-20% 100% -20% 0)";
  const[W,H]=size(),pwid=S.land?70:52,ph=mk("div","ab",page);ph.style.cssText+=`;width:${pwid}%;left:${50-pwid/2}%;top:${S.land?36:28}%;transform:rotate(2deg);filter:drop-shadow(0 2px 2px rgba(20,0,0,.5)) drop-shadow(5px 9px 9px rgba(20,0,0,.45))`;const p=render(900);p.style.cssText="width:100%;display:block;border:.6em solid #f7f1e4;border-width:"+film.clientWidth*.011+"px";ph.append(p);
  const cv=box(mk("div","ab",c),[px-1.7,py-1,pw+3.4,phh+2]);cv.style.cssText+=";transform-origin:0 50%;transform-style:preserve-3d";const fr=mk("div","ab",cv);fr.style.cssText+=`;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden`;const fi=pic("album_closed",fr,"ab");const sx=100/(pw+3.4)*100,sy=100/(phh+2)*100;fi.style.cssText+=`;width:${sx}%;height:${sy}%;left:${-(px-1.7)/(pw+3.4)*100}%;top:${-(py-1)/(phh+2)*100}%;max-width:none`;
  const mm=mk("img","ab",fr);mm.src="memories.svg";mm.alt="";mm.style.cssText+=";left:35%;width:34%;top:28.5%;filter:brightness(0) sepia(1) opacity(.85)";const bk=mk("div","ab",cv);bk.style.cssText+=";inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;transform:rotateY(180deg);background:#5b0911";full.remove();
  await w(wait(700));SND.page();await w(A(cv,[{transform:"rotateY(0deg)"},{transform:"rotateY(-172deg)"}],1300,"cubic-bezier(.45,0,.25,1)"));if(wideOn){const l=pic("album_open",c);c.insertBefore(l,op);await w(A(l,[{opacity:0},{opacity:1}],220));cl.remove()}cv.remove();await w(A(m,[{clipPath:"inset(-20% 100% -20% 0)"},{clipPath:"inset(-20% -5% -20% 0)"}],1100,"linear"));say("А вот и ваш кадр",["Достать",()=>take(ph)],["Другое фото",()=>upload(album),1]);p.onclick=()=>take(ph)});

/* ===== студия: стикеры, рамка, заказ ===== */
const STEPS=["Фото","Рамка","Заказ"];let ready3=false,no3=false;
async function studio(step){$("#pane").scrollTop=0;closeCam();S.step=step;document.body.classList.add("st");$("#scene").hidden=true;$("#studio").hidden=false;$("#film").innerHTML="";
  $("#tabs").innerHTML=STEPS.map((t,i)=>`<button role="tab" aria-selected="${i+1===step}" data-i="${i+1}">${t}</button>`).join("");$("#tabs").onclick=e=>{const b=e.target.closest("button");if(b)studio(+b.dataset.i)};
  const three=step>1;$("#ed").hidden=three;$("#v3").hidden=!three;$("#view").classList.toggle("three",three);$("#pane").hidden=step===3;$("#order").hidden=step!==3;$("#next").textContent=step===3?(SAMPLE?"Тестовый режим":"Заказать"):"Дальше";$("#next").disabled=SAMPLE&&step===3;$("#price").hidden=step<2||!DEMO;if(step>1&&DEMO){$("#p-sum").textContent="Считаем…";$("#p-note").textContent=""}$("#prev").textContent=step===1?"Переснять":"Назад";$("#save").hidden=step!==1;$("#omsg").textContent="";
  if(step===1){pane1();requestAnimationFrame(drawEd);await Promise.all(Object.keys(ST_NAME).map(async k=>{if(!stImg[k])try{stImg[k]=await img(`st/${k}.webp`)}catch(e){}}));if(S.step===1)drawEd()}
  else{S.sel=-1;if(!ready3&&!no3)try{Frame3D.init($("#v3"));ready3=true}catch(e){console.error(e);no3=true}if(no3){toast("Рамку в объёме этот браузер не показывает, заказ всё равно сработает");$("#v3").hidden=true;$("#ed").hidden=false;$("#view").classList.remove("three");requestAnimationFrame(drawEd)}else build3();if(no3)priceSoon();if(step===2)pane2();else summary();if(!no3)Frame3D.zoom(0);tip(step===2&&!no3&&Frame3D.canRotate()?"Рамку можно крутить и приближать":"")}}
const tip=t=>{$("#tip").innerHTML=t?`<span>${t}</span>`:""};
$("#next").onclick=()=>{
  if(S.step<3)return studio(S.step+1);
  if(SAMPLE)return toast("Тестовый пример · заказ не отправляется");
  const result=ruDelivery($("#order"));
  $("#omsg").textContent=result.error||"";
  if(result.error){toast(result.error);result.field.focus();return}
  send(result.data);
};
/* заказ: картинка рамки и фото для печати 300 точек на дюйм уходят в закрытое хранилище */
const API="https://fvkzlovyguouabrdlgpu.supabase.co/functions/v1/api/order",jpg=c=>new Promise((r,j)=>c.toBlob(b=>b?r(b):j(new Error("blob")),"image/jpeg",.95));let sent="",sig="";
async function frameShot(){const ready=await build3();if(S.mini&&!ready)throw Error("Дождитесь загрузки брелока и повторите");const im=await img(Frame3D.snap(1000,1000,-.06,.24)),c=mk("canvas");c.width=c.height=1000;const x=c.getContext("2d");x.fillStyle="#ead9bd";x.fillRect(0,0,1000,1000);x.drawImage(im,0,0,1000,1000);return c}
async function send(d){const b=$("#next"),m=$("#omsg"),f=S.frame,done=t=>{m.textContent=t;m.scrollIntoView({block:"nearest"})};b.disabled=true;$("#prev").disabled=true;$("#tabs").inert=true;done("Отправляем заказ…");
  try{
    clearTimeout(pane2.z);
    if(!no3&&["bear","pig"].includes(f.special)&&!await Frame3D.mesh(f.special))throw Error("Модель не загрузилась, попробуйте ещё раз.");
    const preview=no3?null:await frameShot();
    if(!no3)try{calc=Frame3D.measure()}catch{calc=null}
    const{keepc,...fr}=f,data={...d,summary:$("#sum").textContent,calc:calc&&{g:calc.g,h:calc.h,w:calc.w,l:calc.l,z:calc.z},shown:0,spec:{version:32,shipping:"ozon-pvz",mini:S.mini,format:S.mini?"mini":S.f.key,size:S.mini?[20,60]:size(),slots:slots(),estimate:calc,count:shotN(),grid:grid(),frame:fr,background:S.bg,colors:S.bc,scale:S.bz}},fd=new FormData(),now=JSON.stringify(data)+S.shots.length;
    if(sig!==now||!sent){sig=now;sent=crypto.randomUUID()}fd.set("data",JSON.stringify({...data,key:sent}));
    if(preview)fd.set("frame",await jpg(preview),"frame.jpg");
    const P=many(f)?trioCuts():f.special?[roundCut(0,CUT[f.special]||1)]:[render(Math.round(size()[0]*300/25.4))];for(let i=0;i<P.length;i++)fd.set("photo"+(i+1),await jpg(P[i]),`photo${i+1}.jpg`);
    const r=await fetch(API,{method:"POST",body:fd}),j=await r.json().catch(()=>({}));if(!r.ok||!j.id)throw new Error(j.error||"");
    sent="";done(`Заказ ${j.id} принят. Итог с доставкой Ozon пришлём в переписке.`);b.textContent="Заказ принят";toast(`Заказ ${j.id} принят`);return
  }catch(e){console.error(e);done(e.message&&/[а-я]/i.test(e.message)?e.message:"Заказ не ушёл. Проверьте интернет и нажмите ещё раз.");b.disabled=false}finally{$("#prev").disabled=false;$("#tabs").inert=false;if(S.step===3)build3()}}
$("#order").onsubmit=e=>{e.preventDefault();$("#next").click()};
$("#prev").onclick=()=>S.step>1?studio(S.step-1):start(S.f.key);
/* сохранить снимок себе: размер для экрана и сторис, полный остаётся для печати */
$("#save").onclick=async()=>{const b=$("#save"),[W,H]=size(),cv=render(1280*W/Math.max(W,H)),name=`photobooth-${S.f.key}.jpg`;b.disabled=true;
  try{const blob=await new Promise((r,j)=>cv.toBlob(x=>x?r(x):j(new Error("blob")),"image/jpeg",.92)),touch=matchMedia("(pointer:coarse)").matches;
    if(window.claude)return toast("В превью сохранить нельзя, кнопка работает на самом сайте");
    if(touch){const f=new File([blob],name,{type:"image/jpeg"});if(navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f]});return}catch(e){if(e.name==="AbortError")return}
      /* встроенные браузеры Instagram и Telegram: показываем картинку, её сохраняют долгим нажатием */
      $("#keep-img").src=cv.toDataURL("image/jpeg",.92);$("#keep").hidden=false;$("#keep-x").focus();return}
    const a=mk("a"),u=URL.createObjectURL(blob);a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);toast("Фото сохранено в загрузки")
  }catch(e){console.error(e);toast("Не получилось сохранить, попробуйте ещё раз")}finally{b.disabled=false}};
$("#keep-x").onclick=()=>{$("#keep").hidden=true;$("#keep-img").removeAttribute("src")};
function summary(){
  const f=S.frame;
  if(S.mini){$("#sum").textContent="Фотобрелок · 20 × 60 мм, 4 кадра. Рамка: "+(f.shape==="flat"?"плоская":"пухлая")+", "+colName(f.color) +". "+(Workshop.isFlat(f.charm)?"Плоская двусторонняя":"Объёмная")+" подвеска · "+Workshop.charms[f.charm]+". "+Workshop.selected(f.charm,f.inks).map((c,i)=>Workshop.zones(f.charm)[i]+" — "+(FRAME_COLORS.find(a=>a[1].toUpperCase()===c)?.[0]||c)).join(", ")+".";return}
  const n=f.special?SPEC[f.special][0].toLowerCase():FRAME_SHAPES.find(x=>x[0]===f.shape)[1].toLowerCase(),c=colName(f.color);$("#sum").textContent=`${f.special?SPEC[f.special][1]:inB()?(grid()?"Фото 10×10, четыре кадра два на два":`Полоска 5×15, ${["","","два","три","четыре"][S.cnt]} кадра вертикально`):S.f.name}. Рамка: ${n}, ${c}${(!f.special||own(f))&&f.pat!=="none"?", "+`узор «${PATS[f.pat].n}», рисунок ${colName(f.pcolor)}`:""}${f.th>.7?`, толщина бортика ${Math.round(f.th*100)}%`:", бортик минимальный"}${f.dp>.35?`, глубина ${Math.round(f.dp*100)}%`:", глубина минимальная"}.${S.bg==="none"?"":` Фон: ${Paper.BG[S.bg].n.toLowerCase()}.`}${S.stickers.some(isT)?` На фото: «${S.stickers.filter(isT).map(t=>t.txt.replace(/\n/g," ")).join(", ")}».`:""}${!f.special&&f.word?` На рамке: «${f.word.trim().replace(/\n/g," ")}».`:""}${!f.special?(f.stand?" На подставке.":" На магните."):""}`}
let cuts=[],b3=0,reverseCharm=false,inkZone=0,inksByCharm={};async function build3(){if(no3)return;calc=null;const f=S.frame,n=++b3;let tile=null;if((!f.special||own(f))&&f.pat!=="none")try{tile=await Pattern.canvas(f.pat,f.color,f.pcolor)}catch(e){toast("Узор не загрузился, проверьте интернет")}if(f.mini){
    try{await Promise.all([Workshop.part(f.shape),Workshop.part(f.charm)])}
    catch(e){if(n===b3)toast("Модель не загрузилась. Проверьте интернет и выберите ещё раз");return false}
  }
  if(n!==b3||S.step<2)return;
  Frame3D.build({...f,reverseCharm:S.step===2&&reverseCharm,tile,sq:grid(),slots:slots()},f.special?null:render(size()[0]*10),size(),many(f)?cuts:f.special?[roundCut(0,CUT[f.special]||1)]:null);priceSoon();return true}
const DEMO=new URLSearchParams(location.search).has("raschet");
let calc=null;
function priceSoon(n=0){
  clearTimeout(priceSoon.t);
  priceSoon.t=setTimeout(()=>{
    if(S.step<2)return;
    try{calc=no3?null:Frame3D.measure()}catch{calc=null}
    if(!calc&&!no3&&n<12)return priceSoon(n+1);
    drawPrice();
  },n?400:125);
}
function drawPrice(){
  $("#price").hidden=!DEMO||S.step<2;
  if(!DEMO)return;
  const price=calc&&PreviewRates.amount(calc,{frame:S.frame,format:S.f.key,mini:S.mini});
  $("#p-sum").textContent=price?"≈ "+price.total+" ₽":"Расчёт недоступен";
  $("#p-note").textContent=calc?"Тестовые тарифы без доставки · "+calc.g.toFixed(1)+" г · "+Math.round(calc.h*60)+" мин · "+calc.swaps+" смен цвета · "+[calc.w,calc.l,calc.z].map(x=>+x.toFixed(1)).join(" × ")+" мм":"Нужна поддержка 3D";
}
addEventListener("storage",e=>{if(e.key===PreviewRates.key&&S.step>1)priceSoon()});
/* узкие рамки идут по краю готового фото. Рамки со своим вырезом держат один снимок, у полоски вместо них столбик из трёх томатов */
const CUT={},many=f=>f.special==="trio"?shotN():0,own=f=>/star|petal/.test(f.special);
const SPEC={tomato:["Томат","Круглое фото 7 см"],bear:["Мишка","Круглое фото 9 см"],pig:["Поросёнок","Круглое фото 9 см"],star:["Звезда","Фото звездой, 9 см"],petal:["Цветок","Фото цветком, 9 см"],get trio(){const n=shotN(),w=["","","Два","Три","Четыре"][n];return[`${w} томата`,`${w} круглых фото по ${n===4&&!grid()?4:5} см`]}};
const wide=()=>inB()?["trio"]:S.f===FM.photo?Object.keys(SPEC).filter(k=>k!=="trio"):["tomato"];
const colName=c=>(FRAME_COLORS.find(x=>x[1]===c)||["как на узоре"])[0].toLowerCase();
const lab=(t,p)=>{mk("p","lab",p).textContent=t};const line=p=>mk("div","strip",p);
/* ползунок: значение меняется сразу, панель при этом не перестраивается и не дёргается */
function range(p,name,v,a,b,fn){lab(name,p);const i=mk("input","",p);i.type="range";i.min=a;i.max=b;i.step=.05;i.value=v;i.setAttribute("aria-label",name);i.oninput=()=>fn(+i.value);return i}
function chips(p,list,val,fn){const l=line(p);list.forEach(([k,n])=>{const b=mk("button","chip",l);b.textContent=n;b.setAttribute("aria-pressed",k===val);b.onclick=()=>fn(k)});return l}
function sw(p,list,val,fn){const l=line(p);list.forEach(([n,c])=>{const b=mk("button","sw",l);b.style.background=c;b.title=n;b.setAttribute("aria-label",n);b.setAttribute("aria-pressed",c===val);b.onclick=()=>fn(c)});return l}
/* перерисовка панели не должна сбрасывать прокрутку */
function keep(fn){const p=$("#pane"),y=p.scrollTop,xs=[...p.querySelectorAll(".strip")].map(e=>e.scrollLeft);p.innerHTML="";fn(p);p.scrollTop=y;[...p.querySelectorAll(".strip")].forEach((e,i)=>e.scrollLeft=xs[i]||0)}
let pack="Стразы";
const thumbs=new Map(),bgThumb=k=>{const id=[S.f.key,S.land,S.foot,inB()&&S.cnt+""+grid(),k,k==="none"&&S.paper].join();if(!thumbs.has(id))thumbs.set(id,bgThumb0(k));return thumbs.get(id)},bgThumb0=k=>{const B=Paper.BG[k],[W,H]=size(),c=document.createElement("canvas"),q=132/Math.max(W,H)*1.2,x=c.getContext("2d"),was=[S.bg];c.width=W*q;c.height=H*q;const draw=()=>{const o=S.bg;S.bg=k;const sl=slots();S.bg=o;x.setTransform(q,0,0,q,0,0);x.fillStyle=k==="none"?S.paper:"#fff";x.fillRect(0,0,W,H);if(k!=="none")Paper.back(x,k,W,H,sl,"",B.f,draw);sl.forEach(s=>{const p=Paper.pts(B.w,s);Paper.rim(x,B,p,s,B.e?1:0,"",1);Paper.path(x,p);x.fillStyle="#a9a29a";x.fill();Paper.rim(x,B,p,s,B.e?1:0,"")});if(k!=="none")Paper.draw(x,k,W,H,sl)};draw();return c};
const TC=[["Чернила","#1a0f0c"],["Белый","#fffaf0"],...[["Вишня","#9b1019"],["Томат","#cf1420"],["Розовый","#f29ab8"],["Масло","#f7e08a"],["Какао","#4a2a22"],["Зелёный","#1d6b3c"],["Небо","#94c4ee"],["Синий","#2446a8"]]];
let soon=0;const drawSoon=()=>{if(!soon)soon=requestAnimationFrame(()=>{soon=0;drawEd()})};
const redo=()=>{pane1();drawEd()};
function pane1(){const sel=S.stickers[S.sel];if(sel)S.tab=isT(sel)?"text":"st";
  keep(p=>{const nv=chips(p,S.mini?[["st","Стикеры"],["film","Цвет фото"]]:[["st","Стикеры"],["bg","Фон"],["text","Надпись"],["film","Цвет"]],S.tab,k=>{S.tab=k;S.sel=k==="text"&&firstT()?S.stickers.indexOf(firstT()):-1;$("#pane").scrollTop=0;redo()});nv.classList.add("sub");
  if(S.tab==="st"){
    if(sel){lab(ST_NAME[sel.k],p);const r=mk("div","row",p);[["Ещё такой",()=>{S.stickers.push({...sel,x:sel.x+sel.s*.5,y:sel.y+sel.s*.3});S.sel=S.stickers.length-1}],["Наверх",()=>{S.stickers.splice(S.sel,1);S.stickers.push(sel);S.sel=S.stickers.length-1}],["Снять",()=>{S.stickers.splice(S.sel,1);S.sel=-1}]].forEach(([t,f])=>{const b=mk("button","chip",r);b.textContent=t;b.onclick=()=>{f();redo()}})}
    chips(p,Object.keys(STICKERS).map(k=>[k,k]),pack,k=>{pack=k;pane1()}).style.marginTop="10px";const l=line(p);l.style.marginTop="8px";STICKERS[pack].forEach(k=>{const b=mk("button","stk",l);b.setAttribute("aria-label",ST_NAME[k]);const i=mk("img","",b);i.src=`st/${k}.webp`;i.alt="";b.onclick=()=>addSt(k)});
    lab("Рассыпать",p);const r=mk("div","row",p);[["Стразы",()=>scatter(["gem_clear","gem_pink","gem_blue","pearl","gem_clear","spark"],.03,.045,520)],["Блеск",()=>scatter(["star_gold","star_silver","spark","heart_chrome","disco","spark","star_silver","butter"],.05,.07,640)]].forEach(([t,f])=>{const b=mk("button","chip",r);b.textContent=t;b.onclick=f});
    if(S.stickers.some(t=>!isT(t))){const d=mk("button","chip",r);d.textContent="Убрать все";d.onclick=()=>{S.stickers=S.stickers.filter(isT);S.sel=-1;redo()}}}
  if(S.tab==="bg"){chips(p,[["","Выбрать фон"],["1","Настроить"]],S.tune?"1":"",k=>{S.tune=!!k;$("#pane").scrollTop=0;pane1()}).style.margin="12px 0";if(!S.tune){const l=line(p);const all=Object.entries(Paper.BG);[all[0],...all.filter(e=>e[1].k||e[0]==="fawn"),...all.slice(1).filter(e=>!e[1].k&&e[0]!=="fawn")].forEach(([k,B])=>{const b=mk("button","pt bgt",l);b.append(bgThumb(k));mk("span","",b).textContent=B.n;b.setAttribute("aria-pressed",S.bg===k);b.onclick=()=>{applyBg(k);redo()}});}else{
    const Bw=Paper.BG[S.bg].w;lab("Рамка вокруг кадра",p);chips(p,[...WINS,.../rect|round/.test(Bw)?[]:[[Bw,"Как у фона"]]],S.win,k=>{S.win=k;redo()});
    range(p,"Толщина обводки",S.ln,0,4,v=>{const was=S.ln;S.ln=v<.08?0:v;drawSoon();if(!was!==!S.ln){clearTimeout(pane1.t);pane1.t=setTimeout(pane1,350)}});if(S.ln){lab("Цвет обводки",p);sw(p,FRAME_COLORS,S.lc||(Paper.BG[S.bg].e||[])[1]||Paper.BG[S.bg].t,c=>{S.lc=c;redo()})}
    lab("Место под подпись снизу",p);chips(p,[["1","Есть"],["","Нет"]],foot()?"1":"",k=>{S.foot=!!k;const t=firstT();if(t&&t.fit){[t.x,t.y]=cap();fitT(t)}S.shots.forEach(q=>Object.assign(q,{ox:0,oy:0,z:1}));redo()});
    if(S.bg==="none"){if(S.f!==FM.photo||foot()){lab("Цвет бумаги",p);sw(p,PAPERS,S.paper,c=>{S.paper=c;redo()})}}else{const c=Paper.cols(S.bg),setC=(i,v)=>{const old=S.bc[i]||c[i];S.bc[i]=v;if(!i)S.stickers.filter(isT).forEach(t=>{if(t.pc===old||t.pc===Paper.BG[S.bg].pc)t.pc=v});redo()};if(Paper.scalable(S.bg))range(p,"Масштаб рисунка",S.bz,.5,2.5,v=>{S.bz=v;drawSoon()});
      lab("Цвет фона",p);sw(p,FRAME_COLORS,S.bc[0]||c[0],v=>setC(0,v));if(c[1]){lab("Цвет рисунка",p);sw(p,FRAME_COLORS,S.bc[1]||c[1],v=>setC(1,v))}if(S.bc.length||S.bz!==1){const b=mk("button","chip",mk("div","row lab",p));b.textContent="Вернуть как было";b.onclick=()=>{if(S.bc[0])setC(0,c[0]);S.bc=[];S.bz=1;redo()}}
      if(Paper.BG[S.bg].o){lab("Рисунки поверх",p);chips(p,[["1","Оставить"],["","Убрать"]],S.art?"1":"",k=>{S.art=!!k;redo()})}}
    if(inB()){lab("Как стоят кадры",p);const r=mk("div","pick",p);LAY.filter(l=>l[0]<=S.shots.length).forEach(([n,g,t])=>{const b=mk("button","",r);layIcon(b,n,g);mk("span","",b).textContent=t;b.setAttribute("aria-pressed",S.cnt===n&&grid()===!!g);b.onclick=()=>{setLay(n,g);redo()}});if(S.cnt<S.shots.length){lab("Не вошли в полоску",p);const l=line(p);S.shots.slice(S.cnt).forEach((sh,i)=>{const b=mk("button","rnd",l),c=mk("canvas","",b),x=c.getContext("2d");c.width=c.height=136;const[a,d,w,h]=cover(sh.img.width,sh.img.height,136,136);x.drawImage(sh.img,a,d,w,h);b.setAttribute("aria-label","Поставить этот кадр на полоску");b.onclick=()=>{const j=S.cnt+i;[S.shots[S.cur],S.shots[j]]=[S.shots[j],S.shots[S.cur]];redo()}});mk("p","note lab",p).textContent=`Нажмите, и кадр встанет на место ${S.cur+1}. Другое место выбирается касанием на самой полоске.`}}
    if(S.f===FM.photo){lab("Как стоит фото",p);chips(p,[["0","Вертикально"],["1","Горизонтально"]],S.land?"1":"0",k=>{const L=k==="1";if(L!==S.land){S.land=L;S.stickers=S.stickers.filter(isT);applyBg(S.bg)}redo()})}}}
  if(S.tab==="text"){const t=sel&&isT(sel)?sel:null;if(t){const a=mk("textarea","",p);a.id="tx";a.rows=2;a.value=t.txt;a.maxLength=120;a.placeholder="Напишите что хотите";a.setAttribute("aria-label","Текст надписи");a.oninput=()=>{t.txt=a.value;delete t.sample;fitT(t);drawEd()};a.onfocus=()=>{if(t.sample)a.select()};
      mk("p","note",p).textContent="Вторая строка мельче, туда удобно поставить дату.";lab("Почерк",p);chips(p,Object.entries(FONTS),t.f,k=>{t.f=k;fitT(t);redo()});[...p.lastChild.children].forEach((b,i)=>b.style.fontFamily=`"${Object.keys(FONTS)[i]}"`);
      lab("Цвет текста",p);sw(p,TC,t.c,c=>{t.c=c;redo()});lab("Подложка",p);chips(p,[["","Без неё"],["plate","Плашка"],["lace","Кружево"]],t.p,k=>{t.p=k;redo()});if(t.p){lab("Цвет подложки",p);sw(p,TC,t.pc,c=>{t.pc=c;redo()})}}
    const r=mk("div","row lab",p),add=mk("button","chip",r);add.textContent=firstT()?"Ещё надпись":"Добавить надпись";add.onclick=()=>{S.sel=S.stickers.indexOf(addText(firstT()?"Ещё пара слов":"Ваш текст"));S.stickers[S.sel].sample=1;redo()};if(t){const d=mk("button","chip",r);d.textContent="Убрать надпись";d.onclick=()=>{S.stickers.splice(S.sel,1);S.sel=-1;redo()}}}
  if(S.tab==="film"){lab("Плёнка",p);chips(p,FILTERS,S.filter,k=>{S.filter=k;redo()})}});
  tip(S.sel>=0?"Тяните за уголок, чтобы повернуть и увеличить":S.stickers.length?"":matchMedia("(hover:hover)").matches?"Фото можно двигать мышкой, размер меняется колёсиком":"Фото можно двигать и растягивать двумя пальцами")}
function addSt(k){const s=slots()[S.cur]||slots()[0],gem=/gem|pearl|spark/.test(k);S.stickers.push({k,x:s.x+s.w*(.25+Math.random()*.5),y:s.y+s.h*(.25+Math.random()*.5),s:Math.min(s.w,s.h)*(gem?.2:.38),r:(Math.random()-.5)*.6});S.sel=S.stickers.length-1;pane1();drawEd()}
/* рассыпать набор по краям: s0 и ds это размер в долях ширины, area сколько мм² на штуку */
function scatter(K,s0,ds,area){const[W,H]=size(),N=Math.round(W*H/area);for(let i=0;i<N;i++){const e=Math.random(),a=Math.random(),m=W*.09,side=Math.random()*(W+H)*2;let x,y;if(side<W*2){x=a*W;y=side<W?e*m+2:H-2-e*m}else{y=a*H;x=side<W*2+H?e*m+2:W-2-e*m}S.stickers.push({k:K[Math.random()*K.length|0],x,y,s:W*(s0+Math.random()*ds),r:Math.random()*6})}S.sel=-1;pane1();drawEd()}
/* редактор */
const ed=$("#ed");let edK=1;
function drawEd(){if(S.step!==1&&!no3)return;const v=$("#view"),[W,H]=size(),top=innerWidth<900?56:0,dp=Math.min(2.5,devicePixelRatio||1),k=Math.min((v.clientWidth-36)/W,(v.clientHeight-top-44)/H);edK=k;ed.style.left=(v.clientWidth-W*k)/2+"px";ed.style.top=top+(v.clientHeight-top-30-H*k)/2+"px";render(W*k*dp,{cv:ed,ui:dp});ed.style.width=W*k+"px";ed.style.height=H*k+"px"}
{const P=new Map();let g=null;const at=e=>{const r=ed.getBoundingClientRect();return{x:(e.clientX-r.left)/edK,y:(e.clientY-r.top)/edK}};let q=0;const redraw=()=>{if(!q)q=requestAnimationFrame(()=>{q=0;drawEd()})};
  const hit=p=>{for(let i=S.stickers.length-1;i>=0;i--){const t=S.stickers[i],dx=p.x-t.x,dy=p.y-t.y,c=Math.cos(-t.r),n=Math.sin(-t.r),[w,h]=Paper.box(t);if(Math.abs(dx*c-dy*n)<Math.max(w/2,11/edK)&&Math.abs(dx*n+dy*c)<Math.max(h/2,11/edK))return i}return-1};
  const setS=(t,v)=>{t.s=Math.max(isT(t)?1.8:3,Math.min(size()[0]*(isT(t)?.6:1.2),v));delete t.fit};
  const base=()=>{const a=[...P.values()];if(a.length>1){const o=S.sel>=0?S.stickers[S.sel]:S.shots[S.cur];g={m:"two",d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),a:Math.atan2(a[1].y-a[0].y,a[1].x-a[0].x),s:o.s,r:o.r,z:o.z}}};
  ed.addEventListener("pointerdown",e=>{e.preventDefault();ed.setPointerCapture(e.pointerId);const p=at(e);P.set(e.pointerId,p);if(P.size>1)return base();const t=S.stickers[S.sel];
    if(t){const[w,h]=Paper.box(t),c=Math.hypot(w,h)/2,a=t.r+Math.atan2(h,w);if(Math.hypot(p.x-t.x-c*Math.cos(a),p.y-t.y-c*Math.sin(a))<22/edK){g={m:"rot",d:Math.hypot(p.x-t.x,p.y-t.y)||1,a:Math.atan2(p.y-t.y,p.x-t.x),s:t.s,r:t.r};return}}
    const h=hit(p),was=S.sel;if(h>=0){S.sel=h;const s=S.stickers[h];g={m:"mv",dx:s.x-p.x,dy:s.y-p.y}}else{S.sel=-1;const i=slots().findIndex(s=>p.x>=s.x&&p.x<=s.x+s.w&&p.y>=s.y&&p.y<=s.y+s.h);if(i>=0){S.cur=i;const s=S.shots[i];g={m:"pan",p,ox:s.ox,oy:s.oy}}else g=null}if(was!==S.sel)pane1();redraw()});
  ed.addEventListener("pointermove",e=>{if(!P.has(e.pointerId)||!g)return;const p=at(e);P.set(e.pointerId,p);const t=S.stickers[S.sel];
    if(g.m==="mv"&&t){t.x=p.x+g.dx;t.y=p.y+g.dy}else if(g.m==="rot"&&t){setS(t,g.s*Math.hypot(p.x-t.x,p.y-t.y)/g.d);t.r=g.r+Math.atan2(p.y-t.y,p.x-t.x)-g.a;if(Math.abs(t.r)<.045)t.r=0}
    else if(g.m==="pan"){const s=S.shots[S.cur],l=slots()[S.cur],k=Math.max(l.w/s.img.width,l.h/s.img.height)*s.z,mx=(s.img.width*k-l.w)/2,my=(s.img.height*k-l.h)/2,c=v=>Math.max(-1,Math.min(1,v));if(Math.abs(mx)>.2)s.ox=c(g.ox+(p.x-g.p.x)/mx);if(Math.abs(my)>.2)s.oy=c(g.oy+(p.y-g.p.y)/my)}
    else if(g.m==="two"&&P.size>1){const a=[...P.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)/g.d;if(t){setS(t,g.s*d);t.r=g.r+Math.atan2(a[1].y-a[0].y,a[1].x-a[0].x)-g.a}else setZ(g.z*d)}redraw()});
  const up=e=>{P.delete(e.pointerId);g=null};ed.addEventListener("pointerup",up);ed.addEventListener("pointercancel",up);
  ed.addEventListener("wheel",e=>{e.preventDefault();const f=Math.exp(-e.deltaY*.0015),t=S.stickers[S.sel];if(t)setS(t,t.s*f);else setZ(S.shots[S.cur].z*f);redraw()},{passive:false});
  /* мельче: пока снимок не войдёт в кадр целиком */
  const setZ=v=>{const s=S.shots[S.cur],l=slots()[S.cur],a=l.w/s.img.width,b=l.h/s.img.height;s.z=Math.max(Math.min(a,b)/Math.max(a,b),Math.min(4,v))};
  $("#zoom").querySelectorAll("button").forEach((b,i)=>b.onclick=()=>{const k=i?1/1.18:1.18;if(S.step>1){if(ready3)Frame3D.zoom(k);return}const t=S.stickers[S.sel];if(t)setS(t,t.s*k);else setZ(S.shots[S.cur].z*k);redraw()});
  addEventListener("keydown",e=>{if(S.step===1&&S.sel>=0&&(e.key==="Delete"||e.key==="Backspace")&&!/INPUT|TEXTAREA/.test(e.target.tagName)){S.stickers.splice(S.sel,1);S.sel=-1;pane1();drawEd()}})}
/* конструктор рамки: форма, фон, окошко, украшения, надпись, крепление */
const BARE={special:"",th:.7,dp:.35,psc:1,pat:"none",kant:"",kstyle:"",rim:"",studs:"",win:"",lace:"",stand:"",orn:"",ornc:"#fbfaf7",word:"",wordc:"#fbfaf7",wordf:"Dela Gothic One",keepc:""};
function miniPane(){
  const f=S.frame;
  const choose=patch=>{Object.assign(f,patch);if(no3)priceSoon();else build3();miniPane()};
  keep(p=>{
    lab("Рамка для фото 20 × 60 мм",p);
    chips(p,[["flat","Плоская"],["puffy","Пухлая"]],f.shape,shape=>choose({shape}));
    lab("Цвет рамки",p);
    sw(p,FRAME_COLORS,f.color,color=>choose({color}));
    lab("Вторая подвеска",p);
    const flat=Workshop.isFlat(f.charm);
    const list=Object.entries(Workshop.charms).filter(([key])=>Workshop.isFlat(key)===flat);
    const select=charm=>{
      reverseCharm=false;inkZone=0;
      choose({charm,inks:Workshop.selected(charm,inksByCharm[charm])});
    };
    chips(p,[["flat","Плоские"],["volume","Объёмные"]],flat?"flat":"volume",v=>{
      if((v==="flat")===flat)return;
      const link={"d-coral":"cray2",cray2:"d-coral","d-citron2":"lemon2",lemon2:"d-citron2"};
      select(link[f.charm]||(flat?"cray2":"d-coral"));
    });
    if(flat&&!no3){
      const flip=mk("button","chip",p);
      flip.textContent=reverseCharm?"↺ Показать лицевую сторону":"↻ Показать оборот";
      flip.onclick=()=>{reverseCharm=!reverseCharm;choose({})};
      flip.style.marginBottom="8px";
    }
    const group=chips(p,list,f.charm,select);
    group.style.flexWrap="wrap";
    for(const [i,b] of [...group.children].entries()){
      const k=list[i][0],icon=document.createElement("canvas");
      icon.width=icon.height=84;icon.style.cssText="width:32px;height:32px;vertical-align:middle;margin-right:5px";
      Workshop.part(k).then(({p,color,idx})=>{
        if(!icon.isConnected)return;
        const x=icon.getContext('2d'),pal=Workshop.selected(k,k===f.charm?f.inks:inksByCharm[k]);
        x.translate(42,43);x.scale(2.12,-2.12);
        for(let id=0;id<pal.length;id++){
          x.fillStyle=pal[id];
          if(flat){
            x.beginPath();
            for(let t=0;t<idx.length;t+=3){
              const a=idx[t]*3,u=idx[t+1]*3,v=idx[t+2]*3;
              if(color[idx[t]]!==id||p[a+2]!==3||p[u+2]!==3||p[v+2]!==3)continue;
              x.moveTo(p[a],p[a+1]);x.lineTo(p[u],p[u+1]);x.lineTo(p[v],p[v+1]);x.closePath();
            }
            x.fill();
          }else for(let a=0;a<color.length;a++)if(color[a]===id)x.fillRect(p[3*a]-.45,p[3*a+1]-.45,.9,.9);
        }
      }).catch(()=>icon.remove());
      b.prepend(icon);
    }
    const zones=Workshop.zones(f.charm),picked=Workshop.selected(f.charm,f.inks);
    if(inkZone>=zones.length)inkZone=0;
    lab("Цвет подвески",p);
    if(zones.length>1){
      const parts=chips(p,zones.map((label,i)=>[i,label]),inkZone,i=>{inkZone=i;miniPane()});
      parts.style.flexWrap="wrap";
      Array.from(parts.children).forEach((btn,i)=>{
        const dot=mk("span","");dot.style.cssText="display:inline-block;width:14px;height:14px;border:1px solid #8888;border-radius:50%;margin-right:6px;vertical-align:middle;background:"+picked[i];btn.prepend(dot);
      });
    }
    const base=Workshop.palette(f.charm)[inkZone];
    const colors=[["Исходный",base],...FRAME_COLORS.filter(a=>a[1].toUpperCase()!==base)];
    const swatches=sw(p,colors,picked[inkZone],c=>{
      const inks=picked.slice();inks[inkZone]=c.toUpperCase();inksByCharm[f.charm]=inks;choose({inks});
    });
    swatches.style.flexWrap="wrap";
    Array.from(swatches.children).forEach((btn,i)=>{
      btn.setAttribute("aria-label",zones[inkZone]+" · "+colors[i][0]);
      btn.setAttribute("aria-pressed",colors[i][1].toUpperCase()===picked[inkZone]);
    });
  });
}
function pane2(){if(S.mini)return miniPane();const f=S.frame,sp=f.special,o1=own(f),solid=!sp&&/beads|tube/.test(f.shape),narrow=!sp&&!solid,up=o=>{Object.assign(f,o);if(many(f))cuts=trioCuts();build3();pane2()};if(many(f))cuts=trioCuts();
  const T=[["shape","Форма"],["size","Размер"],many(f)&&["photo","Фото"],["bg",narrow||o1?"Фон":"Цвет"],(narrow||o1)&&["deco","Украшения"],narrow&&["word","Надпись"],!sp&&["fix","Крепление"]].filter(Boolean);if(!T.some(t=>t[0]===S.ftab))S.ftab="shape";
  keep(p=>{chips(p,T,S.ftab,k=>{S.ftab=k;$("#pane").scrollTop=0;pane2()}).classList.add("sub");const t=S.ftab,none=(v,fn)=>sw(p,[["Без цвета","transparent"],...FRAME_COLORS],v||"transparent",c=>fn(c==="transparent"?"":c)).firstChild.classList.add("no");
  if(t==="shape"){const row=(L,cur,fn)=>{const l=line(p);L.forEach(([k,n])=>{const b=mk("button","pt fr",l),im=mk("img","",b);im.alt="";im.src=`fr/${grid()?"grid":S.f.key}-${k}${k==="trio"&&!grid()&&shotN()!==3?shotN():""}.webp?v=21`;mk("span","",b).textContent=n;b.setAttribute("aria-pressed",cur===k);b.onclick=()=>fn(k)})},T=inB()?"trio":"tomato",W=wide().filter(k=>k!==T);
    /* у зверей и томатов свой цвет, при возврате к обычной форме вернётся прежний */
    const own1=k=>{const red={tomato:"#cf1420",trio:"#cf1420",bear:"#6e3a1c",pig:"#f29ab8"}[k],c=red||f.keepc||f.color;up({special:k,...(k==="trio"&&f.th>1.2?{th:1.2}:{}),color:c,keepc:red?f.keepc||f.color:"",...(f.pcolor===c?{pcolor:c==="#fbfaf7"?"#cf1420":"#fbfaf7"}:{})})};
    lab("Форма рамки",p);row([...FRAME_SHAPES,[T,SPEC[T][0]]],sp||f.shape,k=>SPEC[k]?own1(k):up({special:"",shape:k,...(f.keepc?{color:f.keepc,keepc:""}:{})}));
    if(W.length){lab("Фигурные, на одно фото",p);row(W.map(k=>[k,SPEC[k][0]]),sp,own1)}
    if(sp)mk("p","note lab",p).textContent=`${SPEC[sp][1]}. ${many(f)?"Кадры берём с полоски":"Вырезаем из вашего снимка"} вместе со стикерами, которые туда попали.`}
  if(t==="size"){const mx=many(f)?1.2:1.6;range(p,"Толщина бортика",Math.min(mx,f.th||1),.7,mx,v=>{f.th=v;clearTimeout(pane2.z);pane2.z=setTimeout(build3,70)});range(p,"Глубина",f.dp||1,.35,1.6,v=>{f.dp=v;clearTimeout(pane2.z);pane2.z=setTimeout(build3,70)});mk("p","note",p).textContent="Влево рамка площе, вправо объёмнее. Чтобы увидеть бок, покрутите её."+(many(f)?" Бортик толще не делаем, иначе столбик не поместится на стол принтера.":"")}
  if(t==="photo"){const l=line(p);l.style.marginTop="12px";cuts.forEach((_,i)=>{const b=mk("button","rnd",l),c=mk("canvas","",b);c.width=c.height=136;c.getContext("2d").drawImage(cuts[i],0,0,136,136);b.setAttribute("aria-label",`Поменять фото ${i+1}`);b.onclick=()=>{S.trio[i]=(S.trio[i]+1)%slots().length;up({})}});mk("p","note lab",p).textContent=(grid()?"Сначала два верхних томата, потом два нижних.":"Слева верхний томат, справа нижний.")+" Нажмите на кружок, чтобы поставить другой кадр."}
  if(t==="bg"){const pat=(narrow||o1)&&f.pat!=="none";lab(pat?"Цвет фона":"Цвет",p);sw(p,FRAME_COLORS,f.color,c=>up({color:c,...(c===f.pcolor?{pcolor:c==="#fbfaf7"?"#cf1420":"#fbfaf7"}:{})}));
    if(pat){range(p,"Масштаб узора",f.psc||1,.4,2.5,v=>{f.psc=v;clearTimeout(pane2.z);pane2.z=setTimeout(build3,70)});lab("Цвет рисунка",p);sw(p,FRAME_COLORS.filter(c=>c[1]!==f.color),f.pcolor,c=>up({pcolor:c}));if(f.color!==PATS[f.pat].c[0]||f.pcolor!==PATS[f.pat].c[1]||(f.psc||1)!==1){const b=mk("button","chip",mk("div","row lab",p));b.textContent="Вернуть как было";b.onclick=()=>up({psc:1,color:PATS[f.pat].c[0],pcolor:PATS[f.pat].c[1]})}}
    if(narrow||o1){lab("Узор",p);const l=line(p);[["none",{n:"Без узора"}],...Object.entries(PATS)].forEach(([k,P])=>{const b=mk("button","pt",l),c=mk("canvas","",b);c.width=c.height=132;mk("span","",b).textContent=P.n;b.setAttribute("aria-pressed",f.pat===k);
      const x=c.getContext("2d");if(k==="none"){x.fillStyle=f.pat==="none"?f.color:f.plain||"#fbfaf7";x.fillRect(0,0,132,132)}else Pattern.canvas(k,P.c[0],P.c[1],P.p?66:180).then(t=>{const r=P.p?66:180;for(let i=0;i<132;i+=r)for(let j=0;j<132;j+=t.height)x.drawImage(t,i,j)}).catch(()=>{});
      /* узор приходит в своих цветах, «Без узора» возвращает прежний цвет рамки */
      b.onclick=()=>up(k==="none"?{pat:k,psc:1,color:f.pat==="none"?f.color:f.plain||"#fbfaf7"}:{pat:k,color:P.c[0],pcolor:P.c[1],plain:f.pat==="none"?f.color:f.plain})});}}
  if(t==="deco"){lab("Рисунок",p);chips(p,[["","Без него"],["flowers","Цветы"],["stars","Звёзды"],["hearts","Сердечки"],["sparks","Блики"]],f.orn||"",k=>up({orn:k}));if(f.orn){lab("Цвет рисунка",p);sw(p,FRAME_COLORS,f.ornc,c=>up({ornc:c}))}
    if(o1){lab("Окантовка вокруг фото",p);none(f.kant,c=>up({kant:c}))}lab("Кант по внешнему краю",p);none(f.rim,c=>up({rim:c}));if(narrow){lab("Жемчужины",p);none(f.studs,c=>up({studs:c}))}}
  if(t==="word"){const a=mk("textarea","",p);a.id="fw";a.rows=2;a.maxLength=60;a.value=f.word||"";a.placeholder="Первая строка внизу, вторая вверху";a.setAttribute("aria-label","Надпись на рамке");a.style.marginTop="12px";a.oninput=()=>{const had=!!f.word;f.word=a.value;clearTimeout(pane2.t);pane2.t=setTimeout(()=>{build3();if(had!==!!f.word&&S.ftab==="word"){pane2();const n=$("#fw");n.focus();n.setSelectionRange(n.value.length,n.value.length)}},250)};
    if(f.word){lab("Почерк",p);chips(p,Object.entries(FONTS),f.wordf||"Dela Gothic One",k=>up({wordf:k}));lab("Цвет надписи",p);sw(p,FRAME_COLORS,f.wordc,c=>up({wordc:c}))}}
  if(t==="fix"){lab("Как крепится",p);chips(p,[["","На магните"],["1","На подставке"]],f.stand?"1":"",k=>up({stand:k?f.color:""}));if(f.stand){lab("Цвет подставки",p);sw(p,FRAME_COLORS,f.stand,c=>up({stand:c}))}}})}

/* ===== страницы ===== */
const SC={booth,polaroid,photo};
const SAMPLE=DEMO&&new URLSearchParams(location.search).has("sample");
async function sampleShots(){
  const rev=++run;
  const shots=await Promise.all(["cherry","disco","bow","daisy"].map(async(k,i)=>{
    const c=mk("canvas");c.width=640;c.height=480;
    const x=c.getContext("2d");
    x.fillStyle=["#f5c2d0","#bed8ea","#f8daa1","#c4dbbc"][i];x.fillRect(0,0,640,480);
    try{const im=await img("st/"+k+".webp");const r=335/Math.max(im.width,im.height);
      x.drawImage(im,(640-im.width*r)/2,(480-im.height*r)/2,im.width*r,im.height*r)
    }catch{x.fillStyle="#a80d12";x.font="200px sans-serif";x.fillText(String(i+1),265,300)}
    return {img:c,z:1,ox:0,oy:0};
  }));
  if(rev!==run)return;
  S.shots=shots.slice(0,shotN());S.from="upload";S.filter="none";studio(2);
}
function start(k){inkZone=0;inksByCharm={};reverseCharm=false;closeCam();S.mini=k==="booth"&&location.hash==="#mini";calc=null;const f=FM[k];Object.assign(S,{f,shots:[],stickers:[],sel:-1,cur:0,filter:f.filter,paper:f.paper,land:false,step:0,trio:[0,1,2,3],bg:"none",bz:1,bc:[],ln:0,lc:"",foot:undefined,cnt:S.cnt||4,grid:!!S.grid,tune:false,win:"rect",tab:"st",frame:{booth:{plain:"",shape:"cloud",color:"#f29ab8",pat:"none",pcolor:"#fbfaf7",special:""},polaroid:{shape:"puffy",color:"#f7d768",pat:"none",pcolor:"#cf1420",special:""},photo:{shape:"scallop",color:"#fbfaf7",pat:"ging",pcolor:"#cf1420",special:""}}[k],ftab:"shape"});S.frame={...BARE,...S.frame};
 if(S.mini)Object.assign(S,{cnt:4,grid:false,paper:"#ffffff",foot:false,frame:{...BARE,mini:true,shape:"flat",color:"#f29ab8",charm:"d-coral",inks:Workshop.palette("d-coral"),dp:1}});
 document.documentElement.classList.add("app");document.body.classList.remove("st");document.body.dataset.f=k;$("#home").hidden=true;$("#app").hidden=false;$("#scene").hidden=false;$("#studio").hidden=true;document.title=S.mini?"Фотобрелок":{booth:"Полоска из фотобудки",polaroid:"Полароид",photo:"Фото 10×15"}[k];if(SAMPLE)return sampleShots();SC[k]()}
function route(){$("#keep").hidden=true;const k=location.hash.slice(1);if(k==="mini")return start("booth");if(FM[k])return start(k);run++;closeCam();S.step=0;document.documentElement.classList.remove("app");$("#app").hidden=true;$("#home").hidden=false;document.title="Photo Booth, фотобудка с рамкой";$("#film").innerHTML=""}
$("#back").onclick=e=>{e.preventDefault();history.pushState(null,"",location.pathname+location.search);route();scrollTo(0,0)};
$("#snd").onclick=()=>{sound=!sound;$("#snd").setAttribute("aria-pressed",sound)};
/* вкладка могла висеть открытой со вчера: если на сервере версия новее, обновляемся, пока человек ничего не снял */
const VER=(document.querySelector('script[src*="app.js"]')?.src.match(/v=(\d+)/)||[])[1];async function fresh(){try{const t=await(await fetch("index.html?t="+Date.now(),{cache:"no-store"})).text(),v=(t.match(/app\.js\?v=(\d+)/)||[])[1];if(v&&VER&&+v>+VER&&!S.shots.length&&sessionStorage.fresh!==v){sessionStorage.fresh=v;const u=new URL(location.href);u.searchParams.set("v",v);location.replace(u)}}catch(e){}}
addEventListener("hashchange",fresh);document.addEventListener("visibilitychange",()=>{if(!document.hidden)fresh()});fresh();
addEventListener("hashchange",route);addEventListener("popstate",route);Promise.all(Object.keys(FONTS).concat("Oswald").map(f=>document.fonts?.load(`20px "${f}"`,"Аяa"))).catch(()=>{}).then(()=>{if(S.step===1){S.stickers.filter(isT).forEach(fitT);drawEd()}else if(S.step>1)build3()});route();


