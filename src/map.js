const map=$('map'),g=map.getContext('2d'),layers={'Connection lines':true,'Test markers':true,'Part labels':true,'Ground pads':true,'Board outline':true},markers=[];
function axes(x,y){let [a,b]=[[x,y],[-y,x],[-x,-y],[y,-x]][rotation];return [flip?-a:a,b]}
function inverse(a,b){if(flip)a=-a;return [[a,b],[b,-a],[-a,-b],[-b,a]][rotation]}
function project(x,y){let [a,b]=axes(x-cx,cy-y);return [w/2+k*a,h/2+k*b]}
function unproject(x,y){let [a,b]=inverse((x-w/2)/k,(y-h/2)/k);return [cx+a,cy-b]}
function fitScale(){return Math.max(.00000001,Math.min((w-40)/(rotation%2?bounds.h:bounds.w),(h-121)/(rotation%2?bounds.w:bounds.h)))}
function fit(){zoom=1;cx=bounds.x;cy=bounds.y;draw()}
function adjust(f,x=w/2,y=h/2){let [u,v]=unproject(x,y);zoom=Math.min(110,Math.max(.6,zoom*f));k=zoom*fitScale();let [a,b]=unproject(x,y);cx+=u-a;cy+=v-b;draw()}
function focus(p){if(window.matchMedia('(max-width:900px)').matches&&$('viewer').getBoundingClientRect().top<0)$('viewer').scrollIntoView({block:'start'});if(manual){side=p.part.side;geometry();cx=p.x;cy=p.y;zoom=1.7;draw();return}side=p.part.side;cx=p.x;cy=p.y;zoom=Math.min(90,Math.max(3,Math.min(w/(p.r*18),(h-120)/(p.r*14))/fitScale()));draw()}
function circle(x,y,r,fill,border,l=1){g.beginPath();g.arc(x,y,r,0,2*Math.PI);if(fill){g.fillStyle=fill;g.fill()}if(border){g.strokeStyle=border;g.lineWidth=l;g.stroke()}}
function box(x,y,b,d,rad,fill,stroke,l=1){g.beginPath();g.roundRect(x,y,b,d,rad);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.lineWidth=l;g.strokeStyle=stroke;g.stroke()}}
function label(s,x,y,col,size=12,bg='#0a1928e8'){
 g.font='600 '+size+'px monospace';const dw=g.measureText(s).width+12;box(x-dw/2,y-size/2-4,dw,size+8,4,bg);g.fillStyle=col;g.fillText(s,x,y+.5)
}
let raf=0;function draw(){if(!raf)raf=requestAnimationFrame(render)}
function render(){
 raf=0;w=map.clientWidth;h=map.clientHeight;if(!w||!h||!current)return;
 let d=Math.min(3,Math.max(1.5,window.devicePixelRatio));if(map.width!==Math.round(w*d)||map.height!==Math.round(h*d)){map.width=Math.round(w*d);map.height=Math.round(h*d)}
 k=fitScale()*zoom;g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
 g.textAlign='center';g.textBaseline='middle';g.save();g.translate(w/2,h/2);g.scale(flip?-k:k,k);g.rotate(rotation*Math.PI/2);g.scale(1,-1);g.translate(-cx,-cy);
 let visible=order.filter(a=>{if(a.side!==side&&!(asus&&/^H65/.test(a.ref)))return false;let [x,y]=project((a.l+a.r)/2,(a.t+a.b)/2),b=k*(a.r-a.l+a.t-a.b)/2+25;return x>-b&&x<w+b&&y>-b&&y<h+b});

 if(manual){renderManual();finishMap();return}
 if(layers['Board outline']){
 const fill=g.createLinearGradient(0,5600,4800,-700);fill.addColorStop(0,'#104e4e');fill.addColorStop(1,'#113a42');g.fillStyle=fill;g.fill(outline);g.strokeStyle='#378581';g.lineWidth=1.5/k;g.stroke(outline)}
 const labels=[],lit=[],holes=[],ids=[];
 for(let a of visible){
  if(asus&&/^H65/.test(a.ref)){for(let p of a.pins)holes.push(p);continue}
  let b=a.r-a.l,l=a.t-a.b,c=a.pins.length,large=c>14||asus&&(a.ref==='J6001'||a.ref==='J3301'),active=a===selected?.part;
  if(c>1){
   let pad=asus?(large?13:4):Math.min(b,l)*.07;
   box(a.l-pad,a.b-pad,b+pad*2,l+pad*2,Math.min(large?15:5,b/4,l/4),large?'#0b2630':c>2?'#102c34':'#142f37',active?'#ffc64b':large?'#83b9a7':'#35716d',(active?1.8:large?1:.54)/k);
   if(large&&Math.min(b,l)*k>35)box(a.l+4,a.b+4,b-8,l-8,6,null,'#316b68',.8/k)
  }
  for(let p of a.pins){
   let hot=p===selected||net&&p.net===net;
   if(hot)lit.push(p);
   let ground=p.net==='GND';if(ground&&!layers['Ground pads']&&!hot)continue;
   let r=Math.max(.83/k,p.r*(large?.85:.91)),color=ground?'#8da6bf':p.net?'#eab971':'#677c83';
   if(c===1||c>45||a.ref==='J6001')circle(p.x,p.y,r,color);else{g.fillStyle=color;g.fillRect(p.x-r,p.y-r,2*r,2*r)}
   if(zoom>1.6&&c>1&&(k*p.r>8&&c<40||k*p.r>12))ids.push(p)
  }
  if(layers['Part labels']&&((Math.max(b,l)*k>52&&Math.min(b,l)*k>14&&c>1)||(zoom>4&&Math.max(b,l)*k>30&&c>1)))labels.push(a)
 }
 for(let p of holes){circle(p.x,p.y,p.r*.84,'#0d1c28','#bdac74',Math.min(22,2/k));circle(p.x,p.y,p.r*.52,'#091624','#4c7976',.8/k);if(side===0&&(p===selected||p.net&&p.net===net))lit.push(p)}
 g.restore();
 const avoid=zoom>=2?ids.map(p=>[...project(p.x,p.y),p.r*k]):[];
 const reserved=[];for(let a of labels){
  let [x,y]=project((a.l+a.r)/2,(a.t+a.b)/2),len=a.ref.length*7+13;
  if(a.pins.length<40||zoom>=3){y-=((rotation%2?a.r-a.l:a.t-a.b)*k/2+12)}
  if(avoid.some(([u,v,r])=>Math.abs(x-u)<len/2+r&&Math.abs(y-v)<9+r))continue;
  if(y<8||x<0||x>w||y>h+10||reserved.some(([u,v,s])=>Math.abs(x-u)<(len+s)/2&&Math.abs(y-v)<21))continue;
  reserved.push([x,y,len]);label(a.ref,x,y,'#d4e8e4',12,'#0c2631ed')
 }
 drawLinks();for(let p of lit){
  let [x,y]=project(p.x,p.y),is=p===selected,r=Math.max(net==='GND'?2:3.4,k*p.r*.95);
  circle(x,y,r+3,is?'#ffbf3640':'#12ffdc38');circle(x,y,r,is?'#ffbd35':'#27f9d4','#022b2f',1);
  if(is)circle(x,y,Math.max(9,r+3),null,'#ffcf54',2)
 }
 for(let p of ids){
  let [x,y]=project(p.x,p.y);if(p.id.length*4>p.r*k)continue;
  g.font='bold '+Math.min(16,Math.max(11,p.r*k*.85))+'px monospace';g.fillStyle='#0b202a';g.fillText(p.id,x,y+.5)
 }
 markers.length=0;
 if(!probePair&&layers['Test markers']&&mode==='guide'&&sym==='No power'&&zoom<3){
  tests.forEach(({p},i)=>{
   if(p.part.side!==side||i>=5)return;let [x,y]=project(p.x,p.y);if(x<0||y<0||x>w||y>h)return;
   let [u,v]=[[34,-31],[34,27],[29,25],[-29,-32],[33,-31]][i];
   if(rotation%2){u=i%2?-32:32;v=i%2?24:-24}
   let X=Math.max(17,Math.min(w-17,x+u)),Y=Math.max(68,Math.min(h-60,y+v)),active=choice===i;
   if(markers.some(m=>Math.hypot(m.X-X,m.Y-Y)<30))X+=X>w/2?-38:38;
   let col=active?'#ffca4f':'#f1fbfa';g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=col;g.lineWidth=1.4;g.stroke();circle(x,y,3.2,col);circle(X,Y,14,col,'#0b2332',2);
   g.font='bold 14px Arial';g.fillStyle='#102833';g.fillText(i+1,X,Y+.5);markers.push({X,Y,i});
  })
 }
 if(selected&&selected.part.side===side&&zoom>=3){let [x,y]=project(selected.x,selected.y);let Y=y+Math.max(32,selected.r*k+22);if(Y>h-65)Y=y-Math.max(32,selected.r*k+22);if(!avoid.some(([u,v,r])=>Math.abs(x-u)<47+r&&Math.abs(Y-v)<11+r))label(address(selected),x,Y,'#142534',13,'#ffcb51')}
 finishMap()
}
function finishMap(){
 $('photoAI').hidden=!manual||!photos[side];
 drawProbes();
 $('scale').textContent=Math.round(zoom*100)+'%';$('bottom').classList.toggle('active',side===1);$('topSide').classList.toggle('active',side===0);$('mirror').classList.toggle('active',flip);
 $('selection').hidden=!selected;if(!selected)return; $('selection').innerHTML='<button id="locate" title="Center selected pin">'+icon('target')+esc(address(selected))+(selected.part.side!==side?' ('+sides[selected.part.side]+')':'')+'</button><button class="selnet" id="netdetails" title="Inspect connections">'+esc(net||'Unnamed')+'</button>';
 $('locate').onclick=()=>focus(selected);$('netdetails').onclick=()=>inspect(selected,false)
}
new ResizeObserver(draw).observe(map);
$('minus').onclick=()=>adjust(1/1.55);$('plus').onclick=()=>adjust(1.55);$('fit').onclick=$('scale').onclick=fit;
$('rotate').onclick=()=>{rotation=(rotation+1)%4;draw()};$('mirror').onclick=()=>{flip=!flip;draw()};
$('bottom').onclick=()=>{switchSide(1)};$('topSide').onclick=()=>{switchSide(0)};
$('expand').onclick=()=>document.body.classList.toggle('full');
$('layers').onclick=()=>{$('layerbox').hidden=!$('layerbox').hidden};
for(let l in layers){let el=document.createElement('label');el.className='check';el.innerHTML='<input type="checkbox" checked>'+l;el.firstChild.onchange=e=>{layers[l]=e.target.checked;draw()};$('layerbox').append(el)}
function at(x,y){
 const m=markers.find(m=>Math.hypot(x-m.X,y-m.Y)<17);if(m)return m;
 if(manual)return all.find(a=>a.part.side===side&&Math.hypot(...project(a.x,a.y).map((v,i)=>v-[x,y][i]))<18);let [u,v]=unproject(x,y),best=Infinity,p;
 for(let a of all){if(a.part.side!==side||a.net==="GND"&&!layers["Ground pads"]&&a!==selected&&net!=="GND")continue;let d=Math.hypot(u-a.x,v-a.y);if(d<best&&d<Math.max(10/k,a.r*1.25)){best=d;p=a}}
 return p
}
const pointers=new Map;let prev,dragged=false;
function local(e){let r=map.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
function gesture(){let [a,b]=pointers.values();if(!b)return [...a,0];return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])]}
map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);pointers.set(e.pointerId,local(e));prev=gesture();dragged=pointers.size>1;$('hint').hidden=true};
map.onpointermove=e=>{
 let [x,y]=local(e);
 if(pointers.has(e.pointerId)){
  pointers.set(e.pointerId,[x,y]);let next=gesture(),[a,b]=inverse((next[0]-prev[0])/k,(next[1]-prev[1])/k);
  if(!dragged&&Math.hypot(a,b)*k<4)return;
  dragged=true;cx-=a;cy+=b;if(prev[2]&&next[2])adjust(next[2]/prev[2],next[0],next[1]);prev=next;draw();return
 }
 if(e.pointerType==='touch')return;
 let p=at(x,y),el=$('hint');map.style.cursor=p?'pointer':'grab';el.hidden=!p;
 if(p){if(p.i!=null)p=tests[p.i].p;el.textContent=address(p)+'  /  '+(p.net||'Unnamed');el.style.left=Math.max(4,Math.min(w-el.offsetWidth-5,x+14))+'px';el.style.top=(y<42?y+14:y-37)+'px'}
};
map.onpointerleave=()=>$('hint').hidden=true;
map.onpointerup=map.onpointercancel=e=>{
 pointers.delete(e.pointerId);if(pointers.size)prev=gesture();
 if(dragged||e.type==='pointercancel')return;
 if(manual&&placing){newPoint(...unproject(...local(e)));return}let p=at(...local(e));if(p){if(p.i!=null)choose(p.i);else inspect(p,false)}
};
map.addEventListener('wheel',e=>{e.preventDefault();adjust(Math.exp(-Math.sign(e.deltaY)*.22),...local(e))},{passive:false});
