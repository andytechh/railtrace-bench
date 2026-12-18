let limitPins=32,limitNet=45;
function resetLimits(){limitPins=32;limitNet=45}
function reveal(){document.body.classList.remove('full');$('panel').scrollTop=0}
function inspect(p,locate=true){
 selected=p;net=p.net;mode='inspect';resetLimits();reveal();if(locate)focus(p);else side=p.part.side;choice=tests.findIndex(t=>t.p===p);if(manual)geometry();update()
}
function noteBox(s){return '<p class="muted gap">'+s+'</p>'}
function pinRows(list,lim){
 return list.slice(0,lim).map(p=>'<button class="linkrow '+(p===selected?'active':'')+'" data-pin="'+p.index+'"><span>Pin '+esc(p.id)+'</span><span>'+esc(p.net||'Unnamed')+'</span></button>').join('')+(list.length>lim?'<button id="morePins" class="inline">Show more pins</button>':'')
}
function connectionRows(list,lim=limitNet){
 return list.slice(0,lim).map(p=>'<button class="linkrow '+(p===selected?'active':'')+'" data-pin="'+p.index+'"><span>'+esc(address(p))+'</span><small>'+sides[p.part.side]+(manual||p.part.pn?'':' · unlisted')+'</small></button>').join('')+(list.length>lim?'<button id="moreNet" class="inline">Show more connections</button>':'')
}
function connections(){
 const a=selected.part,list=nets.get(net)||[],caps=list.filter(p=>/^(PC|C)/.test(p.part.ref)&&p.part.pins.some(q=>q.net==='GND')&&net!=='GND');
 let test=tests.find(t=>t.p.net===net);
 return '<div class="row"><h2 class="mono">'+esc(a.ref)+'</h2><button id="center" class="outline">'+icon('target')+sides[a.side]+'</button></div>'+
 noteBox(a.pn?esc(a.desc.replace('//',' · '))+'<br>'+esc(a.pn):esc(a.desc||'No matching parts list entry. Confirm the part is fitted.'))+
 '<div class="sub">Selected connection</div><h3 class="mono">'+esc(net||'Unnamed pad')+'</h3>'+noteBox('Pin '+esc(selected.id)+' · '+sides[a.side]+' side · X '+selected.x+' / Y '+selected.y+' (file coordinates)')+
 (test?noteBox(esc(test.desc)):'')+
 (caps.length?'<details><summary>Capacitors to ground ('+caps.length+')</summary>'+noteBox('These share the rail. Inspect for cracks or corrosion. In-circuit readings alone cannot identify which part failed.')+connectionRows(caps,caps.length)+'</details>':'')+
 (list.length?'<details open><summary>Connected pads ('+list.length+')</summary>'+noteBox('Both sides · Unlisted parts may be absent.')+connectionRows(list)+'</details>':'')+
 '<details open><summary>'+esc(a.ref)+' pinout ('+a.pins.length+')</summary>'+pinRows(a.pins,limitPins)+'</details>'
}
let hits=[],cursor=0;const input=$('search'),results=$('results');
function find(){
 let term=input.value.trim().toUpperCase();cursor=0;
 let items=[];
 if(!term)items=[...new Set([...tests.map(t=>t.p.part),...parts.values()])].slice(0,10);
 else{
  let match=term.match(/^([A-Z0-9]+)[ .:-]+(?:PIN *)?([A-Z0-9]+)$/);
  if(match&&parts.has(match[1])){let p=pin(match[1],match[2]);if(p)items.push(p)}
  const score=name=>{let s=name.toUpperCase();return s===term?0:s.startsWith(term)?1:s.includes(term)?2:3};
  items.push(...[...parts.keys(),...nets.keys()].filter(s=>s.toUpperCase().includes(term)).sort((a,b)=>score(a)-score(b)||a.length-b.length).map(s=>parts.get(s)||s));
  if(items.length<35)items.push(...[...parts.values()].filter(a=>!items.includes(a)&&(a.desc.toUpperCase().includes(term)||a.pn.includes(term))))
 }
 hits=items.slice(0,60);results.hidden=false;
 results.innerHTML=hits.length?hits.map((a,i)=>{
  const n=typeof a==='string';return '<button class="'+(!i?'active':'')+'" data-find="'+i+'"><span class="mono">'+esc(n?a:a.ref||address(a))+'</span><small>'+esc(n?'Net · '+nets.get(a).length+' pads':a.ref?sides[a.side]+' · '+a.pins.length+' pads':a.net)+'</small></button>'
 }).join(''):'<p class="muted gap">No matching part or net. Try J6001, PL8702.2 or +5VO.</p>';
 results.scrollTop=0;results.querySelectorAll('button').forEach(b=>b.onclick=()=>selectHit(+b.dataset.find))
}
function selectHit(i){
 const a=hits[i];if(!a)return;
 let p=typeof a==='string'?nets.get(a).find(p=>p.part.side===side)||nets.get(a)[0]:a.ref?tests.find(t=>t.p.part===a)?.p||a.pins[0]:a;
 results.hidden=true;input.value='';input.blur();inspect(p,typeof a!=='string');if(typeof a==='string')fit()
}
input.oninput=input.onfocus=find;
input.onkeydown=e=>{if(e.key==='Enter'&&!results.hidden)selectHit(cursor);if(['ArrowDown','ArrowUp'].includes(e.key)&&hits.length){e.preventDefault();cursor=(cursor+(e.key==='ArrowDown'?1:-1)+hits.length)%hits.length;[...results.children].forEach((b,i)=>b.classList.toggle('active',i===cursor));results.children[cursor].scrollIntoView({block:'nearest'})}};
document.addEventListener('keydown',e=>{
 if($('dialog').open)return;
 if(e.key==='Escape'){results.hidden=true;$('layerbox').hidden=true;input.blur();document.body.classList.remove('full')}
 if(current&&e.key==='/'&&e.target!==input){e.preventDefault();input.focus()}
});
