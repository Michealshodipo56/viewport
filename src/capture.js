export function validateEndpoint(value) {
  const raw=value.trim();
  if (!raw) return '';
  let url;
  try { url=new URL(raw); } catch { throw new Error('Enter a valid capture endpoint.'); }
  if (url.protocol!=='https:' || url.username || url.password) throw new Error('Capture endpoint must use HTTPS without credentials.');
  return url.href;
}
export async function capture(endpoint, request, signal) {
  if (!endpoint) throw new Error('Configure a trusted capture endpoint in Settings.');
  const response=await fetch(validateEndpoint(endpoint),{method:'POST',headers:{'Content-Type':'application/json','Accept':'image/png'},body:JSON.stringify(request),signal,credentials:'omit',redirect:'error'});
  if (!response.ok) throw new Error('Capture failed (HTTP '+response.status+').');
  if (!(response.headers.get('Content-Type')||'').toLowerCase().startsWith('image/png')) throw new Error('The capture endpoint did not return a PNG.');
  const length=Number(response.headers.get('Content-Length'));
  if (length>24*1024*1024) throw new Error('Screenshot is too large.');
  const blob=await response.blob();
  if (!blob.size) throw new Error('The capture endpoint returned an empty image.');
  if (blob.size>24*1024*1024) throw new Error('Screenshot is too large.');
  return blob;
}
export function download(blob, filename) {
  const url=URL.createObjectURL(blob);
  const anchor=document.createElement('a'); anchor.href=url; anchor.download=filename;
  document.body.append(anchor); anchor.click(); anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
