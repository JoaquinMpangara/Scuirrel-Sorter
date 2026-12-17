// Anonymous, read-only check. Only the files in the release allowlist are requested.
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import assert from 'node:assert/strict';
import {load} from './studio.mjs';

const origin='https://whitehousestudiosuite.joaquinmp.chatgpt.site';
const {assets,headers}=await load();
const curl=promisify(execFile);
const entries=Object.entries(assets);
for(let start=0;start<entries.length;start+=4){
  await Promise.all(entries.slice(start,start+4).map(async ([path,item])=>{
    const {stdout}=await curl('curl',['-q','--fail','--silent','--show-error','--max-time','35',
      '--write-out','\\n%{response_code}\\n%{content_type}\\n%header{content-security-policy}',origin+path],
      {encoding:'buffer',maxBuffer:1048576});
    const bytes=Buffer.from(item.base64,'base64').length;
    const [code,type,policy]=stdout.subarray(bytes+1).toString().trim().split('\n');
    assert.equal(code,'200',path);
    assert.equal(type,item.mime,path);
    assert.equal(policy,headers['Content-Security-Policy'],path);
    assert.equal(createHash('sha256').update(stdout.subarray(0,bytes)).digest('hex'),item.sha256,path);
    console.log('OK',path);
  }));
}
console.log(entries.length,'public resources match the checkout.');
