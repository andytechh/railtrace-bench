function indexParts(raw){parts.clear();nets.clear();all.length=0;
for(const [ref,[side,angle,data,pn,desc]] of Object.entries(raw)){
 const part={ref,side,angle,pn,desc,pins:[],l:Infinity,r:-Infinity,b:Infinity,t:-Infinity};
 for(const [id,net,x,y,r] of data){
  const p={part,id,net,x,y,r,index:all.length};all.push(p);part.pins.push(p);
  part.l=Math.min(part.l,x-r);part.r=Math.max(part.r,x+r);part.t=Math.max(part.t,y+r);part.b=Math.min(part.b,y-r);
  if(net){if(!nets.has(net))nets.set(net,[]);nets.get(net).push(p)}
 }
 part.pins.sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}));parts.set(ref,part);
}
}
const pin=(ref,id)=>parts.get(ref).pins.find(p=>p.id===String(id)),address=p=>p.part.ref+' · '+p.id;
