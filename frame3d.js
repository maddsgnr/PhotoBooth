/* Рамка в 3D: контуры в миллиметрах, один общий способ построения для всех форм */
"use strict";
// Seamless peel micro-normal tile. Units are mm, shared across colour changes.
let peelTile;
function lemonPeel(material){
  if(!peelTile){
    const size=512, pixels=new Uint8Array(size*size*4), slopes=new Float32Array(size*size*2);
    let seed=34103;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<1000;i++){
      const x=random()*size,y=random()*size,r=2.2+random()*2.5;
      const depth=.18+random()*.23,aspect=.8+.42*random();
      for(let v=Math.floor(y)-15;v<=y+15;v++)for(let u=Math.floor(x)-15;u<=x+15;u++){
        const dx=(u-x)/r,dy=(v-y)/(r*aspect),d=dx*dx+dy*dy;
        const w=depth*(Math.exp(-d)-.075*Math.exp(-.32*d));
        const k=2*((v&511)*size+(u&511));
        slopes[k]-=dx*w;slopes[k+1]-=dy*w/aspect;
      }
    }
    for(let i=0;i<size*size;i++){
      for(let c=0;c<2;c++)pixels[i*4+c]=Math.round(128+Math.max(-127,Math.min(127,slopes[i*2+c]*300)));
      pixels[i*4+3]=255;
    }
    peelTile=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat);
    peelTile.wrapS=peelTile.wrapT=THREE.RepeatWrapping;
    peelTile.magFilter=THREE.LinearFilter;
    peelTile.minFilter=THREE.LinearMipmapLinearFilter;
    peelTile.generateMipmaps=true;
    peelTile.needsUpdate=true;
  }
  material.onBeforeCompile=shader=>{
    shader.uniforms.peelTile={value:peelTile};
    const varyings='varying vec3 peelPos, peelN;\n';
    shader.vertexShader=varyings+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npeelPos=position; peelN=normal;');
    shader.fragmentShader=varyings+`
      uniform sampler2D peelTile;
      uniform mat3 normalMatrix;
      vec2 rind(vec2 uv){return (texture2D(peelTile,uv).rg*255.0-128.0)/300.0;}
    `+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 pn=normalize(peelN), blend=pn*pn;
      blend*=blend;
      blend/=max(dot(blend,vec3(1.0)),0.001);
      vec3 uvw=peelPos/16.0;
      vec3 slope=vec3(0.0,rind(uvw.yz))*blend.x
                +vec3(rind(uvw.xz+0.31),0.0).xzy*blend.y
                +vec3(rind(uvw.xy+0.65),0.0)*blend.z;
      float skin=1.0-smoothstep(9.0,11.0,peelPos.y);
      normal=normalize(normal+normalMatrix*(slope-pn*dot(slope,pn))*skin);
    `);
  };
}
const kittyMasks=new WeakMap();
function bowMask(p,idx,color){
  // Area-weighted coverage in model space, independent of local triangle density.
  const area=new Float32Array(color.length),out=new Float32Array(color);
  for(let i=0;i<idx.length;i+=3){
    const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
    const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
    const weight=Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u);
    area[a/3]+=weight;area[b/3]+=weight;area[c/3]+=weight;
  }
  const cells=new Map(),cell=i=>Math.floor(p[i])+64*Math.floor(p[i+1])+4096*Math.floor(p[i+2]);
  for(let i=0;i<p.length;i+=3){
    const k=cell(i);
    if(!cells.has(k))cells.set(k,[]);
    cells.get(k).push(i);
  }
  const near=new Set();
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i],b=idx[i+1],c=idx[i+2];
    if(color[a]===color[b]&&color[a]===color[c])continue;
    for(const n of [a,b,c])near.add(cell(n*3));
  }
  const offsets=[];
  for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)offsets.push(x+64*y+4096*z);
  const band=new Set();
  for(const k of near)for(const d of offsets)if(cells.has(k+d))band.add(k+d);
  for(const k of band)for(const i of cells.get(k)){
    let total=0,bow=0;
    for(const d of offsets){
      const list=cells.get(k+d);
      if(!list)continue;
      for(const j of list){
        const r2=(p[i]-p[j])**2+(p[i+1]-p[j+1])**2+(p[i+2]-p[j+2])**2;
        if(r2>1)continue;
        const w=area[j/3]*Math.exp(-r2/0.18);
        total+=w;bow+=w*color[j/3];
      }
    }
    if(total)out[i/3]=bow/total;
  }
  return out;
}

const FRAME_SHAPES=[["flat","Гладкая"],["puffy","Пухлая"],["scallop","Фестоны"],["cloud","Облако"],["beads","Бусины"]];
const FRAME_COLORS=[["Томатный","#cf1420"],["Оранжевый","#e8602c"],["Вишня","#7a0713"],["Розовый","#f29ab8"],["Пудра","#f3d3cf"],["Сливки","#f4ead3"],["Белый","#fbfaf7"],["Масло","#f7d768"],["Зелёный","#2f7a3a"],["Травяной","#7fb23c"],["Мята","#a8dcc6"],["Небо","#94c4ee"],["Синий","#2446a8"],["Сирень","#bfa9e6"],["Шоколад","#6e3a1c"],["Чёрный","#17130f"]];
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
  /* рисунок только на лицевом слое (rows.face), бока и внутренняя кромка одного цвета */
  function loft(inn,out,rows,map){const n=inn.length,m=rows.length,P=new Float32Array(n*m*3),U=new Float32Array(n*m*2),I=[];
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){const A=inn[i],B=out[i],w=Math.hypot(B[0]-A[0],B[1]-A[1]),r=rows[j],s=r.s!=null?r.s:r.i!=null?r.i/w:1-r.o/w,k=(j*n+i);let x=A[0]+(B[0]-A[0])*s,y=A[1]+(B[1]-A[1])*s,z=typeof r.z==="function"?r.z(i/n,x,y):r.z;P.set([x,y,z],k*3);U.set([x/map,y/map],k*2);
      if(j<m-1){const a=k,b=j*n+(i+1)%n,c=a+n,d=b+n;I.push(a,b,c,b,d,c)}}
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(P,3));g.setAttribute("uv",new THREE.BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();const[a,b]=rows.face,q=n*6;g.addGroup(0,a*q,0);g.addGroup(a*q,(b-a)*q,1);g.addGroup(b*q,(m-1-b)*q,0);return g}
  const flatRows=(D,b)=>{const r=[{i:0,z:0},{i:0,z:D-b}];for(let k=1;k<=6;k++){const t=k/6*Math.PI/2;r.push({i:b*(1-Math.cos(t)),z:D-b+b*Math.sin(t)})}for(let k=6;k>=1;k--){const t=k/6*Math.PI/2;r.push({o:b*(1-Math.cos(t)),z:D-b+b*Math.sin(t)})}r.push({o:0,z:D-b},{o:0,z:0});r.face=[7,8];return r};
  const puffRows=D=>{const r=[{s:0,z:0}];for(let k=0;k<=26;k++){const t=k/26*Math.PI;r.push({s:(1-Math.cos(t))/2,z:3+D*Math.pow(Math.sin(t),.75)})}r.push({s:1,z:0});r.face=[r.findIndex(q=>q.s>=.09),r.length-1-r.findIndex(q=>q.s>=.09)];return r};
  const lin=h=>new THREE.Color(h).convertSRGBToLinear();
  const plastic=(h,map)=>new THREE.MeshPhysicalMaterial({color:map?0xffffff:lin(h),map:map||null,roughness:.5,clearcoat:.3,clearcoatRoughness:.35,side:THREE.DoubleSide,envMapIntensity:.62});
  /* контуры рамки: inn край окна, out наружный край */
  function geo(f,size){const N=960,[W,H]=size,deco=f.word||f.orn||f.kstyle,band=(f.shape==="puffy"?17:14)*(f.th||1)+(deco?5:0),inn=path(W-4,H-4,2,N);let out;const O=path(W-4+2*band,H-4+2*band,f.shape==="flat"?5:band*.9,N),k=l=>Math.round(O.len/l/4)*4,mod=fn=>O.map((q,i)=>{const d=fn(i/N);return[q[0]+q[2]*d,q[1]+q[3]*d]});
    if(f.shape==="scallop"){const n=k(14);out=mod(u=>5.4*Math.pow(Math.abs(Math.cos(u*n*Math.PI)),.6)-2)}
    else if(f.shape==="cloud"){const n=k(30);out=mod(u=>7*Math.pow(Math.abs(Math.cos(u*n*Math.PI)),.7)-1.5)}
    else out=O;
    let bx=0,by=0;out.forEach(q=>{bx=Math.max(bx,Math.abs(q[0]));by=Math.max(by,Math.abs(q[1]))});return{W,H,band,inn,out,bw:bx*2,bh:by*2}}
  const trace=(x,p)=>{x.beginPath();p.forEach(q=>x.lineTo(q[0],q[1]));x.closePath()};
  function flower(x,a,b,r,c,m){x.fillStyle=c;for(let i=0;i<5;i++){const t=i*Math.PI*.4;x.beginPath();x.arc(a+r*.56*Math.sin(t),b+r*.56*Math.cos(t),r*.46,0,7);x.fill()}x.fillStyle=m;x.beginPath();x.arc(a,b,r*.32,0,7);x.fill()}
  function star5(x,a,b,r,c,t=0){x.fillStyle=c;x.beginPath();for(let i=0;i<10;i++){const q=i%2?r*.45:r,o=t+i*Math.PI/5;x.lineTo(a+q*Math.sin(o),b+q*Math.cos(o))}x.fill()}
  function heart(x,a,b,r,c){x.fillStyle=c;x.beginPath();for(let i=0;i<60;i++){const t=i/60*2*Math.PI;x.lineTo(a+Math.sin(t)**3*r,b+(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2.5)/14.5*r)}x.fill()}
  /* лицо рамки одной картинкой: узор, окантовка, украшения, надпись. Ось y вверх, единицы мм */
  function face(f,G0,ppm=8){const e=0,G={...G0,bw:G0.bw+e,bh:G0.bh+e};const c=document.createElement("canvas"),x=c.getContext("2d"),{W,H,band,inn,bw,bh}=G;c.width=Math.round(bw*ppm);c.height=Math.round(bh*ppm);x.setTransform(ppm,0,0,-ppm,c.width/2,c.height/2);x.fillStyle=f.color;x.fillRect(-bw/2,-bh/2,bw,bh);
    if(f.tile){const P=PATS[f.pat],w=P.mm*(f.psc||1),h=w*f.tile.height/f.tile.width,ni=Math.ceil(bw/2/w)+1,nj=Math.ceil(bh/2/h)+1;for(let i=-ni;i<ni;i++)for(let j=-nj;j<nj;j++){x.save();x.translate(i*w,j*h);if(!P.p){if(i&1){x.translate(w,0);x.scale(-1,1)}if(j&1){x.translate(0,h);x.scale(1,-1)}}x.translate(0,h);x.scale(1,-1);x.drawImage(f.tile,-.03,-.03,w+.06,h+.06);x.restore()}}
    if(f.kant){trace(x,inn);x.lineJoin="miter";x.strokeStyle=f.kant;x.lineWidth=9;if(f.kstyle&&!G.cor)x.lineWidth=11;x.stroke();trace(x,inn);x.fillStyle=f.kant;x.fill();if(f.kstyle&&!G.cor){/* окантовка из плиточек со швами */const w=W/2-2,h=H/2-2,q=5.5;x.strokeStyle="#fff6e6";x.lineWidth=.55;const ln=(a,b,c,d)=>{x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()};for(const g of[-1,1]){const nx=Math.round(2*w/6.5),ny=Math.round(2*h/6.5);for(let i=0;i<=nx;i++)ln(-w+2*w*i/nx,g*h,-w+2*w*i/nx,g*(h+q));for(let i=0;i<=ny;i++)ln(g*w,-h+2*h*i/ny,g*(w+q),-h+2*h*i/ny);for(const e of[-1,1])ln(g*w,e*h,g*(w+q),e*(h+q))}}}
    if(f.rim){trace(x,G.out);x.lineJoin="round";x.strokeStyle=f.rim;x.lineWidth=9;x.stroke();x.save();x.beginPath();x.rect(-bw/2,-bh/2,bw,bh);G.out.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();x.fillStyle=f.rim;x.fill("evenodd");x.restore()}
    const oc=f.ornc||"#fbfaf7",mx=W/2-2+band/2+(f.kant?1:0),my=H/2-2+band/2+(f.kant?1:0),rad=!!G.cor,cor=rad?G.cor:[[-mx,my],[mx,my],[mx,-my],[-mx,-my]];
    if(f.orn==="flowers")cor.forEach(q=>flower(x,q[0],q[1],5.4,oc,f.kant||"#e8602c"));
    if(f.orn==="stars"){cor.forEach((q,i)=>star5(x,q[0],q[1],i%2?6.6:5,oc,.2-i*.13));if(!rad)[[-mx,my*.32],[mx,-my*.28]].forEach((q,i)=>star5(x,q[0],q[1],3.4,oc,i))}
    if(f.orn==="sparks"){const sp=(a,b,r)=>{x.fillStyle=oc;x.beginPath();for(let i=0;i<8;i++){const o=i*Math.PI/4,q=i%2?r*.2:r;x.lineTo(a+q*Math.sin(o),b+q*Math.cos(o))}x.fill()},e=f.kstyle?1.8:0,X=mx+e,Y=my+e,n=Math.max(1,Math.round(H/45));if(rad)cor.forEach(q=>sp(q[0],q[1],4.4));else for(let i=0;i<=n;i++)for(const g of[-1,1])sp(g*X,-Y+2*Y*i/n,3.3);if(W>60&&!rad)for(const g of[-1,1])sp(0,g*Y,3.3)}
    if(f.orn==="hearts"){cor.forEach(q=>heart(x,q[0],q[1],4.8,oc));if(!rad)[[-mx,0],[mx,0]].forEach(q=>heart(x,q[0],q[1],3.4,oc))}
    if(f.word&&!rad){const L=f.word.split("\n").slice(0,2);x.fillStyle=f.wordc||"#fbfaf7";x.textAlign="center";x.textBaseline="middle";L.forEach((t,i)=>{if(!t.trim())return;let s=band*.5;x.font=`${s}px "${f.wordf||"Dela Gothic One"}",sans-serif`;const w=x.measureText(t).width;s*=Math.min(1,(W+band*.6)/w);x.font=`${s}px "${f.wordf||"Dela Gothic One"}",sans-serif`;x.save();x.translate(0,(i?1:-1)*(H/2-2+band*(f.kant?.58:.5)));x.scale(1,-1);if(f.tile){const v=parseInt((f.wordc||"#fbfaf7").slice(1),16),l=(v>>16)*.3+(v>>8&255)*.59+(v&255)*.11,q=x.measureText(t).width/2+s*.5,e=s*.72;/* на узоре под словами плашка, иначе не прочесть */const wc=x.fillStyle;x.fillStyle=l>150?"#9b1019":"#fffaf0";x.beginPath();x.arc(-q+e*.6,0,e,Math.PI/2,Math.PI*1.5);x.arc(q-e*.6,0,e,-Math.PI/2,Math.PI/2);x.fill();x.fillStyle=wc}x.fillText(t,0,s*.04);x.restore()})}
    return c}
  // Orthographic software rasterizer for devices without WebGL and the admin export.
  let fallback=null;
  function raster(n,step,pixels){
    const h=new Float32Array(n*n),textureCache=new Map();
    const rot=root.rotation.clone();
    root.rotation.set(0,0,0);root.updateMatrixWorld(true);
    root.traverse(o=>{
      if(!o.isMesh||(!pixels&&(o.userData.hardware||o.userData.stand||o.material.isMeshBasicMaterial)))return;
      const g=o.geometry,P=g.attributes.position,U=g.attributes.uv,C=g.attributes.color,I=g.index?.array;
      const coords=new Float32Array(P.count*3),v=new THREE.Vector3();
      for(let j=0;j<P.count;j++){
        v.fromBufferAttribute(P,j).applyMatrix4(o.matrixWorld);
        coords[3*j]=v.x/step+n/2-.5;coords[3*j+1]=v.y/step+n/2-.5;coords[3*j+2]=v.z;
      }
      const normals=pixels&&last?.mini&&!o.material.isMeshBasicMaterial?g.attributes.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(o.matrixWorld)).array:null;
      const multi=Array.isArray(o.material);
      for(const group of multi?g.groups:[{start:0,count:I?I.length:P.count}]){
        const m=multi?o.material[group.materialIndex]:o.material;
        if(!m)continue;
        const photo=m.isMeshBasicMaterial;
        if(!pixels&&photo)continue;
        let tex=null,rgb,base;
        if(pixels){
          base=m.color.clone().convertLinearToSRGB();rgb=[base.r*255,base.g*255,base.b*255];
          if(m.map?.image?.getContext&&U){
            const im=m.map.image;
            if(!textureCache.has(im))textureCache.set(im,im.getContext("2d").getImageData(0,0,im.width,im.height));
            tex=textureCache.get(im);
          }
        }
        for(let q=group.start;q<group.start+group.count;q+=3){
          const a=I?I[q]:q,b=I?I[q+1]:q+1,c=I?I[q+2]:q+2;
          const ax=coords[a*3],ay=coords[a*3+1],bx=coords[b*3],by=coords[b*3+1],cx=coords[c*3],cy=coords[c*3+1];
          const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,det=dx*ey-ex*dy;
          if(Math.abs(det)<1e-8)continue;
          const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(n-1,Math.floor(Math.max(ax,bx,cx)));
          const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(n-1,Math.floor(Math.max(ay,by,cy)));
          const az=coords[a*3+2],dz=coords[b*3+2]-az,fz=coords[c*3+2]-az;
          let light=1;
          if(pixels&&!photo){
            const nx=(dy*fz-ey*dz)/det/step,ny=(ex*dz-dx*fz)/det/step;
            light=.62+.41*(1-.55*nx+.65*ny)/Math.hypot(nx,ny,1);
          }
          if(pixels&&C)rgb=[C.getX(a),C.getY(a),C.getZ(a)].map(t=>255*Math.pow(t,1/2.2));
          for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
            const l=((x-ax)*ey-(y-ay)*ex)/det,r=((y-ay)*dx-(x-ax)*dy)/det;
            if(l<-.00001||r<-.00001||l+r>1.00001)continue;
            const i=y*n+x,z=az+l*dz+r*fz;
            if(z<h[i])continue;
            h[i]=z;
            if(!pixels)continue;
            const dest=((n-1-y)*n+x)*4;
            if(normals){
              const S=1-l-r,A=a*3,B=b*3,D=c*3;
              let X=S*normals[A]+l*normals[B]+r*normals[D],Y=S*normals[A+1]+l*normals[B+1]+r*normals[D+1],Z=S*normals[A+2]+l*normals[B+2]+r*normals[D+2];
              const length=Math.sqrt(X*X+Y*Y+Z*Z)||1;X/=length;Y/=length;Z/=length;
              const diff=.67+.38*(-.45*X+.55*Y+.72*Z);
              const shine=135*Math.pow(Math.max(0,-.32*X+.38*Y+.867*Z),48)+70*Math.pow(Math.max(0,.8*X+.1*Y+.59*Z),35);
              if(o.userData.hardware){
                const silver=156+86*Math.cos(9*Y+4*X)+shine;
                pixels[dest]=silver;pixels[dest+1]=silver;pixels[dest+2]=silver+3;
              }else for(let j=0;j<3;j++){
                const v=S*C.array[A+j]+l*C.array[B+j]+r*C.array[D+j];
                pixels[dest+j]=255*Math.pow(v,1/2.2)*diff+shine;
              }
            }else if(tex){
              const u=(1-l-r)*U.getX(a)+l*U.getX(b)+r*U.getX(c);
              const w=(1-l-r)*U.getY(a)+l*U.getY(b)+r*U.getY(c);
              const X=Math.max(0,Math.min(tex.width-1,Math.floor((u*m.map.repeat.x+m.map.offset.x)*tex.width)));
              const Y=Math.max(0,Math.min(tex.height-1,Math.floor((1-w*m.map.repeat.y-m.map.offset.y)*tex.height)));
              for(let j=0;j<3;j++)pixels[dest+j]=tex.data[4*(Y*tex.width+X)+j]*light;
            }else for(let j=0;j<3;j++)pixels[dest+j]=rgb[j]*light;
            pixels[dest+3]=255;
          }
        }
      }
    });
    root.rotation.copy(rot);
    if(!pixels)for(let i=0;i<h.length;i++)if(h[i])h[i]=Math.max(1,Math.round(h[i]*100)/100);
    return {n,h,step};
  }
  function drawFallback(){
    if(!last)return;
    const n=last.mini?1200:720,step=Math.max(bw,bh)*1.13/n;
    if(fallback.width!==n)fallback.width=fallback.height=n;
    const x=fallback.getContext("2d"),im=x.createImageData(n,n);
    raster(n,step,im.data);x.putImageData(im,0,0);
    fallback.style.transform="scale("+zm+")";
  }
  function initCPU(el){
    box=el;scene=new THREE.Scene();root=new THREE.Group();scene.add(root);
    fallback=document.createElement("canvas");fallback.width=fallback.height=720;
    fallback.style.cssText="width:100%;height:100%;object-fit:contain;filter:drop-shadow(6px 12px 10px #47161033)";
    box.append(fallback);
    if(el.clientWidth||el.id==="v3")(function loop(){requestAnimationFrame(loop);if(need&&box.clientWidth){need=false;drawFallback()}})();
  }
  function init(el){
    box=el;
    try{ren=new THREE.WebGLRenderer({antialias:true,alpha:true})}
    catch{return initCPU(el)}
    ren.outputEncoding=THREE.sRGBEncoding;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.setPixelRatio(Math.min(2,devicePixelRatio||1));el.appendChild(ren.domElement);
    scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(24,1,10,4000);
    const es=new THREE.Scene();es.background=new THREE.Color(.2,.19,.18);const card=(w,h,p,k)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(k,k*.97,k*.92),side:THREE.DoubleSide}));m.position.set(...p);m.lookAt(0,0,0);es.add(m)};card(5,4,[-5,6,5],5);card(1.2,7,[7,1,3],3);card(7,1,[0,-6,4],1.2);
    const pm=new THREE.PMREMGenerator(ren);scene.environment=pm.fromScene(es,.02).texture;
    sun=new THREE.DirectionalLight(0xfff1de,1.15);sun.position.set(-120,190,260);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-150,right:150,top:150,bottom:-150,near:50,far:700});sun.shadow.bias=-.0006;sun.shadow.normalBias=.6;sun.shadow.radius=4;scene.add(sun);
    const wall=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000),new THREE.ShadowMaterial({opacity:.32,color:0x2a0d08}));wall.position.z=-22;wall.receiveShadow=true;scene.add(wall);root=new THREE.Group();scene.add(root);
    /* одним пальцем или мышью крутим, двумя пальцами или колесом меняем масштаб */
    let d=null,pz=0;const c=ren.domElement,F=new Map(),gap=()=>{const a=[...F.values()];return Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])||1},end=e=>{F.delete(e.pointerId);d=null;pz=0};c.style.touchAction="none";
    c.addEventListener("pointerdown",e=>{c.setPointerCapture(e.pointerId);F.set(e.pointerId,[e.clientX,e.clientY]);if(F.size===2){d=null;pz=gap()}else d=[e.clientX,e.clientY,rx,ry]});
    c.addEventListener("pointermove",e=>{if(!F.has(e.pointerId))return;F.set(e.pointerId,[e.clientX,e.clientY]);if(F.size===2&&pz){const g=gap();zoom(g/pz);pz=g;return}if(!d)return;ry=Math.max(-.95,Math.min(.95,d[3]+(e.clientX-d[0])*.006));rx=Math.max(-.6,Math.min(.6,d[2]+(e.clientY-d[1])*.006));need=true});
    c.addEventListener("pointerup",end);c.addEventListener("pointercancel",end);c.addEventListener("wheel",e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015))},{passive:false});
    new ResizeObserver(()=>need=true).observe(el);(function loop(){requestAnimationFrame(loop);if(need&&box.clientWidth){need=false;draw()}})()}
  let cur=null,bw=100,bh=100,cy=0,zm=1;const zoom=k=>{zm=k?Math.max(.45,Math.min(3,zm*k)):1;need=true};
  function draw(){const w=box.clientWidth,h=box.clientHeight;ren.setSize(w,h,false);cam.aspect=w/h;const t=Math.tan(12*Math.PI/180);dist=Math.max(bh*1.22/2/t,bw*1.24/2/t/cam.aspect)/zm;cam.position.set(0,0,dist);cam.updateProjectionMatrix();cam.lookAt(0,0,0);root.rotation.set(rx,ry,0);ren.render(scene,cam)}
  const add=(g,m,p=root)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;p.add(o);return o};
  /* f:{shape,color,pat,pcolor,special}, print: canvas, size:[мм,мм], hole: canvas для круглого выреза */
  function build(f,print,size,round){cur=null;f={slots:[],...f,th:f.th||1,dp:f.dp||1,n:round?round.length:0};last=f;last.sheet=size;root.traverse(o=>{o.geometry&&o.geometry.dispose()});root.clear();root.position.set(0,0,0);root.scale.set(1,1,f.dp);texs.forEach(t=>t.dispose());texs=[];const N=960,photo=c=>{const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;texs.push(t);return new THREE.MeshBasicMaterial({map:t,toneMapped:false})};
    if(scene)scene.children.forEach(o=>{if(o.material?.isShadowMaterial)o.material.opacity=f.mini?.085:.32});
    if(f.mini){
      const shape=(key,palette,x,y)=>{
        const {p,idx,color}=Workshop.model(key),g=new THREE.BufferGeometry();
        g.setAttribute("position",new THREE.BufferAttribute(p,3));
        g.setIndex(new THREE.BufferAttribute(idx,1));g.computeVertexNormals();
        if(["kitty2","lemon2","cray2"].includes(key)){
          // Blend normals over adjacent faces without changing printable dimensions.
          const n=g.attributes.normal.array,acc=new Float32Array(n.length);
          for(let pass=0;pass<3;pass++){
            acc.fill(0);
            for(let t=0;t<idx.length;t+=3)for(let k=0;k<3;k++){
              const a=3*idx[t+k],b=3*idx[t+(k+1)%3];
              if(n[a]*n[b]+n[a+1]*n[b+1]+n[a+2]*n[b+2]<.76)continue;
              for(let j=0;j<3;j++){acc[a+j]+=n[b+j];acc[b+j]+=n[a+j]}
            }
            for(let j=0;j<n.length;j++)n[j]=n[j]*5+acc[j];
            g.normalizeNormals();
          }
        }
        const tones=palette.map(lin),rgb=new Float32Array(p.length);
        for(let i=0;i<color.length;i++)tones[color[i]].toArray(rgb,3*i);
        g.setAttribute("color",new THREE.BufferAttribute(rgb,3));
        const m=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.31,clearcoat:.6,clearcoatRoughness:.16,envMapIntensity:.74});
        if(key==="kitty2"){
          if(!kittyMasks.has(color))kittyMasks.set(color,bowMask(p,idx,color));
          const mask=kittyMasks.get(color);
          for(let i=0;i<mask.length;i++)rgb[3*i]=mask[i];
          // Interpolate coverage first, then resolve the two inks at pixel resolution.
          m.onBeforeCompile=shader=>{
            shader.uniforms.kittyBase={value:tones[0]};
            shader.uniforms.kittyBow={value:tones[1]||tones[0]};
            shader.fragmentShader="uniform vec3 kittyBase, kittyBow;\n"+shader.fragmentShader.replace(
              "#include <color_fragment>",
              "float aaBow=clamp(0.55*fwidth(vColor.r),0.012,0.20); diffuseColor.rgb *= mix(kittyBase,kittyBow,smoothstep(0.69-aaBow,0.69+aaBow,vColor.r));"
            );
          };
        }
        const mesh=add(g,m);mesh.position.set(x,y,0);
        if(["kitty2","lemon2","cray2"].includes(key)){
          m.roughness=.36;m.clearcoat=.32;m.clearcoatRoughness=.24;m.envMapIntensity=.58;
          mesh.receiveShadow=false;
        }
        if(key==="lemon2")lemonPeel(m);
        if(Workshop.isFlat(key)){
          m.roughness=.53;m.clearcoat=.08;
          if(f.reverseCharm){mesh.rotation.y=Math.PI;mesh.position.z=3}
        }
      };
      const cx=["d-beret","d-beret2"].includes(f.charm)?19:16,cy=6;
      const [px,py]=Workshop.pin(f.charm);
      shape(f.shape,[f.color],-15,-16);
      shape(f.charm,Workshop.selected(f.charm,f.inks),cx,cy);
      const strip=add(new THREE.PlaneGeometry(20,60),photo(print));
      strip.position.set(-15,-16,1.73);strip.castShadow=false;
      // Purchased hardware, excluded from material estimates and STL.
      const chrome=new THREE.MeshStandardMaterial({color:0xe9e9eb,metalness:.94,roughness:.19,envMapIntensity:1.35});
      function ring(x,y,r,t,sy=1,angle=0,tilt=0,z=2){
        const o=add(new THREE.TorusGeometry(r,t,16,80),chrome);
        o.position.set(x,y,z);o.scale.y=sy;o.rotation.set(0,tilt,angle,'ZYX');o.userData.hardware=true;
      }
      ring(-7,41,9.5,.9);ring(-7,41,9.5,.85,1,0,0,3.54);
      function chain(x,y,X,Y,count){
        const angle=Math.atan2(X-x,y-Y),pitch=Math.hypot(X-x,Y-y)/count;
        for(let i=0;i<count;i++){
          const a=(i+.5)/count;
          ring(x+a*(X-x),y+a*(Y-y),2.6,.51,(pitch/2+.92)/2.6,angle,i%2?-.22:1.26);
        }
      }
      chain(-13,33.6,-15,20.4,3);
      const endX=cx+(f.reverseCharm&&Workshop.isFlat(f.charm)?-px:px);
      // Stand the jump ring upright through the hole. Its lower arc crosses
      // the plastic only inside the bore. The chain stops at the upper arc.
      const radius=f.charm==="lemon2"?4.15:3.72;
      const top=cy+py+2*radius;
      ring(endX,cy+py+radius,radius,.49,1,0,1.31,1.65);
      const count=Math.hypot(endX-.5,top-35.17)>22?6:4;
      chain(.5,35.17,endX,top,count);
      bw=78;bh=102;need=true;return;
    }
    if(f.special==="tomato"){tomato(f,photo(round[0]),0);bw=76+36*f.th;bh=bw+2;need=true;return}
    /* гроздь: три кольца касаются друг друга внахлёст на 2 мм, чтобы печатались одной деталью */
    /* томатов столько, сколько кадров. Столбик не выше 25 см, чтобы рамка ложилась на стол принтера целиком */
    if(f.special==="trio"){const n=round.length,sq=f.sq,k=n===4&&!sq?.54:.72,st=72+36*f.th,C=sq?2:1,R=sq?2:n;for(let i=0;i<n;i++){const g=tomato(f,photo(round[i]),i);g.scale.set(k,k,k);g.position.set((i%C-(C-1)/2)*st*k,((R-1)/2-Math.floor(i/C))*st*k-1,0)}bw=(st*C+4)*k+3;bh=(st*R+4)*k+10;need=true;return}
    if(SPECIAL[f.special]){SPECIAL[f.special](f,round.map(photo));need=true;return}
    const pm=photo(print),[W,H]=size;let hb;
    if(f.shape==="beads"){/* бусины стоят по прямоугольнику с одинаковым шагом, в каждом углу своя. Соседние заходят друг в друга на 9% шага, чтобы рамка печаталась одной деталью. Шаг ищем такой, чтобы целое число бусин легло и по ширине, и по высоте */
      const g=gloss(f.color),t=12.4*f.th;let best=null;for(let s=t*.82;s<=t*1.18;s+=.01){const A=W+s-3.4,B=H+s-3.4,nx=Math.round(A/s),ny=Math.round(B/s),e=Math.abs(nx*s-A)+Math.abs(ny*s-B)+Math.abs(s-t)*.12;if(!best||e<best.e)best={e,s,nx,ny}}
      const{s,nx,ny}=best,r=s*.545,a=nx*s/2,b=ny*s/2,S0=new THREE.SphereGeometry(r,40,28),put=(x,y)=>add(S0,g).position.set(x,y,r);for(let i=0;i<=nx;i++)for(const q of[-1,1])put(-a+i*s,q*b);for(let i=1;i<ny;i++)for(const q of[-1,1])put(q*a,-b+i*s);
      bw=2*a+2*r+1;bh=2*b+2*r+1;const bk=add(new THREE.BoxGeometry(2*a+r*.5,2*b+r*.5,2.6),plastic(f.color));bk.position.z=1.3;add(new THREE.PlaneGeometry(W,H),pm).position.z=2.8;hb=bh}
    else{const G=geo(f,size),{inn,out}=G,t=new THREE.CanvasTexture(face(f,G));t.encoding=THREE.sRGBEncoding;t.anisotropy=8;t.repeat.set(1/G.bw,1/G.bh);t.offset.set(.5,.5);texs.push(t);const mt=plastic(f.color,t);
      if(f.win){/* окошки: овал или сердце на каждый кадр, вокруг выпуклое кружево */const holes=windows(f,size);add(ext(out,holes.map(h=>h.p),6.5,1.2),[mt,plastic(f.color)]);holes.forEach(h=>lace(h,f.lace||f.color,8.4,f.color))}
      else add(loft(inn,out,f.shape==="puffy"?puffRows(12):flatRows(9,1.8),1),[plastic(f.color),mt]);
      add(new THREE.PlaneGeometry(W,H),pm).position.z=f.win?.1:4;const bk=add(new THREE.BoxGeometry(W,H,2),plastic(f.color));bk.position.z=f.win?-1.2:1;bw=G.bw;bh=G.bh;hb=G.bh;
      if(f.studs){const B=band(G),P=path(W-4+B,H-4+B,6,1200),n=Math.max(8,Math.round(P.len/30/2)*2),g=new THREE.CylinderGeometry(2.5,2.7,2.4,28);g.rotateX(Math.PI/2);const m=gloss(f.studs);for(let i=0;i<n;i++){const q=P[Math.round((i+.5)/n*P.length)%P.length];add(g,m).position.set(q[0],q[1],10)}}}
    if(f.stand){/* подставка: брусок с пазом, рамка стоит в нём */const w=Math.min(bw*.92,bw-4),b=add(ext(path(w,34,8,200),[],11,2),gloss(f.stand,.5));b.userData.stand=true;b.rotation.x=-Math.PI/2;b.scale.y=1/f.dp;b.position.set(0,-hb/2-6,4);root.children.forEach(o=>o.position.y+=6);bh+=14}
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
    petal(w){const r=t=>34+11*Math.pow(Math.abs(Math.cos(3*t)),.7);return{inn:polar(r),out:polar(t=>r(t)+17*w),cor:polar(()=>45+8.5*w,6)}}};
  function own(f,[ph]){const G={W:90,H:90,band:18*f.th,...OWN[f.special](f.th)};let x=0,y=0;G.out.forEach(q=>{x=Math.max(x,Math.abs(q[0]));y=Math.max(y,Math.abs(q[1]))});G.bw=2*x+2;G.bh=2*y+2;const t=new THREE.CanvasTexture(face(f,G));t.encoding=THREE.sRGBEncoding;t.anisotropy=8;t.repeat.set(1/G.bw,1/G.bh);t.offset.set(.5,.5);texs.push(t);
    add(ext(G.out,[G.inn],8,1.4),[plastic(f.color,t),plastic(f.color)]);add(new THREE.PlaneGeometry(91,91),ph).position.z=1;
    /* снимок обрезан по форме рамки, наружу не выходит */const last=root.children[root.children.length-1];last.geometry.dispose();const g=new THREE.ShapeGeometry(shp(G.inn.map(q=>[q[0]*1.03,q[1]*1.03])));ph.map.repeat.set(1/93,1/93);ph.map.offset.set(.5,.5);last.geometry=g;
    const bk=add(new THREE.ShapeGeometry(shp(G.inn.map(q=>[q[0]*1.05,q[1]*1.05]))),plastic(f.color));bk.position.z=.3;bw=G.bw;bh=G.bh}
  const SPECIAL={star:own,petal:own,bear:beast,pig:beast};
  /* мишка и поросёнок: модели Мадины, окно раздвинуто до 88 мм. В файле int16 координаты и нормали, uint16 треугольники */
  const MESH={};function mesh(k){return MESH[k]||(MESH[k]=fetch(`img/${k}.bin`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>{const[n,m]=new Uint32Array(b,0,2);return MESH[k].d={p:new Int16Array(b,8,n*3),n:new Int16Array(b,8+n*6,n*3),i:new Uint16Array(b,8+n*12,m*3)}}).catch(()=>{delete MESH[k]}))}
  /* толще: всё, что снаружи плоской части, вместе с ушами отъезжает от центра */
  const grow=(x,y,w)=>{const r=Math.hypot(x,y),t=Math.max(0,Math.min(1,(r-51)/11)),d=(w-1)*19*t*t*(3-2*t);return 1+d/r};
  const round9=(ph,c,y=0)=>{add(new THREE.CircleGeometry(45.5,96),ph).position.set(0,y,3);add(new THREE.CircleGeometry(50,64),plastic(c)).position.set(0,y,.6)};
  function beast(f,[ph]){const D=MESH[f.special]&&MESH[f.special].d;bw=143+38*(f.th-1);bh=bw;if(!D){const me=f;cur=f;mesh(f.special).then(()=>{if(cur===me){SPECIAL[f.special](f,[ph]);need=true}});return}round9(ph,f.color,-2.5);
    const g=new THREE.BufferGeometry(),P=new Float32Array(D.p.length),N=new Float32Array(D.n.length);for(let i=0;i<P.length;i+=3){const k=grow(D.p[i]/200,D.p[i+1]/200,f.th);P[i]=D.p[i]/200*k;P[i+1]=D.p[i+1]/200*k-2.5;P[i+2]=D.p[i+2]/200;N[i]=D.n[i]/32000;N[i+1]=D.n[i+1]/32000;N[i+2]=D.n[i+2]/32000}
    g.setAttribute("position",new THREE.BufferAttribute(P,3));g.setAttribute("normal",new THREE.BufferAttribute(N,3));g.setIndex(new THREE.BufferAttribute(D.i,1));add(g,(m=>(m.shadowSide=THREE.DoubleSide,m))(gloss(f.color,.34)));/* кольцо вокруг фото строим сами: край окна идеально круглый */const L=[[44,0],[44,14.3]];for(let i=1;i<=6;i++){const t=i/6*Math.PI/2;L.push([45.45-1.45*Math.cos(t),14.3+1.45*Math.sin(t)])}L.push([59*grow(59,0,f.th),15.75]);const q=add(new THREE.LatheGeometry(L.reverse().map(v=>new THREE.Vector2(...v)),160),(m=>(m.side=THREE.DoubleSide,m))(gloss(f.color,.34)));q.rotation.x=Math.PI/2;q.position.set(0,-2.5,0)}
  /* томат: глянцевое кольцо-бублик, сверху лежит звёздочка из чашелистиков. R0 радиус оси кольца, q радиус трубки */
  function tomato(f,pm,kind){const w=f.th,q=9*w,R0=37+q,g=new THREE.Group();root.add(g);
    const skin=new THREE.MeshPhysicalMaterial({color:lin(f.color).multiplyScalar(.78),roughness:.24,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:.62});add(new THREE.TorusGeometry(R0,q,72,240),skin,g).position.z=q;
    add(new THREE.CircleGeometry(R0-3,96),pm,g).position.z=5;const bk=add(new THREE.CircleGeometry(R0,64),plastic(f.color),g);bk.position.z=1.5;bk.castShadow=false;
    const gm=new THREE.MeshPhysicalMaterial({color:lin(["#2d5a33","#35612f","#28523a"][kind%3]),roughness:.38,clearcoat:.5,clearcoatRoughness:.25,side:THREE.DoubleSide,envMapIntensity:.62});
    /* точка на поверхности кольца: u мм вдоль кольца от верха, v мм вокруг трубки к зрителю, h высота над поверхностью */
    const on=(u,v,h)=>{u*=w;v*=w;h*=w;const t=u/(R0+q*.7),o=v/q,r=R0+(q+h)*Math.cos(o);return[r*Math.sin(t),r*Math.cos(t),q+(q+h)*Math.sin(o)]},V0=11.5;
    /* лучи: угол от вертикали и длина. Край луча утоплен в кольцо, поэтому он выглядит объёмным и печатается без зазора */
    /* у трёх томатов хвостики чуть разные: другой поворот, длина и изгиб лучей, у третьего лучей шесть */
    const LEAVES=[[[.62,11,.3],[-.5,9.5,-.35],[1.72,14.5,-.22],[-1.6,14,.26],[3.02,11.5,.18]],[[.2,10,.3],[-1.05,13,-.3],[1.38,13.5,.32],[2.55,12,-.25],[-2.35,14,.3]],[[.85,10.5,-.3],[-.25,10,.28],[1.9,13,.25],[-1.3,12.5,-.28],[2.95,10,-.3],[-2.3,11.5,.22]]][kind%3].map(l=>kind===3?[-l[0],l[1],-l[2]]:l);
    LEAVES.forEach(([a,L,B])=>{const V=[],I=[],m=26,e=12;for(let j=0;j<=m;j++){const t=j/m,w=2.15*Math.pow(1-Math.pow(t,2.6),.6)*(1-.35*t)+.05,b=a+B*t*t;for(let k=0;k<=e;k++){const c=k/e*2-1,U=Math.sin(b)*L*t+c*w*Math.cos(b),W=V0+Math.cos(b)*L*t-c*w*Math.sin(b);V.push(...on(U,W,-.5+2.1*Math.sqrt(Math.max(0,1-c*c))*(1-.3*t)+1.1*t*t*t))}}
      for(let j=0;j<m;j++)for(let k=0;k<e;k++){const b=j*(e+1)+k;I.push(b,b+1,b+e+1,b+1,b+e+2,b+e+1)}const G=new THREE.BufferGeometry();G.setAttribute("position",new THREE.Float32BufferAttribute(V,3));G.setIndex(I);G.computeVertexNormals();add(G,gm,g)});
    const nub=add(new THREE.SphereGeometry(1,24,16),gm,g);nub.position.set(...on(0,V0,.7));nub.scale.set(2.3*w,2.3*w,1.6*w);
    return g}
  let RT=null,DM=null,last=null;
  function surface(){
    const f=last;
    if(f?.mini)return raster(512,110/512);
if((!ren&&!fallback)||!f||(/bear|pig/.test(f.special)&&!(MESH[f.special]&&MESH[f.special].d)))return null;
    const N=448,sz=Math.max(bw,bh)+36,Z=80;if(fallback)return raster(N,sz/N);RT=RT||new THREE.WebGLRenderTarget(N,N);DM=DM||new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
    const sc=new THREE.Scene(),c=new THREE.OrthographicCamera(-sz/2,sz/2,sz/2,-sz/2,0,Z),hid=[],r=root.rotation.clone(),par=root.parent,col=new THREE.Color(),al=ren.getClearAlpha();ren.getClearColor(col);c.position.z=Z;root.rotation.set(0,0,0);
    root.traverse(o=>{if(o.isMesh&&(o.userData.stand||o.material?.isMeshBasicMaterial)){o.visible=false;hid.push(o)}});sc.add(root);sc.overrideMaterial=DM;const px=new Uint8Array(N*N*4);
    try{ren.setRenderTarget(RT);ren.setClearColor(0xffffff,1);ren.clear();ren.render(sc,c);ren.readRenderTargetPixels(RT,0,0,N,N,px)}finally{ren.setRenderTarget(null);ren.setClearColor(col,al);hid.forEach(o=>o.visible=true);par.add(root);root.rotation.copy(r);need=true}
    const H=new Float32Array(N*N),a=sz/N,k=255/256;for(let i=0;i<N*N;i++){const j=i*4,d=(px[j]/16777216+px[j+1]/65536+px[j+2]/256+px[j+3])/255*k;H[i]=d>.9995?0:Math.max(1,Math.round((1-d)*Z*100)/100)/* тоньше миллиметра задник не печатаем */}
    if(!H.some(v=>v>0))return null;
    return {n:N,h:H,step:a};
  }
  function measure(){
    const field=surface();if(!field)return null;
    const c=PreviewRates.estimate(field,last);
    if(c&&last.stand&&!last.special){
      const foot=PreviewRates.estimate(Workshop.stand(c.w,c.z),{color:last.stand});
      c.g+=foot.g;c.h+=foot.h-PreviewRates.read().prep/60;
    }
    if(c&&last.win&&!last.special){
      const [x,y]=last.sheet;
      const t=PreviewRates.read(),g=x*y*1.4*t.density/1000;
      c.g+=g;c.h+=g/t.flow+t.prep/60;
    }
    if(c){c.g=+c.g.toFixed(2);c.h=+c.h.toFixed(2)}
    return c;
  }
  // Close the display loft at the photo bed and at the build plate for printing.
  function printProfile(f,size){
    if(f.win||f.studs||f.mini||f.shape==="beads"||f.special)return null;
    if(!size.every(v=>Number.isFinite(v)&&v>=20&&v<=160)||!(f.th>=.69&&f.th<=1.61&&f.dp>=.34&&f.dp<=1.61))return null;
    const {inn,out}=geo(f,size),N=inn.length,puffy=f.shape==="puffy";
    const bed=Math.max(1,2*f.dp),rows=puffy?puffRows(12):flatRows(9,1.8);
    const rings=rows.map((r,j)=>inn.map(([x,y],i)=>{
      const dx=out[i][0]-x,dy=out[i][1]-y,d=Math.hypot(dx,dy);
      const t=r.s??(r.i!=null?r.i/d:1-r.o/d);
      const z=j===0?bed:j===rows.length-1?0:Math.max(bed+.35,r.z*f.dp);
      return [x+t*dx,y+t*dy,z];
    }));
    const floor=inn.map(([x,y])=>[x,y,0]);
    return {emitTriangles(emit){
      for(let i=0;i<N;i++){
        const j=(i+1)%N;
        emit([0,0,bed],rings[0][j],rings[0][i]);
        emit([0,0,0],floor[i],floor[j]);
        const bottom=rings.at(-1);
        emit(floor[i],bottom[i],floor[j]);emit(floor[j],bottom[i],bottom[j]);
        for(let l=1;l<rings.length;l++){
          const a=rings[l-1],b=rings[l];
          emit(a[i],a[j],b[i]);emit(a[j],b[j],b[i]);
        }
      }
    }};
  }
  return{init,initCPU,build,zoom,mesh,measure,surface,printProfile,canRotate:()=>!!ren,front(){rx=0;ry=0;need=true},snap(w,h,a,b){if(fallback){drawFallback();return fallback.toDataURL("image/png")}rx=a;ry=b;const ratio=ren.getPixelRatio();try{ren.setPixelRatio(1);draw();return ren.domElement.toDataURL("image/png")}finally{ren.setPixelRatio(ratio);need=true}}}
})();


