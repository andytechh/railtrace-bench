const bad=(msg='This file does not match a supported board format.')=>{throw new Error(msg)};
const clean=(s,n=140)=>{if(typeof s!=='string'||s.length>n||/[\x00-\x08]/.test(s))bad('Invalid text field.');return s.trim()};
const coord=s=>{if(s==null||!String(s).trim()||!Number.isFinite(+s)||Math.abs(+s)>1e8)bad('Missing or invalid pad coordinate.');return +s};
const toSide=s=>{s=clean(s).toUpperCase();if(['YES','BOTTOM','B','BOT','1'].includes(s))return 1;if(['NO','TOP','T','0'].includes(s))return 0;bad('Use Top or Bottom in the side column.')};
const decode=a=>new TextDecoder().decode(a);
function utf64(a){let s='';for(let i=0;i<a.length;i+=24576)s+=btoa(String.fromCharCode(...a.subarray(i,i+24576)));return s}
function bytes(s){if(typeof s!=='string'||s.length>17000000)bad();return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
async function inflate(a){
 if(!window.DecompressionStream)bad('Use a current Chrome, Edge, Firefox or Safari browser to open FZ files.');
 let reader=new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate')).getReader(),arr=[],total=0;
 for(;;){let {value,done}=await reader.read();if(done)break;total+=value.length;if(total>24000000){await reader.cancel();bad('Expanded board exceeds 24 MB.')}arr.push(value)}
 return new Blob(arr).text()
}
function tableLine(s,sep){
 let cols=[],v='',q=false;
 for(let i=0;i<s.length;i++){let c=s[i];if(c==='"'){if(q&&s[i+1]==='"'){v+='"';i++}else q=!q}
 else if(c===sep&&!q){cols.push(v.trim());v=''}else v+=c}
 if(q)bad('Unclosed CSV quote. Use one line per pad.');cols.push(v.trim());return cols
}
function parsePads(text,bom=''){
 const raw=Object.create(null),ids=new Set(),lines=text.trim().split(/\r?\n/),fz=lines[0].startsWith('A!REFDES!'),sep=lines[0].includes('\t')?'\t':',';
 let cols,section,largest=-Infinity,smallest=Infinity;
 function add(ref,id,net,x,y,r,side,desc){
  ref=clean(ref,70);id=clean(id,60);net=clean(net,180);if(!ref||!id)bad('Every row needs a reference and pin identifier.');
  const key=JSON.stringify([ref,id]);if(ids.has(key))bad('Duplicate pin '+ref+' / '+id+'.');ids.add(key);
  if(ids.size>60000)bad('Maximum 60,000 pads per case.');
  if(!raw[ref])raw[ref]=[side,0,[],'',clean(desc||'',500)];
  if(raw[ref][0]!==side)bad('Inconsistent side for '+ref);
  x=coord(x);y=coord(y);largest=Math.max(largest,x,y);smallest=Math.min(smallest,x,y);
  const radius=r?coord(r):0;if(radius<0)bad('Invalid pad radius.');
  raw[ref][2].push([id,net,x,y,radius])
 }
 for(let i=0;i<lines.length;i++){
  let s=lines[i].trim();if(!s)continue;
  if(fz){
   const a=s.split('!');
   if(a[0]==='A'){cols=a;section=a[1];continue}
   if(a[0]!=='S')continue;
   const get=k=>a[cols.indexOf(k)];
   if(section==='REFDES'){let ref=clean(get('REFDES'),70);raw[ref]=[toSide(get('SYM_MIRROR')),Number(get('SYM_ROTATE'))||0,[],'','']}
   else if(section==='NET_NAME'){
    let ref=clean(get('REFDES'),70);if(!raw[ref])bad('Pad references an unknown part.');
    add(ref,get('PIN_NAME')||get('PIN_NUMBER'),get('NET_NAME'),get('PIN_X'),get('PIN_Y'),get('RADIUS'),raw[ref][0])
   }
  }else{
   let a=tableLine(s,sep);
   if(!i){cols=a.map(x=>x.toLowerCase());if(!['ref','pin','net','x','y','side'].every(k=>cols.includes(k)))bad('Expected ref, pin, net, x, y and side columns. Download a sample under Supported formats.');continue}
   let get=k=>a[cols.indexOf(k)];add(get('ref'),get('pin'),get('net'),get('x'),get('y'),get('radius'),toSide(get('side')),get('description'))
  }
 }
 if(!ids.size)bad('No usable pads found.');
 for(const [key,a] of Object.entries(raw)){
  if(!a[2].length){delete raw[key];continue}
  for(const p of a[2])if(!p[4])p[4]=Math.max(.001,(largest-smallest)/300)||1;
 }
 for(let s of bom.split(/\r?\n/).slice(2)){
  let [pn,desc,qty,refs]=s.split('\t');if(!refs)continue;
  for(let ref of refs.trim().split(/\s+/))if(raw[ref]){raw[ref][3]=pn.slice(0,100);raw[ref][4]=desc.slice(0,500)}
 }
 return raw
}
async function parseFile(a){
 if(a.length>12000000||a.length<12)bad('Select a supported board file up to 12 MB.');
 let text,bom='',kind='Pin table',asus=false;
 if(a[4]===120&&a[3]===0){
  let view=new DataView(a.buffer,a.byteOffset,a.byteLength),end=a.length-4-view.getUint32(a.length-4,true);
  if(end<9||end+8>a.length||view.getUint32(end,true)!==end+4)bad('Unsupported FZ container. Try an exported pin table or manual mode.');
  text=await inflate(a.slice(4,end));bom=await inflate(a.slice(end+8,-4));
  if(!text.startsWith('A!REFDES!'))bad();
  let digest=await crypto.subtle.digest('SHA-256',a);asus=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')==='d6dec9e11e6c9c93ca7a1cfd6c3e2a11da338aa5363d30b6f7866ccecdfac6aa';
 }else text=decode(a);
 if(text.startsWith('A!REFDES!'))kind='FZ';
 if(text.includes('\0'))bad('This binary variant is unsupported. Use a pin table or manual mode.');
 return {raw:parsePads(text,bom),kind,asus,model:bom.split('|')[0].slice(0,80)}
}
const example='ref,pin,net,x,y,side,radius,description\nJ1,1,GND,40,80,Top,9,Example connector\nJ1,2,VIN,40,120,Top,9,Example connector\nC1,1,VIN,120,120,Top,6,Example capacitor\nC1,2,GND,120,90,Top,6,Example capacitor\nTP1,1,VIN,100,40,Bottom,5,Example test pad\n';
