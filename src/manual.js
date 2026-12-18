const roles=['Observation','Ground','DC input','System supply','3 V output','5 V output','Display supply','USB supply','Other verified rail'];
function renderManual(){
 markers.length=0;
 let img=photos[side];
 g.save();g.scale(1,-1);
 if(img)g.drawImage(img,0,-bounds.h,bounds.w,bounds.h);
 else{
  box(0,-bounds.h,bounds.w,bounds.h,20,'#142b38','#498a88',1.5/k);
  g.strokeStyle='#274452';g.lineWidth=1/k;g.beginPath();for(let x=100;x<bounds.w;x+=100){g.moveTo(x,0);g.lineTo(x,-bounds.h)}for(let y=100;y<bounds.h;y+=100){g.moveTo(0,-y);g.lineTo(bounds.w,-y)}g.stroke()
 }
 g.restore();g.restore();
 if(!img&&!all.some(p=>p.part.side===side)){
  label(placing?'Tap to place a point':'Add a photo or mark a point',w/2,h/2-10,'#ebffff',14);
  label(sides[side]+' · blank grid',w/2,h/2+18,'#93d6cf',12)
 }
 for(let [i,j] of current.links){
  let a=all[i],b=all[j];if(a.part.side!==side||b.part.side!==side)continue;
  g.save();g.beginPath();g.moveTo(...project(a.x,a.y));g.lineTo(...project(b.x,b.y));g.strokeStyle='#55f6da';g.lineWidth=2;g.setLineDash([6,5]);g.stroke();g.restore()
 }
 all.filter(p=>p.part.side===side).forEach(p=>{
  let [x,y]=project(p.x,p.y);let col=p===selected?'#ffc449':p.net==='GND'?'#a9c6eb':current.points[p.index].role==='Observation'?'#dce3e7':'#43efda';
  circle(x,y,13,col,'#0b1d29',2);g.fillStyle='#0b1d29';g.font='bold 12px Arial';g.fillText(p.index+1,x,y);
  if(layers['Part labels'])label(p.id.slice(0,22),x,y+26,'white')
 })
}
function startPoint(){
 placing=!placing;$('addPoint').textContent=placing?'Cancel':'+ Point';$('map').style.cursor=placing?'crosshair':'grab';draw();
 if(placing){$('viewer').scrollIntoView({block:'nearest'});toast('Tap a location on the '+sides[side].toLowerCase()+' side.')}
}
$('addPoint').onclick=startPoint;
function newPoint(x,y,edit=-1){
 if(x<0||y<0||x>bounds.w||y>bounds.h)return toast('Choose a location inside the photo or grid.');
 placing=false;$('addPoint').textContent='+ Point';draw();
 let old=current.points[edit];
 modal(old?'Edit point':'Add point · '+sides[side],'<form id="pointForm"><label for="pname">Point name</label><input maxlength="60" required id="pname" placeholder="e.g. Jack positive pad" value="'+esc(old?.name||'')+'"><label for="role">Identification</label><select class="wide" id="role">'+roles.map(r=>'<option '+(old?.role===r?'selected':'')+'>'+r+'</option>').join('')+'</select>'+noteBox('Choose Observation if you are uncertain. Only mark supply pads or ground identified independently using service information or a verified reference. A continuity beep can be misleading.')+'<label for="pnote">How did you identify it?</label><textarea id="pnote" maxlength="500" rows="2">'+esc(old?.note||'')+'</textarea><button class="primary wide">Save point</button></form>');
 $('pointForm').onsubmit=e=>{
  e.preventDefault();const name=$('pname').value.trim(),role=$('role').value;if(!name)return;
  if(role!=='Observation'&&!$('pnote').value.trim()){$('pnote').required=true;$('pnote').reportValidity();return}
  let i=old?edit:current.points.length;
  if(old&&old.role!==role&&(records.some(r=>r.index===i)||current.links.some(pair=>pair.includes(i))))return $('dialogTitle').textContent='Remove existing readings and links first';
  current.points[i]={x:x/bounds.w,y:y/bounds.h,side,name,role,note:$('pnote').value.trim()};ready=false;syncManual();closeModal();persist();inspect(all[i],false)
 }
}
$('photo').onclick=()=>{
 if(current.points.some(p=>p.side===side))return modal('Keep point alignment',noteBox('This side already has markers. Start a new case to use a different photo, or use the unused side. Adding a photo here would shift your test points.'));
 pick('image/jpeg,image/png,image/webp',async f=>{
  if(f.size>12000000||!['image/jpeg','image/png','image/webp'].includes(f.type))bad('Choose a JPEG, PNG or WebP under 12 MB.');
  let url='data:'+f.type+';base64,'+utf64(new Uint8Array(await f.arrayBuffer())),img=await imageData(url);
  const canvas=document.createElement('canvas'),ratio=Math.min(1,3800/Math.max(img.naturalWidth,img.naturalHeight));canvas.width=Math.max(1,Math.floor(img.naturalWidth*ratio));canvas.height=Math.max(1,Math.floor(img.naturalHeight*ratio));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
  let data=canvas.toDataURL('image/jpeg',.94);photos[side]=await imageData(data);current.photos[side]=data;geometry();fit();persist();toast('Photo added. Tap + Point to mark a location.')
 })
};
function manualInspector(){
 const pt=current.points[selected.index];
 return '<div class="row"><h2>'+esc(selected.id)+'</h2><button id="center" class="outline">'+icon('target')+sides[selected.part.side]+'</button></div>'+noteBox(esc(pt.role)+' · '+esc(pt.note||'No verification note'))+'<button class="inline" id="editPoint">Edit point</button>'+noteBox('Lines show links you recorded. They give no information about hidden traces.')+
 '<button class="wide outline" id="link">Link points</button><div class="sub">All markers</div>'+connectionRows(all)
}
function linkPoints(){
 let i=selected.index,peers=all.filter(p=>p.index!==i&&p.net!=='GND'&&current.points[p.index].role!=='Observation');
 let links=current.links.filter(pair=>pair.includes(i));
 modal('Verified links',noteBox('A link groups two markers as the same electrical net. Only record a verified connection. A beep or similar reading alone cannot establish this.')+
 links.map(pair=>'<button class="linkrow" data-unlink="'+current.links.indexOf(pair)+'">'+esc(address(all[pair.find(j=>j!==i)]))+'<span>Unlink</span></button>').join('')+
 (peers.some(p=>p.net!==selected.net)&&selected.net!=='GND'&&current.points[i].role!=='Observation'?'<form id="linkForm"><label for="peer">Link '+esc(selected.id)+' to</label><select id="peer" class="wide">'+peers.filter(p=>p.net!==selected.net).map(p=>'<option value="'+p.index+'">'+esc(address(p))+' · '+sides[p.part.side]+'</option>').join('')+'</select><label class="check"><input type="checkbox" required>I verified these points share a net.</label><button class="primary wide">Save connection</button></form>':noteBox('Add a second verified supply point on a separate group to create a link. Ground and observation markers are excluded.')));
 const done=()=>{syncManual();persist();closeModal();inspect(all[i],false)};
 document.querySelectorAll('[data-unlink]').forEach(b=>b.onclick=()=>{current.links.splice(+b.dataset.unlink,1);done()});
 if($('linkForm'))$('linkForm').onsubmit=e=>{e.preventDefault();current.links.push([i,+$('peer').value]);done()}
}
