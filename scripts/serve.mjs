// Local static development/demo server. No application data or secrets.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
try{
 const env=await readFile(resolve(root,'.env'),'utf8');
 for(const line of env.split(/\r?\n/)){
  const match=line.match(/^\s*(CIVICPULSE_API_BASE|PORT|HOST)\s*=\s*(.*?)\s*$/);
  if(match&&process.env[match[1]]===undefined)process.env[match[1]]=match[2].replace(/^(['"])(.*)\1$/,'$2');
 }
}catch(e){if(e.code!=='ENOENT')throw e}
const backend=new URL(process.env.CIVICPULSE_API_BASE||'http://127.0.0.1:8000');
if(!['http:','https:'].includes(backend.protocol)||backend.username||backend.password||backend.pathname!=='/'||backend.search||backend.hash)throw Error('CIVICPULSE_API_BASE must be an HTTP(S) origin without a path.');
const config='window.CIVICPULSE_CONFIG = '+JSON.stringify({apiBase:backend.origin})+';';
const port=Number(process.env.PORT||5173),host=process.env.HOST||'127.0.0.1';
const files={'/':'index.html','/index.html':'index.html','/app.js':'app.js','/style.css':'style.css','/preview.html':'preview.html'};
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8'};
createServer(async(req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end('Method not allowed')}
 if(pathname==='/config.js'){res.writeHead(200,{'Content-Type':types.js,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(req.method==='HEAD'?undefined:config);}
 const file=files[pathname];
 if(!file){res.writeHead(404);return res.end('Not found')}
 try{const data=await readFile(resolve(root,'dist',file));res.writeHead(200,{'Content-Type':types[file.split('.').pop()],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:data)}
 catch(e){res.writeHead(503);res.end('Run npm run build first.')}
}).listen(port,host,()=>console.log('CivicPulse frontend: http://'+host+':'+port+' | API: '+backend.origin));
