import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {worker,load} from '../studio.mjs';
const compiled=await worker();
const {default:studio}=await import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'));
const get=(path,method='GET')=>studio.fetch(new Request('https://studio.example'+path,{method}));
const {assets}=await load();
test('All 16 public resources match the exact worker output and MIME types',async()=>{
  assert.equal(Object.keys(assets).length,16);
  for(const [path,asset] of Object.entries(assets)){
    const r=get(path);
    assert.equal(r.status,200);
    assert.equal(r.headers.get('content-type'),asset.mime);
    const bytes=Buffer.from(await r.arrayBuffer());
    assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256);
    if(!path.endsWith('.png'))assert.doesNotMatch(bytes.toString(),/https:\/\/[a-z]|@import\b|\/workspace\/|api_key|BEGIN PRIVATE KEY|instagram\.com|@gmail\./i);
    assert.equal(await get(path,'HEAD').text(),'');
  }
});
test('Mount, response headers, read-only app and disabled AI',()=>{
  assert.equal(get('/').headers.get('location'),'/studio/');
  assert.equal(get('/studio').headers.get('location'),'/studio/');
  for (const path of ['/studio/','/studio/editor/','/studio/editor/flyer.html']) {
    assert.equal(get(path).headers.get('x-content-type-options'),'nosniff');
    assert.match(get(path).headers.get('content-security-policy'),/script-src 'self';/);
    assert.equal(get(path,'POST').status,405);
  }
  assert.equal(get('/studio/api/generate','POST').status,503);
  assert.equal(get('/studio/manifest.json').status,404);
  assert.equal(get('/api/generate').status,404);
  assert.equal(get('/index.js').status,404);
});
test('The example has no embedded scripts or camera metadata',async()=>{
  const text=(await get('/studio/editor/example.json').json()).html;
  assert.doesNotMatch(text,/<script|<iframe/i);
  const bytes=Buffer.from(await get('/studio/editor/demo.png').arrayBuffer());
  const types=[];
  for(let off=8;off<bytes.length;off+=12+bytes.readUInt32BE(off))types.push(bytes.toString('ascii',off+4,off+8));
  assert.deepEqual(types,['IHDR','IDAT','IEND']);
});
