// Initial values are examples for the owner's local preview, never a public offer.
globalThis.PreviewRates=(()=>{
 const fields=[
 ["kg","Пластик, ₽/кг",1500],["hour","Работа принтера, ₽/ч",80],["markup","Наценка на печать, %",40],
 ["booth","Фотополоска, ₽",30],["polaroid","Полароид, ₽",35],["photo","Фото 10×15, ₽",35],["mini","Мини-фото, ₽",10],
 ["pack","Упаковка, ₽",25],["work","Сборка, ₽",50],["magnet","Магнит, ₽",15],["chain","Кольца и цепочка, ₽",30],
 ["density","Плотность, г/см³",1.24],["flow","Скорость, г/ч",24],["fill","Заполнение, %",15],["wall","Стенка, мм",.84],
 ["skin","Верх и низ суммарно, мм",2],["layer","Слой, мм",.2],["prep","Подготовка, мин",6],
 ["purge","Смена цвета, г",.4],["swap","Смена цвета, мин",1.3]];
 const defaults=Object.fromEntries(fields.map(([k,,v])=>[k,v]));
 const key="pb-preview-27";
 function read(){
   try{return {...defaults,...JSON.parse(localStorage.getItem(key)||"{}")}}catch{return {...defaults}}
 }
 function amount(c,s,t=read()){
   const plastic=t.kg*c.g/1000,time=t.hour*c.h,print=(plastic+time)*(1+t.markup/100);
   const photo=t[s.mini?"mini":s.format]||0,extra=t.pack+t.work+(s.mini?t.chain:s.frame.stand||s.frame.special?0:t.magnet);
   return {plastic,time,photo,extra,total:Math.ceil(print+photo+extra)};
 }
 function estimate(field,f,t=read()){
   const {h,n,step}=field;
   let vol=0,minX=n,minY=n,maxX=0,maxY=0,z=0;
   const wall=Math.min(32,Math.ceil(t.wall/step));
   for(let i=0;i<h.length;i++){
     if(!h[i])continue;
     const x=i%n,y=Math.floor(i/n),height=Math.ceil(h[i]/t.layer)*t.layer;
     minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);z=Math.max(z,height);
     let core=Math.max(0,height-t.skin);
     for(let j=1;j<=wall&&core>0;j++){
       const low=Math.min(h[i-j]||0,h[i+j]||0,h[i-j*n]||0,h[i+j*n]||0);
       core=Math.min(core,Math.max(0,low-t.skin/2));
     }
     vol+=height-core*(1-t.fill/100);
   }
   if(!z)return null;
   const tomato=/^(tomato|trio)$/.test(f.special),colors=new Set([f.color]);
   if(!f.special||/^(star|petal)$/.test(f.special)){
     if(f.pat&&f.pat!=="none")colors.add(f.pcolor);
     if(f.orn)colors.add(f.ornc);
     if(f.word?.trim())colors.add(f.wordc);
     for(const k of ["kant","rim","studs","stand","lace"])if(f[k])colors.add(f[k]);
   }
   const scale=f.special==="trio"?(f.n===4&&!f.sq?.54:.72):1;
   const swaps=tomato?Math.ceil((9*f.th+2)*scale*f.dp/t.layer):f.mini?(Workshop.isFlat(f.charm)?4*(new Set(Workshop.selected(f.charm,f.inks)).size-1):new Set(Workshop.selected(f.charm,f.inks)).size>1?Math.ceil((f.charm==="tomato"?7.88:5.7)/t.layer):0):(colors.size-1)*Math.ceil(.6/t.layer);
   const plastic=vol*step*step*t.density/1000;
   const time=plastic/t.flow+(t.prep*(f.mini||f.stand?2:1)+swaps*t.swap)/60;
   const round=x=>Math.round(x*100)/100;
   return {g:round(plastic+swaps*t.purge),h:round(time),swaps,w:round((maxX-minX+1)*step),l:round((maxY-minY+1)*step),z:round(z)};
 }
 return {fields,read,amount,estimate,key};
})();

