import {lookup} from 'node:dns/promises';
import {isIP} from 'node:net';
const blocked = [
 ['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],
 ['169.254.0.0',16],['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],
 ['192.88.99.0',24],['192.168.0.0',16],['198.18.0.0',15],['198.51.100.0',24],
 ['203.0.113.0',24],['224.0.0.0',4],['240.0.0.0',4]
];
function number(ip){return ip.split('.').reduce((n,p)=>(n*256+Number(p))>>>0,0);}
export function publicIPv4(ip){
 if(isIP(ip)!==4)return false;
 const n=number(ip);
 return !blocked.some(([base,bits])=>(n>>>(32-bits))===(number(base)>>>(32-bits)));
}
export function targetUrl(value){
 const url=new URL(value);
 const host=url.hostname.toLowerCase().replace(/\.$/,'');
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password||!host.includes('.')||host.endsWith('.local')||host.endsWith('.internal')||host.endsWith('.localhost'))throw new Error('Public HTTP(S) URLs only.');
 const port=Number(url.port||(url.protocol==='https:'?443:80));
 if(port!==(url.protocol==='https:'?443:80))throw new Error('Standard HTTP(S) ports only.');
 if(isIP(url.hostname)&&!publicIPv4(url.hostname))throw new Error('Non-public address.');
 return url;
}
export async function resolvePublic(host, resolver=lookup){
 if(isIP(host)) {if(!publicIPv4(host))throw new Error('Non-public address.');return host;}
 const records=await resolver(host,{all:true,family:4});
 if(!records.length||records.some(r=>!publicIPv4(r.address)))throw new Error('Non-public or unavailable address.');
 return records[0].address;
}
