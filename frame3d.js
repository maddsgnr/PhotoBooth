/* Рамка в 3D: контуры в миллиметрах, один общий способ построения для всех форм */
"use strict";
const FRAME_SHAPES=[["flat","Гладкая"],["puffy","Пухлая"],["wave","Волна"],["scallop","Фестоны"],["stamp","Марка"],["cloud","Облако"],["star","Звезда"],["petal","Цветок"]];
const FRAME_COLORS=[["Томатный","#cf1420"],["Оранжевый","#e8602c"],["Вишня","#7a0713"],["Розовый","#f29ab8"],["Пудра","#f3d3cf"],["Сливки","#f4ead3"],["Белый","#fbfaf7"],["Масло","#f7d768"],["Зелёный","#2f7a3a"],["Мята","#a8dcc6"],["Небо","#94c4ee"],["Синий","#2446a8"],["Сирень","#bfa9e6"],["Чёрный","#17130f"]];
/* узоры: свои цвета (фон, рисунок, третий цвет), размер плитки в мм. p: плитка повторяется сама, иначе отражается на стыках */
const PATS={sparkle:{n:"Блики",c:["#f1accb","#ff3b38"],mm:9.5,p:1},daisy:{n:"Ромашки",c:["#131313","#e5d6b4"],mm:13,p:1},cow:{n:"Корова",c:["#e9e4e1","#52331f"],mm:62},leopard:{n:"Леопард",c:["#feffe6","#52301c"],mm:52},leosoft:{n:"Светлый леопард",c:["#fef5e4","#e3c9ae"],mm:66},zebra:{n:"Зебра со звёздами",c:["#ece6d9","#40221a","#f3a3b2"],mm:70},flame:{n:"Языки",c:["#d9d5ca","#232322"],mm:60},dots:{n:"Красный горошек",c:["#94b5ec","#df3324"],mm:58},stripes:{n:"Кривые полоски",c:["#f9f2e8","#bcdaf7","#c0402f"],mm:52},
  pea:{n:"Горох",c:["#fbfaf7","#cf1420"],mm:18,p:1,d(x,W){for(const[p,q]of[[.25,.25],[.75,.75]]){x.beginPath();x.arc(p*W,q*W,.133*W,0,7);x.fill()}}},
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
  function geo(f,size){const N=960,[W,H]=size,deco=f.word||f.orn,band=(f.shape==="puffy"?17:14)+(deco?5:0),inn=path(W-4,H-4,2,N);let out;const O=path(W-4+2*band,H-4+2*band,f.shape==="flat"?5:band*.9,N),k=l=>Math.round(O.len/l/4)*4,mod=fn=>O.map((q,i)=>{const d=fn(i/N);return[q[0]+q[2]*d,q[1]+q[3]*d]});
    if(f.shape==="wave"){const n=k(19);out=mod(u=>2.9*Math.cos(u*n*2*Math.PI))}
    else if(f.shape==="scallop"){const n=k(14);out=mod(u=>5.4*Math.pow(Math.abs(Math.cos(u*n*Math.PI)),.6)-2)}
    else if(f.shape==="cloud"){const n=k(30);out=mod(u=>7*Math.pow(Math.abs(Math.cos(u*n*Math.PI)),.7)-1.5)}
    else if(f.shape==="stamp"){const n=k(8.5);out=mod(u=>{const q=((u*n)%1-.5)/.27;return 1-3*Math.sqrt(Math.max(0,1-q*q))})}
    else if(f.shape==="star"||f.shape==="petal"){const R=Math.hypot(W/2-2,H/2-2)+7;out=inn.map(q=>{const t=Math.atan2(q[0],q[1]),r=f.shape==="star"?R+22*Math.pow(.5+.5*Math.cos(5*t),1.25):R+17*Math.pow(Math.abs(Math.cos(3*t)),.65);return[r*Math.sin(t),r*Math.cos(t)]})}
    else out=O;
    let bx=0,by=0;out.forEach(q=>{bx=Math.max(bx,Math.abs(q[0]));by=Math.max(by,Math.abs(q[1]))});return{W,H,band,inn,out,bw:bx*2,bh:by*2}}
  const trace=(x,p)=>{x.beginPath();p.forEach(q=>x.lineTo(q[0],q[1]));x.closePath()};
  function flower(x,a,b,r,c,m){x.fillStyle=c;for(let i=0;i<5;i++){const t=i*Math.PI*.4;x.beginPath();x.arc(a+r*.56*Math.sin(t),b+r*.56*Math.cos(t),r*.46,0,7);x.fill()}x.fillStyle=m;x.beginPath();x.arc(a,b,r*.32,0,7);x.fill()}
  function star5(x,a,b,r,c,t=0){x.fillStyle=c;x.beginPath();for(let i=0;i<10;i++){const q=i%2?r*.45:r,o=t+i*Math.PI/5;x.lineTo(a+q*Math.sin(o),b+q*Math.cos(o))}x.fill()}
  function heart(x,a,b,r,c){x.fillStyle=c;x.beginPath();for(let i=0;i<60;i++){const t=i/60*2*Math.PI;x.lineTo(a+Math.sin(t)**3*r,b+(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2.5)/14.5*r)}x.fill()}
  /* лицо рамки одной картинкой: узор, окантовка, украшения, надпись. Ось y вверх, единицы мм */
  function face(f,G,ppm=8){const c=document.createElement("canvas"),x=c.getContext("2d"),{W,H,band,inn,bw,bh}=G;c.width=Math.round(bw*ppm);c.height=Math.round(bh*ppm);x.setTransform(ppm,0,0,-ppm,c.width/2,c.height/2);x.fillStyle=f.color;x.fillRect(-bw/2,-bh/2,bw,bh);
    if(f.tile){const P=PATS[f.pat],w=P.mm,h=w*f.tile.height/f.tile.width,ni=Math.ceil(bw/2/w)+1,nj=Math.ceil(bh/2/h)+1;for(let i=-ni;i<ni;i++)for(let j=-nj;j<nj;j++){x.save();x.translate(i*w,j*h);if(!P.p){if(i&1){x.translate(w,0);x.scale(-1,1)}if(j&1){x.translate(0,h);x.scale(1,-1)}}x.translate(0,h);x.scale(1,-1);x.drawImage(f.tile,-.03,-.03,w+.06,h+.06);x.restore()}}
    if(f.kant){trace(x,inn);x.lineJoin="miter";x.strokeStyle=f.kant;x.lineWidth=6.4;x.stroke()}
    const oc=f.ornc||"#fbfaf7",mx=W/2-2+band/2+(f.kant?1:0),my=H/2-2+band/2+(f.kant?1:0),rad=f.shape==="star"||f.shape==="petal",cor=rad?Array.from({length:f.shape==="star"?5:6},(_,i,n=f.shape==="star"?5:6)=>{const t=i/n*2*Math.PI,r=Math.hypot(W/2-2,H/2-2)+(n===5?17:11);return[r*Math.sin(t),r*Math.cos(t)]}):[[-mx,my],[mx,my],[mx,-my],[-mx,-my]];
    if(f.orn==="flowers")cor.forEach(q=>flower(x,q[0],q[1],5.4,oc,f.kant||"#e8602c"));
    if(f.orn==="stars"){cor.forEach((q,i)=>star5(x,q[0],q[1],i%2?6.6:5,oc,.2-i*.13));if(!rad)[[-mx,my*.32],[mx,-my*.28]].forEach((q,i)=>star5(x,q[0],q[1],3.4,oc,i))}
    if(f.orn==="hearts"){cor.forEach(q=>heart(x,q[0],q[1],4.8,oc));if(!rad)[[-mx,0],[mx,0]].forEach(q=>heart(x,q[0],q[1],3.4,oc))}
    if(f.orn==="ribbon"){x.lineCap=x.lineJoin="round";for(const s of[-1,1]){for(const[lw,co]of[[3.1,"rgba(50,5,10,.55)"],[2.3,oc]]){x.strokeStyle=co;x.lineWidth=lw;x.beginPath();const L=2*my*.86,n=60;x.moveTo(s*4,my+1);x.bezierCurveTo(s*mx*.45,my+5,s*(mx-3),my+4,s*mx,my-4);for(let i=0;i<=n;i++){const t=i/n;x.lineTo(s*(mx+2.1*Math.sin(t*L/13*Math.PI*.55)),my-4-t*L)}x.stroke()}}
      for(const[g,co]of[[.45,"rgba(50,5,10,.55)"],[0,oc]]){x.fillStyle=x.strokeStyle=co;for(const s of[-1,1]){x.lineWidth=2+g*2;x.beginPath();x.moveTo(0,my+1);x.bezierCurveTo(s*5,my+8,s*14,my+7,s*13,my+1.5);x.bezierCurveTo(s*12,my-3,s*5,my-1,0,my+1);x.stroke()}x.beginPath();x.ellipse(0,my+1,2.1+g,2.4+g,0,0,7);x.fill()}}
    if(f.word){const L=f.word.split("\n").slice(0,2);x.fillStyle=f.wordc||"#fbfaf7";x.textAlign="center";x.textBaseline="middle";L.forEach((t,i)=>{if(!t.trim())return;let s=band*.5;x.font=`${s}px "${f.wordf||"Dela Gothic One"}",sans-serif`;const w=x.measureText(t).width;s*=Math.min(1,(W+band*.6)/w);x.font=`${s}px "${f.wordf||"Dela Gothic One"}",sans-serif`;x.save();x.translate(0,(i?1:-1)*(H/2-2+band*(f.kant?.58:.5)));x.scale(1,-1);if(f.tile){const v=parseInt((f.wordc||"#fbfaf7").slice(1),16),l=(v>>16)*.3+(v>>8&255)*.59+(v&255)*.11,q=x.measureText(t).width/2+s*.5,e=s*.72;/* на узоре под словами плашка, иначе не прочесть */const wc=x.fillStyle;x.fillStyle=l>150?"#9b1019":"#fffaf0";x.beginPath();x.arc(-q+e*.6,0,e,Math.PI/2,Math.PI*1.5);x.arc(q-e*.6,0,e,-Math.PI/2,Math.PI/2);x.fill();x.fillStyle=wc}x.fillText(t,0,s*.04);x.restore()})}
    return c}
  /* плоская миниатюра готовой рамки */
  function thumb(f,size,px=150){const G=geo(f,size),k=px/Math.max(G.bw,G.bh),t=face(f,G,k*1.5),c=document.createElement("canvas"),x=c.getContext("2d");c.width=G.bw*k;c.height=G.bh*k;x.setTransform(k,0,0,-k,c.width/2,c.height/2);trace(x,G.out);x.save();x.clip();x.scale(1,-1);x.drawImage(t,-G.bw/2,-G.bh/2,G.bw,G.bh);x.restore();trace(x,G.inn);x.fillStyle="#fffaf0";x.fill();return c}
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
  function build(f,print,size,round){root.traverse(o=>{o.geometry&&o.geometry.dispose()});root.clear();texs.forEach(t=>t.dispose());texs=[];const N=960,photo=c=>{const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;texs.push(t);return new THREE.MeshBasicMaterial({map:t,toneMapped:false})};
    if(f.special==="tomato"){tomato(f,photo(round[0]),0);bw=112;bh=114;need=true;return}
    /* гроздь: три кольца касаются друг друга внахлёст на 2 мм, чтобы печатались одной деталью */
    if(f.special==="trio"){[[5.5,62],[-56.5,-26.5],[51,-36]].forEach((p,i)=>tomato(f,photo(round[i]),i).position.set(p[0]+2.7,p[1]-13,0));bw=222;bh=212;need=true;return}
    const pm=photo(print);
    const G=geo(f,size),{W,H,inn,out}=G,t=new THREE.CanvasTexture(face(f,G));t.encoding=THREE.sRGBEncoding;t.anisotropy=8;t.repeat.set(1/G.bw,1/G.bh);t.offset.set(.5,.5);texs.push(t);
    add(loft(inn,out,f.shape==="puffy"?puffRows(12):flatRows(9,1.8),1),plastic(f.color,t));
    add(new THREE.PlaneGeometry(W,H),pm).position.z=4;const bk=add(new THREE.BoxGeometry(W,H,2),plastic(f.color));bk.position.z=1;
    bw=G.bw;bh=G.bh;need=true}
  /* томат: глянцевое кольцо-бублик, сверху лежит звёздочка из чашелистиков. R0 радиус оси кольца, q радиус трубки */
  function tomato(f,pm,kind){const R0=46,q=9,g=new THREE.Group();root.add(g);
    const skin=new THREE.MeshPhysicalMaterial({color:lin(f.color).multiplyScalar(.78),roughness:.24,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:.62});add(new THREE.TorusGeometry(R0,q,72,240),skin,g).position.z=q;
    add(new THREE.CircleGeometry(R0-3,96),pm,g).position.z=5;const bk=add(new THREE.CircleGeometry(R0,64),plastic(f.color),g);bk.position.z=1.5;bk.castShadow=false;
    const gm=new THREE.MeshPhysicalMaterial({color:lin(["#2d5a33","#35612f","#28523a"][kind]),roughness:.38,clearcoat:.5,clearcoatRoughness:.25,side:THREE.DoubleSide,envMapIntensity:.62});
    /* точка на поверхности кольца: u мм вдоль кольца от верха, v мм вокруг трубки к зрителю, h высота над поверхностью */
    const on=(u,v,h)=>{const t=u/(R0+q*.7),o=v/q,r=R0+(q+h)*Math.cos(o);return[r*Math.sin(t),r*Math.cos(t),q+(q+h)*Math.sin(o)]},V0=11.5;
    /* лучи: угол от вертикали и длина. Край луча утоплен в кольцо, поэтому он выглядит объёмным и печатается без зазора */
    /* у трёх томатов хвостики чуть разные: другой поворот, длина и изгиб лучей, у третьего лучей шесть */
    const LEAVES=[[[.62,11,.3],[-.5,9.5,-.35],[1.72,14.5,-.22],[-1.6,14,.26],[3.02,11.5,.18]],[[.2,10,.3],[-1.05,13,-.3],[1.38,13.5,.32],[2.55,12,-.25],[-2.35,14,.3]],[[.85,10.5,-.3],[-.25,10,.28],[1.9,13,.25],[-1.3,12.5,-.28],[2.95,10,-.3],[-2.3,11.5,.22]]][kind];
    LEAVES.forEach(([a,L,B])=>{const V=[],I=[],m=26,e=12;for(let j=0;j<=m;j++){const t=j/m,w=2.15*Math.pow(1-Math.pow(t,2.6),.6)*(1-.35*t)+.05,b=a+B*t*t;for(let k=0;k<=e;k++){const c=k/e*2-1,U=Math.sin(b)*L*t+c*w*Math.cos(b),W=V0+Math.cos(b)*L*t-c*w*Math.sin(b);V.push(...on(U,W,-.5+2.1*Math.sqrt(Math.max(0,1-c*c))*(1-.3*t)+1.1*t*t*t))}}
      for(let j=0;j<m;j++)for(let k=0;k<e;k++){const b=j*(e+1)+k;I.push(b,b+1,b+e+1,b+1,b+e+2,b+e+1)}const G=new THREE.BufferGeometry();G.setAttribute("position",new THREE.Float32BufferAttribute(V,3));G.setIndex(I);G.computeVertexNormals();add(G,gm,g)});
    const nub=add(new THREE.SphereGeometry(1,24,16),gm,g);nub.position.set(...on(0,V0,.7));nub.scale.set(2.3,2.3,1.6);
    return g}
  return{init,build,thumb,front(){rx=0;ry=0;need=true},snap(w,h,a,b){rx=a;ry=b;draw();return ren.domElement.toDataURL("image/png")}}
})();
