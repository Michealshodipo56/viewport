import {mkdir,rm,cp} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const dist=root+'dist';
await rm(dist,{recursive:true,force:true});await mkdir(dist,{recursive:true});
for(const path of ['index.html','favicon.svg','src','styles'])await cp(root+path,dist+'/'+path,{recursive:true});
console.log('Viewport static output: dist/');
