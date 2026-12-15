import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { join } from 'node:path';
import { restoreArticlePartnerLinks } from './partner-links.mjs';
import { digest, origin, validSlug, imageUrl } from '../../../lib/bridge-blg-intake.mjs';
const has = (path)=>access(path).then(()=>true,()=>false);
function validated(record, key){
  if(!record || !validSlug(record.slug) || key!=='post/'+record.slug ||
     !/^\d{4}-\d{2}-\d{2}$/.test(record.publicationDate) ||
     typeof record.title!=='string'||typeof record.description!=='string'||
     typeof record.body!=='string'||!record.body.startsWith('<div class="reviewed-2026-11-guides">') ||
     !Array.isArray(record.images)||record.images.length<1||record.images.length>7||record.images[0].name!=='cover')
    throw Error('Invalid article record');
  const seen=new Set();
  return record.images.map(image=>{
    imageUrl(image.url);
    if(seen.has(image.name)||!/^cover$|^inline-[1-6]$/.test(image.name)||!/^(jpg|png|webp)$/.test(image.extension)||
       typeof image.b64!=='string'||image.b64.length>3400000||
       !Number.isInteger(image.width)||!Number.isInteger(image.height)||typeof image.alt!=='string'||!image.alt.trim())
      throw Error('Invalid article image');
    seen.add(image.name);
    const bytes=Buffer.from(image.b64,'base64');
    if(bytes.length<30||digest(bytes)!==image.sha256) throw Error('Image hash failed');
    return {...image,filename:image.name+'.'+image.extension,bytes};
  });
}
const fosterPlainTextCard = [
  "<p>The Bridge Therapeutic Services</p>",
  "<p>thebridgetherapy.com</p>",
  "<p>Support for Children in Foster Care</p>",
  "<p>Explore child and teen counseling at The Bridge, with a compassionate, faith-informed approach and telehealth options across Texas.</p>",
  "<p><a href=\"/child-teen-counseling-tyler/\">Child &amp; teen counseling</a></p>"
];
function removeDuplicateFosterCard(slug,body){
  if(slug!=='foster-care-counseling'||!body.includes('<h2>Support for Children in Foster Care</h2>'))return body;
  const escapeRE=(value)=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\export async function stageApprovedRecords');
  const copiedCard=new RegExp(fosterPlainTextCard.map(escapeRE).join('\\s*')+'\\s*','g');
  return body.replace(copiedCard,'');
}

export async function stageApprovedRecords(store,root){
  const records=await store.list({prefix:'post/'});
  const analytics=join(root,'lib','analytics-public-paths.mjs');
  const current=await readFile(analytics,'utf8');
  let rendered=0;
  const paths=[];
  for(const entry of records.blobs){
    const record=await store.get(entry.key,{type:'json'});
    const imgs=validated(record,entry.key);
    const dir=join(root,'content','new-blog',record.slug);
    if(await has(dir))continue; // a reviewed source-controlled article always wins
    const imageDir=join(root,'public','assets','blog',record.slug);
    // Reviewed retouch for this post only; preserve the archived original.
    const coverFile=record.slug==='resentment-in-marriage'?'cover-logo-refresh.jpg':imgs[0].filename;
    if(record.slug==='resentment-in-marriage'&&!(await has(join(imageDir,coverFile))))
      throw Error('Reviewed cover retouch is missing');
    const src='/assets/blog/'+record.slug+'/'+coverFile;
    const articlePath='/blog/'+record.slug+'/';
    const metadata={id:record.slug,legacyPath:articlePath,status:'published',title:record.title,
      publishedAt:record.publicationDate,publicationDate:record.publicationDate,publicationTimezone:'America/Chicago',
      displayedByline:'Jennifer Wood LPC-S',authorType:'Person',authorProfilePath:'/therapists/jennifer-wood/',
      excerptHtml:'',categories:[],tags:[],seo:{title:record.title+' | The Bridge',description:record.description,
      sourceCanonical:origin+articlePath,sourceOpenGraphImage:origin+src},
      featuredImage:{src,sourceUrl:imgs[0].url,width:imgs[0].width,height:imgs[0].height,alt:imgs[0].alt}};
    await mkdir(dir,{recursive:true});
    await mkdir(imageDir,{recursive:true});
    await Promise.all(imgs.map(img=>writeFile(join(imageDir,img.filename),img.bytes,{flag:'wx'})));
    // Keep the vendor archive intact; apply the requested removal only to this published article.
    const body=record.slug==='online-therapy-insurance-texas'
      ? record.body.replace("<p>Our advice is simple. Call your insurer, ask the three questions in this article, and then reach out to us so we can talk through what works for you.</p>",'')
      : record.body;
    await writeFile(join(dir,'body.html'),restoreArticlePartnerLinks(record.slug,removeDuplicateFosterCard(record.slug,body)),{flag:'wx'});
    await writeFile(join(dir,'metadata.json'),JSON.stringify(metadata,null,2)+'\n',{flag:'wx'});
    paths.push(articlePath);
    rendered++;
  }
  if(paths.length){
    const needle='export const publicAnalyticsPaths = Object.freeze([\n';
    const normalized=current.replaceAll('\r\n','\n');
    if(!normalized.includes(needle))throw Error('Analytics path registration changed');
    await writeFile(analytics,normalized.replace(needle,needle+paths.sort().map(p=>'  '+JSON.stringify(p)+',\n').join('')));
  }
  return rendered;
}
