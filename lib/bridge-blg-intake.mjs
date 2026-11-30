import { createHash, timingSafeEqual } from 'node:crypto';
import { parseFragment } from 'parse5';
export const storeName = 'bridge-approved-blog-v1';
export const siteId = '1c0ce777-b889-4f6b-8292-ef7590a4a25e';
export const origin = 'https://www.thebridgetherapy.com';
const media = 'https://media.ai-fast-cdn.com';
const assetPath = /^\/blog-images\/organization-65684\/[A-Za-z0-9][A-Za-z0-9_.-]{1,190}\.(?:jpe?g|png|webp)$/i;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const basic = new Set('p h2 h3 h4 h5 h6 blockquote ul ol li dl dt dd strong em b i u s del sup sub mark code pre br hr div span figure figcaption table thead tbody tfoot tr th td a img'.split(' '));
const voids = new Set(['br','hr','img']);
const skip = new Set(['script','style','iframe','object','embed','svg','math','form','template','link','meta','base','input','button']);
const token = /^[a-f0-9]{64}$/;
export const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const esc = (s) => String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const attr = (n,key) => n.attrs?.find(a=>a.name===key && !a.namespace)?.value;
const txt = (n) => n.nodeName==='#text' ? n.value : skip.has(n.tagName) ? '' : (n.childNodes??[]).map(txt).join('');
const human = (v,max,min=1) => typeof v==='string' && v.trim().length>=min && v.trim().length<=max && !/[\u0000-\u001f\u007f]/.test(v.trim()) ? v.trim() : null;
export function validSlug(s){return typeof s==='string' && s.length<=110 && slugPattern.test(s);}
export function matchesToken(header, secret){
  if(typeof secret!=='string'||!token.test(secret)||typeof header!=='string'||!/^Bearer [a-f0-9]{64}$/.test(header)) return false;
  return timingSafeEqual(Buffer.from(header.slice(7)),Buffer.from(secret));
}
export function imageUrl(value){
  const u=new URL(value);
  if(u.origin!==media||u.username||u.password||u.search||u.hash||!assetPath.test(u.pathname)) throw Error('An original Bridge image URL is invalid');
  return u.href;
}
const href = (v) => {
  if(typeof v!=='string'||v.length>1100||/[\u0000-\u0020\\]/.test(v)) return '';
  if(/^#[\p{L}\p{N}._:-]+$/u.test(v)||(/^\/(?!\/)/.test(v))) return v;
  if(v==='tel:+19032838729') return v;
  try{const u=new URL(v);if(u.protocol!=='https:'||u.username||u.password)return '';
    if(['thebridgetherapy.com','www.thebridgetherapy.com'].includes(u.hostname)){
      if(u.port||!/^\/(?!\/)/.test(u.pathname))return '';
      return u.pathname+u.hash;
    }return u.href;
  }catch{return '';}
};
const unsafeChoice=/These are different services, so choose the one that matches your situation\./gi;
const dateFmt = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'});
export function normalizeArticle(p, now=new Date()){
  if(!p || p.published!==true || p.status!=='published' || !Number.isSafeInteger(p.id) || p.id<1 ||
     !validSlug(p.slug) || !/^en(?:-US)?$/i.test(p.lang??p.languageCode??'en') ||
     p.featureImageEnabled===false || typeof p.content_html!=='string' || p.content_html.length>275000)
    throw Error('Article is not a complete, published Bridge post');
  const title=human(p.title,170),description=human(p.metaDescription,300),alt=human(p.heroImageAlt,240);
  if(!title||!description||!alt) throw Error('Add the title, description and cover alt text before publishing');
  const hero=imageUrl(p.heroImageUrl);
  const sources=new Map([[hero,{name:'cover',url:hero,alt}]]);
  const root=parseFragment(p.content_html);
  const slug=p.slug, base='/assets/blog/'+slug+'/';
  const contentIds=new Set();
  const toc=new Set();
  let inserted=false;
  const nodes=(n, depth=0)=>{
    if(depth>55) throw Error('Article formatting is too deeply nested');
    const tag=n.tagName;
    if(n.nodeName==='#text')return esc(n.value.replace(unsafeChoice,''));
    if(skip.has(tag)||tag==='h1') return '';
    if(tag==='img'){
      const remote=imageUrl(attr(n,'src'));
      if(remote===hero&&!inserted){inserted=true;return '';}
      if(!sources.has(remote)){
        if(sources.size>=7) throw Error('Too many article images');
        const inlineAlt=human(attr(n,'alt'),240);
        if(!inlineAlt)throw Error('Add alternative text to each article image');
        sources.set(remote,{name:'inline-'+sources.size,url:remote,alt:inlineAlt});
      }
      const a=sources.get(remote);
      return '<img src="'+base+a.name+'.'+ext(a.url)+'" loading="lazy" alt="'+esc(a.alt)+'">';
    }
    if(tag==='div'&&attr(n,'data-blg-cta')){
      const parts=[];
      const walk=(el,depth)=>{if(depth>30||skip.has(el.tagName))return;
        const name=el.tagName;const value=txt(el).trim();if(!value)return;
        const kids=(el.childNodes??[]).filter(c=>c.tagName && !skip.has(c.tagName) && c.tagName!=='span');
        if(name==='a')return;
        if(!kids.length){if(value!=='The Bridge Therapeutic Services'&&value!=='thebridgetherapy.com'&&value!=='T'&&value!=='+'&&!/^\+?[\d -]{8,}$/.test(value))parts.push(value);return;}
        for(const c of kids)walk(c,depth+1);
      };walk(n,0);
      const unique=[...new Set(parts)].filter(v=>v.length>=5&&v.length<=350);
      if(unique.length<2) throw Error('The article contact box needs a headline and description');
      return '<div class="cms-cta blog-support-card"><div><div><div><div><p><span>The Bridge Therapeutic Services</span></p><h2>'+esc(unique[0])+'</h2><p>'+esc(unique[1])+'</p></div><div><a href="/contact/">Contact our office</a></div></div></div></div></div>';
    }
    const value=(n.childNodes??[]).map(c=>nodes(c,depth+1)).join('');
    if(!basic.has(tag))return value;
    if(tag==='p'&&!value.trim())return '';
    const id=attr(n,'id');
    let extra='';
    if(id&&/^[\p{L}\p{N}._:-]{1,180}$/u.test(id)&&!contentIds.has(id)){extra=' id="'+esc(id)+'"';contentIds.add(id);}
    if(tag==='a'){
      const dest=href(attr(n,'href'));
      if(!dest)return value;
      if(dest.startsWith('#'))toc.add(dest.slice(1));
      extra+=' href="'+esc(dest)+'"'+(dest.startsWith('https:')?' rel="noopener noreferrer"':'');
    }
    if(tag==='th'||tag==='td'){
      const span=attr(n,'colspan');if(/^[1-9]$/.test(span??''))extra+=' colspan="'+span+'"';
    }
    return '<'+tag+extra+'>'+ (voids.has(tag)?'':value+'</'+tag+'>');
  };
  const text=txt(root);
  if(text.trim().length<500)throw Error('Article body is missing or incomplete');
  // Human review owns clinical wording. Do not rewrite unrecognized emergency instructions.
  if(/\b(?:911|988)\b/.test(text)){
    if(!/\b911\b[^.]{0,100}(immediate physical danger|medical emergency)/i.test(text)||!/\b(?:call or text|call\/text) 988\b/i.test(text))
      throw Error('Review 911 and 988 guidance before publishing');
  }
  let body=nodes(root);
  if([...toc].some(x=>!contentIds.has(x)))throw Error('Repair the article’s linked headings before publishing');
  const date=dateFmt.format(now);
  return {id:p.id,slug,title,description,publicationDate:date,body:'<div class="reviewed-2026-11-guides">'+body+'</div>\n',images:[...sources.values()]};
}
export function ext(url){
  const e=new URL(url).pathname.split('.').at(-1).toLowerCase();return e==='jpeg'?'jpg':e;
}
export async function verifiedImages(article, fetcher=fetch){
  let total=0;const result=[];
  for(const a of article.images){
    const resultResponse=await fetcher(imageUrl(a.url),{redirect:'error',signal:AbortSignal.timeout(7000)});
    const mime={jpg:'image/jpeg',png:'image/png',webp:'image/webp'}[ext(a.url)];
    if(!resultResponse.ok||resultResponse.headers.get('content-type')?.split(';')[0]!==mime||!resultResponse.body)throw Error('An original article image could not be verified');
    const reader=resultResponse.body.getReader();let size=0;const chunks=[];
    try{for(let next=await reader.read();!next.done;next=await reader.read()){
      size+=next.value.length; total+=next.value.length;
      if(size>2500000||total>6200000)throw Error('Original article images exceed the upload limit');
      chunks.push(Buffer.from(next.value));
    }}catch(e){await reader.cancel().catch(()=>{});throw e;}
    const bytes=Buffer.concat(chunks);
    const dims=dimensions(bytes,mime);
    result.push({...a,...dims,extension:ext(a.url),b64:bytes.toString('base64'),sha256:digest(bytes)});
  }
  return result;
}
function dimensions(b,m){
  const fail=()=>{throw Error('An original article image has an invalid format');};
  if(b.length<30)fail();
  let width=0,height=0;
  if(m==='image/jpeg'&&b[0]===255&&b[1]===216){
    for(let p=2;p+9<b.length;){
      if(b[p]!==255)break;
      const t=b[p+1],len=b.readUInt16BE(p+2);if(len<2||p+2+len>b.length)break;
      if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(t)){height=b.readUInt16BE(p+5);width=b.readUInt16BE(p+7);break;}
      p+=2+len;
    }
  }else if(m==='image/png'&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))){width=b.readUInt32BE(16);height=b.readUInt32BE(20);}
  else if(m==='image/webp'&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'){
    const t=b.toString('ascii',12,16);
    if(t==='VP8X'){width=b.readUIntLE(24,3)+1;height=b.readUIntLE(27,3)+1;}
    if(t==='VP8 '&&b[23]===157&&b[24]===1&&b[25]===42){width=b.readUInt16LE(26)&16383;height=b.readUInt16LE(28)&16383;}
    if(t==='VP8L'&&b[20]===47){const v=b.readUInt32LE(21);width=(v&16383)+1;height=((v>>>14)&16383)+1;}
  }
  if(width<180||height<100||width>6000||height>6000)fail();
  return {width,height};
}
