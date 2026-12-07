import test from 'node:test';
import assert from 'node:assert/strict';
import {createNotifier, recipients} from '../netlify/lib/inquiry-notification.mjs';
const data = {'notification-id':'01234567-89ab-4cde-8fab-0123456789ab','notification-form':'bridge-contact-inquiry',first_name:'Example',last_name:'',email:'visitor@example.com',phone:'555-0100',message:'<script>alert(1)</script>',inquiry_source:'contact_form'};
const defaults = {INQUIRY_NOTIFICATIONS_ENABLED:'true',SITE_ID:'c9ac64dc-b248-4666-bc90-6219f2b483a4',RESEND_API_KEY:'synthetic-secret',INQUIRY_NOTIFICATION_FROM:'Website <notify@example.com>',INQUIRY_NOTIFICATION_TO:'owner@example.com, copy@example.com'};
function fixture(extra={}, response={ok:true}) {const calls=[]; const handler=createNotifier({env:k=>({...defaults,...extra})[k],fetchImpl:async(url,opts)=>{calls.push({url,...opts});return response;},sleep:async()=>{}});return {handler,calls};}
for (const shape of [d=>({data:d}),d=>({data:{data:d}}),d=>({data:{payload:{data:d}}}),d=>({payload:{data:d}})]) test('supported event envelope',async()=>{const {handler,calls}=fixture();await handler(shape(data));assert.equal(calls.length,1);});
test('recipient parsing validates and deduplicates',()=>{assert.deepEqual(recipients('a@example.com, a@example.com,b@example.com'),['a@example.com','b@example.com']);for(const value of ['', 'x\ny@example.com', 'bad']) assert.throws(()=>recipients(value));});
test('HTML escaped, source at bottom, no recipient in subject',async()=>{const {handler,calls}=fixture();await handler({data});const m=JSON.parse(calls[0].body);assert.match(m.html,/&lt;script&gt;/);assert.ok(m.text.endsWith('Source: Contact form'));assert.deepEqual(m.to,['owner@example.com','copy@example.com']);assert.doesNotMatch(m.subject,/Contact form|owner/);});
test('chat source and optional surname',async()=>{const {handler,calls}=fixture();await handler({data:{...data,inquiry_source:'chat_widget'}});assert.match(JSON.parse(calls[0].body).text,/Source: Chatbot$/);});
test('user cannot override recipient',async()=>{const {handler,calls}=fixture();await handler({data:{...data,to:'attacker@example.com',recipient:'attacker@example.com'}});assert.doesNotMatch(calls[0].body,/attacker/);});
for(const [label,event] of [['honeypot',{data:{...data,'bot-field':'filled'}}],['other form',{form_name:'other',data}],['missing form',{data:{...data,'notification-form':''}}],['empty',{}]]) test(label+' sends nothing',async()=>{const {handler,calls}=fixture();await handler(event);assert.equal(calls.length,0);});
test('disabled is safe',async()=>{const {handler,calls}=fixture({INQUIRY_NOTIFICATIONS_ENABLED:'false'});await handler({data});assert.equal(calls.length,0);});
test('foreign site fails closed',async()=>{const {handler,calls}=fixture({SITE_ID:'other'});await assert.rejects(handler({data}));assert.equal(calls.length,0);});
test('missing ID fails closed',async()=>{const {handler,calls}=fixture();await assert.rejects(handler({data:{...data,'notification-id':''}}));assert.equal(calls.length,0);});
test('transient failures retry with same idempotency key',async()=>{const {handler,calls}=fixture({}, {ok:false,status:503});await assert.rejects(handler({data}));assert.equal(calls.length,3);assert.equal(new Set(calls.map(c=>c.headers['Idempotency-Key'])).size,1);});
test('permanent failure is not retried',async()=>{const {handler,calls}=fixture({}, {ok:false,status:422});await assert.rejects(handler({data}));assert.equal(calls.length,1);});
test('synthetic mode excludes all submitted data',async()=>{const {handler,calls}=fixture({INQUIRY_NOTIFICATION_TEST_MODE:'true'});await handler({data});const m=JSON.parse(calls[0].body);assert.deepEqual(m.to,['adam.wood@2kjam.com']);assert.doesNotMatch(calls[0].body,/visitor|Example|script/);});
test('handler exposes no fetch endpoint',async()=>{const m=await import('../netlify/functions/inquiry-notification.mjs');assert.equal(m.default.fetch,undefined);assert.equal(typeof m.default.formSubmitted,'function');});

test('Reply uses one valid visitor address; sender and recipients stay fixed', async()=> {
  for (const [email, expected] of [[' visitor+tag@example.com ', 'visitor+tag@example.com'], ['one@example.com,two@example.com', undefined], ['one@example.com\r\nBcc: two@example.com', undefined], ['Name <one@example.com>', undefined], ['', undefined]]) {
    const {handler,calls}=fixture({SITE_ID:'1c0ce777-b889-4f6b-8292-ef7590a4a25e'});
    await handler({data:{...data,email,reply_to:'not-used@example.com'}});
    const {from,to,reply_to,cc,bcc}=JSON.parse(calls[0].body);
    assert.equal(from,defaults.INQUIRY_NOTIFICATION_FROM);
    assert.deepEqual(to,['owner@example.com','copy@example.com']);
    assert.equal(reply_to,expected);
    assert.equal(cc,undefined);
    assert.equal(bcc,undefined);
  }
});
test('Synthetic notices do not contain a visitor Reply-To',async()=>{
  const {handler,calls}=fixture({INQUIRY_NOTIFICATION_TEST_MODE:'true'});
  await handler({data});
  assert.equal(JSON.parse(calls[0].body).reply_to,undefined);
});
