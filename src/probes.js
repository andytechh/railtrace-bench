let probePair=null;
function groundCandidates(p){
  return (nets.get('GND')||[]).filter(a=>a!==p&&(!manual||current.points[a.index].role==='Ground')).sort((a,b)=>
    Number(b.part.side===p.part.side)-Number(a.part.side===p.part.side) ||
    Number(b.part===p.part)-Number(a.part===p.part) ||
    Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))
}
function probeGuide(){
  const red=selected,options=groundCandidates(red),ref=all[current.ground];
  if(!options.length)return modal('Ground required',noteBox('There is no identified GND pad. Mark a verified Ground point on your photo, or use a board file with ground labels. Do not guess a pad.'));
  const picks=[...new Set([...(options.includes(ref)?[ref]:[]),...options.slice(0,80)])];
  modal('Probe placement','<div class="meterArt"><svg viewBox="0 0 420 165" role="img" aria-label="Black probe plugs into COM. Red probe plugs into VΩ.">'+
    '<path d="M185 119 C170 188 45 159 54 90" fill="none" stroke="#101b2a" stroke-width="5"/><path d="M235 119 C250 188 375 159 366 90" stroke="#e33d4e" fill="none" stroke-width="5"/>'+
    '<rect x="149" y="8" width="122" height="130" rx="15" fill="#293a49"/><rect x="158" y="17" width="104" height="36" rx="6" fill="#cae5d3"/><text x="210" y="42" text-anchor="middle" font-size="21" fill="#122637">Ω</text>'+
    '<circle cx="210" cy="79" r="19" fill="#0e1720" stroke="#7896a2"/><path d="M210 65v9" stroke="#d6ffff" stroke-width="3"/>'+
    '<g fill="#fff" text-anchor="middle" font-size="12" font-weight="bold"><text x="185" y="113">COM</text><text x="235" y="113">VΩ</text></g><circle cx="185" cy="124" r="7" fill="#090c12"/><circle cx="235" cy="124" r="7" fill="#fa495b"/>'+
    ['#162332','#e33d4e'].map((color,i)=>'<g transform="translate('+(i?366:54)+' 0)"><path d="M0 15v38" stroke="#80919a" stroke-width="4"/><rect x="-9" y="42" width="18" height="62" rx="8" fill="'+color+'"/><rect x="-14" y="45" width="28" height="6" rx="3" fill="'+color+'"/></g>').join('')+'</svg></div>'+
    '<label for="blackPad">Black probe · COM · GND</label><select class="wide" id="blackPad">'+picks.map(p=>'<option value="'+p.index+'">'+esc(address(p))+' · '+sides[p.part.side]+'</option>').join('')+'</select>'+
    '<label>Red probe · VΩ</label><div class="redTarget">'+esc(address(red))+' · '+esc(red.net)+' · '+sides[red.part.side]+'</div>'+
    noteBox('Check the actual pad and board revision first. Ground options come from labeled pads and may be inaccessible. To use another GND, select it in Inspector. Disconnect all power, verify 0 V in DC mode, then switch to Ω.')+
    '<button class="primary wide" id="pairShow">Show on board</button>');
  $('pairShow').onclick=()=>{
    const black=all[+$('blackPad').value];if(!picks.includes(black))return;
    if(current.ground!==black.index)ready=false;
    current.ground=black.index;probePair={black,red};persist();closeModal();update();framePair()
  }
}
function framePair(){
  const {red,black}=probePair;
  side=red.part.side;geometry();rotation=0;flip=false;
  if(red.part.side!==black.part.side){focus(red);return}
  cx=(red.x+black.x)/2;cy=(red.y+black.y)/2;
  const pad=Math.max(15,black.r,red.r);
  const scale=Math.min((w-155)/(Math.abs(red.x-black.x)+4*pad),(h-222)/(Math.abs(red.y-black.y)+4*pad));
  zoom=Math.min(manual?6:65,Math.max(.65,scale/fitScale()));draw();
  $('viewer').scrollIntoView({block:'nearest'})
}
function drawProbes(){
 if(!probePair)return;
 const {black,red}=probePair;
 for(const p of [black,red]){
  if(p.part.side!==side)continue;
  const [x,y]=project(p.x,p.y);
  if(x<0||x>w||y<0||y>h)continue;
  const isRed=p===red,sign=(red.x>=black.x?1:-1)*(isRed?1:-1),dx=x<70?1:x>w-70?-1:sign,dy=y<120?1:-1;
  const shade=isRed?'#e63043':'#0c1622';
  g.save();g.translate(x,y);g.rotate(Math.atan2(dy*58,dx*44));
  g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.moveTo(0,0);g.lineTo(27,0);g.stroke();
  g.strokeStyle='#899aa1';g.lineWidth=2;g.stroke();
  box(25,-7,48,14,5,shade,'#fff',1.6);box(26,-11,5,22,1,shade,'white',1);
  g.restore();circle(x,y,5,shade,'white',2);
  label(isRed?'VΩ':'COM',x+dx*45,y+dy*73,'white',12,shade)
 }
}
function pairControls(){
 if(!probePair)return '';
 return '<div class="pair"><button id="groundSpot">COM · '+esc(address(probePair.black))+' · '+sides[probePair.black.part.side]+'</button><button id="railSpot">VΩ · '+esc(address(probePair.red))+' · '+sides[probePair.red.part.side]+'</button><div class="row"><button id="fitPair">Fit pair</button><button id="hidePair">Hide probes</button></div></div>'
}
function wirePair(){
 if(!$('fitPair'))return;
 $('fitPair').onclick=framePair;$('groundSpot').onclick=()=>focus(probePair.black);$('railSpot').onclick=()=>focus(probePair.red);
 $('hidePair').onclick=()=>{probePair=null;update()}
}
