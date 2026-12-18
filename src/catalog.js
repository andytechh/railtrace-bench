const catalog=[
 ['ASUS X442UQ','2.0','FZ · InfoSquad','https://academia.infosquad.com.ar/descarga/67904-asusx442uq-2-0/','60NB0FG0-MB1101'],
 ['ASUS X442UQ','2.0','FZ · EditAefa','https://editaefa.com/files/asus-x442uq-rev-2-0-boardview-fz-28ehr6fx/'],
 ['ASUS X542UQ X542UQR','2.0','FZ · Enginerys','https://enginerys.com/file/asus-x542uq-x542uqr-working-bios-100-5ac72f8530/'],
 ['ASUS Zenbook UX425UG UX425UQ','2.1','Archive · Enginerys','https://enginerys.com/file/asus-zenbook-ux425ug-ux425uq-rev2-1-huaqin-nb2567-pcb-mb-8ff2a0ceda/','NB2567'],
 ['Olimex TERES-I','','KiCad · OLIMEX','https://github.com/OLIMEX/DIY-LAPTOP','A64-TERES'],
 ['MNT Pocket Reform','','Open PCB designs · MNT','https://source.mnt.re/reform/pocket-reform'],
 ['PINE64 Pinebook Pro','','Schematic and silkscreen · PINE64','https://pine64.org/documentation/Pinebook_Pro/Further_information/Schematics_and_certifications/']
].map(([name,rev,format,url,board=''])=>({name,rev,format,url,board}));
function canonical(s){return String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'')}
function revision(s){return String(s||'').trim().toUpperCase().replace(/^R(?:EV(?:ISION)?)?\.?\s*(?=\d)/,'')}
function readRevisions(s){return [...String(s).matchAll(/(?:^|[^a-z0-9])r(?:ev(?:ision)?|(?=\.?\d+\.\d))[.\s:_-]*([a-z]?\d+(?:\.\d+)*[a-z]?|[a-z])\b/gi)].map(m=>m[1].toUpperCase())}
function readRev(s){const found=new Set(readRevisions(s));return found.size===1?[...found][0]:''}
function boardParts(s){
  let rev=readRev(s);let name=rev?s.replace(/\br(?:ev(?:ision)?|(?=\.?\d+\.\d))[.\s:_-]*[a-z0-9.]+/i,'').trim():s.trim();
  return {name,rev}
}
function revStatus(expected,entry){
  const revisions=new Set([...readRevisions(entry.name),revision(entry.rev)].filter(Boolean));
  if(revisions.size>1)return {label:'Multiple revisions · Check listing',rank:1};
  const actual=[...revisions][0];
  if(!expected||!actual)return {label:actual?'Rev '+actual:'Revision unknown',rank:1};
  return revision(expected)===actual?{label:'Rev '+actual+' matches',rank:0}:{label:'Different rev '+actual,rank:2}
}
function safeSource(link){
 try{const url=new URL(link);return url.protocol==='https:'&&['enginerys.com','www.enginerys.com','t.me','editaefa.com','academia.infosquad.com.ar','source.mnt.re','github.com','pine64.org'].includes(url.hostname)?url.href:''}catch{return ''}
}
function renderSources(items,rev){
 return items.map(b=>({...b,...revStatus(rev,b)})).sort((a,b)=>a.rank-b.rank).map(b=>{
  const link=safeSource(b.url);
  const label='<span>'+esc(b.name)+'<small>'+esc([b.board,b.format].filter(Boolean).join(' · '))+'</small></span><span class="tag t'+b.rank+'">'+esc(b.label)+'</span>';
  if(b.id)return '<button class="sourceRow" data-case="'+esc(b.id)+'">'+label+'</button>';
  return link?'<a class="sourceRow" target="_blank" rel="noopener noreferrer" href="'+esc(link)+'">'+label+'</a>':''
 }).join('')
}
function lookup(query,rev){
 const q=canonical(query);
 const saved=[...library.values()].map(c=>({name:c.name,rev:c.rev,board:c.board,format:'Saved case',id:c.id}));
 const entries=[...saved,...catalog].filter(b=>canonical(b.name+' '+b.board).includes(q)||canonical(query).includes(canonical(b.name)));
 const external=encodeURIComponent(query);
 modal('Find a board','<h2>'+esc(query)+(rev?' · Rev '+esc(rev):'')+'</h2>'+noteBox('Compare the board number and revision printed on the PCB. A matching filename alone cannot verify a board.')+
  '<div id="catalogHits">'+(renderSources(entries,rev)||noteBox('No matching saved cases or built-in listings.'))+'</div>'+
  '<div class="sub">External search</div><div id="extHits"></div>'+
  '<button class="primary wide" id="external">Search Enginerys</button>'+noteBox('Online search sends only the board query. Listings can include firmware or archives. Verify the contents, access terms and format. Open only trusted data files.')+
  '<p class="outlinks"><a href="https://www.google.com/search?q='+external+'%20boardview%20site%3Aenginerys.com" target="_blank" rel="noreferrer">Enginerys via Google</a> · <a href="https://www.google.com/search?q='+external+'%20boardview%20file%20%28site%3Aeditaefa.com%20OR%20site%3Alaptop-dz.com%20OR%20site%3Aacademia.infosquad.com.ar%29" target="_blank" rel="noreferrer">More catalogs</a></p>'+
  '<div class="duo gap"><button class="outline" id="importFound">Open file</button><button class="outline" id="noResult">Manual case</button></div>');
 $('catalogHits').onclick=e=>{const id=e.target.closest('[data-case]')?.dataset.case;if(id){closeModal();launch(library.get(id)).catch(failed)}};
 $('noResult').onclick=()=>newCase('',query+(rev?' Rev '+rev:''));
 $('importFound').onclick=()=>{closeModal();$('openBoard').click()};
 $('external').onclick=async e=>{
  let area=$('extHits'),b=e.currentTarget;b.disabled=true;b.textContent='Searching…';
  try{
   const url=location.protocol==='file:'?'https://enginerys.com/api/search.json?q=':'/api/boards?q=';
   const res=await fetch(url+external,{signal:AbortSignal.timeout(8500)});
   if(!res.ok)throw Error();
   const data=await res.json();const rows=Array.isArray(data?.results)?data.results.filter(x=>x.name&&safeSource(x.url)).map(x=>({name:x.name,url:x.url,format:x.format,board:x.board,rev:x.rev})):[];
   area.innerHTML=renderSources(rows,rev)||noteBox('No linked results returned. Try a shorter board number or the catalog links below.')
  }catch{area.innerHTML=noteBox('The index is unavailable. Use the catalog links below or open your own file.')}
  finally{b.disabled=false;b.textContent='Search Enginerys again'}
 }
}
$('boardFinder').onsubmit=e=>{
 e.preventDefault();let {name,rev}=boardParts($('boardQuery').value);
 if(canonical(name).length<3)return toast('Enter at least three letters or numbers.');
 lookup(name,revision($('revision').value)||rev)
};
