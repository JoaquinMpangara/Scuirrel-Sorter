import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {handle} from './response.mjs';

const root=fileURLToPath(new URL('.',import.meta.url));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export async function load(){
  const {headers,routes}=JSON.parse(await readFile(join(root,'routes.json'),'utf8'));
  const assets={};
  for(const [path,{file,mime}] of Object.entries(routes)){
    if(!/^\/studio\/[a-z0-9._/-]*$/.test(path)||path.includes('..')||
       file!=='public'+path+(path.endsWith('/')?'index.html':''))throw Error('Unknown file '+file);
    const bytes=await readFile(join(root,file));
    assets[path]={mime,base64:bytes.toString('base64'),sha256:sha(bytes)};
  }
  return {assets,headers};
}

export async function worker(){
  const {assets,headers}=await load();
  return 'const assets='+JSON.stringify(assets)+';\nconst headers='+JSON.stringify(headers)+';\n'+
    handle.toString()+'\nexport default { fetch(request) { return handle(request,assets,headers) } };\n';
}

if (process.argv[1] && fileURLToPath(import.meta.url)===resolve(process.argv[1])) {
  if(process.argv[2]==='build'){
    if(process.argv.length!==4)throw Error('node studio.mjs build TARGET');
    const target=resolve(process.argv[3],'dist/server');
    const bundle=await worker();
    await mkdir(target,{recursive:true});
    await writeFile(join(target,'index.js'),bundle);
    console.log(sha(bundle),Buffer.byteLength(bundle),'bytes');
  } else {
    const {assets,headers}=await load();
    const host='127.0.0.1', port=Number(process.argv[2]||8772);
    const origin='http://'+host+':'+port;
    createServer(async(req,res)=>{
      if(req.headers.host!==host+':'+port||(req.headers.origin&&req.headers.origin!==origin)){
        res.writeHead(403);res.end();return;
      }
      try {
        const response=handle(new Request(origin+req.url,{method:req.method}),assets,headers);
        res.writeHead(response.status,Object.fromEntries(response.headers));
        res.end(Buffer.from(await response.arrayBuffer()));
      }catch{res.writeHead(400);res.end();}
    }).listen(port,host,()=>console.log(origin+'/studio/'));
  }
}
