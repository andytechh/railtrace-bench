const shelfKey='railtrace:library:3';
let shelf=[];
function cleanEntry(x){
 if(!x||x.schema!=='rt3'||!['repair','reference'].includes(x.type))bad('Choose a RailTrace solution or reference.');
 const e={schema:'rt3',type:x.type};
 for(let [key,max] of [['board',80],['rev',16],['detail',850],['title',110]])e[key]=clean(x[key],max);
 if(!canonical(e.board)||!e.title||!e.detail)bad('Include a board, title and evidence.');
 if(e.type==='reference'){
  if(!e.rev||!Number.isFinite(x.ohms)||x.ohms<0||x.ohms>1e12)bad('Invalid reference.');
  e.ohms=x.ohms;
 }else{
  if(!symptoms.includes(x.sym))bad('Invalid symptom.');
  e.sym=x.sym;
 }
 return e
}
try{shelf=JSON.parse(localStorage.getItem(shelfKey)||'[]').map(cleanEntry)}catch{}
function writeShelf(items){
 try{localStorage.setItem(shelfKey,JSON.stringify(items))}catch{toast('Storage unavailable. Export your entry before closing.')}
 shelf=items
}
function sameBoard(c,e){
 return !!canonical(c?.board)&&canonical(c.board)===canonical(e.board)&&!!revision(c.rev)&&revision(c.rev)===revision(e.rev)
}
function pointTitle(p){return manual?p.id:address(p)+' '+p.net}
function refsFor(c,p){
 if(!p)return [];
 return shelf.filter(e=>e.type==='reference'&&sameBoard(c,e)&&e.title.toUpperCase()===pointTitle(p).toUpperCase())
}
function comparison(c,p,x){
 const refs=refsFor(c,p);
 if(!refs.length||x.kind!=='Stable')return '';
 const values=refs.map(e=>e.ohms).sort((a,b)=>a-b),n=values.length;
 const mid=(values[Math.floor(n/2)]+values[Math.floor((n-1)/2)])/2;
 const fmt=v=>Number(v.toPrecision(5))+' Ω';
 return '<div class="compareBox"><b>Working-board comparison</b><p>'+esc(pointTitle(p))+'</p><p>'+n+' matching sample'+(n===1?'':'s')+' · Median '+fmt(mid)+'</p><p>Measured '+(delta(x)<0?'below lead baseline':fmt(delta(x)))+'</p>'+
 (mid>0&&delta(x)>=0?'<p>'+((delta(x)/mid-1)*100).toFixed(1)+'% relative to median</p>':'')+
 '<small>Contributor data. Compare setup, polarity and conditions before interpreting differences.</small></div>'
}
function renderEntry(item){
 return '<div class="entryText"><span class="badge">'+(item.type==='repair'?esc(item.sym):'Working board · '+esc(item.ohms)+' Ω')+'</span><h3>'+esc(item.title)+'</h3><small>'+esc(item.board)+(item.rev?' · Rev '+esc(item.rev):' · Revision unknown')+'</small><p>'+esc(item.detail)+'</p></div>'
}
function libraryView(){
 modal('Repair library','<p class="muted">Search shared solutions and working-board measurements saved on this device. Verify contributed information independently.</p>'+
 '<div class="duo gap"><button class="outline" id="addSolution">New solution</button><button class="outline" id="addReference">New reference</button></div><input id="findShelf" placeholder="Search board, symptom, pin or net" aria-label="Search repair library"><div id="shelf"></div><button class="inline wide" id="loadEntry">Import community file</button>');
 function list(){
  let query=$('findShelf').value.trim().toLowerCase();
  $('shelf').innerHTML=shelf.map((x,i)=>[x,i]).filter(([x])=>Object.values(x).join(' ').toLowerCase().includes(query)).map(([x,i])=>'<button class="sourceRow" data-entry="'+i+'"><span>'+esc(x.title)+'<small>'+esc(x.board)+' · '+esc(x.rev||'Rev unknown')+' · '+esc(x.sym||x.ohms+' Ω')+'</small></span>'+icon(x.type==='repair'?'log':'meter')+'</button>').join('')||noteBox(query?'No matching entries.':'No entries yet. Add a repair that worked, record a measurement from a working board, or import a contribution.');
 }
 list();$('findShelf').oninput=list;
 $('shelf').onclick=e=>{let b=e.target.closest('[data-entry]');if(b)openEntry(+b.dataset.entry)};
 $('addSolution').onclick=()=>entryForm('repair');$('addReference').onclick=()=>entryForm('reference');
 $('loadEntry').onclick=()=>pick('.json',async f=>{
  try{if(f.size>32000)bad('Share one entry at a time.');previewEntry(cleanEntry(JSON.parse(await f.text())))}
  catch{modal('Cannot import contribution',noteBox('Choose a shared solution or reference JSON. Use Restore case for private case backups.'))}
 });
}
function entryForm(type,p=selected){
 const ref=type==='reference';
 modal(ref?'Working-board reference':'Share a repair solution','<form id="entryForm">'+
 noteBox('Only the fields below are included when you choose to share. Omit personal details, serial numbers and private documents.')+
 '<div class="duo"><div><label for="entryId">Board ID</label><input id="entryId" required maxlength="80" value="'+esc(current?.board||'')+'"></div><div><label for="entryRev">Revision</label><input id="entryRev" maxlength="16" '+(ref?'required':'')+' value="'+esc(current?.rev||'')+'"></div></div>'+
 (ref?'':'<label for="entrySym">Symptom</label><select class="wide" id="entrySym">'+symptoms.map(s=>'<option '+(s===sym?'selected':'')+'>'+s+'</option>').join('')+'</select>')+
 '<label for="entryTitle">'+(ref?'Point ID and net':'Repair title')+'</label><input required maxlength="110" id="entryTitle" placeholder="'+(ref?'e.g. J6001 · 9 +V_DCJACK':'What resolved the fault?')+'" value="'+esc(ref&&valid(p)?pointTitle(p):'')+'">'+
 (ref?'<label for="entryOhms">Stable resistance to ground after lead correction (Ω)</label><input required id="entryOhms" type="number" step="any" min="0" max="1000000000000">'+noteBox('Enter a separate working-board reading with power removed and 0 V verified. Never copy the suspect board value here.'):'')+
 '<label for="entryText">'+(ref?'Meter setup, conditions and source':'Evidence, repair and verification')+'</label><textarea id="entryText" maxlength="850" rows="4" required></textarea>'+
 '<label class="check"><input required type="checkbox">'+(ref?'I verified the source board works and matches this ID and revision.':'I verified that this repair resolved the issue.')+'</label><p id="entryError" role="alert"></p><button class="primary wide">Save on this device</button></form>');
 $('entryForm').onsubmit=e=>{
  e.preventDefault();
  try{saveEntry(cleanEntry({schema:'rt3',type,board:$('entryId').value,rev:revision($('entryRev').value),title:$('entryTitle').value,detail:$('entryText').value,ohms:ref?+$('entryOhms').value:null,sym:$('entrySym')?.value}))}
  catch(error){$('entryError').textContent=error.message}
 }
}
function saveEntry(item){
 const i=shelf.findIndex(x=>JSON.stringify(x)===JSON.stringify(item));
 if(i<0)writeShelf([item,...shelf]);
 if(current)update();openEntry(Math.max(0,i))
}
function previewEntry(item){
 modal('Community contribution',noteBox('This is an unverified contribution. Review it before adding it locally. It cannot change a board or select a probe.')+renderEntry(item)+'<button id="keepEntry" class="primary wide">Add to my library</button>');
 $('keepEntry').onclick=()=>saveEntry(item)
}
function openEntry(i){
 const x=shelf[i];
 modal('Library entry',renderEntry(x)+noteBox('Anyone with your link or file can read these fields. No case files are included.')+
 '<div class="duo gap"><button class="primary" id="copyEntry">Copy share link</button><button class="outline" id="sendEntry">Export JSON</button></div><div id="copied"></div><div class="row"><button class="inline" id="allEntries">All entries</button><button class="icon" aria-label="Remove entry" id="forget">'+icon('trash')+'</button></div>');
 $('allEntries').onclick=libraryView;
 $('sendEntry').onclick=()=>download(JSON.stringify(x),'RailTrace-'+x.type+'.json','application/json');
 $('copyEntry').onclick=async()=>{
  const origin=location.protocol==='file:'?'https://railtrace-bench.vercel.app':location.origin;
  const url=origin+'/#contribution='+utf64(new TextEncoder().encode(JSON.stringify(x)));
  const area=$('copied');
  try{await navigator.clipboard.writeText(url);area.textContent='Link copied. Only this contribution is included.'}
  catch{area.innerHTML='<textarea readonly aria-label="Share link"></textarea>';area.firstChild.value=url;area.firstChild.select()}
 };
 $('forget').onclick=()=>{modal('Remove local entry?',renderEntry(x)+'<button class="outline wide" id="removeEntry">Remove from library</button>');$('removeEntry').onclick=()=>{writeShelf(shelf.filter(a=>a!==x));if(current)update();libraryView()}}
}
function receiveEntry(){
 if(!location.hash.startsWith('#contribution='))return;
 const data=location.hash.slice(14);
 try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 try{if(data.length>20000)bad();previewEntry(cleanEntry(JSON.parse(decode(bytes(data)))))}
 catch{toast('This contribution link is invalid or incomplete.')}
}
$('libraryBtn').onclick=libraryView;
window.addEventListener('hashchange',receiveEntry);
window.addEventListener('DOMContentLoaded',receiveEntry);
