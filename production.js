// Dimensions in mm. Miniatures use indexed meshes.
globalThis.Workshop = (() => {
  // Label, eye coordinates (mm), print colours in material order.
  const collection={
    "d-bloom2":["Цветок",0,8.36,"F498C5"],
    "d-citron2":["Лимон",0,12.68,"FFE06A"],
    "d-beret":["Такса в берете",-6.65,3.53,"A36345 301715 582A1D"],
    "d-love2":["Сердце",0,9.52,"D51A3C"],
    cray2:["Лобстер",0,14.01,"CF1120"],
    kitty2:["Hello Kitty",0,9.06,"FFFDF8 FFFDF8"],
    lemon2:["Лимон",0,12.68,"FFE064"],
    "d-coral":["Лобстер",0,15,"FF9FB5 D20A28"],
    "d-strawberry":["Клубника",0,10.5,"C1182A 114C39"],
    "d-pinkberry":["Розовая клубника",0,10.5,"F796B5 114C39"],
    "d-bloom":["Цветок",0,10.6,"F498C5"],
    "d-citron":["Лимон",-1,12.42,"FFE06A"],
    "d-beret2":["Такса в берете",0,4.35,"A36345 301715 582A1D"],
    "d-sailor":["Такса в тельняшке",-.75,5.52,"AC704A 43241A 76B9DE FFF0D7"],
    "d-sun":["Смайлик",0,11.8,"FFD021 291D18"],
    "d-love":["Сердце",5.4,5.85,"D51A3C"],
    cray:["Лобстер",0,13.36,"CF1120"],
    kitty:["Hello Kitty",0,9.06,"FFFDF8"],
    tomato:["Помидор",0,10.45,"ED2922 206D39"],
    lemon:["Лимон",-1,12.42,"FFE064"]
  };
  const charms=Object.fromEntries(Object.entries(collection).map(([k,v])=>[k,v[0]]));
  // Archived variants are readable in prior orders only.
  for(const key of ['d-pinkberry', 'd-sailor', 'd-bloom', 'd-citron', 'd-beret2', 'd-love', 'cray', 'kitty', 'lemon'])Object.defineProperty(charms,key,{enumerable:false});
  const isFlat=k=>Object.hasOwn(collection,k)&&k.startsWith('d-');
  const pin=k=>collection[k].slice(1,3);
  const palette=k=>collection[k][3].split(" ").map(h=>"#"+h);
  const legacy={smile:"Смайлик",berry:"Клубника",heart:"Сердце",lobster:"Лобстер",beret:"Такса в берете",sailor:"Такса в тельняшке",dog:"Такса"};
  for(const [key,value] of Object.entries(legacy))Object.defineProperty(charms,key,{value});
  const zones=k=>({
    'd-beret':['Шёрстка','Берет и косынка','Ухо'],
    'd-beret2':['Шёрстка','Берет и косынка','Ухо'],
    'd-strawberry':['Ягода','Листья'],'d-coral':['Основа','Контур'],
    'd-sun':['Основа','Улыбка и глаза'],kitty2:['Кошечка','Бант'],tomato:['Помидор','Листья']
  })[k]||['Подвеска'];
  const selected=(k,custom)=>palette(k).map((hex,i)=>/^#[0-9a-f]{6}$/i.test(custom?.[i])?custom[i].toUpperCase():hex);
  // Only for the three known entries of our own ZIP templates.
  async function tint(data,k,custom){
    const map=new Map(palette(k).map((v,i)=>[v.slice(1),selected(k,custom)[i].slice(1)]));
    if([...map].every(([a,b])=>a===b))return data;
    const d=new DataView(data.buffer),decoder=new TextDecoder(),encoder=new TextEncoder();
    const local=[],central=[];
    let pos=0,offset=0;
    for(let i=0;i<3;i++){
      if(d.getUint32(pos,true)!==0x04034b50)throw Error();
      const n=d.getUint16(pos+26,true),path=data.slice(pos+30,pos+30+n);
      const start=pos+30+n+d.getUint16(pos+28,true),end=start+d.getUint32(pos+18,true);
      let bytes=data.slice(start,end);
      if(d.getUint16(pos+8,true)===8){
        bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
      }
      if(decoder.decode(path)==="3D/3dmodel.model"){
        bytes=encoder.encode(decoder.decode(bytes).replace(/([#-])([A-F0-9]{6})(?=")/g,(match,sep,hex)=>sep+(map.get(hex)||hex)));
      }
      let crc=-1;
      for(const b of bytes){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
      const h=new Uint8Array(30),v=new DataView(h.buffer);
      v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(12,33,true);
      v.setUint32(14,~crc,true);v.setUint32(18,bytes.length,true);v.setUint32(22,bytes.length,true);v.setUint16(26,n,true);
      const dir=new Uint8Array(46),w=new DataView(dir.buffer);
      w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);dir.set(h.slice(4),6);w.setUint32(42,offset,true);
      local.push(h,path,bytes);central.push(dir,path);
      offset+=30+n+bytes.length;pos=end;
    }
    const last=new Uint8Array(22),v=new DataView(last.buffer);
    v.setUint32(0,0x06054b50,true);v.setUint16(8,3,true);v.setUint16(10,3,true);
    v.setUint32(12,central.reduce((a,b)=>a+b.length,0),true);v.setUint32(16,offset,true);
    return new Uint8Array(await new Blob([...local,...central,last]).arrayBuffer());
  }
  async function printFile(key,ext,custom){
    if(!isFlat(key)||!["3mf","stl"].includes(ext))throw Error();
    const res=await fetch("mini/"+key+"."+ext+"?v=31");
    if(!res.ok)throw Error();
    const data=new Uint8Array(await res.arrayBuffer());
    if(ext==="3mf"?(data[0]!==80||data[1]!==75):data.length!==84+50*new DataView(data.buffer).getUint32(80,true))throw Error();
    return ext==="3mf"&&custom?tint(data,key,custom):data;
  }
  // Indexed parts in mm, shared by the viewer and the production export.
  const parts=new Map(),pending=new Map();
  function part(key){
    if(!['flat','puffy',...Object.keys(legacy),...Object.keys(collection)].includes(key))throw Error("Неизвестная модель");
    if(!pending.has(key))pending.set(key,fetch('mini/'+key+'.bin?v=29').then(async response=>{
      if(!response.ok)throw Error('Модель не загрузилась');
      const buf=await response.arrayBuffer(),[v,t]=new Uint32Array(buf,0,2);
      if(!v||!t||v>65535||8+7*v+6*t!==buf.byteLength)throw Error("Ошибка модели");
      const p=Float32Array.from(new Int16Array(buf,8,3*v),x=>x/750);
      const idx=new Uint16Array(buf,8+6*v,3*t),color=new Uint8Array(buf,8+6*v+6*t);
      const point=i=>p.subarray(3*i,3*i+3);
      const model={p,idx,color,emitTriangles(emit){
        for(let i=0;i<idx.length;i+=3)emit(point(idx[i]),point(idx[i+1]),point(idx[i+2]));
      }};
      parts.set(key,model);return model;
    }).catch(err=>{pending.delete(key);throw err}));
    return pending.get(key);
  }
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
  return {part,model:key=>parts.get(key),palette,plate,stand,pin,zones,selected,isFlat,printFile,charms,facets,stl,pdf,dimensions};
})();

