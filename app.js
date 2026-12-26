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
const AT={screen:[16.58,35.65,66.84,28.7],btn:[40.1,76.08,19.8,11.14],open:[23.26,19.5,53.49,74.38],polarLens:[50,27.855],polarSlot:45.9,compLens:[58.79,51.545],lcd:[9.39,39.32,60.125,22.55],page:[10.67,15.13,84,69.75]};

const $=s=>document.querySelector(s),mk=(t,c,p)=>{const e=document.createElement(t);if(c)e.className=c;if(p)p.append(e);return e};
const CALM=matchMedia("(prefers-reduced-motion:reduce)").matches;
const S={f:null,shots:[],stickers:[],glitter:[],sel:-1,cur:0,filter:"none",paper:"#fff",land:false,frame:null,step:0,from:""};
let run=0,stream=null,liveRaf=0,sound=true;const STOP=Symbol();
const toast=t=>{const e=$("#toast");e.textContent=t;e.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove("on"),3200)};
/* сценарий прерывается сам, если человек вышел */
const script=fn=>async(...a)=>{const t=++run,w=async p=>{const v=await p;if(t!==run)throw STOP;return v};try{await fn(w,...a)}catch(e){if(e!==STOP){console.error(e);toast("Сцена не загрузилась, попробуйте ещё раз")}}};
const wait=ms=>new Promise(r=>setTimeout(r,CALM?Math.min(ms,300):ms));
const A=(el,kf,ms,ease="ease",o={})=>{const a=el.animate(kf,{duration:CALM?1:ms,easing:ease,fill:"forwards",...o});return a.finished.then(()=>{try{a.commitStyles();a.cancel()}catch(e){}},()=>{})};
const cache={};const img=n=>cache[n]||(cache[n]=new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>{delete cache[n];j(new Error(n))};i.src=n}));
const pic=(n,p,c="full")=>{const i=mk("img",c,p);i.alt="";i.src=`img/${n}.webp`;i.draggable=false;return i};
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
function pick(){return new Promise(res=>{const i=$("#file");i.multiple=S.f.n>1;i.value="";i.onchange=async()=>{const out=[];for(const f of[...i.files].slice(0,S.f.n))try{const u=URL.createObjectURL(f),im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=j;im.src=u});const k=Math.min(1,2400/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=im.width*k;c.height=im.height*k;c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);out.push({img:c,z:1,ox:0,oy:0})}catch(e){toast("Один файл не открылся, попробуйте JPG или PNG")}res(out)};i.click()})}
async function upload(then){const o=await pick();if(!o.length)return;const n=o.length;while(o.length<S.f.n)o.push({...o[o.length%n]});if(n<S.f.n)toast(`Выбрано ${n} из ${S.f.n}, кадры повторим`);S.shots=o;S.from="upload";if(S.f===FM.photo)S.land=o[0].img.width>o[0].img.height;closeCam();then()}

/* ===== печать: один рисунок для сцены, редактора и рамки ===== */
const size=()=>S.land&&S.f===FM.photo?[150,100]:S.f.size;
const slots=()=>S.land&&S.f===FM.photo?[{x:0,y:0,w:150,h:100}]:S.f.slots;
let grainCv=null;function grain(){if(grainCv)return grainCv;const c=grainCv=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d"),d=x.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=26}x.putImageData(d,0,0);return c}
function tint(x,X,Y,W,H,f){if(f==="none")return;const m=(op,c)=>{x.globalCompositeOperation=op;x.fillStyle=c;x.fillRect(X,Y,W,H)};
  if(f==="bw"){m("saturation","#000");m("overlay","rgba(128,128,128,.0)");m("soft-light","rgba(255,255,255,.28)");m("multiply","#f6efe2")}
  if(f==="film"){m("soft-light","rgba(255,190,120,.34)");m("lighten","#2a2436");m("multiply","#fdf1dc")}
  if(f==="flash"){m("soft-light","rgba(255,255,255,.42)");m("saturation","rgba(255,0,80,.0)");m("multiply","#eaf3ff")}
  x.globalCompositeOperation="source-over";
  if(f!=="flash"){const g=x.createRadialGradient(X+W/2,Y+H/2,Math.min(W,H)*.35,X+W/2,Y+H/2,Math.hypot(W,H)*.58);g.addColorStop(0,"rgba(20,8,0,0)");g.addColorStop(1,"rgba(20,8,0,.38)");x.fillStyle=g;x.fillRect(X,Y,W,H);x.globalCompositeOperation="overlay";x.fillStyle=x.createPattern(grain(),"repeat");x.fillRect(X,Y,W,H);x.globalCompositeOperation="source-over"}}
const stImg={};
/* блёстки: шестигранные чешуйки, каждая ловит свет по-своему. Лежат под стикерами и не выделяются */
const GLITTER={silver:["Серебряные блёстки",["#6f757e","#a9b0ba","#dfe4ea","#ffffff"]],gold:["Золотые блёстки",["#8a5a10","#c98f22","#f3c653","#fff3bf"]],pink:["Розовые блёстки",["#b0326f","#ea6ba4","#ffa9cd","#fff0f7"]],rainbow:["Радужные блёстки",["#ff5f9e","#ffc845","#5ee0b0","#54b4ff","#a77bff","#ffffff"]]};
function drawGlitter(x,k){for(const g of S.glitter){const c=GLITTER[g.c][1],r=g.s*k/2;x.save();x.translate(g.x*k,g.y*k);
    if(g.star){x.fillStyle="#fff";x.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,q=i%2?r*.16:r*(i%4?.75:1.15);x.lineTo(q*Math.sin(a),q*Math.cos(a))}x.fill();x.restore();continue}
    x.rotate(g.r);x.scale(1,g.t);x.fillStyle="rgba(20,5,0,.28)";x.beginPath();for(let i=0;i<6;i++)x.lineTo(r*Math.cos(i*Math.PI/3)+r*.12,r*Math.sin(i*Math.PI/3)+r*.26);x.fill();
    x.fillStyle=c[g.a];x.beginPath();for(let i=0;i<6;i++)x.lineTo(r*Math.cos(i*Math.PI/3),r*Math.sin(i*Math.PI/3));x.fill();x.fillStyle=c[g.b];x.globalAlpha=.75;x.beginPath();for(let i=0;i<4;i++)x.lineTo(r*Math.cos(i*Math.PI/3),r*Math.sin(i*Math.PI/3));x.fill();x.restore()}}
function addGlitter(c){const[W,H]=size(),n=c&&GLITTER[c][1].length,N=Math.min(420,1600-S.glitter.length);if(N<=0)return toast("Больше блёсток сюда не влезет");
  /* у краёв густо, к середине редеет, лица остаются открытыми */
  for(let i=0;i<N;i++){let x,y,t=0;do{x=Math.random()*W;y=Math.random()*H}while(Math.random()>Math.exp(-Math.min(x,W-x,y,H-y)/(W*.065))+.035&&++t<60);
    const star=Math.random()<.035;S.glitter.push({c,x,y,s:star?W*(.035+Math.random()*.03):W*(.007+Math.pow(Math.random(),2.2)*.019),r:Math.random()*6.3,t:.55+Math.random()*.45,a:Math.random()*n|0,b:Math.random()*n|0,star})}
  S.sel=-1;pane1();drawEd()}
function render(pw,o={}){const[W,H]=size(),k=pw/W,c=o.cv||document.createElement("canvas");c.width=Math.round(W*k);c.height=Math.round(H*k);const x=c.getContext("2d");x.imageSmoothingQuality="high";x.fillStyle=S.paper;x.fillRect(0,0,c.width,c.height);
  slots().forEach((s,i)=>{const sh=S.shots[i];if(!sh)return;const X=s.x*k,Y=s.y*k,w=s.w*k,h=s.h*k;x.save();x.beginPath();x.rect(X,Y,w,h);x.clip();const[a,b,d,e]=cover(sh.img.width,sh.img.height,w,h,sh.z,sh.ox,sh.oy);x.drawImage(sh.img,X+a,Y+b,d,e);tint(x,X,Y,w,h,S.filter);x.restore()});
  drawGlitter(x,k);
  S.stickers.forEach((t,i)=>{const im=stImg[t.k];if(!im)return;const r=t.s*k;x.save();x.translate(t.x*k,t.y*k);x.rotate(t.r);x.shadowColor="rgba(20,5,0,.5)";x.shadowBlur=r*.07;x.shadowOffsetX=r*.02;x.shadowOffsetY=r*.05;x.drawImage(im,-r/2,-r/2,r,r);x.shadowColor="transparent";
    if(o.ui&&i===S.sel){x.strokeStyle="#fff";x.lineWidth=4;x.strokeRect(-r/2,-r/2,r,r);x.strokeStyle="#a80d12";x.lineWidth=2;x.strokeRect(-r/2,-r/2,r,r);x.fillStyle="#a80d12";x.beginPath();x.arc(r/2,r/2,11*o.ui,0,7);x.fill();x.strokeStyle="#fff";x.lineWidth=2*o.ui;x.beginPath();x.arc(r/2,r/2,5*o.ui,.6,5.4);x.stroke()}x.restore()});return c}
function roundCut(){const s=slots()[S.cur]||slots()[0],p=render(size()[0]*12),k=12,d=Math.min(s.w,s.h)*k,c=document.createElement("canvas");c.width=c.height=900;c.getContext("2d").drawImage(p,s.x*k+(s.w*k-d)/2,s.y*k+(s.h*k-d)/2,d,d,0,0,900,900);return c}

/* ===== сцена ===== */
let film,camEl;
function fit(){const f=$("#film"),W=innerWidth,H=innerHeight,k=W/H>.75?H/16:Math.max(W/9,H/16);f.style.width=k*9+"px";f.style.height=k*16+"px";f.style.margin=`${-k*8}px 0 0 ${-k*4.5}px`}
addEventListener("resize",()=>{fit();if(S.step===1)drawEd()});
function stage(bg){film=$("#film");film.innerHTML="";camEl=mk("div","cam",film);$("#blur").style.backgroundImage=`url(img/${bg}.webp)`;fit();return camEl}
const say=(t,...b)=>{$("#say").textContent=t||"";$(".hud").classList.toggle("off",!t&&!b.length);const a=$("#acts");a.innerHTML="";b.forEach(([l,fn,g])=>{const e=mk("button","btn"+(g?" ghost":""),a);e.textContent=l;e.onclick=fn})};
/* наезд: точка px,py (в процентах) уходит в центр кадра */
const zoomKf=(px,py,k,cy=46)=>`translate(${50-px*k}%,${cy-py*k}%) scale(${k})`;
const Z0="translate(0%,0%) scale(1)";
const uploadBtn=then=>["Загрузить фото",()=>upload(then),1];
function noCam(then){say("Камера здесь недоступна. Возьмите фото из телефона",["Загрузить фото",()=>upload(then)])}

/* 1. будка */
const SEQ=20;
const booth=script(async(w)=>{const c=stage("hero");const h=pic("hero",c);say("Заходите, свободно",["Зайти внутрь",enter],uploadBtn(slotDrop));for(let i=1;i<=SEQ;i++)img(`img/seq${String(i).padStart(2,"0")}.webp`).catch(()=>{});["inside","curtain","slot"].forEach(n=>img(`img/${n}.webp`).catch(()=>{}))});
const enter=script(async(w)=>{const cam=openCam();say();const c=stage("inside"),F=await w(Promise.all(["img/hero.webp",...Array.from({length:SEQ},(_,i)=>`img/seq${String(i+1).padStart(2,"0")}.webp`)].map(img)));
  const ins=mk("div","full ab",c);ins.style.inset=0;pic("inside",ins);const sc=box(mk("div","ab",ins),AT.screen);sc.style.borderRadius="3.5%/5%";sc.style.overflow="hidden";const lv=mk("canvas","live",sc);lv.width=704;lv.height=538;const cnt=mk("div","count",sc);cnt.style.fontSize="28vmin";const pips=mk("div","pips",sc);for(let i=0;i<4;i++)mk("i","",pips);
  const cu=pic("curtain",c);cu.style.transformOrigin="100% 40%";const cv=mk("canvas","full",c);cv.width=648;cv.height=1152;const x=cv.getContext("2d"),V=p=>{const wv=1.95*Math.pow(.27/1.95,p/SEQ),e=(1.95-wv)/1.68;return[wv,.385*e,1.36-.01*e]},
    /* между готовыми кадрами текущий плавно дотягивается до следующего, поэтому наезд без рывков */
    D=(i,p)=>{const[a,ax,az]=V(i),[b,bx,bz]=V(p),k=a/b,W=648*k,H=1152*k;x.drawImage(F[i],324+(ax-bx)/b*648-W/2,576-(az-bz)/b*648-H/2,W,H)};D(0,0);
  SND.cloth();await w(new Promise(r=>{const t0=performance.now(),T=CALM?1:2100,t=run;(function f(n){if(t!==run)return r();const u=Math.min(1,(n-t0)/T),e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2,p=Math.max(0,e*SEQ),i=Math.floor(p);D(i,p);u<1?requestAnimationFrame(f):r()})(t0)}));
  await w(A(cv,[{opacity:1},{opacity:0}],160,"linear"));cv.remove();SND.cloth();await w(A(cu,[{transform:"none"},{transform:"scaleX(.3)",offset:.72},{transform:"translateX(34%) scaleX(.16)"}],1050,"cubic-bezier(.45,0,.2,1)"));cu.style.visibility="hidden";
  const ok=await w(cam);if(ok){live(lv);const b=box(mk("button","hot",ins),AT.btn);b.setAttribute("aria-label","Пуск");b.onclick=()=>boothShoot(sc,cnt,pips,cu);say("Четыре кадра, по три секунды на позу",["Пуск",b.onclick],uploadBtn(slotDrop))}else noCam(slotDrop)});
const boothShoot=script(async(w,sc,cnt,pips,cu)=>{say();S.shots=[];S.from="cam";const s=FM.booth.slots[0];for(let i=0;i<4;i++){for(const n of[3,2,1]){cnt.textContent=n;SND.beep();await w(wait(i?720:850))}cnt.textContent="";S.shots.push(grab(s.w/s.h));flash();pips.children[i].className="on";await w(wait(700))}
  cu.style.visibility="";SND.cloth();await w(A(cu,[{transform:"translateX(34%) scaleX(.16)"},{transform:"none"}],700,"cubic-bezier(.4,0,.3,1)"));closeCam();slotDrop()});
const slotDrop=script(async(w)=>{const c=stage("slot");pic("slot",c);const o=box(mk("div","ab",c),AT.open);o.style.overflow="hidden";o.style.borderRadius="2%/1%";const p=render(700),st=mk("div","ab",o);st.style.cssText+=";width:69%;left:15.5%;bottom:2.2%;transform:translateY(-125%)";p.style.cssText="width:100%;display:block;filter:brightness(.93) contrast(1.02) drop-shadow(5px 8px 7px rgba(10,2,0,.6))";st.append(p);
  const sh=mk("div","ab",o);sh.style.cssText+=";inset:0;pointer-events:none;background:linear-gradient(rgba(8,3,2,.85),rgba(8,3,2,.25) 9%,transparent 20%),linear-gradient(90deg,rgba(8,3,2,.4),transparent 9%,transparent 91%,rgba(8,3,2,.4))";
  A(c,[{opacity:0},{opacity:1}],350);say("Печатаем…");SND.motor(1.7);await w(wait(1800));say();A(c,[{transform:Z0},{transform:'translate(0%,-8%) scale(1)'}],900,'cubic-bezier(.4,0,.2,1)');SND.drop();
  await w(A(st,[{transform:"translateY(-125%) rotate(0deg)",easing:"cubic-bezier(.5,0,.9,.6)"},{transform:"translateY(0) rotate(0deg)",offset:.42,easing:"ease-out"},{transform:"translateY(-7%) rotate(-1.4deg)",offset:.6,easing:"ease-in"},{transform:"translateY(0) rotate(1.6deg)",offset:.76,easing:"ease-out"},{transform:"translateY(-1.4%) rotate(3.4deg)",offset:.88,easing:"ease-in"},{transform:"translateY(-.4%) rotate(4.4deg)"}],1150,"linear"));
  say("Готово, забирайте",["Забрать",()=>take(st)],["Ещё раз",booth,1]);p.style.cursor="pointer";p.onclick=()=>take(st)});
/* снимок летит к зрителю, дальше стикеры */
const take=script(async(w,el)=>{say();const src=el.matches("canvas")?el:el.querySelector("canvas"),r=src.getBoundingClientRect(),f=render(1000);f.style.cssText="position:fixed;z-index:25;left:0;top:0;transform-origin:0 0;box-shadow:0 24px 60px rgba(0,0,0,.6)";const[W,H]=size(),k=Math.min(innerWidth*.86/W,innerHeight*.74/H),fw=W*k,fh=H*k;f.style.width=fw+"px";f.style.height=fh+"px";el.style.visibility="hidden";$("#app").append(f);SND.page();
  const s=r.width/fw;await w(A(f,[{transform:`translate(${r.left}px,${r.top}px) scale(${s})`},{transform:`translate(${(innerWidth-fw)/2}px,${(innerHeight-fh)/2}px) scale(1)`}],750,"cubic-bezier(.2,.8,.2,1)"));await w(wait(350));studio(1);A(f,[{opacity:1},{opacity:0}],300).then(()=>f.remove())});

/* общий кусок: объектив с живой картинкой */
function lensView(c,name,[px,py],k,dia){const h=pic(name,c,"ab");h.style.cssText+=`;left:${px-50/k}%;top:${py-50/k}%;width:${100/k}%;height:${100/k}%`;const g=mk("div","ab",c);g.style.cssText+=`;left:${px-dia/2}%;top:${py-dia/2*9/16}%;width:${dia}%;aspect-ratio:1;border-radius:50%;overflow:hidden;opacity:0`;const lv=mk("canvas","live",g);lv.width=lv.height=560;mk("div","glass",g);const n=mk("div","count",g);n.style.fontSize=film.clientWidth*dia/100*.5+"px";return{g,lv,n}}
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
const photo=script(async(w)=>{const c=stage("comp_front");pic("comp_front",c);const L=lensView(c,"comp_lens",AT.compLens,3.2,15.4);for(let i=1;i<=CSEQ;i++)img(`img/comp${String(i).padStart(2,"0")}.webp`).catch(()=>{});img("img/comp_back.webp").catch(()=>{});say("Снимите новое или достаньте готовое из альбома",["Снять",()=>compAim(c,L)],["Открыть альбом",()=>upload(album),1])});
const compAim=script(async(w,c,L)=>{const cam=openCam();say();await w(A(c,[{transform:Z0},{transform:zoomKf(...AT.compLens,3.2)}],900,"cubic-bezier(.5,0,.2,1)"));if(await w(cam)){live(L.lv);A(L.g,[{opacity:0},{opacity:1}],400);say("Смотрите в объектив",["Снять",()=>compShoot(c,L)],["Из альбома",()=>upload(album),1])}else noCam(album)});
const compShoot=script(async(w,c,L)=>{say();await countdown(w,L.n);const v=$("#vid");S.land=v.videoWidth>v.videoHeight;S.shots=[grab(S.land?1.5:2/3)];S.from="cam";flash();await w(wait(600));closeCam();L.g.style.opacity=0;
  await w(A(c,[{transform:c.style.transform},{transform:Z0}],700,"cubic-bezier(.5,0,.2,1)"));const F=await w(Promise.all(["img/comp_front.webp",...Array.from({length:CSEQ},(_,i)=>`img/comp${String(i+1).padStart(2,"0")}.webp`),"img/comp_back.webp"].map(img)));
  const cv=mk("canvas","full",c);cv.width=648;cv.height=1152;const x=cv.getContext("2d");x.drawImage(F[0],0,0,648,1152);SND.page();await w(new Promise(r=>{const t0=performance.now(),T=CALM?1:1050,t=run;(function f(n){if(t!==run)return r();const u=Math.min(1,(n-t0)/T),i=Math.round(u*(F.length-1));x.drawImage(F[i],0,0,648,1152);u<1?requestAnimationFrame(f):r()})(t0)}));
  pic("comp_back",c);const l=box(mk("div","ab",c),AT.lcd);l.style.cssText+=";background:#050505;overflow:hidden;opacity:0;border-radius:1%";const p=render(900);p.style.cssText="position:absolute;inset:0;margin:auto;max-width:100%;max-height:100%;"+(S.land?"width:100%":"height:100%");l.append(p);const d=mk("div","ab",l);d.textContent=new Date().toLocaleDateString("ru-RU",{day:"2-digit",month:"2-digit",year:"2-digit"}).replace(/\//g,".");d.style.cssText+=`;right:4%;bottom:4%;color:#ffb32e;font-size:${film.clientWidth*.036}px;letter-spacing:.02em;text-shadow:0 0 6px rgba(255,90,0,.8)`;
  const g=mk("div","ab",l);g.style.cssText+=";inset:0;background:linear-gradient(125deg,rgba(255,255,255,.16),transparent 38%)";cv.remove();A(l,[{opacity:0},{opacity:.4,offset:.3},{opacity:.1,offset:.45},{opacity:1}],420,"linear");await w(A(c,[{transform:Z0},{transform:zoomKf(39.5,50.6,1.45)}],900,"cubic-bezier(.4,0,.2,1)"));say("Вот что получилось",["Забрать",()=>take(p)],["Ещё раз",photo,1])});
const album=script(async(w)=>{const c=stage("album_open");say();c.style.perspective="1400px";pic("album_open",c);await w(Promise.all([img("img/album_open.webp"),img("img/album_closed.webp"),img("memories.svg")]));const[px,py,pw,phh]=AT.page;
  const full=pic("album_closed",c),page=box(mk("div","ab",c),AT.page);const m=mk("img","ab",page);m.src="memories.svg";m.alt="memories";m.style.cssText+=";left:27%;width:46%;top:4.5%;transform:rotate(-4deg);clip-path:inset(-20% 100% -20% 0)";
  const[W,H]=size(),pwid=S.land?70:52,ph=mk("div","ab",page);ph.style.cssText+=`;width:${pwid}%;left:${50-pwid/2}%;top:${S.land?36:28}%;transform:rotate(2deg);filter:drop-shadow(0 2px 2px rgba(20,0,0,.5)) drop-shadow(5px 9px 9px rgba(20,0,0,.45))`;const p=render(900);p.style.cssText="width:100%;display:block;border:.6em solid #f7f1e4;border-width:"+film.clientWidth*.011+"px";ph.append(p);
  const cv=box(mk("div","ab",c),[px-1.7,py-1,pw+3.4,phh+2]);cv.style.cssText+=";transform-origin:0 50%;transform-style:preserve-3d";const fr=mk("div","ab",cv);fr.style.cssText+=`;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden`;const fi=pic("album_closed",fr,"ab");const sx=100/(pw+3.4)*100,sy=100/(phh+2)*100;fi.style.cssText+=`;width:${sx}%;height:${sy}%;left:${-(px-1.7)/(pw+3.4)*100}%;top:${-(py-1)/(phh+2)*100}%;max-width:none`;
  const mm=mk("img","ab",fr);mm.src="memories.svg";mm.alt="";mm.style.cssText+=";left:35%;width:34%;top:28.5%;filter:brightness(0) sepia(1) opacity(.85)";const bk=mk("div","ab",cv);bk.style.cssText+=";inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;transform:rotateY(180deg);background:#5b0911";full.remove();
  await w(wait(700));SND.page();await w(A(cv,[{transform:"rotateY(0deg)"},{transform:"rotateY(-172deg)"}],1300,"cubic-bezier(.45,0,.25,1)"));cv.remove();await w(A(m,[{clipPath:"inset(-20% 100% -20% 0)"},{clipPath:"inset(-20% -5% -20% 0)"}],1100,"linear"));say("А вот и ваш кадр",["Достать",()=>take(ph)],["Другое фото",()=>upload(album),1]);p.onclick=()=>take(ph)});

/* ===== студия: стикеры, рамка, заказ ===== */
const STEPS=["Стикеры","Рамка","Заказ"];let ready3=false;
async function studio(step){closeCam();S.step=step;document.body.classList.add("st");$("#scene").hidden=true;$("#studio").hidden=false;$("#film").innerHTML="";
  $("#tabs").innerHTML=STEPS.map((t,i)=>`<button role="tab" aria-selected="${i+1===step}" data-i="${i+1}">${t}</button>`).join("");$("#tabs").onclick=e=>{const b=e.target.closest("button");if(b)studio(+b.dataset.i)};
  const three=step>1;$("#ed").hidden=three;$("#v3").hidden=!three;$("#view").classList.toggle("three",three);$("#pane").hidden=step===3;$("#order").hidden=step!==3;$("#next").textContent=step===3?"Заказать":"Дальше";$("#prev").textContent=step===1?"Переснять":"Назад";$("#omsg").textContent="";
  if(step===1){pane1();requestAnimationFrame(drawEd);await Promise.all(Object.keys(ST_NAME).map(async k=>{if(!stImg[k])try{stImg[k]=await img(`st/${k}.webp`)}catch(e){}}));if(S.step===1)drawEd()}
  else{S.sel=-1;if(!window.THREE){toast("3D-просмотр не загрузился, проверьте интернет");$("#v3").hidden=true;$("#ed").hidden=false;$("#view").classList.remove("three")}else{if(!ready3){Frame3D.init($("#v3"));ready3=true}build3()}if(step===2)pane2();else summary();tip(step===2?"Рамку можно покрутить":"")}}
const tip=t=>{$("#tip").innerHTML=t?`<span>${t}</span>`:""};
$("#next").onclick=()=>{if(S.step<3)return studio(S.step+1);const n=$("#o-name").value.trim(),t=$("#o-tel").value.replace(/\D/g,""),a=$("#o-adr").value.trim(),bad=!n?["#o-name","Напишите имя"]:t.length<9?["#o-tel","Проверьте телефон"]:!a?["#o-adr","Напишите город и адрес"]:null;if(bad){$("#omsg").textContent=bad[1];toast(bad[1]);$(bad[0]).focus();return}$("#omsg").textContent="Заказ пока не отправлен: приём заказов ещё не открыт.";$("#omsg").scrollIntoView({block:"nearest"})};
$("#order").onsubmit=e=>{e.preventDefault();$("#next").click()};
$("#prev").onclick=()=>S.step>1?studio(S.step-1):start(S.f.key);
function summary(){const f=S.frame,n=f.special?"томат":FRAME_SHAPES.find(x=>x[0]===f.shape)[1].toLowerCase(),c=FRAME_COLORS.find(x=>x[1]===f.color)[0].toLowerCase();$("#sum").textContent=`${f.special?"Круглое фото 7 см":S.f.name}. Рамка: ${n}, ${c}${!f.special&&f.pat!=="none"?", "+FRAME_PATS.find(x=>x[0]===f.pat)[1].toLowerCase():""}.`}
function build3(){Frame3D.build(S.frame,S.frame.special?null:render(size()[0]*10),size(),S.frame.special?roundCut():null)}
const lab=(t,p)=>{mk("p","lab",p).textContent=t};const line=p=>mk("div","strip",p);
function chips(p,list,val,fn){const l=line(p);list.forEach(([k,n])=>{const b=mk("button","chip",l);b.textContent=n;b.setAttribute("aria-pressed",k===val);b.onclick=()=>fn(k)});return l}
function sw(p,list,val,fn){const l=line(p);list.forEach(([n,c])=>{const b=mk("button","sw",l);b.style.background=c;b.title=n;b.setAttribute("aria-label",n);b.setAttribute("aria-pressed",c===val);b.onclick=()=>fn(c)});return l}
/* перерисовка панели не должна сбрасывать прокрутку */
function keep(fn){const p=$("#pane"),y=p.scrollTop,xs=[...p.querySelectorAll(".strip")].map(e=>e.scrollLeft);p.innerHTML="";fn(p);p.scrollTop=y;[...p.querySelectorAll(".strip")].forEach((e,i)=>e.scrollLeft=xs[i]||0)}
let pack="Стразы";
function pane1(){keep(p=>{const sel=S.stickers[S.sel];
  if(sel){lab(ST_NAME[sel.k],p);const r=mk("div","row",p);[["Ещё такой",()=>{S.stickers.push({...sel,x:sel.x+sel.s*.5,y:sel.y+sel.s*.3});S.sel=S.stickers.length-1}],["Наверх",()=>{S.stickers.splice(S.sel,1);S.stickers.push(sel);S.sel=S.stickers.length-1}],["Снять",()=>{S.stickers.splice(S.sel,1);S.sel=-1}]].forEach(([t,f])=>{const b=mk("button","chip",r);b.textContent=t;b.onclick=()=>{f();pane1();drawEd()}})}
  else lab("Стикеры",p);chips(p,Object.keys(STICKERS).map(k=>[k,k]),pack,k=>{pack=k;pane1()}).style.marginTop=sel?"10px":"0";const l=line(p);l.style.marginTop="8px";STICKERS[pack].forEach(k=>{const b=mk("button","stk",l);b.setAttribute("aria-label",ST_NAME[k]);const i=mk("img","",b);i.src=`st/${k}.webp`;i.alt="";b.onclick=()=>addSt(k)});
  lab("Рассыпать",p);const r=line(p);[["Стразы",sprinkle],...Object.entries(GLITTER).map(([k,v])=>[v[0],()=>addGlitter(k)])].forEach(([t,f])=>{const b=mk("button","chip",r);b.textContent=t;b.onclick=f});
  if(S.stickers.length||S.glitter.length){const q=mk("div","row",p);q.style.marginTop="8px";const c=(t,f)=>{const d=mk("button","chip",q);d.textContent=t;d.onclick=()=>{f();S.sel=-1;pane1();drawEd()}};if(S.glitter.length)c("Стряхнуть блёстки",()=>S.glitter=[]);if(S.stickers.length)c("Убрать стикеры",()=>S.stickers=[])}
  lab("Плёнка",p);chips(p,FILTERS,S.filter,k=>{S.filter=k;pane1();drawEd()});if(S.f!==FM.photo){lab("Бумага",p);sw(p,PAPERS,S.paper,c=>{S.paper=c;pane1();drawEd()})}else{lab("Как стоит фото",p);chips(p,[["0","Вертикально"],["1","Горизонтально"]],S.land?"1":"0",k=>{const L=k==="1";if(L!==S.land){S.land=L;S.stickers=[];S.glitter=[];S.sel=-1;Object.assign(S.shots[0],{ox:0,oy:0})}pane1();drawEd()})}});
  tip(S.stickers.length?(S.sel>=0?"Тяните за уголок, чтобы повернуть и увеличить":""):"Фото можно двигать и растягивать двумя пальцами")}
function addSt(k){const s=slots()[S.cur]||slots()[0],gem=/gem|pearl|spark/.test(k);S.stickers.push({k,x:s.x+s.w*(.25+Math.random()*.5),y:s.y+s.h*(.25+Math.random()*.5),s:Math.min(s.w,s.h)*(gem?.2:.38),r:(Math.random()-.5)*.6});S.sel=S.stickers.length-1;pane1();drawEd()}
function sprinkle(){const[W,H]=size(),K=["gem_clear","gem_pink","gem_blue","pearl","gem_clear","spark"],N=Math.round(W*H/520);for(let i=0;i<N;i++){const e=Math.random(),a=Math.random(),m=W*.09,side=Math.random()*(W+H)*2;let x,y;if(side<W*2){x=a*W;y=side<W?e*m+2:H-2-e*m}else{y=a*H;x=side<W*2+H?e*m+2:W-2-e*m}S.stickers.push({k:K[Math.random()*K.length|0],x,y,s:W*(.03+Math.random()*.045),r:Math.random()*6})}S.sel=-1;pane1();drawEd()}
/* редактор */
const ed=$("#ed");let edK=1;
function drawEd(){if(S.step!==1)return;const v=$("#view"),[W,H]=size(),top=innerWidth<900?56:0,dp=Math.min(2.5,devicePixelRatio||1),k=Math.min((v.clientWidth-36)/W,(v.clientHeight-top-44)/H);edK=k;ed.style.left=(v.clientWidth-W*k)/2+"px";ed.style.top=top+(v.clientHeight-top-30-H*k)/2+"px";render(W*k*dp,{cv:ed,ui:dp});ed.style.width=W*k+"px";ed.style.height=H*k+"px"}
{const P=new Map();let g=null;const at=e=>{const r=ed.getBoundingClientRect();return{x:(e.clientX-r.left)/edK,y:(e.clientY-r.top)/edK}};let q=0;const redraw=()=>{if(!q)q=requestAnimationFrame(()=>{q=0;drawEd()})};
  const hit=p=>{for(let i=S.stickers.length-1;i>=0;i--){const t=S.stickers[i];if(Math.hypot(p.x-t.x,p.y-t.y)<Math.max(t.s*.5,12/edK))return i}return-1};
  const base=()=>{const a=[...P.values()];if(a.length>1){const o=S.sel>=0?S.stickers[S.sel]:S.shots[S.cur];g={m:"two",d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),a:Math.atan2(a[1].y-a[0].y,a[1].x-a[0].x),s:o.s,r:o.r,z:o.z}}};
  ed.addEventListener("pointerdown",e=>{e.preventDefault();ed.setPointerCapture(e.pointerId);const p=at(e);P.set(e.pointerId,p);if(P.size>1)return base();const t=S.stickers[S.sel];
    if(t){const c=t.s/2*Math.SQRT2,a=t.r+Math.PI/4;if(Math.hypot(p.x-t.x-c*Math.cos(a),p.y-t.y-c*Math.sin(a))<22/edK){g={m:"rot"};return}}
    const h=hit(p),was=S.sel;if(h>=0){S.sel=h;const s=S.stickers[h];g={m:"mv",dx:s.x-p.x,dy:s.y-p.y}}else{S.sel=-1;const i=slots().findIndex(s=>p.x>=s.x&&p.x<=s.x+s.w&&p.y>=s.y&&p.y<=s.y+s.h);if(i>=0){S.cur=i;const s=S.shots[i];g={m:"pan",p,ox:s.ox,oy:s.oy}}else g=null}if(was!==S.sel)pane1();redraw()});
  ed.addEventListener("pointermove",e=>{if(!P.has(e.pointerId)||!g)return;const p=at(e);P.set(e.pointerId,p);const t=S.stickers[S.sel];
    if(g.m==="mv"&&t){t.x=p.x+g.dx;t.y=p.y+g.dy}else if(g.m==="rot"&&t){const d=Math.hypot(p.x-t.x,p.y-t.y);t.s=Math.max(3,Math.min(size()[0]*1.2,d*Math.SQRT2));t.r=Math.atan2(p.y-t.y,p.x-t.x)-Math.PI/4}
    else if(g.m==="pan"){const s=S.shots[S.cur],l=slots()[S.cur],k=Math.max(l.w/s.img.width,l.h/s.img.height)*s.z,mx=(s.img.width*k-l.w)/2,my=(s.img.height*k-l.h)/2,c=v=>Math.max(-1,Math.min(1,v));if(mx>.2)s.ox=c(g.ox+(p.x-g.p.x)/mx);if(my>.2)s.oy=c(g.oy+(p.y-g.p.y)/my)}
    else if(g.m==="two"&&P.size>1){const a=[...P.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)/g.d;if(t){t.s=Math.max(3,Math.min(size()[0]*1.2,g.s*d));t.r=g.r+Math.atan2(a[1].y-a[0].y,a[1].x-a[0].x)-g.a}else S.shots[S.cur].z=Math.max(1,Math.min(4,g.z*d))}redraw()});
  const up=e=>{P.delete(e.pointerId);g=null};ed.addEventListener("pointerup",up);ed.addEventListener("pointercancel",up);
  ed.addEventListener("wheel",e=>{e.preventDefault();const f=Math.exp(-e.deltaY*.0015),t=S.stickers[S.sel];if(t)t.s=Math.max(3,Math.min(size()[0]*1.2,t.s*f));else{const s=S.shots[S.cur];s.z=Math.max(1,Math.min(4,s.z*f))}redraw()},{passive:false});
  addEventListener("keydown",e=>{if(S.step===1&&S.sel>=0&&(e.key==="Delete"||e.key==="Backspace")&&!/INPUT/.test(e.target.tagName)){S.stickers.splice(S.sel,1);S.sel=-1;pane1();drawEd()}})}
function pane2(){const f=S.frame,up=o=>{Object.assign(f,o);build3();pane2()};keep(p=>{lab("Форма",p);const l=chips(p,[["tomato","Томат"],...FRAME_SHAPES],f.special||f.shape,k=>k==="tomato"?up({special:"tomato",keepc:f.keepc||f.color,color:"#d3200f"}):up({special:"",shape:k,...(f.special?{color:f.keepc||f.color,keepc:""}:{})}));l.firstChild.classList.add("tom");
  lab("Цвет",p);sw(p,FRAME_COLORS,f.color,c=>up({color:c,...(c===f.pcolor?{pcolor:c==="#fbfaf7"?"#d3200f":"#fbfaf7"}:{})}));
  if(f.special){if(S.f.n>1){lab("Какой кадр поставить",p);chips(p,[0,1,2,3].map(i=>[i,`Кадр ${i+1}`]),S.cur,i=>{S.cur=i;up({})})}mk("p","note lab",p).textContent="Фото вырезаем кругом, 7 см, вместе со стикерами, которые попали в круг."}
  else{lab("Узор",p);chips(p,FRAME_PATS,f.pat,k=>up({pat:k}));if(f.pat!=="none"){lab("Цвет узора",p);sw(p,FRAME_COLORS.filter(c=>c[1]!==f.color),f.pcolor,c=>up({pcolor:c}))}}})}

/* ===== страницы ===== */
const SC={booth,polaroid,photo};
function start(k){closeCam();const f=FM[k];Object.assign(S,{f,shots:[],stickers:[],glitter:[],sel:-1,cur:0,filter:f.filter,paper:f.paper,land:false,step:0,frame:{booth:{shape:"wave",color:"#f29ab8",pat:"none",pcolor:"#fbfaf7",special:""},polaroid:{shape:"puffy",color:"#f7d768",pat:"none",pcolor:"#d3200f",special:""},photo:{shape:"scallop",color:"#fbfaf7",pat:"ging",pcolor:"#d3200f",special:""}}[k]});document.body.classList.remove("st");document.body.dataset.f=k;$("#home").hidden=true;$("#app").hidden=false;$("#scene").hidden=false;$("#studio").hidden=true;document.title={booth:"Полоска из фотобудки",polaroid:"Полароид",photo:"Фото 10×15"}[k];SC[k]()}
function route(){const k=location.hash.slice(1);if(FM[k])return start(k);run++;closeCam();S.step=0;$("#app").hidden=true;$("#home").hidden=false;document.title="Photo Booth, фотобудка с рамкой";$("#film").innerHTML=""}
$("#back").onclick=e=>{e.preventDefault();history.pushState(null,"",location.pathname+location.search);route();scrollTo(0,0)};
$("#snd").onclick=()=>{sound=!sound;$("#snd").setAttribute("aria-pressed",sound)};
addEventListener("hashchange",route);addEventListener("popstate",route);document.fonts?.ready.then(()=>S.step===1&&drawEd());route();
