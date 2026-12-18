'use strict';
const $=id=>document.getElementById(id), esc=v=>String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const icons={
search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3h.01',
log:'M6 4H4v17h16V4h-3M8 2h8v5H8zM8 11h8M8 15h6',
board:'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM7 7h6v6H7zM17 7v6M7 17h4m4 0h2',
expand:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',fit:'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8h8v8H8z',
rotate:'M20 4v6h-6M20 10a8 8 0 1 0-2 8',mirror:'M12 3v2m0 3v2m0 4v2m0 3v2M8 5 2 18h6zM16 5l6 13h-6z',
layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
pulse:'M2 12h5l3-9 4 18 3-9h5',chip:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3m-6 14v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
close:'M6 6l12 12M6 18 18 6',bolt:'M14 2 4 14h7l-1 8 10-12h-7z',shield:'M12 2 3 6v5c0 5 4 9 9 11 5-2 9-6 9-11V6zM12 7v5m0 4h.01',
target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v6m0 10v6M1 12h6m10 0h6M12 12h.01',
meter:'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM8 6h8v4H8zM15 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 16l2-2',
check:'M5 12l5 5 9-10',down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
camera:'M3 6h4l2-3h6l2 3h4v14H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',folder:'M2 5h8l2 3h10v12H2z',restore:'M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5',
};
function icon(k){return '<i><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[k]+'"/></svg></i>'}
document.querySelectorAll('[data-i]').forEach(x=>x.outerHTML=icon(x.dataset.i));
function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3000)}
function modal(title,body){$('dialogTitle').textContent=title;$('content').innerHTML=body;if(!$('dialog').open)$('dialog').showModal();$('dialog').scrollTop=0}
const closeModal=()=>$('dialog').close();$('close').onclick=closeModal;
document.addEventListener('click',e=>{
 if(!e.target.closest('#searchWrap'))$('results').hidden=true;
 if(!e.target.closest('#layerbox,#layers'))$('layerbox').hidden=true;
 const el=e.target.closest('button');if(!el)return;const d=el.dataset;
 if(d.test!=null){closeModal();choose(+d.test)}
 if(d.pin!=null){closeModal();inspect(all[+d.pin])}
});
function download(data,name,type){const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([data],{type}));document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),15000)}
const source=document.documentElement.outerHTML;
