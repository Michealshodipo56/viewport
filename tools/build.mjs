import {mkdir,rm,cp,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const dist=root+'dist';
await rm(dist,{recursive:true,force:true});await mkdir(dist,{recursive:true});
for(const path of ['index.html','favicon.svg','social-preview.jpg','src','styles'])await cp(root+path,dist+'/'+path,{recursive:true});
const endpoint=process.env.VIEWPORT_CAPTURE_ENDPOINT?.trim()||'';
if(endpoint){const url=new URL(endpoint);if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw new Error('VIEWPORT_CAPTURE_ENDPOINT must be a public HTTPS endpoint without credentials or query parameters.');}
await writeFile(dist+'/src/config.js','export const defaultCaptureEndpoint = '+JSON.stringify(endpoint)+';\n');
console.log('Viewport static output: dist/');
