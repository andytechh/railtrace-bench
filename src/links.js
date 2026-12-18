function connectionMap(p,offset=0,q=''){
 const list=(nets.get(p.net)||[]).filter(a=>a!==p),filtered=list.filter(a=>address(a).toLowerCase().includes(q.toLowerCase())),page=filtered.slice(offset,offset+6);
 modal('Connections','<div class="row"><h3 class="mono">'+esc(p.part.ref)+'</h3><select id="fromPin" aria-label="Source pin">'+p.part.pins.map(a=>'<option value="'+a.index+'" '+(p===a?'selected':'')+'>'+esc(a.id+' · '+(a.net||'Unnamed'))+'</option>').join('')+'</select></div>'+
 noteBox((manual?'Manually recorded links':'Shared net in the boardview')+' · '+list.length+(list.length===1?' other pad.':' other pads.')+' Dashed lines show connectivity only. Copper routing is unknown.')+
 (list.length>6?'<input id="peerQ" aria-label="Filter connections" placeholder="Filter connected parts" value="'+esc(q)+'">':'')+
 '<div class="graph"><button class="rootnode" data-pin="'+p.index+'">'+esc(address(p))+'<small>'+sides[p.part.side]+'</small></button><div class="trunk"></div><strong>'+esc(p.net||'No assigned net')+'</strong>'+
 (page.length?'<div class="branches">'+page.map(a=>'<button data-pin="'+a.index+'"><span>'+esc(address(a))+'</span><small>'+sides[a.part.side]+'</small></button>').join('')+'</div>':noteBox('No other matching pads.'))+'</div>'+
 (filtered.length>6?'<div class="row"><button class="outline" id="prev" '+(!offset?'disabled':'')+'>Previous</button><small>'+(offset+1)+'–'+(offset+page.length)+' of '+filtered.length+'</small><button class="outline" id="next" '+(offset+6>=filtered.length?'disabled':'')+'>Next</button></div>':'')+noteBox('Choose a pad to locate it and inspect the next component.'));
 $('fromPin').onchange=e=>connectionMap(all[+e.target.value]);
 if($('peerQ'))$('peerQ').oninput=e=>{let v=e.target.value;connectionMap(p,0,v);$('peerQ').focus();$('peerQ').setSelectionRange(v.length,v.length)};
 if($('prev')){$('prev').onclick=()=>connectionMap(p,offset-6,q);$('next').onclick=()=>connectionMap(p,offset+6,q)}
}
function drawLinks(){
 if(!layers['Connection lines']||!selected||!net||manual||selected.part.side!==side||net==='GND')return;
 let list=nets.get(net).filter(p=>p!==selected&&p.part.side===side);
 if(list.length>36)return;
 g.save();g.setLineDash([5,6]);g.lineWidth=1.5;g.strokeStyle='#68ffe0cc';g.beginPath();
 for(let p of list){g.moveTo(...project(selected.x,selected.y));g.lineTo(...project(p.x,p.y))}g.stroke();g.restore()
}
