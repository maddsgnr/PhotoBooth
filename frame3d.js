/* Рамка в 3D: контуры в миллиметрах, один общий способ построения для всех форм */
"use strict";
const FRAME_SHAPES=[["flat","Гладкая"],["puffy","Пухлая"],["wave","Волна"],["scallop","Фестоны"],["stamp","Марка"],["cloud","Облако"],["cookie","Печенье"],["dance","Танец"],["beads","Бусины"],["tube","Карамель"]];
const FRAME_COLORS=[["Томатный","#cf1420"],["Оранжевый","#e8602c"],["Вишня","#7a0713"],["Розовый","#f29ab8"],["Пудра","#f3d3cf"],["Сливки","#f4ead3"],["Белый","#fbfaf7"],["Масло","#f7d768"],["Зелёный","#2f7a3a"],["Мята","#a8dcc6"],["Небо","#94c4ee"],["Синий","#2446a8"],["Сирень","#bfa9e6"],["Чёрный","#17130f"]];
/* узоры: свои цвета (фон, рисунок, третий цвет), размер плитки в мм. p: плитка повторяется сама, иначе отражается на стыках */
const PATS={sparkle:{n:"Блики",c:["#f1accb","#ff3b38"],mm:9.5,p:1},daisy:{n:"Ромашки",c:["#131313","#e5d6b4"],mm:13,p:1},cow:{n:"Корова",c:["#e9e4e1","#52331f"],mm:62},leopard:{n:"Леопард",c:["#feffe6","#52301c"],mm:52},leosoft:{n:"Светлый леопард",c:["#fef5e4","#e3c9ae"],mm:66},zebra:{n:"Зебра со звёздами",c:["#ece6d9","#40221a","#f3a3b2"],mm:70},flame:{n:"Языки",c:["#d9d5ca","#232322"],mm:60},dots:{n:"Красный горошек",c:["#94b5ec","#df3324"],mm:58},stripes:{n:"Кривые полоски",c:["#f9f2e8","#bcdaf7","#c0402f"],mm:52},
  pea:{n:"Горох",c:["#fbfaf7","#cf1420"],mm:18,p:1,d(x,W){for(const[p,q]of[[.25,.25],[.75,.75]]){x.beginPath();x.arc(p*W,q*W,.133*W,0,7);x.fill()}}},
  spots:{n:"Оленёнок",c:["#b9742c","#fff3e0"],mm:46,p:1,d(x,W){for(const[a,b,r,t]of[[.1,.12,.05,.5],[.36,.05,.042,-.6],[.62,.16,.052,.9],[.88,.08,.04,-.3],[.22,.34,.046,-.9],[.5,.38,.04,.3],[.78,.36,.052,-.7],[.06,.58,.042,.8],[.36,.62,.053,-.4],[.64,.6,.042,1],[.92,.62,.046,.2],[.18,.84,.05,-.7],[.48,.86,.045,.6],[.76,.84,.05,-.2]])for(const i of[-1,0,1])for(const j of[-1,0,1]){x.beginPath();x.ellipse((a+i)*W,(b+j)*W,r*.68*W,r*W,t,0,7);x.fill()}}},
  pin:{n:"Мелкая точка",c:["#4a1a17","#f6b9c8"],mm:9,p:1,d(x,W){for(const[p,q]of[[.25,.25],[.75,.75]]){x.beginPath();x.arc(p*W,q*W,.075*W,0,7);x.fill()}}},
  ging:{n:"Клетка",c:["#fbfaf7","#cf1420"],mm:18,p:1,d(x,W){x.globalAlpha=.5;x.fillRect(0,0,W/2,W);x.fillRect(0,0,W,W/2);x.globalAlpha=1}},
  vichy:{n:"Плетёнка",c:["#fbf4e4","#f59ab5","#f4dc45"],mm:9,p:1,d(x,W,a,b,c){x.fillStyle=c;x.fillRect(W/2,0,W/2,W/2);x.fillStyle=b;x.fillRect(0,W/2,W/2,W/2);x.fillStyle=c;x.globalAlpha=.55;x.fillRect(W/2,W/2,W/2,W/2);x.globalAlpha=1}},
  chess:{n:"Шашки",c:["#fbe3e6","#c4cf2f"],mm:22,p:1,d(x,W){x.fillRect(0,0,W/2,W/2);x.fillRect(W/2,W/2,W/2,W/2)}},
  line:{n:"Полоска",c:["#fbfaf7","#cf1420"],mm:9,p:1,d(x,W){x.fillRect(0,0,W/2,W)}},
  grid:{n:"Тетрадка",c:["#bfe5ec","#fbfdfd"],mm:9,p:1,d(x,W){x.fillRect(0,0,W*.05,W);x.fillRect(0,0,W,W*.05)}},
  patch:{n:"Лоскуты",c:["#f7c3d8","#b3121c"],mm:65,p:1,d(x,W){const C=["#b3121c","#f7c3d8","#cdd693","#f0441f","#f2951f","#b7dcf4"],n=6,q=W/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){x.fillStyle=C[(i+j*2+(j>2?1:0))%6];x.fillRect(i*q,j*q,q+1,q+1)}}},
  tiles:{n:"Плитка",c:["#f3e23a","#ee8fb8"],mm:24,p:1,d(x,W,a,b){const M=["pyyyyyyp","ypygwyyy","yygyyggy","ygywwygy","yyywwyyy","yggyygyy","yyyygypy","pyyyyyyp"],C={p:b,y:a,g:"#2f6b34",w:"#fffaf0"},q=W/8;M.forEach((r,j)=>[...r].forEach((k,i)=>{x.fillStyle=C[k];x.fillRect(i*q,j*q,q,q)}));x.strokeStyle="rgba(60,30,30,.45)";x.lineWidth=W*.006;for(let i=0;i<8;i++){x.beginPath();x.moveTo(i*q,0);x.lineTo(i*q,W);x.moveTo(0,i*q);x.lineTo(W,i*q);x.stroke()}}}};
const Pattern=(()=>{const im={},L=u=>im[u]||(im[u]=new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>{delete im[u];j(new Error(u))};i.src=u}));
  const load=async k=>PATS[k].d?[]:Promise.all([L(`pat/${k}.svg`),...(PATS[k].c[2]?[L(`pat/${k}_2.svg`)]:[])]);
  /* красим силуэт в нужный цвет и кладём на фон */
  async function canvas(k,a,b,W=1024){const s=await load(k),c=document.createElement("canvas"),x=c.getContext("2d");c.width=W;c.height=s[0]?Math.round(W*s[0].height/s[0].width):W;const H=c.height;x.fillStyle=a;x.fillRect(0,0,W,H);x.fillStyle=b;
    if(PATS[k].d){x.save();PATS[k].d(x,W,a,b,PATS[k].c[2]);x.restore()}
    s.forEach((i,n)=>{const t=document.createElement("canvas"),y=t.getContext("2d");t.width=W;t.height=H;y.drawImage(i,0,0,W,H);y.globalCompositeOperation="source-in";y.fillStyle=n?PATS[k].c[2]:b;y.fillRect(0,0,W,H);x.drawImage(t,0,0)});return c}
  return{canvas}})();
const Frame3D=(()=>{
  let ren,scene,cam,root,sun,box,need=true,rx=-.08,ry=.3,dist=400,texs=[];
  /* точки скруглённого прямоугольника с нормалями, начиная сверху по часовой */
  function path(w,h,r,n){const a=w/2-r,b=h/2-r,q=Math.PI*r/2,L=[a,q,2*b,q,2*a,q,2*b,q,a],T=L.reduce((s,v)=>s+v,0),o=[];
    for(let i=0;i<n;i++){let s=i/n*T,k=0;while(s>L[k]&&k<8){s-=L[k];k++}const c=(cx,cy,t0)=>{const t=t0-s/r;return[cx+r*Math.cos(t),cy+r*Math.sin(t),Math.cos(t),Math.sin(t)]};
      o.push([()=>[s,h/2,0,1],()=>c(a,b,Math.PI/2),()=>[w/2,b-s,1,0],()=>c(a,-b,0),()=>[a-s,-h/2,0,-1],()=>c(-a,-b,-Math.PI/2),()=>[-w/2,-b+s,-1,0],()=>c(-a,b,-Math.PI),()=>[-a+s,h/2,0,1]][k]())}
    o.len=T;return o}
  function loft(inn,out,rows,map){const n=inn.length,m=rows.length,P=new Float32Array(n*m*3),U=new Float32Array(n*m*2),I=[];
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){const A=inn[i],B=out[i],w=Math.hypot(B[0]-A[0],B[1]-A[1]),r=rows[j],s=r.s!=null?r.s:r.i!=null?r.i/w:1-r.o/w,k=(j*n+i);let x=A[0]+(B[0]-A[0])*s,y=A[1]+(B[1]-A[1])*s,z=typeof r.z==="function"?r.z(i/n,x,y):r.z;P.set([x,y,z],k*3);U.set([x/map,y/map],k*2);
      if(j<m-1){const a=k,b=j*n+(i+1)%n,c=a+n,d=b+n;I.push(a,b,c,b,d,c)}}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(P,3));g.setAttribute("uv",new THREE.BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}
  const flatRows=(D,b)=>{const r=[{i:0,z:0},{i:0,z:D-b}];for(let k=1;k<=6;k++){const t=k/6*Math.PI/2;r.push({i:b*(1-Math.cos(t)),z:D-b+b*Math.sin(t)})}for(let k=6;k>=1;k--){const t=k/6*Math.PI/2;r.push({o:b*(1-Math.cos(t)),z:D-b+b*Math.sin(t)})}r.push({o:0,z:D-b},{o:0,z:0});return r};
  const puffRows=D=>{const r=[{s:0,z:0}];for(let k=0;k<=26;k++){const t=k/26*Math.PI;r.push({s:(1-Math.cos(t))/2,z:3+D*Math.pow(Math.sin(t),.75)})}r.push({s:1,z:0});return r};
  const lin=h=>new THREE.Color(h).convertSRGBToLinear();
  const plastic=(h,map)=>new THREE.MeshPhysicalMaterial({color:map?0xffffff:lin(h),map:map||null,roughness:.5,clearcoat:.3,clearcoatRoughness:.35,side:THREE.DoubleSide,envMapIntensity:.62});
  /* контуры рамки: inn край окна, out наружный край */
  function geo(f,size){const N=960,[W,H]=size,deco=f.word||f.orn||f.kstyle,band=(f.shape==="puffy"?17:14)*(f.th||1)+(deco?5:0),inn=path(W-4,H-4,2,N);let out;const O=path(W-4+2*band,H-4+2*band,f.shape==="flat"?5:band*.9,N),k=l=>Math.round(O.len/l/4)*4,mod=fn=>O.map((q,i)=>{const d=fn(i/N);return[q[0]+q[2]*d,q[1]+q[3]*d]});
    if(f.shape==="wave"){const n=k(19);out=mod(u=>2.9*Math.cos(u*n*2*Math.PI))}
    else if(f.shape==="scallop"){const n=k(14);out=mod(u=>5.4*Math.pow(Math.abs(Math.cos(u*n*Math.PI)),.6)-2)}
    else if(f.shape==="cloud"){const n=k(30);out=mod(u=>7*Math.pow(Math.abs(Math.cos(u*n*Math.PI)),.7)-1.5)}
    else if(f.shape==="stamp"){const n=k(8.5);out=mod(u=>{const q=((u*n)%1-.5)/.27;return 1-3*Math.sqrt(Math.max(0,1-q*q))})}
    else if(f.shape==="dance"){const w=W-4+2*band,h=H-4+2*band,m=Math.max(2,Math.round(h/40)),n=Math.max(1,Math.round(w/75)),A=4.2,sg=k=>k%2?-1:1;out=O.map(q=>{const a=q[2]*q[2],d=A*(a*sg(m)*Math.cos(2*Math.PI*m*q[1]/h)+(1-a)*sg(n)*Math.cos(2*Math.PI*n*q[0]/w));return[q[0]+q[2]*d,q[1]+q[3]*d]})}
    else if(f.shape==="cookie"){/* круги вдоль края, по углам крупнее: наружу идём до самого дальнего круга */const a=W/2+1,b=H/2+1,R=band*.98,r=band*.66,C=[[a,b,R],[-a,b,R],[a,-b,R],[-a,-b,R]];for(const[L,v]of[[a,0],[b,1]]){const l=2*(L-R*.62),n=Math.max(1,Math.round(l/(r*1.75)));for(let i=0;i<n;i++){const t=-l/2+l*(i+.5)/n,k=l/n*.56;for(const g of[-1,1])C.push(v?[g*(a+band*.3),t,k]:[t,g*(b+band*.3),k])}}
      out=path(W-4,H-4,8,N).map(q=>{let d=band*.45;for(const c of C){const x=q[0]-c[0],y=q[1]-c[1],B=x*q[2]+y*q[3],D=B*B-(x*x+y*y-c[2]*c[2]);if(D>0)d=Math.max(d,-B+Math.sqrt(D))}return[q[0]+q[2]*d,q[1]+q[3]*d]})}
    else out=O;
    let bx=0,by=0;out.forEach(q=>{bx=Math.max(bx,Math.abs(q[0]));by=Math.max(by,Math.abs(q[1]))});return{W,H,band,inn,out,bw:bx*2,bh:by*2}}
  const trace=(x,p)=>{x.beginPath();p.forEach(q=>x.lineTo(q[0],q[1]));x.closePath()};
  function flower(x,a,b,r,c,m){x.fillStyle=c;for(let i=0;i<5;i++){const t=i*Math.PI*.4;x.beginPath();x.arc(a+r*.56*Math.sin(t),b+r*.56*Math.cos(t),r*.46,0,7);x.fill()}x.fillStyle=m;x.beginPath();x.arc(a,b,r*.32,0,7);x.fill()}
  function star5(x,a,b,r,c,t=0){x.fillStyle=c;x.beginPath();for(let i=0;i<10;i++){const q=i%2?r*.45:r,o=t+i*Math.PI/5;x.lineTo(a+q*Math.sin(o),b+q*Math.cos(o))}x.fill()}
  function heart(x,a,b,r,c){x.fillStyle=c;x.beginPath();for(let i=0;i<60;i++){const t=i/60*2*Math.PI;x.lineTo(a+Math.sin(t)**3*r,b+(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2.5)/14.5*r)}x.fill()}
  /* лицо рамки одной картинкой: узор, окантовка, украшения, надпись. Ось y вверх, единицы мм */
  function face(f,G,ppm=8){const c=document.createElement("canvas"),x=c.getContext("2d"),{W,H,band,inn,bw,bh}=G;c.width=Math.round(bw*ppm);c.height=Math.round(bh*ppm);x.setTransform(ppm,0,0,-ppm,c.width/2,c.height/2);x.fillStyle=f.color;x.fillRect(-bw/2,-bh/2,bw,bh);
    if(f.tile){const P=PATS[f.pat],w=P.mm*(f.psc||1),h=w*f.tile.height/f.tile.width,ni=Math.ceil(bw/2/w)+1,nj=Math.ceil(bh/2/h)+1;for(let i=-ni;i<ni;i++)for(let j=-nj;j<nj;j++){x.save();x.translate(i*w,j*h);if(!P.p){if(i&1){x.translate(w,0);x.scale(-1,1)}if(j&1){x.translate(0,h);x.scale(1,-1)}}x.translate(0,h);x.scale(1,-1);x.drawImage(f.tile,-.03,-.03,w+.06,h+.06);x.restore()}}
    if(f.kant){trace(x,inn);x.lineJoin="miter";x.strokeStyle=f.kant;x.lineWidth=6.4;if(f.kstyle&&!G.cor)x.lineWidth=11;x.stroke();if(f.kstyle&&!G.cor){/* окантовка из плиточек со швами */const w=W/2-2,h=H/2-2,q=5.5;x.strokeStyle="#fff6e6";x.lineWidth=.55;const ln=(a,b,c,d)=>{x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()};for(const g of[-1,1]){const nx=Math.round(2*w/6.5),ny=Math.round(2*h/6.5);for(let i=0;i<=nx;i++)ln(-w+2*w*i/nx,g*h,-w+2*w*i/nx,g*(h+q));for(let i=0;i<=ny;i++)ln(g*w,-h+2*h*i/ny,g*(w+q),-h+2*h*i/ny);for(const e of[-1,1])ln(g*w,e*h,g*(w+q),e*(h+q))}}}
    if(f.rim){trace(x,G.out);x.lineJoin="round";x.strokeStyle=f.rim;x.lineWidth=5.5;x.stroke()}
    const oc=f.ornc||"#fbfaf7",mx=W/2-2+band/2+(f.kant?1:0),my=H/2-2+band/2+(f.kant?1:0),rad=!!G.cor,cor=rad?G.cor:[[-mx,my],[mx,my],[mx,-my],[-mx,-my]];
    if(f.orn==="flowers")cor.forEach(q=>flower(x,q[0],q[1],5.4,oc,f.kant||"#e8602c"));
    if(f.orn==="stars"){cor.forEach((q,i)=>star5(x,q[0],q[1],i%2?6.6:5,oc,.2-i*.13));if(!rad)[[-mx,my*.32],[mx,-my*.28]].forEach((q,i)=>star5(x,q[0],q[1],3.4,oc,i))}
    if(f.orn==="sparks"){const sp=(a,b,r)=>{x.fillStyle=oc;x.beginPath();for(let i=0;i<8;i++){const o=i*Math.PI/4,q=i%2?r*.2:r;x.lineTo(a+q*Math.sin(o),b+q*Math.cos(o))}x.fill()},e=f.kstyle?1.8:0,X=mx+e,Y=my+e,n=Math.max(1,Math.round(H/45));if(rad)cor.forEach(q=>sp(q[0],q[1],4.4));else for(let i=0;i<=n;i++)for(const g of[-1,1])sp(g*X,-Y+2*Y*i/n,3.3);if(W>60&&!rad)for(const g of[-1,1])sp(0,g*Y,3.3)}
    if(f.orn==="hearts"){cor.forEach(q=>heart(x,q[0],q[1],4.8,oc));if(!rad)[[-mx,0],[mx,0]].forEach(q=>heart(x,q[0],q[1],3.4,oc))}
    if(f.orn==="ribbon"&&!rad){x.lineCap=x.lineJoin="round";for(const s of[-1,1]){for(const[lw,co]of[[3.1,"rgba(50,5,10,.55)"],[2.3,oc]]){x.strokeStyle=co;x.lineWidth=lw;x.beginPath();const L=2*my*.86,n=60;x.moveTo(s*4,my+1);x.bezierCurveTo(s*mx*.45,my+5,s*(mx-3),my+4,s*mx,my-4);for(let i=0;i<=n;i++){const t=i/n;x.lineTo(s*(mx+2.1*Math.sin(t*L/13*Math.PI*.55)),my-4-t*L)}x.stroke()}}
      for(const[g,co]of[[.45,"rgba(50,5,10,.55)"],[0,oc]]){x.fillStyle=x.strokeStyle=co;for(const s of[-1,1]){x.lineWidth=2+g*2;x.beginPath();x.moveTo(0,my+1);x.bezierCurveTo(s*5,my+8,s*14,my+7,s*13,my+1.5);x.bezierCurveTo(s*12,my-3,s*5,my-1,0,my+1);x.stroke()}x.beginPath();x.ellipse(0,my+1,2.1+g,2.4+g,0,0,7);x.fill()}}
    if(f.word&&!rad){const L=f.word.split("\n").slice(0,2);x.fillStyle=f.wordc||"#fbfaf7";x.textAlign="center";x.textBaseline="middle";L.forEach((t,i)=>{if(!t.trim())return;let s=band*.5;x.font=`${s}px "${f.wordf||"Dela Gothic One"}",sans-serif`;const w=x.measureText(t).width;s*=Math.min(1,(W+band*.6)/w);x.font=`${s}px "${f.wordf||"Dela Gothic One"}",sans-serif`;x.save();x.translate(0,(i?1:-1)*(H/2-2+band*(f.kant?.58:.5)));x.scale(1,-1);if(f.tile){const v=parseInt((f.wordc||"#fbfaf7").slice(1),16),l=(v>>16)*.3+(v>>8&255)*.59+(v&255)*.11,q=x.measureText(t).width/2+s*.5,e=s*.72;/* на узоре под словами плашка, иначе не прочесть */const wc=x.fillStyle;x.fillStyle=l>150?"#9b1019":"#fffaf0";x.beginPath();x.arc(-q+e*.6,0,e,Math.PI/2,Math.PI*1.5);x.arc(q-e*.6,0,e,-Math.PI/2,Math.PI/2);x.fill();x.fillStyle=wc}x.fillText(t,0,s*.04);x.restore()})}
    return c}
  function init(el){box=el;ren=new THREE.WebGLRenderer({antialias:true,alpha:true});ren.outputEncoding=THREE.sRGBEncoding;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.setPixelRatio(Math.min(2,devicePixelRatio||1));el.appendChild(ren.domElement);
    scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(24,1,10,4000);
    const es=new THREE.Scene();es.background=new THREE.Color(.2,.19,.18);const card=(w,h,p,k)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(k,k*.97,k*.92),side:THREE.DoubleSide}));m.position.set(...p);m.lookAt(0,0,0);es.add(m)};card(5,4,[-5,6,5],5);card(1.2,7,[7,1,3],3);card(7,1,[0,-6,4],1.2);
    const pm=new THREE.PMREMGenerator(ren);scene.environment=pm.fromScene(es,.02).texture;
    sun=new THREE.DirectionalLight(0xfff1de,1.15);sun.position.set(-120,190,260);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-150,right:150,top:150,bottom:-150,near:50,far:700});sun.shadow.bias=-.0006;sun.shadow.normalBias=.6;sun.shadow.radius=4;scene.add(sun);
    const wall=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000),new THREE.ShadowMaterial({opacity:.32,color:0x2a0d08}));wall.position.z=-22;wall.receiveShadow=true;scene.add(wall);root=new THREE.Group();scene.add(root);
    let d=null;const c=ren.domElement;c.style.touchAction="none";c.addEventListener("pointerdown",e=>{d=[e.clientX,e.clientY,rx,ry];c.setPointerCapture(e.pointerId)});c.addEventListener("pointermove",e=>{if(!d)return;ry=Math.max(-.75,Math.min(.75,d[3]+(e.clientX-d[0])*.006));rx=Math.max(-.5,Math.min(.5,d[2]+(e.clientY-d[1])*.006));need=true});c.addEventListener("pointerup",()=>d=null);c.addEventListener("pointercancel",()=>d=null);
    new ResizeObserver(()=>need=true).observe(el);(function loop(){requestAnimationFrame(loop);if(need&&box.clientWidth){need=false;draw()}})()}
  let bw=100,bh=100,cy=0;
  function draw(){const w=box.clientWidth,h=box.clientHeight;ren.setSize(w,h,false);cam.aspect=w/h;const t=Math.tan(12*Math.PI/180);dist=Math.max(bh*1.22/2/t,bw*1.24/2/t/cam.aspect);cam.position.set(0,0,dist);cam.updateProjectionMatrix();cam.lookAt(0,0,0);root.rotation.set(rx,ry,0);ren.render(scene,cam)}
  const add=(g,m,p=root)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;p.add(o);return o};
  /* f:{shape,color,pat,pcolor,special}, print: canvas, size:[мм,мм], hole: canvas для круглого выреза */
  function build(f,print,size,round){f={slots:[],...f,th:f.th||1};root.traverse(o=>{o.geometry&&o.geometry.dispose()});root.clear();root.position.set(0,0,0);texs.forEach(t=>t.dispose());texs=[];const N=960,photo=c=>{const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;texs.push(t);return new THREE.MeshBasicMaterial({map:t,toneMapped:false})};
    if(f.special==="tomato"){tomato(f,photo(round[0]),0);bw=76+36*f.th;bh=bw+2;need=true;return}
    /* гроздь: три кольца касаются друг друга внахлёст на 2 мм, чтобы печатались одной деталью */
    /* три томата столбиком: вместе 24 см, чтобы рамка ложилась на стол принтера целиком */
    if(f.special==="trio"){const k=.72,st=72+36*f.th;[1,0,-1].forEach((y,i)=>{const g=tomato(f,photo(round[i]),i);g.scale.set(k,k,k);g.position.set(0,y*st*k-1,0)});bw=(st+4)*k+3;bh=(st*3+4)*k+10;need=true;return}
    if(SPECIAL[f.special]){SPECIAL[f.special](f,round.map(photo));need=true;return}
    const pm=photo(print),[W,H]=size;let hb;
    if(f.shape==="beads"||f.shape==="tube"){const g=gloss(f.color);
      if(f.shape==="beads"){const r=6.7*f.th,e=2*r-6.4,P=path(W+e,H+e,3,2400),n=Math.round(P.len/(r*1.73)/2)*2,B=new THREE.SphereGeometry(r,36,24);for(let i=0;i<n;i++){const q=P[Math.round(i/n*P.length)%P.length],m=add(B,g);m.position.set(q[0],q[1],r*.9);m.scale.set(1,1,.92)}bw=W+e+2*r+1;bh=H+e+2*r+1}
      else{const r=6.6*f.th,e=2*r-4.2,P=path(W+e,H+e,13,720),n=Math.round(P.len/(17+10*f.th)/4)*4,C=P.map((q,i)=>{const d=3.1*Math.cos(i/P.length*n*2*Math.PI);return new THREE.Vector3(q[0]+q[2]*d,q[1]+q[3]*d,r)}).filter((_,i)=>i%3===0);add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(C,true),720,r,28,true),g);bw=W+e+2*r+7;bh=H+e+2*r+7}
      const bk=add(new THREE.BoxGeometry(W+5,H+5,3),plastic(f.color));bk.position.z=1.5;add(new THREE.PlaneGeometry(W,H),pm).position.z=3.2;hb=bh}
    else{const G=geo(f,size),{inn,out}=G,t=new THREE.CanvasTexture(face(f,G));t.encoding=THREE.sRGBEncoding;t.anisotropy=8;t.repeat.set(1/G.bw,1/G.bh);t.offset.set(.5,.5);texs.push(t);const mt=plastic(f.color,t);
      if(f.win){/* окошки: овал или сердце на каждый кадр, вокруг выпуклое кружево */const holes=windows(f,size);add(ext(out,holes.map(h=>h.p),6.5,1.2),[mt,plastic(f.color)]);holes.forEach(h=>lace(h,f.lace||f.color,8.4,f.color))}
      else add(loft(inn,out,f.shape==="puffy"?puffRows(12):flatRows(9,1.8),1),mt);
      add(new THREE.PlaneGeometry(W,H),pm).position.z=f.win?.1:4;const bk=add(new THREE.BoxGeometry(W,H,2),plastic(f.color));bk.position.z=f.win?-1.2:1;bw=G.bw;bh=G.bh;hb=G.bh;
      if(f.studs){const B=band(G),P=path(W-4+B,H-4+B,6,1200),n=Math.max(8,Math.round(P.len/30/2)*2),g=new THREE.CylinderGeometry(2.5,2.7,2.4,28);g.rotateX(Math.PI/2);const m=gloss(f.studs);for(let i=0;i<n;i++){const q=P[Math.round((i+.5)/n*P.length)%P.length];add(g,m).position.set(q[0],q[1],10)}}}
    if(f.stand){/* подставка: брусок с пазом, рамка стоит в нём */const w=Math.min(bw*.92,bw-4),b=add(ext(path(w,34,8,200),[],11,2),gloss(f.stand,.5));b.rotation.x=-Math.PI/2;b.position.set(0,-hb/2-6,4);root.children.forEach(o=>o.position.y+=6);bh+=14}
    need=true}
  const band=G=>G.band,gloss=(h,r=.22)=>new THREE.MeshPhysicalMaterial({color:lin(h).multiplyScalar(.9),roughness:r,clearcoat:r<.4?.9:.2,clearcoatRoughness:.12,envMapIntensity:.62});
  const shp=p=>new THREE.Shape(p.map(q=>new THREE.Vector2(q[0],q[1]))),hol=p=>new THREE.Path(p.map(q=>new THREE.Vector2(q[0],q[1])));
  function ext(out,holes,d,b){const S=shp(out);holes.forEach(h=>S.holes.push(hol(h)));return new THREE.ExtrudeGeometry(S,{depth:d,bevelEnabled:!!b,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:4,curveSegments:6})}
  const HN=(()=>{/* точки ровно по длине, иначе у острого кончика ломается фаска */const h=[...Array(4000)].map((_,i)=>{const t=i/4000*2*Math.PI;return[Math.sin(t)**3,(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2.55)/14.6]}),d=h.map((p,i)=>{const q=h[(i+1)%4000];return Math.hypot(p[0]-q[0],p[1]-q[1])}),L=d.reduce((a,b)=>a+b),o=[];let c=0,j=0;for(let i=0;i<150;i++){const t=L*i/150;while(c+d[j]<t&&j<3999){c+=d[j];j++}o.push(h[j])}return o})();
  const heartP=(x,y,a,b)=>HN.map(q=>[x+q[0]*a,y+q[1]*b]),ovalP=(x,y,a,b,n=180)=>[...Array(n)].map((_,i)=>{const t=i/n*2*Math.PI;return[x+a*Math.sin(t),y+b*Math.cos(t)]});
  /* окошки стоят там же, где кадры на снимке */
  function windows(f,[W,H]){const S=f.slots.length?f.slots:[{x:0,y:0,w:W,h:H}],one=S.length<2;return S.map(s=>{const x=s.x+s.w/2-W/2,y=H/2-s.y-s.h/2,m=one?5:1.6,a=Math.min(s.w,W-6)/2-m,b=Math.min(s.h,H-6)/2-m;if(f.win==="oval")return{x,y,a,b,k:"oval",p:ovalP(x,y,a,b)};const q=Math.min(a,b*(one?1.05:1.25));return{x,y,a:q,b:Math.min(b,q*1.02),k:"heart",p:heartP(x,y,q,Math.min(b,q*1.02))}})}
  function along(p){let L=0;const D=p.map((a,i)=>{const b=p[(i+1)%p.length],d=Math.hypot(a[0]-b[0],a[1]-b[1]);L+=d;return d});return{L,at(t){t=(t%1+1)%1*L;let i=0;while(t>D[i]&&i<p.length-1){t-=D[i];i++}const a=p[i],b=p[(i+1)%p.length],f=t/D[i],l=D[i]||1;return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,-(b[1]-a[1])/l,(b[0]-a[0])/l]}}}
  /* кружево: круги вдоль края окошка, наружный контур ищем лучами из центра, поэтому у сердца он не перекручивается */
  function lace(h,col,z,base){const A=along(h.p),big=Math.min(h.a,h.b)>24,r=big?5.4:2.3,n=Math.round(A.L/(big?8.6:3.8)),C=[...Array(n)].map((_,i)=>{const q=A.at(i/n);return[q[0]+q[2]*r*.75,q[1]+q[3]*r*.75]}),/* край сердца с запасом: острый кончик не должен вылезать за кружево */E=[...C.map(c=>[...c,r]),...h.p.map(q=>[q[0],q[1],r*.45])],out=[...Array(720)].map((_,i)=>{const t=i/720*2*Math.PI,dx=Math.sin(t),dy=Math.cos(t);let d=0;for(const c of E){const X=c[0]-h.x,Y=c[1]-h.y,B=X*dx+Y*dy,D=B*B-(X*X+Y*Y-c[2]*c[2]);if(D>0)d=Math.max(d,B+Math.sqrt(D))}return[h.x+dx*d,h.y+dy*d]}),hs=[];
    if(big)for(const c of C){const l=Math.hypot(c[0]-h.x,c[1]-h.y)||1;const q=[c[0]+(c[0]-h.x)/l*.7,c[1]+(c[1]-h.y)/l*.7];if(!(h.k==="heart"&&Math.abs(q[0]-h.x)<5&&q[1]>h.y)&&h.p.every(k=>Math.hypot(k[0]-q[0],k[1]-q[1])>2.4)&&hs.every(k=>Math.hypot(k[0]-q[0],k[1]-q[1])>5.4))hs.push(q)}
    if(h.k==="heart"&&hs.length){/* у сердца дырочки ставим кружками цвета рамки: сквозные ломали сетку у выемки */const g=new THREE.CircleGeometry(1.5,24),m=plastic(base);hs.splice(0).forEach(q=>add(g,m).position.set(q[0],q[1],z+2.85))}
    add(ext(out,[h.p.map(q=>[h.x+(q[0]-h.x)*1.004,h.y+(q[1]-h.y)*1.004]),...hs.map(q=>ovalP(q[0],q[1],1.55,1.55,20))],big?2.4:1.4,.4),gloss(col,.38)).position.z=z}
  const cord=(P,r,m)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p=>new THREE.Vector3(...p))),50,r,12),m);
  function flatTex(w,h,fn){const c=document.createElement("canvas"),x=c.getContext("2d");c.width=w*7;c.height=h*7;x.setTransform(7,0,0,-7,c.width/2,c.height/2);fn(x);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;t.repeat.set(1/w,1/h);t.offset.set(.5,.5);texs.push(t);return t}
  const scal=(w,h,A,step)=>{const P=path(w,h,4,1200),n=Math.round(P.len/step/2)*2;return P.map((q,i)=>{const d=A*Math.pow(Math.abs(Math.cos(i/P.length*n*Math.PI)),.6);return[q[0]+q[2]*d,q[1]+q[3]*d]})};
  /* особые рамки со своим размером снимка */
  /* рамки со своим вырезом: окошко повторяет форму рамки. ro, ri радиус по углу */
  const polar=(fn,n=720)=>[...Array(n)].map((_,i)=>{const t=i/n*2*Math.PI,r=fn(t);return[r*Math.sin(t),r*Math.cos(t)]});
  const soft=P=>{/* острый кончик чуть скругляем, иначе на печати он обломится */for(let k=0;k<30;k++)for(let i=69;i<=81;i++)P[i]=[(P[i-1][0]+P[i+1][0])/2,(P[i-1][1]+P[i+1][1])/2];return P};
  const OWN={star(w){const r=t=>25+20*Math.pow(.5+.5*Math.cos(5*t),1.35);return{inn:polar(r),out:polar(t=>r(t)+18*w),cor:polar(()=>45+9*w,5)}},
    petal(w){const r=t=>34+11*Math.pow(Math.abs(Math.cos(3*t)),.7);return{inn:polar(r),out:polar(t=>r(t)+17*w),cor:polar(()=>45+8.5*w,6)}},
    heart(w){const R=45+21*w,inn=heartP(0,0,45,45),out=soft(heartP(0,-.5,R,R));return{inn,out,cor:[16,40,110,134,...(w<.95?[]:[75])].map(i=>[(inn[i][0]+out[i][0])/2,(inn[i][1]+out[i][1])/2])}}};
  function own(f,[ph]){const G={W:90,H:90,band:18*f.th,...OWN[f.special](f.th)};let x=0,y=0;G.out.forEach(q=>{x=Math.max(x,Math.abs(q[0]));y=Math.max(y,Math.abs(q[1]))});G.bw=2*x+2;G.bh=2*y+2;const t=new THREE.CanvasTexture(face(f,G));t.encoding=THREE.sRGBEncoding;t.anisotropy=8;t.repeat.set(1/G.bw,1/G.bh);t.offset.set(.5,.5);texs.push(t);
    add(ext(G.out,[G.inn],8,1.4),[plastic(f.color,t),plastic(f.color)]);add(new THREE.PlaneGeometry(91,91),ph).position.z=1;
    /* снимок обрезан по форме рамки, наружу не выходит */const last=root.children[root.children.length-1];last.geometry.dispose();const g=new THREE.ShapeGeometry(shp(G.inn.map(q=>[q[0]*1.03,q[1]*1.03])));ph.map.repeat.set(1/93,1/93);ph.map.offset.set(.5,.5);last.geometry=g;
    const bk=add(new THREE.ShapeGeometry(shp(G.inn.map(q=>[q[0]*1.05,q[1]*1.05]))),plastic(f.color));bk.position.z=.3;bw=G.bw;bh=G.bh}
  const SPECIAL={star:own,petal:own,heart:own,
    quilt(f,[ph]){const a=40,L=56+36*f.th,v=L-49,o=[[0,L-v],[a,L],[a,a],[L,a],[L-v,0],[L,-a],[a,-a],[a,-L],[0,-L+v],[-a,-L],[-a,-a],[-L,-a],[-L+v,0],[-L,a],[-a,a],[-a,L]],t=flatTex(240,240,x=>{x.fillStyle=f.color;x.fillRect(-120,-120,240,240);x.fillStyle=f.pcolor;for(let i=-6;i<6;i++)x.fillRect(i*20,-120,10,240)});
      add(ext(o,[ovalP(0,L-v-6,2,2,28)],5,1),[plastic(f.color,t),plastic(f.color)]);add(ext(scal(56,70,3.4,8.5),[scal(42,56,2,8.5)],3.4,.8),gloss(f.kant||"#7a0713",.4)).position.z=6.4;add(new THREE.PlaneGeometry(47,61),ph).position.z=7;const m=plastic("#f1e7d2");for(const g of[-1,1])cord([[g*.4,43,8],[g*2.2,47,9],[g*3.4,Math.max(52,L-6),7],[g*1.6,L+13,5],[0,L+17,5]],.9,m);bw=2*L+6;bh=2*L+22},
    ring(f,[ph]){const n=28,R=43+20*f.th,t=flatTex(166,166,x=>{for(let i=0;i<n;i++){x.fillStyle=i%2?f.color:f.pcolor;x.beginPath();x.moveTo(0,0);x.arc(0,0,110,i/n*2*Math.PI,(i+1)/n*2*Math.PI+.01);x.fill()}});add(ext(ovalP(0,0,R,R),[ovalP(0,0,43,43)],13,1.4),[plastic(f.color,t),plastic(f.pcolor)]);add(new THREE.CircleGeometry(44,96),ph).position.z=5;const bk=add(new THREE.CircleGeometry(50,64),plastic(f.color));bk.position.z=.5;for(const g of[-1,1])add(new THREE.SphereGeometry(8.6,40,28),gloss(f.kant||"#94c4ee")).position.set(g*R*.62,-R*.92,8);bw=2*R+6;bh=2*R+14},
    egg(f,[ph]){const e=(f.th-1)*14,o=[...Array(260)].map((_,i)=>{const t=i/260*2*Math.PI,c=Math.cos(t);return[Math.sin(t)*(53+e-5*c),c*(63+e)]}),wv=k=>{const P=path(58+k,70+k,9,480),n=10;return P.map((q,i)=>{const d=2.1*Math.cos(i/P.length*n*2*Math.PI);return[q[0]+q[2]*d,q[1]+q[3]*d]})};
      const P2=(()=>{const P=path(45,57,7,480),n=10;return P.map((q,i)=>{const d=1.7*Math.cos(i/P.length*n*2*Math.PI);return[q[0]+q[2]*d,q[1]+q[3]*d]})})();add(ext(o,[wv(0)],10,4),plastic(f.color));add(ext(wv(-.5),[P2],5,.6),gloss(f.pcolor,.4)).position.z=9;add(new THREE.PlaneGeometry(50.4,62.4),ph).position.z=11;const tr=add(new THREE.TorusGeometry(5.4,2,18,40),gloss(f.color));tr.position.set(0,66.5+e,7);[[-26,-49],[26,-49]].forEach(([x,y],i)=>{const m=add(ext(heartP(0,0,4.4,4.4),[],1.6,.8),gloss(f.pcolor));m.position.set(x,y+1-e*.45,12.5);m.rotation.z=i?.35:-.35});bw=112+2*e;bh=146+2*e}};
  /* томат: глянцевое кольцо-бублик, сверху лежит звёздочка из чашелистиков. R0 радиус оси кольца, q радиус трубки */
  function tomato(f,pm,kind){const w=f.th,q=9*w,R0=37+q,g=new THREE.Group();root.add(g);
    const skin=new THREE.MeshPhysicalMaterial({color:lin(f.color).multiplyScalar(.78),roughness:.24,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:.62});add(new THREE.TorusGeometry(R0,q,72,240),skin,g).position.z=q;
    add(new THREE.CircleGeometry(R0-3,96),pm,g).position.z=5;const bk=add(new THREE.CircleGeometry(R0,64),plastic(f.color),g);bk.position.z=1.5;bk.castShadow=false;
    const gm=new THREE.MeshPhysicalMaterial({color:lin(["#2d5a33","#35612f","#28523a"][kind]),roughness:.38,clearcoat:.5,clearcoatRoughness:.25,side:THREE.DoubleSide,envMapIntensity:.62});
    /* точка на поверхности кольца: u мм вдоль кольца от верха, v мм вокруг трубки к зрителю, h высота над поверхностью */
    const on=(u,v,h)=>{u*=w;v*=w;h*=w;const t=u/(R0+q*.7),o=v/q,r=R0+(q+h)*Math.cos(o);return[r*Math.sin(t),r*Math.cos(t),q+(q+h)*Math.sin(o)]},V0=11.5;
    /* лучи: угол от вертикали и длина. Край луча утоплен в кольцо, поэтому он выглядит объёмным и печатается без зазора */
    /* у трёх томатов хвостики чуть разные: другой поворот, длина и изгиб лучей, у третьего лучей шесть */
    const LEAVES=[[[.62,11,.3],[-.5,9.5,-.35],[1.72,14.5,-.22],[-1.6,14,.26],[3.02,11.5,.18]],[[.2,10,.3],[-1.05,13,-.3],[1.38,13.5,.32],[2.55,12,-.25],[-2.35,14,.3]],[[.85,10.5,-.3],[-.25,10,.28],[1.9,13,.25],[-1.3,12.5,-.28],[2.95,10,-.3],[-2.3,11.5,.22]]][kind];
    LEAVES.forEach(([a,L,B])=>{const V=[],I=[],m=26,e=12;for(let j=0;j<=m;j++){const t=j/m,w=2.15*Math.pow(1-Math.pow(t,2.6),.6)*(1-.35*t)+.05,b=a+B*t*t;for(let k=0;k<=e;k++){const c=k/e*2-1,U=Math.sin(b)*L*t+c*w*Math.cos(b),W=V0+Math.cos(b)*L*t-c*w*Math.sin(b);V.push(...on(U,W,-.5+2.1*Math.sqrt(Math.max(0,1-c*c))*(1-.3*t)+1.1*t*t*t))}}
      for(let j=0;j<m;j++)for(let k=0;k<e;k++){const b=j*(e+1)+k;I.push(b,b+1,b+e+1,b+1,b+e+2,b+e+1)}const G=new THREE.BufferGeometry();G.setAttribute("position",new THREE.Float32BufferAttribute(V,3));G.setIndex(I);G.computeVertexNormals();add(G,gm,g)});
    const nub=add(new THREE.SphereGeometry(1,24,16),gm,g);nub.position.set(...on(0,V0,.7));nub.scale.set(2.3*w,2.3*w,1.6*w);
    return g}
  return{init,build,front(){rx=0;ry=0;need=true},snap(w,h,a,b){rx=a;ry=b;ren.setPixelRatio(1);draw();return ren.domElement.toDataURL("image/png")}}
})();
