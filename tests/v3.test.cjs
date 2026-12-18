const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const boards=require('../api/boards.js');
const read=name=>fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8');
const code=['files','catalog','knowledge','meter','coach','probes'].map(read).join('\n');
const ctx=vm.createContext({$:()=>({setAttribute(){}}),window:{addEventListener(){}},URL,TextDecoder,
  symptoms:['No power'],esc:String,manual:true,atob,btoa});
vm.runInContext(code,ctx);

test('KiCad imports board metadata, rotated pad, duplicate pin names and both sides',async()=>{
 const data=`(kicad_pcb (title_block (title "Demo PCB") (rev "2.0")) (net 1 "GND")
 (footprint "Jack" (at 10 20 90) (property "Reference" "J1") (layer "F.Cu")
 (pad "1" smd rect (at 2 0) (size 2 2) (net 1))
 (pad "1" smd rect (at 3 0) (size 2 2) (net 1)))
 (module Test (layer B.Cu) (at 10 21) (fp_text reference TP1)
 (pad 1 smd rect (at 0 0) (size 1 1) (net 2 "VIN"))))`;
 const b=await ctx.parseFile(new TextEncoder().encode(data));
 assert.equal(b.rev,'2.0');assert.equal(b.model,'Demo PCB');
 assert.equal(b.raw.TP1[0],1);assert.equal(b.raw.J1[0],0);
 assert.equal(b.raw.J1[2][1][0],'1#2');
 assert.deepEqual([...b.raw.J1[2][0]],['1','GND',400,-720,40]);
 assert.throws(()=>ctx.kicad(data.slice(0,-1)),/Truncated/);
});
test('Revision matching distinguishes incorrect and unknown identities',()=>{
 const d=ctx.boardParts('X442UQ Rev 2.0');
 assert.equal(ctx.boardParts('Asus X442UQ r2.0').rev,'2.0');
 assert.equal(ctx.boardParts('R512').rev,'');
 assert.equal(d.name,'X442UQ');assert.equal(d.rev,'2.0');
 assert.equal(ctx.revStatus('2.0',d).rank,0);
 assert.equal(ctx.revStatus('2.1',d).rank,2);
 assert.equal(ctx.revStatus('2.0',{}).rank,1);
 assert.equal(ctx.sameBoard(d,d),false);
});
test('Mixed revisions never inherit a match from the first listed model',()=>{
 const entry={name:'X442UF R2.0&X442UQ R2.1'};
 assert.equal(ctx.revStatus('2.0',entry).rank,1);
 assert.equal(ctx.revStatus('2.1',entry).rank,1);
 assert.equal(ctx.revStatus('2.0',{name:'Demo Rev 2.1',rev:'2.0'}).rank,1);
 assert.equal(ctx.revStatus('2.0',{name:'Demo Rev 2.0',rev:'2.0'}).rank,0);
 assert.equal(ctx.readRev(entry.name),'');
});
test('Reference imports discard private fields and compare only identical point, PCB and revision',()=>{
 const b={board:'AB-23',rev:'2.0'};
 const x=ctx.cleanEntry({...b,schema:'rt3',type:'reference',title:'VIN',ohms:60,detail:'test',file:'raw',photos:['private']});
 assert.equal(x.file,undefined);assert.equal(x.photos,undefined);
 assert.throws(()=>ctx.cleanEntry({...x,ohms:-1}));
 assert.throws(()=>ctx.cleanEntry({...x,rev:''}));
 ctx.x=x;vm.runInContext('shelf=[x,{...x,ohms:40}]',ctx);
 const v={kind:'Stable',v:.051,unit:'kΩ',lead:1};
 assert.match(ctx.comparison(b,{id:'VIN'},v),/Median 50 Ω.*0.0%/);
 assert.equal(ctx.comparison(b,{id:'GND'},v),'');
 assert.equal(ctx.comparison({...b,rev:'2.1'},{id:'VIN'},v),'');
 assert.equal(ctx.comparison({...b,board:'AB-24'},{id:'VIN'},v),'');
 const share=ctx.utf64(new TextEncoder().encode(JSON.stringify(x)));
 assert.deepEqual(JSON.parse(vm.runInContext('decode',ctx)(ctx.bytes(share))),{...x});
});
test('Bench report prioritizes repeat evidence and respects lead, unit and ground changes',()=>{
 const x={index:1,unit:'Ω',kind:'Stable',v:.2,lead:.2,res:.1,ground:'GND',net:'VIN'};
 const results=ctx.summarize([{...x,index:2,kind:'OL'},x,x,{...x,index:3,unit:'MΩ'}]);
 assert.equal(results[0].repeats,2);assert.equal(results[1].priority,2);
 assert.equal(results[2].priority,3);
 assert.equal(ctx.summarize([x,{...x,ground:'other'}])[0].repeats,1);
 assert.equal(ctx.summarize([{...x,v:0}])[0].priority,1);
});
test('Metadata search restricts hosts, executable downloads, duplicates and non-board entries',()=>{
 const r={name:'Demo PCB',url:'/file/demo/'};
 const rows=boards.normalize({results:[r,r,{name:'Demo NORMAL',format:'bin',url:'/file/bin-only/'},{...r,url:'https://example.org/'},{...r,url:'/abc.exe'},{name:'BIOS',url:'/file/firmware'}]});
 assert.equal(rows.length,1);assert.equal(rows[0].url,'https://enginerys.com/file/demo/');
});
test('Online search rejects unsupported payloads before fetching',async()=>{
 let status;
 await boards({method:'GET',query:{q:'https://other.site/'}},{status(n){status=n;return this},json(){}});
 assert.equal(status,400);
});
