const parts=new Map,nets=new Map,all=[],sides=['Top','Bottom'];
let current=null,manual=false,asus=false,photos=[],tests=[],order=[],bounds,outline,placing=false,choice=0,mode='guide',sym='No power',selected=null,side=0,net='',rotation=0,flip=false,zoom=1,cx,cy,w,h,k,ready=false,lead=0,records=[],timer,storage=true;
const library=new Map,db=new Promise(resolve=>{
 try{let o=indexedDB.open('railtrace-bench-2',1);o.onupgradeneeded=()=>o.result.createObjectStore('cases',{keyPath:'id'});o.onsuccess=()=>resolve(o.result);o.onerror=()=>resolve(null)}catch{resolve(null)}
});
async function caseStorage(action,value){
 let base=await db;if(!base)throw Error('No browser database');
 return new Promise((resolve,reject)=>{let tx=base.transaction('cases','readwrite'),req=tx.objectStore('cases')[action](value);tx.oncomplete=()=>resolve(req.result);tx.onabort=tx.onerror=reject})
}
function persist(){
 if(!current)return;
 current.records=records;current.sym=sym;current.modified=Date.now();library.set(current.id,current);
 caseStorage('put',current).catch(()=>{storage=false;$('type').textContent='Unsaved';toast('Local storage unavailable. Export a case backup before closing.')})
}
function fresh(name,file=''){return {version:2,id:crypto.randomUUID(),name,file,points:[],photos:['',''],bookmarks:[],links:[],notes:'',records:[],sym:'No power',ground:null}}
function backup(c){download(JSON.stringify(c),'RailTrace-'+c.name.replace(/[^A-Za-z0-9_-]+/g,'-')+'.json','application/json')}
function home(){
 probePair=null;
 current=null;ready=false;placing=false;records=[];selected=null;photos=[];parts.clear();nets.clear();all.length=0;input.value='';results.hidden=true;document.body.className='home';window.scrollTo(0,0);
 const cases=[...library.values()].sort((a,b)=>b.modified-a.modified);
 $('cases').innerHTML=cases.map((c,i)=>'<div class="case"><button data-open="'+i+'">'+icon(c.file?'board':'camera')+'<span>'+esc(c.name)+'<small>'+esc(c.sym)+' · '+c.records.length+' readings · '+new Date(c.modified).toLocaleDateString()+'</small></span></button><button class="icon" title="Export case backup" aria-label="Export case backup" data-backup="'+i+'">'+icon('down')+'</button><button class="icon" aria-label="Delete local case" data-del="'+i+'">'+icon('trash')+'</button></div>').join('')||'<div class="empty">'+icon('folder')+'<span><strong>No saved cases yet</strong><small>Open a file or create a manual case to begin.</small></span></div>';
 $('cases').onclick=e=>{let b=e.target.closest('button');if(!b)return;let {open,backup:i,del}=b.dataset;
  if(open!=null)launch(cases[open]).catch(failed);else if(i!=null)backup(cases[i]);else if(del!=null){let c=cases[del];modal('Delete local case?',noteBox('This will remove '+esc(c.name)+' with its photos, notes and readings from this browser.')+'<button class="outline" id="bk">Export first</button> <button class="primary" id="rm">Delete case</button>');$('bk').onclick=()=>backup(c);$('rm').onclick=async()=>{try{await caseStorage('delete',c.id)}catch{if(storage)return toast('Unable to delete this case.')}library.delete(c.id);closeModal();home()}}
 }
}
function failed(e){modal('Could not open file',noteBox(esc(e.message||'Invalid file.'))+noteBox('Use a compatible FZ, CSV or TSV, or start a manual case. No existing cases were replaced.')+'<button class="primary wide" id="manualStart">Start manual case</button>');$('manualStart').onclick=()=>newCase()}
function pick(accept,cb){let f=$('pick');f.value='';f.accept=accept;f.onchange=async()=>{let file=f.files[0];if(file)try{await cb(file)}catch(e){failed(e)}};f.click()}
function newCase(file='',name='',parsed=null){
 name=name.slice(0,80);
 const info=boardParts(name),rev=parsed?.asus?'2.0':parsed?.rev||info.rev;
 const board=parsed?.asus?'X442UQ':info.name;

 modal(file?'Boardview case':'Manual case','<form id="new">'+(parsed?noteBox((parsed.asus?'ASUS X442UQ Rev 2.0 recognized. ':'')+Object.keys(parsed.raw).length+' components found. Verify the physical model and revision before testing.'):noteBox('Optional photos help you find each point again. You can also use the grid as a notebook. Connections must be verified independently.'))+
 '<label for="model">Device or board name</label><input id="model" required maxlength="80" placeholder="Model and revision" value="'+esc(name)+'"><div class="duo"><div><label for="pcb">Board ID</label><input maxlength="80" id="pcb" value="'+esc(board)+'" placeholder="Printed board code"></div><div><label for="rev">PCB revision</label><input maxlength="16" id="rev" value="'+esc(rev)+'" placeholder="If known"></div></div><p id="identity" class="muted gap"></p><label for="fault">Symptom</label><select class="wide" id="fault">'+symptoms.map(s=>'<option>'+s+'</option>').join('')+'</select><button class="primary wide">Start case</button></form>');
 function checkID(){
   const other=parsed?.asus&&(!['X442UQ','ASUSX442UQ','60NB0FG0MB1101'].includes(canonical($('pcb').value))||revision($('rev').value)!=='2.0');
   const diff=rev&&$('rev').value&&revision(rev)!==revision($('rev').value);
   $('identity').textContent=other||diff?'Revision or board mismatch. Check the file before continuing.':parsed?.asus?'Exact X442UQ Rev 2.0 file match. Check physical markings.':rev?'Revision from the file or name. Verify against the PCB.':'Enter the printed board ID and revision for reference matching.';
   $('new').querySelector('button').disabled=!!(other||diff)
 }
 $('pcb').oninput=$('rev').oninput=checkID;checkID();
 $('new').onsubmit=async e=>{e.preventDefault();if(!$('model').value.trim())return;let c=fresh($('model').value.trim(),file);c.board=$('pcb').value.trim()||boardParts(c.name).name;c.rev=revision($('rev').value)||readRev(c.name);c.sym=$('fault').value;closeModal();try{await launch(c,parsed)}catch(err){failed(err)}}
}
function imageData(url){
 if(typeof url!=='string'||!/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(url)||url.length>16000000)bad('Invalid photo.');
 let img=new Image();img.src=url;return img.decode().then(()=>{if(img.naturalWidth*img.naturalHeight>64000000)bad('Use an image under 64 megapixels.');return img})
}
function validateCase(c){
 if(c.version!==2||!clean(c.name,80)||!symptoms.includes(c.sym)||!Array.isArray(c.photos)||c.photos.length!==2||typeof c.file!=='string')bad('Choose a RailTrace case backup.');
 clean(c.notes,20000);clean(c.board??'',80);clean(c.rev??'',16);
 for(let a of [c.records,c.points,c.bookmarks,c.links])if(!Array.isArray(a)||a.length>8000)bad();
 for(let p of c.points){if(!clean(p.name,60)||![0,1].includes(p.side)||!roles.includes(p.role)||![p.x,p.y].every(v=>Number.isFinite(v)&&v>=0&&v<=1))bad();clean(p.note,500)}
 for(let [i,j] of c.links)if(!c.points[i]||!c.points[j]||!Number.isInteger(i)||!Number.isInteger(j)||i===j)bad();
 for(let x of c.records){
  if(!Number.isInteger(x.index)||!['Stable','OL','Changing'].includes(x.kind)||!['Ω','kΩ','MΩ'].includes(x.unit)||![x.v,x.lead,x.res,x.time].every(v=>Number.isFinite(v)&&v>=0)||x.time>8640000000000000)bad();
  for(let val of [x.note,x.ground,x.net,x.sym])clean(val,1200)
 }
}
function manualRaw(c){
 const raw=Object.create(null);
 c.points.forEach((p,i)=>{let dim=dimensions(p.side);raw['P'+(i+1)]=[p.side,0,[[p.name,'',p.x*dim.w,p.y*dim.h,9]],'',p.note]});return raw
}
function dimensions(s){let img=photos[s];return {w:2400,h:img?2400*img.naturalHeight/img.naturalWidth:1500}}
function geometry(){
 if(manual){let dim=dimensions(side);bounds={...dim,x:dim.w/2,y:dim.h/2};return}
 let l=Infinity,r=-Infinity,t=-Infinity,b=Infinity;
 order=[...parts.values()].sort((a,b)=>(b.r-b.l)*(b.t-b.b)-(a.r-a.l)*(a.t-a.b));
 for(let a of order){l=Math.min(l,a.l);r=Math.max(r,a.r);t=Math.max(t,a.t);b=Math.min(b,a.b)}
 const m=Math.max(r-l,t-b)*.025;
 bounds={x:(l+r)/2,y:(t+b)/2,w:r-l+2*m,h:t-b+2*m};outline=new Path2D();outline.roundRect(l-m,b-m,bounds.w,bounds.h,m);if(asus){outline=new Path2D('M-135 155 L90 155 L90 35 L430 35 L430 -45 L940 -45 L940 290 L1540 290 L1540 154 L2090 154 L2090 40 L2540 40 L2540 280 L3480 280 L3480 110 L4210 110 L4210 -15 L5620 -15 L5620 88 L6190 88 L6190 -35 L8130 -35 L8270 105 L8270 2310 L8130 2450 L7460 2450 L7460 2280 L7040 2280 L7040 2410 L6490 2410 L6490 2310 L6300 2310 L5360 3250 L5360 4020 L5300 4020 L5300 5610 L5240 5670 L3220 5670 L3130 5580 L2390 5580 L2390 5430 L1510 5430 L1510 5550 L360 5550 L360 5210 L-135 5210 Z');}
}
function syncManual(){
 indexParts(manualRaw(current));let parent=all.map(p=>p.index);
 function root(i){while(parent[i]!==i)i=parent[i];return i}
 for(let [i,j] of current.links)parent[root(j)]=root(i);
 const group=new Map;for(let p of all){let id=root(p.index);if(!group.has(id))group.set(id,[]);group.get(id).push(p)}
 for(let list of group.values()){
  let id=list[0].index,ground=list.some(p=>current.points[p.index].role==='Ground');
  let name=ground?'GND':list.length>1?'Linked P'+(id+1):'Point '+(id+1);
  if(!nets.has(name))nets.set(name,[]);
  for(let p of list){p.net=name;nets.get(name).push(p)}
 }
 
 current.ground=all.find(p=>p.net==='GND')?.index??null;
 tests=all.filter(p=>p.net!=='GND'&&current.points[p.index].role!=='Observation').map(p=>({p,name:p.id,desc:current.points[p.index].role+' · Manually identified. Verify the pad and polarity on the physical board.'}));
}
function refreshTests(){
 if(manual){syncManual();return}
 tests=asus?asusProfile():[];
 for(let index of current.bookmarks){let p=all[index];if(p&&p.net!=='GND'&&!tests.some(t=>t.p===p))tests.push({name:p.part.ref+' · '+p.id,p,desc:'User-selected point. Check the net and confirm it is a safe, accessible rail pad.'})}
}
async function launch(c,parsed=null){
 validateCase(c);
 let board=c.file?(parsed||await parseFile(bytes(c.file))):null;
 if(board?.asus){
  if((c.board&&!['ASUSX442UQ','X442UQ','60NB0FG0MB1101'].includes(canonical(c.board)))||(c.rev&&revision(c.rev)!=='2.0'))bad('Board ID or revision conflicts with the X442UQ 2.0 file.');
  c.board='X442UQ';c.rev='2.0'
 }
 let imgs=await Promise.all(c.photos.map(url=>url?imageData(url):null));
 let total=board?Object.values(board.raw).reduce((n,a)=>n+a[2].length,0):c.points.length;
 if(c.records.some(x=>x.index<0||x.index>=total)||c.bookmarks.some(i=>!Number.isInteger(i)||i<0||i>=total))bad('Invalid saved point.');
 probePair=null;photos=imgs;current=c;c.board??=board?.asus?'X442UQ':boardParts(c.name).name;c.rev??=board?.asus?'2.0':boardParts(c.name).rev;records=c.records;sym=c.sym;manual=!board;asus=!!board?.asus;ready=false;rotation=0;flip=false;placing=false;mode='guide';markers.length=0;
 if(board){indexParts(board.raw);if(!Number.isInteger(current.ground)||all[current.ground]?.net!=='GND')current.ground=asus?pin('J6001',1).index:null;current.bookmarks=current.bookmarks.filter(i=>all[i].net)}
 refreshTests();choice=tests.length?0:-1;selected=asus&&sym!=='No power'?null:tests[0]?.p||null;
 side=selected?.part.side??all[0]?.part.side??0;net=selected?.net||'';geometry();document.body.className=manual?'manual':'board';
 $('boardtitle').textContent=c.name;$('boardtitle').title=c.name;$('type').textContent=manual?'Manual':board.kind;$('manualtools').hidden=!manual;$('layerbox').hidden=true;$('hint').hidden=true;
 $('addPoint').textContent='+ Point';$('panel').scrollTop=0;window.scrollTo(0,0);fit();update();persist()
}
function switchSide(s){side=s;placing=false;$('addPoint').textContent='+ Point';geometry();fit();update()}
$('back').onclick=home;
$('openBoard').onclick=()=>pick('.fz,.csv,.tsv,.txt,.kicad_pcb',async f=>{if(f.size>12000000)bad('File exceeds 12 MB.');const a=new Uint8Array(await f.arrayBuffer()),r=await parseFile(a);newCase(utf64(a),r.asus?'ASUS X442UQ Rev 2.0':r.model||f.name.replace(/\.[^.]+$/,''),r)});
$('noBoard').onclick=()=>newCase();
$('restore').onclick=()=>pick('.json',async f=>{if(f.size>54000000)bad('Backup exceeds 54 MB.');let c=JSON.parse(await f.text());validateCase(c);c.id=crypto.randomUUID();await launch(c)});
$('caseinfo').onclick=()=>{modal('Case notes & backup','<form id="caseForm"><label for="rename">Case name</label><input required maxlength="80" id="rename" value="'+esc(current.name)+'"><div class="duo"><div><label for="editBoard">Board ID</label><input id="editBoard" maxlength="80" value="'+esc(current.board)+'" '+(asus?"readonly":"")+'></div><div><label for="editRev">PCB revision</label><input id="editRev" maxlength="16" value="'+esc(current.rev)+'" '+(asus?"readonly":"")+'></div></div><label for="notes">Findings and repair history</label><textarea id="notes" rows="6" maxlength="20000">'+esc(current.notes)+'</textarea><button class="primary wide">Save changes</button></form>'+noteBox('A backup contains this case, including board data or photos, links and readings. Keep it private. Restore imports a separate copy.')+'<button class="outline wide" id="saveBackup">Export case backup</button>');
 function save(){if(!asus){current.board=$('editBoard').value.trim();current.rev=revision($('editRev').value)}current.name=$('rename').value.trim()||current.name;current.notes=$('notes').value;$('boardtitle').textContent=current.name;$('boardtitle').title=current.name;persist();update()}
 $('caseForm').onsubmit=e=>{e.preventDefault();save();closeModal()};$('saveBackup').onclick=()=>{save();backup(current)}
};
$('formats').onclick=()=>{modal('Supported formats','<h3>Boardview</h3>'+noteBox('Unencrypted FZ files using the ASUS two-stream layout, or text exports with A!REFDES and A!NET_NAME sections. KiCad text boards with named pads are supported. Other FZ variants, BRD and encrypted files may require conversion.')+'<h3>Pin tables</h3>'+noteBox('UTF-8 CSV or TSV with ref, pin, net, x, y, side. Optional radius and description. Use one row per pin, Top or Bottom, and the same coordinate units on both sides. Positive Y points up. Limit 12 MB and 60,000 pads.')+'<button id="template" class="outline wide">Download example CSV</button>'+noteBox('No file? Choose a manual case and attach JPEG, PNG or WebP photos. The app does not infer hidden traces or pin functions.'));$('template').onclick=()=>download(example,'RailTrace-example.csv','text/csv')};
$('help').onclick=()=>{modal('RailTrace help',noteBox('Use the printed board model and revision. With an imported board, search for a component or net, tap a pad and open Connections. Side labels follow file coordinates. Mirror or rotate to align connectors. Component shapes and board edges are approximate.')+noteBox('In manual mode, choose a side and add a photo first. Select + Point and tap the location. Mark a verified ground and a known supply point. Use Link points only for directly confirmed connections. Skip any unknown pad.')+noteBox('All diagnostics have a short-check guide. Measurements must come from your own meter. Back up your case using the folder button. The offline HTML contains only the app.')+'<p><a href="https://www.fluke.com/en-ph/learn/blog/digital-multimeters/how-to-measure-resistance" target="_blank" rel="noopener">Meter instructions</a> · <a href="https://www.asus.com/support/faq/1014276/" target="_blank" rel="noopener">ASUS troubleshooting</a></p><button class="outline wide gap" id="offline">Save offline tool</button>');$('offline').onclick=()=>download('<!doctype html>'+source,'RailTrace.html','text/html;charset=utf-8')};
