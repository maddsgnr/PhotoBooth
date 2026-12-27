// Dimensions in mm. One height field for the estimate, the STL and the charm preview.
globalThis.Workshop = (() => {
  const charms={smile:"Смайлик",berry:"Клубника",heart:"Сердце",lobster:"Лобстер",dog:"Такса"};
  const colors={smile:"#ffcb16",berry:"#ed352c",heart:"#d51c37",lobster:"#de3024",dog:"#b9612e"};
  function charmZ(k,u,v){
    const c=(x,y,r)=>Math.hypot(u-x,v-y)<r;
    const oval=(x,y,a,b,t=0)=>{const dx=u-x,dy=v-y;return ((dx*Math.cos(t)+dy*Math.sin(t))/a)**2+((dy*Math.cos(t)-dx*Math.sin(t))/b)**2<1};
    const pill=(x,y,a,b,r)=>{const t=Math.max(0,Math.min(1,((u-x)*(a-x)+(v-y)*(b-y))/((a-x)**2+(b-y)**2)));return c(x+(a-x)*t,y+(b-y)*t,r)};
    let z=0,eye=13.1,ex=0;
    if(k==="smile"){
      const r=Math.hypot(u,v);
      if(r<11){
        z=3+2.7*Math.sqrt(1-(r/11)**2);
        if(oval(-3.4,2.4,1.05,2.35)||oval(3.4,2.4,1.05,2.35)||(v<-.6&&Math.abs(Math.hypot(u,v-1)-7)<.7)||c(6.6,-1.2,1)||c(-6.6,-1.2,1))z-=1;
      }
    }else if(k==="heart"){
      const a=u/9,b=(v+1)/9;
      if((a*a+b*b-1)**3-a*a*b*b*b<=0)z=3+1.6*Math.max(0,1-(u*u+v*v)/145);
      eye=11;ex=4.5;
    }else if(k==="berry"){
      eye=11;
      const r=(u/(9.4+.28*v))**2+((v+1)/10.7)**2;
      if(r<1){
        z=3+2.5*Math.sqrt(1-r);
        for(let j=-2;j<=1;j++)for(let i=-2;i<=2;i++)if(oval(i*4+(j%2?2:0),j*3.4,.58,1.02))z-=.75;
      }
      for(let j=-2;j<=2;j++)if(oval(3.4*Math.sin(j*.72),8-3.4*Math.cos(j*.72),1.45,4.6,j*.72))z=5.9;
    }else if(k==="dog"){
      eye=6.2;ex=2;
      if(c(5,4,1.3)||oval(0,0,13,4.2)||oval(10,4,4.1,5.6,-.3)||oval(14,4.3,4.7,2.55)||pill(-11,0,-15,5,1.35)||pill(-15,5,-16,8,1.2))z=3.4;
      for(const x of [-9,8])if(pill(x,-2,x,-7.2,1.9)||pill(x,-7.2,x+2,-7.2,1.65))z=3.4;
      if(oval(8,4.2,2.7,4.5,-.35)||c(17.6,5.2,1.5))z=4.5;
      if(c(12.3,7,.82))z=2.2;
    }else if(k==="lobster"){
      eye=10;
      const x=Math.abs(u);
      if(oval(0,1,4.5,8)||c(Math.sign(u)*4,-5.9,1.02))z=4.4;
      for(let j=0;j<4;j++)if(oval(0,-4-j*2.2,4.5-j*.42,2.1))z=4.4-j*.28-.6*Math.abs(Math.sin((v+4)*Math.PI/2.2));
      for(const s of [-1,1]){
        if(oval(s*2.5,-12,2.55,4,s*.8))z=3;
        for(let j=0;j<3;j++)if(pill(s*3,2-j*3,s*(8.1-j*.4),-j*3-1,.88))z=2.55;
        if(pill(s*3,3,s*9,6,1.65)||pill(s*2,5,s*5,12,.87))z=3;
        if(oval(s*9.5,9,3.8,5.8,-s*.28)&&!(v>10&&Math.abs(x-10)<(v-10)*.32))z=4.05;
        if(c(s*2.1,5,.85))z=5.3;
      }
    }
    const ring=Math.hypot(u-ex,v-eye);
    if(ring<3.65)z=ring<1.7?0:Math.max(z,2.8);
    return z;
  }
  function mini(shape, charm, only="both",n=384) {
    const step=80/n, h=new Float32Array(n*n);
    const rect=(x,y,w,l,r)=>Math.hypot(Math.max(0,Math.abs(x)-w+r),Math.max(0,Math.abs(y)-l+r))-r;
    for(let i=0;i<h.length;i++){
      const x=(i%n+.5-n/2)*step,y=(Math.floor(i/n)+.5-n/2)*step;
      let z=0;
      if(only!=="charm"){
        const u=x+(only==="both"?13:0),v=y+3;
        const outer=rect(u,v,14,34,4),inner=rect(u,v,10.25,30.25,0.3);
        if(outer<=0) z=inner<0?1.6:shape==="puffy"?2.4+2.25*Math.sqrt(Math.max(0,1-Math.pow((inner+outer)/3.75,2))):3.1;
        const r=Math.hypot(u,v-36);
        if(r<3.8)z=r<1.7?0:Math.max(z,2.7);
      }
      if(only!=="frame"){
        const u=x-(only==="both"?20:0),v=y-(only==="both"?12:0);
        if(Math.abs(u)<20&&Math.abs(v)<18)z=charmZ(charm,u,v);
      }
      h[i]=z;
    }
    return {n,step,h};
  }
  // Clip each grid triangle at the outline, cap the bottom and join the two surfaces.
  function facets({n,step,h},emit){
    const pt=(i,z=h[i])=>[(i%n+.5-n/2)*step,(Math.floor(i/n)+.5-n/2)*step,z];
    const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2,a[2]+b[2]];
    const base=a=>[a[0],a[1],0];
    const pair=(a,b,c)=>{emit(a,b,c);emit(base(c),base(b),base(a))};
    const side=(a,b)=>{emit(a,base(a),b);emit(b,base(a),base(b))};
    function tri(i,j,k){
      const count=+(h[i]>0)+(h[j]>0)+(h[k]>0);
      if(!count)return;
      if(count===3)return pair(pt(i),pt(j),pt(k));
      if((h[i]>0)===(h[j]>0))[i,j,k]=[k,i,j];
      else if((h[i]>0)===(h[k]>0))[i,j,k]=[j,k,i];
      const a=pt(i),b=pt(j),c=pt(k),u=mid(a,b),v=mid(c,a);
      if(count===1){pair(a,u,v);side(u,v)}
      else {pair(u,b,c);pair(u,c,v);side(v,u)}
    }
    for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){const i=y*n+x;tri(i,i+1,i+n);tri(i+1,i+n+1,i+n)}
  }
  function stl(field){
    let total=0;
    const walk=field.emitTriangles||((emit)=>facets(field,emit));
    walk(()=>total++);
    if(!total||total>970000)throw Error("Проверьте размер модели");
    const bytes=new Uint8Array(84+50*total),d=new DataView(bytes.buffer);
    d.setUint32(80,total,true);
    let pos=84;
    walk((a,b,c)=>{
      const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
      const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u,l=Math.hypot(nx,ny,nz);
      for(const q of [[nx/l,ny/l,nz/l],a,b,c])for(const t of q){d.setFloat32(pos,t,true);pos+=4}
      pos+=2;
    });
    return bytes;
  }
  function plate(w,l){
    const p=[[-w/2,-l/2],[w/2,-l/2],[w/2,l/2],[-w/2,l/2]];
    const a=p.map(q=>[...q,0]),b=p.map(q=>[...q,1.4]);
    return {emitTriangles(emit){
      for(let i=0;i<4;i++){const j=(i+1)%4;emit(a[i],a[j],b[i]);emit(b[i],a[j],b[j])}
      emit(a[0],a[2],a[1]);emit(a[0],a[3],a[2]);emit(b[0],b[1],b[2]);emit(b[0],b[2],b[3]);
    }};
  }
  function stand(width,depth){
    const w=Math.min(180,Math.max(46,width*.92)),n=384,step=(w+6)/n,h=new Float32Array(n*n);
    const slot=depth+.85,l=Math.max(34,slot+16);
    for(let i=0;i<h.length;i++){
      const x=Math.abs((i%n+.5-n/2)*step),y=Math.abs((Math.floor(i/n)+.5-n/2)*step);
      if(Math.hypot(Math.max(0,x-w/2+4),Math.max(0,y-l/2+4))<=4)h[i]=y<slot/2?3:12;
    }
    return {n,step,h};
  }
  function guide(s,w,h,x,y){
    if(s.mini)return "";
    const k=s.frame?.special,cmd=["q 0.35 G 0.085 w [0.7 0.6] 0 d"];
    if(!k){
      if(s.frame?.win)return "";
      const inset=s.frame?.shape==="beads"?2.5:2.4;
      cmd.push([x+inset,y+inset,w-2*inset,h-2*inset,"re S"].join(" "));
    }else{
      for(let j=0;j<360;j++){
        const a=j*Math.PI/180;
        const r=k==="star"?24.6+20*(.5+.5*Math.cos(a*5))**1.35:k==="petal"?33.6+11*Math.abs(Math.cos(a*3))**.7:k==="bear"||k==="pig"?43.5:w/2-.4;
        cmd.push([(x+w/2+r*Math.sin(a)).toFixed(3),(y+h/2+r*Math.cos(a)).toFixed(3),j?"l":"m"].join(" "));
      }
      cmd.push("h S");
    }
    return cmd.join("\n")+"\nQ\n";
  }
  function dimensions(s){
    const k=s.frame?.special;
    if(s.mini)return [20,60];
    if(k){const d=k==="trio"?(s.count===4&&!s.grid?40:50):k==="tomato"?70:90;return [d,d]}
    if(!Array.isArray(s.size)||s.size.length!==2||!s.size.every(x=>Number.isFinite(x)&&x>=10&&x<=250))throw Error("Неизвестный формат фото");
    return s.size;
  }
  // Embed original JPEGs without recompression. A4 with outside trim marks.
  function pdf(s,images){
    const [w,h]=dimensions(s),mm=72/25.4,enc=new TextEncoder(),buf=[],offsets=[0];
    let len=0;
    const add=v=>{const b=typeof v==="string"?enc.encode(v):v;buf.push(b);len+=b.length};
    const obj=(n,...parts)=>{offsets[n]=len;add(n+" 0 obj\n");parts.forEach(add);add("\nendobj\n")};
    const cols=Math.floor(190/(w+6)),rows=Math.floor(277/(h+6)),per=cols*rows;
    if(!per||!images.length||images.length>8)throw Error("Проверьте фотографии");
    add("%PDF-1.4\n");
    obj(1,"<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>");
    const pages=Math.ceil(images.length/per),first=3+images.length;
    obj(2,"<< /Type /Pages /Count "+pages+" /Kids ["+Array.from({length:pages},(_,i)=>(first+2*i)+" 0 R").join(" ")+"] >>");
    images.forEach((b,i)=>{
      let k=2;
      if(b[0]!==255||b[1]!==216)throw Error("Требуется JPEG");
      while(k+9<b.length&&b[k]===255&&![192,193,194].includes(b[k+1]))k+=2+b[k+2]*256+b[k+3];
      if(k+9>=b.length||![192,193,194].includes(b[k+1])||b[k+9]!==3)throw Error("Неверный JPEG");
      obj(3+i,"<< /Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Width "+(b[k+7]*256+b[k+8])+" /Height "+(b[k+5]*256+b[k+6])+" /Length "+b.length+" >>\nstream\n",b,"\nendstream");
    });
    for(let p=0;p<pages;p++){
      let cmd=mm+" 0 0 "+mm+" 0 0 cm\n0.1 w 0.4 G\n",refs="";
      images.slice(p*per,(p+1)*per).forEach((_,j)=>{
        const id=p*per+j,x=13+j%cols*(w+6),y=284-h-Math.floor(j/cols)*(h+6);
        refs+="/I"+id+" "+(id+3)+" 0 R ";
        cmd+="q "+w+" 0 0 "+h+" "+x+" "+y+" cm /I"+id+" Do Q\n";
        cmd+=guide(s,w,h,x,y);
        for(const a of [-1,1])for(const b of [-1,1]){
          const u=x+(a>0?w:0),v=y+(b>0?h:0);
          cmd+=[u+a*.4,v,"m",u+a*2.7,v,"l",u,v+b*.4,"m",u,v+b*2.7,"l S\n"].join(" ");
        }
      });
      const i=first+2*p;
      obj(i,"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.276 841.89] /Resources << /XObject << "+refs+">> >> /Contents "+(i+1)+" 0 R >>");
      obj(i+1,"<< /Length "+cmd.length+" >>\nstream\n"+cmd+"endstream");
    }
    const start=len;
    add("xref\n0 "+offsets.length+"\n0000000000 65535 f \n");
    offsets.slice(1).forEach(v=>add(String(v).padStart(10,"0")+" 00000 n \n"));
    add("trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+start+"\n%%EOF\n");
    const out=new Uint8Array(len);let at=0;for(const b of buf){out.set(b,at);at+=b.length}return out;
  }
  return {mini,plate,stand,colors,charms,facets,stl,pdf,dimensions};
})();
