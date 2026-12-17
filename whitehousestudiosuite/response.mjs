export function handle(request, assets, headers) {
  const path = new URL(request.url).pathname;
  const response = (code, body, type='text/plain; charset=utf-8', extra={}) =>
    new Response(request.method==='HEAD'?null:body,{status:code,headers:{...headers,'Content-Type':type,...extra}});
  if(path==='/studio/api/generate')return response(503,JSON.stringify({error:'KI ist in dieser Vorschau deaktiviert.'}),'application/json; charset=utf-8');
  if(!['GET','HEAD'].includes(request.method))return response(405,'Nur Lesezugriff.',undefined,{Allow:'GET, HEAD'});
  if(['/', '/index.html', '/studio','/studio/index.html'].includes(path))return response(302,'',undefined,{Location:'/studio/'});
  if(['/studio/editor','/studio/editor/index.html'].includes(path))return response(302,'',undefined,{Location:'/studio/editor/'});
  if(!Object.prototype.hasOwnProperty.call(assets,path))return response(404,'Seite nicht gefunden.');
  const item=assets[path];
  return response(200,Uint8Array.from(atob(item.base64),c=>c.charCodeAt(0)),item.mime);
}
