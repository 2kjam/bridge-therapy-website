import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseFragment } from 'parse5';
import { presentApprovedPartnerLinks as present } from '../lib/approved-partner-links.ts';
import { restoreArticlePartnerLinks } from '../netlify/plugins/bridge-blog/partner-links.mjs';

const href = 'https://nannyhire.com/blog/how-to-talk-with-a-nanny-about-your-family-s-routines-and-values';
test('only exact approved article/URL pairs change, preserving body, other attributes, security rel tokens and visible text', () => {
  const before = '<p><a href="'+href+'" rel="sponsored nofollow noopener noreferrer" target="_blank">Keep this</a> <a href="'+href+'?different=1" rel="nofollow">Other</a> <a href="https://example.org" rel="nofollow">Reference</a></p>';
  const after = before.replace('sponsored nofollow noopener noreferrer', 'noopener noreferrer');
  assert.equal(present('blended-family-challenges', before), after);
  assert.equal(present('other-article', before), before);
  assert.equal(present('blended-family-challenges', after), after);
  assert.equal(present('blended-family-challenges', '<a rel=NOFOLLOW href="'+href+'">x</a>'), '<a  href="'+href+'">x</a>');
});

const staticSlugs = {
  'blended-family-challenges':1,'overcoming-loneliness':1,'couples-counseling-cost-texas':1,
  'emotional-regulation-therapy':1,'counseling-after-divorce':1,'christian-counseling-for-teens':1,
  'family-stress-management':2,'adhd-relationship-problems':1,'therapy-for-emotional-abuse':1,
  'anxiety-therapist-texas':1,'christian-counseling-insurance':1,'christian-trauma-counseling':1,
  'self-esteem-counseling':1,'how-much-does-therapy-cost-in-texas':2,'marriage-communication-problems':1,
  'christian-grief-counseling':2,
};
function anchors(html){
  let rows=[];
  function visit(node){
    if(node.tagName==='a')rows.push(Object.fromEntries(node.attrs.map(a=>[a.name,a.value])));
    for(const child of node.childNodes??[])visit(child);
  }
  visit(parseFragment(html));return rows;
}
function verify(slug,html,count){
  const edited=present(slug,html);
  const before=anchors(html),after=anchors(edited);
  assert.equal(before.length,after.length);
  const changed=new Set();
  for(let i=0;i<before.length;i++){
    const a=before[i],b=after[i];
    const {rel:r1,...rest1}=a,{rel:r2,...rest2}=b;
    assert.deepEqual(rest1,rest2);
    if(r1===r2)continue;
    changed.add(a.href);
    assert.equal(r2??'',r1.split(/\s+/).filter(x=>!['nofollow','sponsored'].includes(x.toLowerCase())).join(' '));
  }
  assert.equal(changed.size,count,slug);
  return changed.size;
}
test('all 19 flagged source-controlled pairs change and no unrelated anchors change',()=>{
  let total=0;
  for(const [slug,count] of Object.entries(staticSlugs)){
    total+=verify(slug,fs.readFileSync('content/new-blog/'+slug+'/body.html','utf8'),count);
  }
  assert.equal(total,19);
});
test('all six restored partner pairs change, including body and Sources copies',()=>{
  const input={
    'foster-care-counseling':'<p>The American Academy of Pediatrics adds more.</p><p>confirm coverage with your caseworker and the practice before the first visit.</p><h2>Sources</h2><ul></ul>',
    'christian-depression-counseling':'<p>If a loss is part of what happened.</p>',
    'online-christian-counseling':'<p>A counselor using telehealth should use safe tools.</p><h2>Sources</h2><ul></ul>',
    'what-happens-in-couples-therapy':'<p>Research has also looked at couple-based help.</p><h2>Sources</h2><ul></ul>'
  };
  let total=0;
  for(const [slug,body] of Object.entries(input)){
    total+=verify(slug,restoreArticlePartnerLinks(slug,body),slug==='foster-care-counseling'||slug==='online-christian-counseling'?2:1);
  }
  assert.equal(total,6);
});
