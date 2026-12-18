const playbooks={
 'No power':['Check for a damaged jack, cable, liquid or scorching. A dead adapter or open input can mimic a short.','Start at a confirmed positive input pad on the board. Compare the system supply next, then verified standby outputs. Never guess polarity at a connector.','If no repeatable low reading appears, have the adapter, input protection and standby sequence checked.'],
 'Battery not charging':['Inspect the original adapter, port and battery connector. Stop if the battery is swollen or damaged.','Check a verified adapter input pad, then the main system supply. Never measure resistance on a battery pack or powered connector.','A battery, connector or charger control issue may remain even with normal resistance. Request a charge-path check.'],
 'Power on, no display':['Record whether the fan or power light responds. Never disconnect the screen cable with power attached.','Use a documented display supply test pad if available. Never probe the fine display connector or guess which pin carries power. Skip this check if no pad is verified.','If resistance is inconclusive, a technician can check memory, display cable, panel and startup sequence.'],
 'Unexpected shutdown':['Note when it cuts out. Check vents, fan obstruction, corrosion and charger damage with power removed.','Check a known input or system supply pad. A heat-related or intermittent fault may have no unusual cold resistance. Avoid processor core rails.','A thermal or intermittent supply problem may need monitored testing by a technician.'],
 'USB port fault':['Inspect the empty port for bent contacts or debris. Do not insert a probe into a USB or USB-C connector.','Only use a verified board-side USB supply pad. Never guess USB-C pins or apply external voltage. A shared supply can include several ports.','A damaged connector, supply switch or data line may need inspection even when supply resistance appears normal.']
};
const symptoms=Object.keys(playbooks);
const groundLabel=()=>current.ground!=null&&all[current.ground]?address(all[current.ground]):'Verified board ground';
const valid=p=>p&&p.net&&!/^(GND|AGND|PGND|DGND|VSS|NC|N\/C|NO_CONNECT)$/i.test(p.net)&&(!manual||current.points[p.index].role!=='Observation');
function choose(i,locate=true){
 if(!tests[i])return;choice=i;selected=tests[i].p;net=selected.net;side=selected.part.side;mode='guide';reveal();geometry();if(locate)focus(selected);else fit();update()
}
function guideView(){mode='guide';reveal();update()}
function learn(){
 const [first,target,next]=playbooks[sym];
 modal('Short check · '+sym,'<h3>1. Inspect before testing</h3>'+noteBox(first+' Stop for wet, burnt or damaged parts. Do not open the adapter or bridge a fuse.')+
 '<h3>2. Isolate every power source</h3>'+noteBox('Unplug the adapter and peripherals. Disconnect the internal battery and any other power. Allow stored charge to dissipate. Never short pads to discharge them. If you cannot isolate power safely, stop.')+
 '<h3>3. Identify both probes</h3>'+noteBox(target)+
 '<div class="probes"><p><b>COM</b> Black on '+esc(current.ground!=null?groundLabel():'a verified ground pad')+'</p><p><b>VΩ</b> Red on '+(valid(selected)?esc(address(selected))+' · '+esc(net)+' only if confirmed suitable':'a verified rail pad')+'</p></div>'+
 noteBox('A highlighted pad only shows selection. Match it to the actual board and verify its function. For an unknown board, use service documentation or a known-good reference. Without that evidence, keep the point as an observation.')+
 '<h3>4. Check voltage first</h3>'+noteBox('Use DC volts and confirm 0 V between these points. Stop if voltage remains. Lift the probes, switch to Ω, touch tips together and note the lead resistance and smallest display step. Then measure from ground to the rail. Let it settle.')+
 '<h3>5. Interpret and retest</h3><ul><li>Near the lead reading and stable? Keep power off. Check the probe placement and repeat at a second verified point on the same rail. Low resistance can be normal on CPU and GPU rails.</li><li>Rising or changing? Wait for the reading to settle and recheck probe contact.</li><li>OL? Verify the range, ground and lead contact. A higher reading cannot prove the rail works.</li></ul>'+
 noteBox('One beep cannot identify a shorted part. Parallel components share the reading. Inspect the linked parts, then seek board-level service if the low reading persists. Avoid voltage injection or removing parts.')+noteBox(next)+'<button class="primary wide" id="doneHelp">Return to case</button>');
 $('doneHelp').onclick=closeModal
}
function testList(){
 let done=tests.filter(recent).length;
 let text='<div class="row"><h3>'+(asus?'Power rail checks':'My test points')+'</h3><small>'+done+' of '+tests.length+'</small></div>';
 if(!tests.length)text+=noteBox(manual?'Select Photo or use the grid. Add a verified ground and a verified supply point with + Point. Use Observation for anything uncertain.':'Select a verified rail pad and choose Add to checks in Inspector. Pin names alone do not confirm the function of a supply.');
 else text+='<div class="track">'+tests.slice(0,60).map(t=>'<b class="'+(recent(t)?'done':'')+'"></b>').join('')+'</div>'+tests.map((t,i)=>{let r=recent(t);return '<button class="step '+(t.p===selected?'active':'')+'" data-test="'+i+'"><span class="num '+(r?'done':'')+'">'+(r?'✓':i+1)+'</span><span><strong>'+esc(t.name)+'</strong><small>'+esc(asus&&i<5?address(t.p):t.p.net)+'</small></span>'+(r?'<span class="val">'+esc(statusOf(r))+'</span>':icon('target'))+'</button>'}).join('');
 return text
}
function update(){
 if(!current)return;
 $('coach').classList.toggle('active',mode==='coach');
 if(probePair&&probePair.red!==selected)probePair=null;
 $('count').textContent=records.length;
 $('guide').classList.toggle('active',mode==='guide');$('inspect').classList.toggle('active',mode==='inspect');
 document.querySelector('.stats').textContent=manual?all.length+' points · '+current.links.length+' links':parts.size.toLocaleString()+' parts · '+nets.size.toLocaleString()+' nets';
 if(mode==='coach')return showCoach();
 const guide=mode==='guide',id=selected?.index;
 let body=guide?'<div class="sym">'+icon('bolt')+'<select id="sym" aria-label="Symptom">'+symptoms.map(t=>'<option '+(t===sym?'selected':'')+'>'+t+'</option>').join('')+'</select></div>':'';
 body+='<button class="shortHelp wide" id="shortHelp">'+icon('meter')+'How to test for a short</button>';
 if(guide)body+=noteBox(playbooks[sym][1])+safety();
 if(valid(selected))body+='<button class="wide probeBtn" id="probeBtn">'+icon('target')+'Show probe placement</button>'+pairControls();
 if(selected)body+='<button class="outline wide connect" id="graph">'+icon('layers')+'Connections · '+esc(selected.part.ref)+'</button>';
 if(guide){
  body+=(asus&&sym!=='No power'?'<details><summary>General power checks</summary>'+noteBox('These are the general no-power checks. Verify relevance to this symptom before measuring.')+testList()+'</details>':testList())+(asus?'<button class="inline gap" id="path">View adapter input path</button>':'');
  if(!manual&&!asus){
   let candidates=[...nets.keys()].filter(n=>/VIN|DC_?IN|ADP_IN|DCJACK|AC_BAT|\+3V|\+5V|VCC|VBUS|LCD_V|B\+/i.test(n)).slice(0,25);
   if(candidates.length)body+='<details open><summary>Supply names in file</summary>'+noteBox('Name matches only. Verify the purpose and location of each pad before selecting a test point.')+candidates.map(n=>'<button class="linkrow" data-pin="'+nets.get(n)[0].index+'">'+esc(n)+'<small>'+nets.get(n).length+' pads</small></button>').join('')+'</details>'
  }
  if(manual&&all.length)body+='<details open><summary>All points</summary>'+connectionRows(all)+'</details>';
  if(records.length)body+='<button class="outline wide" id="summary">Review readings</button>'
 }else if(selected){
  if(!manual&&valid(selected)&&!tests.slice(0,asus?5:0).some(t=>t.p===selected))body+='<button class="inline" id="bookmark">'+(current.bookmarks.includes(id)?'Remove from checks':'Add to checks')+'</button>';
  if(!manual&&net==='GND')body+='<button class="inline" id="ground">Use this ground reference</button>';
  body+=manual?manualInspector():connections()
 }else body+=noteBox('Add a point to begin inspection.');
 $('panel').innerHTML=body;
 let measure=valid(selected)&&(!manual||current.ground!=null);
 $('foot').innerHTML='<button class="primary wide" id="action">'+icon('meter')+(measure?(ready?'Record reading':'Set up multimeter'):manual?(current.ground==null?'Add ground reference':'Add test point'):'Choose a supply pad')+'</button>';
 $('action').onclick=()=>{
  if(!measure){if(manual){if(!placing)startPoint()}else{input.focus();find()}return}
  if(!ready)setup();else reading(selected)
 };
 wirePair();$('shortHelp').onclick=learn;if($('probeBtn'))$('probeBtn').onclick=probeGuide;
 if($('graph'))$('graph').onclick=()=>connectionMap(selected);
 if($('sym'))$('sym').onchange=e=>{sym=e.target.value;ready=false;if(asus){selected=sym==='No power'?tests[0].p:null;net=selected?.net||'';choice=selected?0:-1;fit()}persist();update();learn()};
 if($('resetMeter'))$('resetMeter').onclick=()=>{ready=false;update()};
 if($('path'))$('path').onclick=pathView;
 if($('summary'))$('summary').onclick=review;
 if($('center'))$('center').onclick=()=>focus(selected);
 for(let key of ['morePins','moreNet'])if($(key))$(key).onclick=()=>{let y=$('panel').scrollTop;if(key==='morePins')limitPins+=100;else limitNet+=100;update();$('panel').scrollTop=y};
 if($('link'))$('link').onclick=linkPoints;
 if($('editPoint'))$('editPoint').onclick=()=>{switchSide(selected.part.side);newPoint(selected.x,selected.y,id)};
 if($('ground'))$('ground').onclick=()=>{current.ground=id;ready=false;persist();toast('Ground reference selected. Verify it on your board.')};
 if($('bookmark'))$('bookmark').onclick=()=>{if(current.bookmarks.includes(id))current.bookmarks=current.bookmarks.filter(x=>x!==id);else current.bookmarks.push(id);refreshTests();persist();guideView()};
 draw()
}
$('guide').onclick=guideView;$('inspect').onclick=()=>selected?inspect(selected,false):guideView();
function review(){
 const latest=records.filter((x,i)=>records.findIndex(z=>z.index===x.index)===i);
 modal('Reading review',noteBox('Latest result at each point. This is a resistance screen only. A shared low reading does not identify a failed component.')+latest.map(x=>'<details open><summary>'+esc(address(all[x.index]))+' · '+esc(statusOf(x))+'</summary>'+feedback(x)+'<button class="inline" data-pin="'+x.index+'">Locate point</button></details>').join('')+noteBox(playbooks[sym][2])+'<button id="toLog" class="primary wide">Reading log</button>');$('toLog').onclick=logView
}
document.addEventListener('click',e=>{if(e.target.closest('[data-view]')){closeModal();inspect(parts.get(e.target.closest('[data-view]').dataset.view).pins[0])}});
async function init(){try{for(let c of await caseStorage('getAll'))library.set(c.id,c)}catch{storage=false}home()}
window.addEventListener('DOMContentLoaded',init);
function cover(){
 const c=$('art').getContext('2d');c.translate(500,270);c.rotate(-.28);c.scale(1.22,1.22);
 function rect(x,y,w,h,col,r=4){c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 function pad(x,y,r,color){c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=color;c.fill()}
 rect(-500,-500,1200,1000,'#0d3540');
 for(let i=0;i<16;i++){
  c.beginPath();c.moveTo(-500,i*17-225);c.lineTo(-210-i*7,i*17-225);c.lineTo(-156-i*7,i*17-171);c.lineTo(320-i*5,i*17-171);c.lineTo(441-i*5,i*17-292);c.lineTo(680,i*17-292);c.strokeStyle='#18525a';c.lineWidth=4;c.stroke();
  pad(-156-i*7,i*17-171,5,'#548786')
 }
 function chip(x,y,n,angle){
  c.save();c.translate(x,y);c.rotate(angle);let a=n*7;
  for(let j=0;j<4;j++){for(let i=0;i<n;i++){rect(i*14-a+3,-a-23,8,27,'#eab367',2);rect(i*14-a+3,-a-11,8,16,'#a8bdba',1)}c.rotate(Math.PI/2)}
  rect(-a,-a,a*2,a*2,'#061723',10);rect(-a+5,-a+5,a*2-10,a*2-10,'#172f3e',8);pad(-a+19,-a+19,6,'#6d8287');
  c.restore()
 }
 chip(30,-40,15,0);chip(370,165,8,0);chip(-295,125,8,0);chip(375,-216,12,0);
 for(let [x,y,n] of [[-207,-200,7],[202,-163,7],[286,-43,4],[-97,117,3],[450,-33,4],[-440,-130,8]]){
  for(let i=0;i<n;i++){rect(x,y+i*28,50,18,'#061d2a');rect(x+8,y+i*28+2,32,14,'#526268');rect(x,y+i*28,11,18,'#dfb87b',2);rect(x+39,y+i*28,11,18,'#dfb87b',2)}
 }
 for(let [x,y] of [[-184,87],[333,-60],[212,97]]){
  pad(x,y,21,'#18756c');pad(x,y,13,'#4ce6c5');pad(x,y,5,'#0c3139')
 }
 c.beginPath();c.moveTo(-184,87);c.lineTo(-137,134);c.lineTo(175,134);c.lineTo(212,97);c.lineTo(333,-24);c.lineTo(333,-60);c.setLineDash([9,7]);c.strokeStyle='#6af0d8';c.lineWidth=3;c.stroke();
 c.translate(212,97);c.rotate(.28);c.setLineDash([]);c.beginPath();c.arc(0,0,32,0,7);c.strokeStyle='#ffcc69';c.lineWidth=2;c.stroke();pad(0,0,10,'#ffcc69');
 rect(-37,44,75,30,'#ffcc69',6);c.font='bold 17px monospace';c.textAlign='center';c.fillStyle='#102332';c.fillText('TP1',0,65)
}
cover()
