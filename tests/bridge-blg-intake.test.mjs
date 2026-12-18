import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { matchesToken, normalizeArticle, verifiedImages } from '../lib/bridge-blg-intake.mjs';
import { stageApprovedRecords } from '../netlify/plugins/bridge-blog/stage.mjs';
const hero='https://media.ai-fast-cdn.com/blog-images/organization-65684/sample.jpeg';
const inline='https://media.ai-fast-cdn.com/blog-images/organization-65684/inline.jpeg';
const words='A reviewed article about grief and faith. '.repeat(16);
const raw={id:1234,slug:'approved-test',title:'Approved Bridge Article',metaDescription:'A description for a reviewed article.',heroImageUrl:hero,heroImageAlt:'A reviewed cover',status:'published',published:true,featureImageEnabled:true,lang:'en',content_html:
  '<h1>Duplicate Title</h1><script>ignored()</script><p><img src="'+hero+'" alt="Cover"></p><p onclick="ignored()">'+words+'</p>'+
  '<div data-blg-cta="test"><div><span>The Bridge Therapeutic Services</span></div><div><div>Find Support</div><div>Explore counseling that fits your needs.</div><a href="/">Visit</a></div></div>'+
  '<h2 id="sources">Sources</h2><p><a href="#sources">Jump</a><a href="/contact/">Contact</a></p><img src="'+inline+'" alt="A reviewed image">'};
const fixed=new Date('2026-12-01T00:00:00Z');
test('only matching bearer authorized',()=>{assert(matchesToken('Bearer '+'a'.repeat(64),'a'.repeat(64)));assert(!matchesToken('Bearer '+'b'.repeat(64),'a'.repeat(64)));assert(!matchesToken('Bearer abc','abc'));});
test('requires marked publish, valid slug, metadata and vendor cover',()=>{
  for(const patch of [{published:false},{status:'draft'},{slug:'../draft'},{heroImageUrl:'https://www.example.com/cover.jpeg'},{heroImageAlt:''},{heroImageUrl:hero+'?example=1'}])assert.throws(()=>normalizeArticle({...raw,...patch},fixed));
});
test('sanitizes and shares the cover without duplicating it',()=>{
  const n=normalizeArticle(raw,fixed);
  assert.equal(n.publicationDate,'2026-11-30');
  assert.equal(n.images.length,2);
  assert.equal(n.images[0].url,hero);
  assert.match(n.body,/blog-support-card/);
  assert.match(n.body,/\/assets\/blog\/approved-test\/inline-1.jpg/);
  assert.doesNotMatch(n.body,/onclick|<script|Duplicate Title|cover.jpg/);
});
test('unexpected medical or broken linked heading stays unpublished',()=>{
  assert.throws(()=>normalizeArticle({...raw,content_html:raw.content_html+'<p>Call 911 for routine support.</p>'},fixed));
  assert.throws(()=>normalizeArticle({...raw,content_html:raw.content_html+'<p><a href="#never">Broken</a></p>'},fixed));
});
test('verified originals make static paths, title, byline and analytics available',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'bridge-blg-qa-'));
  try{
    const post=normalizeArticle(raw,fixed);
    const bytes=await readFile(new URL('../public/assets/blog/grief-and-faith/1795884053649_Woman-in-quiet-prayer-beside-an-open-Bible.jpeg',import.meta.url));
    post.images=await verifiedImages(post,async()=>new Response(bytes,{headers:{'content-type':'image/jpeg'}}));
    await assert.rejects(verifiedImages(normalizeArticle(raw,fixed),async()=>new Response('not an image',{headers:{'content-type':'image/jpeg'}})));
    assert.equal(post.images[0].width,1280);
    await mkdir(join(dir,'lib'),{recursive:true});
    await writeFile(join(dir,'lib','analytics-public-paths.mjs'),'export const publicAnalyticsPaths = Object.freeze([\n"/blog/",\n]);\n');
    const store={list:async()=>({blobs:[{key:'post/approved-test'}]}),get:async()=>post};
    assert.equal(await stageApprovedRecords(store,dir),1);
    const m=JSON.parse(await readFile(join(dir,'content','new-blog','approved-test','metadata.json'),'utf8'));
    assert.equal(m.displayedByline,'Jennifer Wood LPC-S');
    assert.equal(m.featuredImage.src,'/assets/blog/approved-test/cover.jpg');
    assert.deepEqual(await readFile(join(dir,'public','assets','blog','approved-test','cover.jpg')),bytes);
    assert.match(await readFile(join(dir,'lib','analytics-public-paths.mjs'),'utf8'),/\/blog\/approved-test\//);
    assert.equal(await stageApprovedRecords(store,dir),0);
  }finally{await rm(dir,{recursive:true,force:true});}
});

for (const [slug, coverFile] of [['adhd-emotional-regulation','cover-logo-refresh.jpg'],['relationship-trust-issues','cover-logo-refresh.webp']]) {
test(slug+' cover override preserves the vendor original and matches the sharing image',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'bridge-blg-cover-'));
  try{
    const post=normalizeArticle({...raw,slug},fixed);
    const bytes=await readFile(new URL('../public/assets/blog/grief-and-faith/1795884053649_Woman-in-quiet-prayer-beside-an-open-Bible.jpeg',import.meta.url));
    post.images=await verifiedImages(post,async()=>new Response(bytes,{headers:{'content-type':'image/jpeg'}}));
    const imageDir=join(dir,'public','assets','blog',slug);
    const override=await readFile(new URL('../public/assets/blog/'+slug+'/'+coverFile,import.meta.url));
    await mkdir(imageDir,{recursive:true});
    await writeFile(join(imageDir,coverFile),override);
    await mkdir(join(dir,'lib'),{recursive:true});
    await writeFile(join(dir,'lib','analytics-public-paths.mjs'),'export const publicAnalyticsPaths = Object.freeze([\n]);\n');
    await stageApprovedRecords({list:async()=>({blobs:[{key:'post/'+slug}]}),get:async()=>post},dir);
    const meta=JSON.parse(await readFile(join(dir,'content','new-blog',slug,'metadata.json'),'utf8'));
    assert.equal(meta.featuredImage.src,'/assets/blog/'+slug+'/'+coverFile);
    assert.equal(new URL(meta.seo.sourceOpenGraphImage).pathname,meta.featuredImage.src);
    assert.deepEqual(await readFile(join(imageDir,'cover.jpg')),bytes);
    assert.deepEqual(await readFile(join(imageDir,coverFile)),override);
  }finally{await rm(dir,{recursive:true,force:true});}
});
}
