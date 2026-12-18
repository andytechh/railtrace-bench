function recent(t){return records.find(x=>x.index===t.p.index||t.alt&&x.index===t.alt.index)}
const statusOf=x=>x.kind==='OL'?'OL':x.kind==='Changing'?'Changing':x.v+' '+x.unit;
const delta=x=>x.v*({'Ω':1,'kΩ':1000,'MΩ':1000000}[x.unit])-x.lead;
const near=x=>x.kind==='Stable'&&delta(x)<=x.res+1e-10;
function safety(){return ready?'<div class="notice ok">'+icon('check')+'<div><b>Meter setup confirmed</b>Leads '+lead+' Ω · <button class="inline" id="resetMeter">Reset setup</button></div></div>':'<div class="notice">'+icon('shield')+'<div><b>Before measuring</b>Unplug the charger and disconnect the battery. Verify 0 V before switching to Ω.</div></div>'}
let resolution=.1;
function setup(){
 modal('Multimeter setup','<form id="setup"><h3>'+esc(current.name)+'</h3>'+noteBox('Match the printed board ID and component positions. Use a dry nonconductive surface. If the battery is swollen or damaged, stop and get service. Do not open the charger.')+
 '<div class="notice">'+icon('shield')+'<div><b>Resistance requires zero power</b>Unplug the charger and peripherals. Disconnect the internal battery and any other power source. Let stored charge dissipate. Never short pads to discharge them.</div></div>'+
 '<p>Black lead in COM, red in VΩ. Use DC volts first to verify 0 V at each target relative to ground. If unsure, stop. Only then switch to Ω.</p>'+
 '<label class="check"><input type="checkbox" required>I verified the board, target and ground, all power is disconnected and I will verify 0 V before each resistance test.</label>'+
 '<label for="lead">Probe tips touching (Ω)</label><input id="lead" required type="number" min="0" max="10" step="any" placeholder="Enter the stable reading">'+noteBox('Use the lowest suitable resistance range. If the tips read OL or fluctuate, check the leads and sockets first.')+
 '<label for="res">Smallest displayed step on that range (Ω)</label><input id="res" type="number" min="0.000001" max="1" step="any" required placeholder="e.g. 0.1 for a 0.2 Ω display">'+
 '<button class="primary wide">Locate '+esc(address(selected))+'</button></form>');
 $('setup').onsubmit=e=>{e.preventDefault();lead=+$('lead').value;resolution=+$('res').value;ready=true;closeModal();focus(selected);update();toast('Setup saved for this session. Select Record reading.')}
}
function reading(p){
 focus(p);
 const t=tests.find(t=>t.p===p||t.alt===p),alt=t&&t.alt&&(t.p===p?t.alt:t.p);
 modal('Record resistance','<form id="reading"><div class="row"><h2 class="mono">'+esc(p.part.ref)+' · Pin '+esc(p.id)+'</h2><span class="badge">'+sides[p.part.side]+'</span></div><h3 class="mono gap">'+esc(p.net)+'</h3>'+
 (t?noteBox(esc(t.desc)):noteBox('This is a custom point. There is no board-specific reference resistance for this net. Avoid probing fine or inaccessible pads.'))+
 '<div class="notice">'+icon('shield')+'<div>With all power disconnected, verify 0 V in DC mode. Switch to Ω. Black probe on confirmed board GND '+esc(groundLabel())+', red on the selected pad. Wait for the reading to settle. Do not touch two pads with one probe.</div></div>'+
 (alt?'<button type="button" class="inline" data-pin="'+alt.index+'">Locate alternate pad '+esc(address(alt))+'</button>':'')+
 '<label for="kind">Meter behavior</label><select class="wide" id="kind"><option>Stable</option><option value="Changing">Rising or unstable</option><option value="OL">OL / over range</option></select>'+
 '<div id="numbers"><label for="val">Displayed value, including leads</label><div class="row"><input type="number" id="val" step="any" required min="0" max="999999999" placeholder="Reading"><select id="unit" aria-label="Units"><option>Ω</option><option>kΩ</option><option>MΩ</option></select></div></div>'+
 '<label for="note">Notes (optional)</label><textarea id="note" rows="2" maxlength="1000" placeholder="What did you observe?"></textarea>'+
 '<label class="check"><input required type="checkbox">I independently verified this supply pad and ground, and confirmed 0 V before measuring.</label><button class="primary wide">Save reading</button></form>');
 $('kind').onchange=()=>{$('numbers').hidden=$('val').disabled=$('kind').value!=='Stable'};
 $('reading').onsubmit=e=>{
  e.preventDefault();let x={index:p.index,net:p.net,kind:$('kind').value,v:+$('val').value,unit:$('unit').value,note:$('note').value.trim(),time:Date.now(),sym,ground:groundLabel(),lead,res:resolution};
  records.unshift(x);persist();update();let next=sym==='No power'?tests.findIndex(y=>!recent(y)):-1;
  modal('Reading saved','<h2>'+esc(address(p))+' · '+esc(statusOf(x))+'</h2>'+feedback(x)+comparison(current,p,x)+(alt?'<button class="outline wide gap" data-pin="'+alt.index+'">Check '+esc(address(alt))+' on this net</button>':'')+
  (next>=0?'<button class="primary wide" data-test="'+next+'">Locate '+esc(tests[next].name)+'</button>':'')+
  '<button class="inline wide" id="review">Review readings</button>'+(!storage?noteBox('Browser storage unavailable. Export the log before leaving.'):''));
  $('review').onclick=review;
 }
}
function feedback(x){
 let known=asus&&tests.slice(0,5).some(t=>t.p.net===x.net);
 if(x.kind==='Changing')return noteBox('A changing reading may reflect capacitor charging or poor contact. Keep power disconnected, wait for a stable value and repeat. No conclusion yet.');
 if(x.kind==='OL')return noteBox('OL can mean over range or poor contact. Check the probes together, verify your ground and try auto range. This does not establish an open supply path.');
 let d=delta(x);
 let s=noteBox('Meter leads '+x.lead+' Ω · '+(d<0?'Reading below lead baseline. Recheck the setup.':'Approx. '+Number(d.toPrecision(5)).toLocaleString('en-US',{maximumSignificantDigits:5})+' Ω after subtracting leads.'));
 if(!known)return s+noteBox(near(x)?'Near or below the lead baseline. Keep power off. Confirm the target is not ground, repeat and compare with the same rail on a matching working board. CPU and GPU rails can normally read low. A low reading alone cannot identify a failed part.':'There is no reference resistance for this point. A higher reading cannot confirm that the rail works. Compare with a matching board.');
 if(near(x))return s+'<div class="notice">'+icon('shield')+'<div><b>Recheck before applying power</b>The value is within one display step of the lead baseline or lower. Confirm the pad is not GND and repeat at another pad on this rail. A persistent result can indicate a short. Keep the board unpowered and seek component-level diagnosis.</div></div>';
 return s+noteBox('Above the lead baseline by more than one display step. This cannot rule out a fault. Repeat unexpectedly low readings and compare with a known-good matching board before drawing a conclusion.')
}
function exportCSV(){
 let rows=[['Board','Time UTC','Component','Pin','Side','Net','Symptom','Ground','Meter','Displayed','Unit','Lead ohms','Resolution ohms','Notes']];
 for(let x of records){let p=all[x.index];rows.push([current.name,new Date(x.time).toISOString(),p.part.ref,p.id,sides[p.part.side],x.net,x.sym,x.ground,x.kind,x.kind==='Stable'?x.v:'',x.kind==='Stable'?x.unit:'',x.lead,x.res,x.note])}
 let fmt=v=>{let s=String(v);if(/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 download('\ufeff'+rows.map(row=>row.map(fmt).join(',')).join('\r\n'),'RailTrace-readings.csv','text/csv;charset=utf-8')
}
function logView(){
 modal('Reading log',noteBox(storage?'Readings stay in this browser. Save a CSV before clearing browser data or switching devices.':'Storage is unavailable. Export a CSV before closing this page.')+
 (records.length?'<div class="row gap"><button class="outline" id="railSummary">Review rails</button><button id="export" class="primary">'+icon('down')+'Export CSV</button></div>':'<h3>No readings yet</h3>'+noteBox('Select a power rail and set up your meter. You can also record readings from the Inspector.'))+
 records.map((x,i)=>'<div class="entry"><div class="row"><strong>'+esc(address(all[x.index]))+' · '+esc(statusOf(x))+'</strong><button aria-label="Remove reading '+(i+1)+'" class="icon" data-remove="'+i+'">'+icon('trash')+'</button></div><button class="inline mono" data-pin="'+x.index+'">'+esc(x.net)+'</button><p class="muted">'+esc(x.sym)+' · '+esc(x.ground)+'<br>'+new Date(x.time).toLocaleString()+' · Leads '+x.lead+' Ω</p><p>'+esc(x.note)+'</p><details><summary>Interpretation</summary>'+feedback(x)+comparison(current,all[x.index],x)+'</details></div>').join(''));
 if(records.length){$('railSummary').onclick=review;$('export').onclick=exportCSV}
 document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{let i=+b.dataset.remove;modal('Remove reading?',noteBox('Remove '+esc(address(all[records[i].index]))+' · '+esc(statusOf(records[i]))+' from this browser?')+'<div class="row"><button class="outline" id="cancel">Cancel</button><button class="primary" id="remove">Remove</button></div>');$('cancel').onclick=logView;$('remove').onclick=()=>{records.splice(i,1);persist();update();logView()}})
}
$('log').onclick=logView;$('log').setAttribute('aria-label','Reading log');
