function asusProfile(){return [
 ['DC jack','J6001',9,'PC6000',1,'The jack feeds the input filters. Pins 1–8 of J6001 are ground. Pin 9 is the only positive jack pad.'],
 ['Filtered input','PC6002',1,'PL6000',2,'Compare with the jack. The fitted PL6000–PL6002 ferrite beads can connect both readings at DC. A low reading at both points may reflect one fault.'],
 ['System rail','PCE8901',1,'PRS8901',2,'The adapter path passes through PQ8901, PQ8902 and the 0.010 Ω sense resistor PRS8901. A low value across that resistor itself is expected. Check to ground.'],
 ['3 V output','PL8702',2,'PC8711',1,'This is the output side of the inductor. PJP8704 links this area to +3VA_DSW if fitted.'],
 ['5 V output','PL8701',1,'PCE8703',1,'Use pin 1 here. Pin 2 is the switching node. PJP8702 leads toward +5VSUS if fitted.']
].map(([name,r,i,alt,j,desc])=>({name,p:pin(r,i),alt:pin(alt,j),desc}));
}
function pathView(){
 const path=[['J6001',9,'DC jack'],['PL6000',1,'Filter input'],['PL6000',2,'Filter output'],['PQ8901',3,'First MOSFET'],['PQ8901',1,'Shared source'],['PQ8902',5,'Second MOSFET'],['PRS8901',1,'Current sense'],['PRS8901',2,'System supply'],['PU8701',12,'Regulator IC']];
 modal('Adapter input path',noteBox('Follow the named connections in the boardview. Choose a row to locate its pad. This is a connectivity reference only. Avoid probing fine IC pins.')+path.map(([r,i,title])=>{let p=pin(r,i);return '<button class="linkrow" data-pin="'+p.index+'"><span>'+r+' · '+i+'<br><small>'+title+'</small></span><span>'+p.net+'</span></button>'}).join('')+noteBox('PL6000–PL6002 are parallel ferrite beads. PL6003 also appears in the layout, but has no parts-list entry. The MOSFETs share a gate connection. PRS8901 is a low-value sense resistor. PU8901 is the separate charging controller.')+'<button class="outline wide" data-view="PU8901">Locate PU8901</button>')
}
