import { getStore } from '@netlify/blobs';
import { matchesToken, normalizeArticle, verifiedImages, validSlug, digest, siteId, origin, storeName } from '../../lib/bridge-blg-intake.mjs';
const json=(obj,status=200)=>Response.json(obj,{status,headers:{'cache-control':'no-store','x-robots-tag':'noindex, nofollow'}});
const getEnv=(k)=>globalThis.Netlify?.env?.get(k);
const maxBody=800000;
export const config={path:'/api/bridge-article-publish'};
export default async (req,ctx)=>{
  const mode=getEnv('BRIDGE_BLG_PUBLISH_MODE');
  if(ctx.site?.id!==siteId||ctx.deploy?.context!=='production'||new URL(req.url).origin!==origin||!['check','live'].includes(mode??''))
    return json({success:false,error:'Not available'},404);
  if(req.method!=='POST')return json({success:false,error:'POST required'},405);
  if(!matchesToken(req.headers.get('authorization'),getEnv('BRIDGE_BLG_WEBHOOK_SECRET')))
    return json({success:false,error:'Unauthorized'},401);
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')??'')||!req.body)
    return json({success:false,error:'JSON required'},415);
  if(Number(req.headers.get('content-length'))>maxBody)return json({success:false,error:'Article is too large'},413);
  let p;
  try{
    const parts=[];let size=0;const reader=req.body.getReader();
    for(let x=await reader.read();!x.done;x=await reader.read()){
      size+=x.value.length;if(size>maxBody){await reader.cancel();return json({success:false,error:'Article is too large'},413);}
      parts.push(Buffer.from(x.value));
    }
    p=JSON.parse(Buffer.concat(parts).toString('utf8'));
  }catch{return json({success:false,error:'Invalid article payload'},400);}
  if(!validSlug(p?.slug)||!Number.isSafeInteger(p?.id)||p.id<1||p.published!==true||p.status!=='published')
    return json({success:false,error:'Only a published article is accepted'},422);
  const link=origin+'/blog/'+p.slug+'/';
  try{
    const live=await fetch(link,{method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(4500)});
    if(live.status===200)return json({success:true,link,action:'already-live'});
    if(live.status!==404)return json({success:false,error:'Could not verify the public article path'},503);
  }catch{return json({success:false,error:'Could not verify the public article path'},503);}
  if(mode==='check')return json({success:false,error:'Verification mode: nothing was published'});
  let record;
  try{
    record=normalizeArticle(p);
    record.images=await verifiedImages(record);
  }catch(e){return json({success:false,error:e?.message?.startsWith('fetch')?'Could not retrieve the original images':(e?.message??'Article could not be verified')},422);}
  const hook=getEnv('BRIDGE_BLG_BUILD_HOOK');
  if(typeof hook!=='string'||!/^https:\/\/api\.netlify\.com\/build_hooks\/[a-f0-9]{24}$/.test(hook))
    return json({success:false,error:'Production publishing is not configured'},503);
  try{
    const store=getStore({name:storeName,consistency:'strong'});
    const key='post/'+record.slug;
    const fingerprint=digest(JSON.stringify([record.id,record.title,record.description,record.body,record.images.map(i=>i.sha256)]));
    const {modified}=await store.setJSON(key,{...record,fingerprint},{onlyIfNew:true});
    if(!modified){
      const previous=await store.get(key,{type:'json'});
      if(previous?.fingerprint!==fingerprint)return json({success:false,error:'That URL is already reserved for a different article'});
    }
    const marker='trigger/'+record.slug;
    // Absence of a live page is checked above. Bound the deduplication window
    // so an accepted but failed deployment doesn't permanently wedge this slug.
    const now=Date.now();
    const attempt={at:new Date(now).toISOString()};
    const leaseMs=10*60*1000;
    let claimed=await store.setJSON(marker,attempt,{onlyIfNew:true});
    if(!claimed.modified){
      const existing=await store.getWithMetadata(marker,{type:'json',consistency:'strong'});
      const started=Date.parse(existing?.data?.at??'');
      if(Number.isFinite(started)&&now-started<leaseMs)
        return json({success:true,action:'queued'});
      claimed=existing?.etag
        ? await store.setJSON(marker,attempt,{onlyIfMatch:existing.etag})
        : await store.setJSON(marker,attempt,{onlyIfNew:true});
      if(!claimed.modified)return json({success:true,action:'queued'});
    }
    try{
      const kicked=await fetch(hook,{method:'POST',headers:{'content-type':'application/json'},body:'{}',redirect:'error',signal:AbortSignal.timeout(7000)});
      if(!kicked.ok)throw Error('build was not accepted');
    }catch{
      // Netlify may accept a request just before a network timeout. Preserve the article;
      // a repeated delivery can request another build, never a second article.
      await store.delete(marker);
      return json({success:false,error:'Article saved; Netlify did not confirm the build. Try Publish again.'},503);
    }
    return json({success:true,action:'queued'});
  }catch{return json({success:false,error:'Article could not be queued'},503);}
};
