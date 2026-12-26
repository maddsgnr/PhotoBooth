/* Рамка в 3D: контуры в миллиметрах, один общий способ построения для всех форм */
"use strict";
const FRAME_SHAPES=[["flat","Гладкая"],["puffy","Пухлая"],["wave","Волна"],["scallop","Фестоны"],["stamp","Марка"]];
const FRAME_COLORS=[["Томатный","#d3200f"],["Вишня","#7a0713"],["Розовый","#f29ab8"],["Пудра","#f3d3cf"],["Сливки","#f4ead3"],["Белый","#fbfaf7"],["Масло","#f7d768"],["Оранжевый","#f2751f"],["Зелёный","#2f7a3a"],["Мята","#a8dcc6"],["Небо","#94c4ee"],["Синий","#2446a8"],["Сирень","#bfa9e6"],["Чёрный","#17130f"]];
const FRAME_PATS=[["none","Без узора"],["dots","Горох"],["ging","Клетка"],["stripe","Полоска"]];
const Frame3D=(()=>{
  let ren,scene,cam,root,sun,box,need=true,rx=-.08,ry=.3,dist=400,tex=null;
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
  function patTex(kind,a,b){const c=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d");x.fillStyle=a;x.fillRect(0,0,256,256);x.fillStyle=b;
    if(kind==="dots")for(const[p,q]of[[64,64],[192,192]]){x.beginPath();x.arc(p,q,34,0,7);x.fill()}
    if(kind==="ging"){x.globalAlpha=.5;x.fillRect(0,0,128,256);x.fillRect(0,0,256,128)}
    if(kind==="stripe")x.fillRect(0,0,128,256);
    const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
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
  function build(f,print,size,round){root.traverse(o=>{o.geometry&&o.geometry.dispose()});root.clear();if(tex)tex.dispose();const N=960;
    tex=new THREE.CanvasTexture(f.special?round:print);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=8;const pm=new THREE.MeshBasicMaterial({map:tex,toneMapped:false});
    if(f.special==="tomato"){tomato(f,pm,N);need=true;return}
    const[W,H]=size,band=f.shape==="puffy"?17:14,inn=path(W-4,H-4,2,N);let out;const O=path(W-4+2*band,H-4+2*band,f.shape==="flat"?5:band*.9,N),k=l=>Math.round(O.len/l/4)*4;
    const mod=(fn)=>O.map((q,i)=>{const d=fn(i/N);return[q[0]+q[2]*d,q[1]+q[3]*d]});
    if(f.shape==="wave"){const n=k(19);out=mod(u=>2.9*Math.cos(u*n*2*Math.PI))}
    else if(f.shape==="scallop"){const n=k(14);out=mod(u=>5.4*Math.pow(Math.abs(Math.cos(u*n*Math.PI)),.6)-2)}
    else if(f.shape==="stamp"){const n=k(8.5);out=mod(u=>{const q=((u*n)%1-.5)/.27;return 1-3*Math.sqrt(Math.max(0,1-q*q))})}
    else out=O;
    const mt=plastic(f.color,f.pat!=="none"?patTex(f.pat,f.color,f.pcolor):null);add(loft(inn,out,f.shape==="puffy"?puffRows(12):flatRows(9,1.8),18),mt);
    add(new THREE.PlaneGeometry(W,H),pm).position.z=4;const bk=add(new THREE.BoxGeometry(W,H,2),plastic(f.color));bk.position.z=1;
    bw=W+2*band;bh=H+2*band;need=true}
  function tomato(f,pm,N){const R=37,inn=[],out=[];
    for(let i=0;i<N;i++){const t=Math.PI/2-i/N*2*Math.PI,c=Math.cos(t),s=Math.sin(t);inn.push([c*R,s*R-3]);const rib=1+.014*Math.cos(6*(t-Math.PI/2))-.10*Math.exp(-Math.pow((t-Math.PI/2)/.32,2))-.10*Math.exp(-Math.pow((t+1.5*Math.PI)/.32,2)),e=Math.pow(Math.pow(Math.abs(c),2.3)+Math.pow(Math.abs(s),2.3),-1/2.3);out.push([c*e*68*rib,s*e*59*rib-1])}
    const rows=[{s:0,z:0}];for(let k=0;k<=40;k++){const t=k/40*Math.PI,s=(1-Math.cos(t))/2;rows.push({s:Math.pow(s,.9),z:u=>4+19*Math.pow(Math.sin(t),.62)*(1+.10*Math.cos(6*2*Math.PI*u))})}rows.push({s:1,z:0});
    const g=new THREE.Group();root.add(g);const skin=new THREE.MeshPhysicalMaterial({color:lin(f.color),roughness:.2,clearcoat:1,clearcoatRoughness:.08,side:THREE.DoubleSide,envMapIntensity:.6});add(loft(inn,out,rows,18),skin,g);
    const ph=add(new THREE.CircleGeometry(R+1.5,96),pm,g);ph.position.set(0,-3,5);const bk=add(new THREE.CircleGeometry(R+3,64),plastic(f.color),g);bk.position.set(0,-3,2);bk.castShadow=false;
    const gm=new THREE.MeshPhysicalMaterial({color:lin("#2c7a2f"),roughness:.45,clearcoat:.3,side:THREE.DoubleSide,envMapIntensity:.62});
    /* чашелистики ложатся на плечи томата */
    [-1.62,-1.02,-.36,.34,1.0,1.6].forEach((a,i)=>{const L=[34,30,21,22,31,33][i],V=[],I=[],m=16,q=6;for(let j=0;j<=m;j++){const t=j/m,w=7.2*Math.pow(Math.sin(Math.PI*Math.min(1,t*.94+.06)),.75)*(1-.45*t),ang=a+.18*Math.sin(t*3+i),px=Math.sin(ang)*L*t,py=49-Math.cos(ang)*L*t*.62+(Math.abs(a)>1.4?-9*t*t:0),pz=24+4*Math.sin(t*2.6)-(Math.abs(a)>.9?9*t*t:-1*t)+5*Math.pow(t,4);
        for(let e=0;e<=q;e++){const v=e/q*2-1;V.push(px+v*w*Math.cos(ang),py+v*w*Math.sin(ang)*.8,pz+1.8*(1-v*v)-1.4*(Math.abs(v)<.05?1:0))}}
      for(let j=0;j<m;j++)for(let e=0;e<q;e++){const b=j*(q+1)+e;I.push(b,b+1,b+q+1,b+1,b+q+2,b+q+1)}const lg=new THREE.BufferGeometry();lg.setAttribute("position",new THREE.Float32BufferAttribute(V,3));lg.setIndex(I);lg.computeVertexNormals();add(lg,gm,g)});
    const st=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0,49,22],[1,58,27],[5,68,28],[12,75,25]].map(p=>new THREE.Vector3(...p))),24,3.6,16);add(st,gm,g);const cap=add(new THREE.SphereGeometry(4.3,20,14),gm,g);cap.position.set(12,75,25);cap.scale.set(1,.8,1);
    g.position.y=-8;bw=140;bh=138}
  return{init,build,front(){rx=0;ry=0;need=true},snap(w,h,a,b){rx=a;ry=b;draw();return ren.domElement.toDataURL("image/png")}}
})();
