// Metadata only. The remote host and protocol cannot be set by the caller.
function normalize(data) {
  const pack=data?.results??data?.items??data?.files??data?.data??data;
  const rows=Array.isArray(pack)?pack:pack?.results||pack?.items||[];
  if(!Array.isArray(rows)) return [];
  const found=[];
  for(const r of rows.slice(0,80)) {
    if(!r||typeof r!=='object')continue;
    const name=String(r.title||r.filename||r.file_name||r.name||r.file||'').trim().slice(0,200);
    const format=String(r.format||r.extension||r.ext||r.type||r.kind||'').slice(0,32);
    if(!name||/^\.?(exe|bin|bat|msi|cmd|rom|cap|js|bios|dll|sh|efi)$/i.test(format)||/\b(bios|firmware|dump|me[ \-_]+cleared)\b|\.(exe|bin|bat|msi|cmd)\b/i.test(name+' '+format))continue;
    let url='';
    for(const field of [r.page_url,r.page,r.path,r.url,r.link,r.href,r.telegram_url,r.telegram,r.tg_url,r.post_url,r.slug?'/file/'+r.slug+'/':null]){
      if(typeof field!=='string'||!field)continue;
      try{
        const u=new URL(field,'https://enginerys.com');
        if(['https://enginerys.com','https://www.enginerys.com','https://t.me'].includes(u.origin)&&!u.username&&!u.password&&!/\.(zip|rar|7z|exe|bin|msi|cmd|bat|js)$/i.test(u.pathname)){
          url=u.href;break
        }
      }catch{}
    }
    if(url&&!found.some(f=>f.url===url))found.push({name,format,url,rev:String(r.revision||r.rev||'').slice(0,20),board:String(r.board_number||r.board||r.model||'').slice(0,70)});
    if(found.length===16)break
  }
  return found;
}
async function boards(req,res){
  const q=req.query?.q;
  if(req.method!=='GET'||typeof q!=='string'||!/^[-a-zA-Z0-9_. +/]{3,64}$/.test(q)||q.trim().length<3)return res.status(400).json({error:'Enter a board number or model.'});
  try{
    const upstream=await fetch('https://enginerys.com/api/search.json?q='+encodeURIComponent(q.trim()),{
      headers:{Accept:'application/json','User-Agent':'RailTrace/3.0 (+https://railtrace-v3.vercel.app)'},signal:AbortSignal.timeout(5600),redirect:'error'});
    if(!upstream.ok)throw Error();
    const reader=upstream.body.getReader(),chunks=[];
    let size=0;
    for(;;){const {done,value}=await reader.read();if(done)break;
      size+=value.byteLength;if(size>1500000){await reader.cancel();throw Error()}
      chunks.push(value)}
    const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    const results=normalize(data);
    res.setHeader('Cache-Control','public, s-maxage=21600, stale-while-revalidate=86400');
    return res.status(200).json({results});
  }catch{
    return res.status(503).json({error:'External index unavailable.'});
  }
}
module.exports=boards;
module.exports.normalize=normalize;
