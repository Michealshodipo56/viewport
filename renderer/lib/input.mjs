import {targetUrl} from './network.mjs';
export function parseCapture(input){
 if(!input||typeof input!=='object'||typeof input.url!=='string'||input.url.length>2048)throw new Error('A valid URL is required.');
 const url=targetUrl(input.url).href;
 const {width,height}=input;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<240||height<240||width>4096||height>4096||width*height>9_000_000)throw new Error('Invalid viewport dimensions.');
 if(input.fullPage!==undefined&&typeof input.fullPage!=='boolean')throw new Error('Invalid full-page flag.');
 return {url,width,height,fullPage:input.fullPage===true};
}
export async function readJson(req,max=4096){
 let size=0;const chunks=[];
 for await(const chunk of req){size+=chunk.length;if(size>max)throw new Error('Request too large.');chunks.push(chunk);}
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
