export const MAX_CAPTURE_HEIGHT=16000;
export const MAX_CAPTURE_PIXELS=24_000_000;
export function fullPageClip(width,viewportHeight,documentHeight){
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(viewportHeight)||!Number.isFinite(documentHeight)||width<1||viewportHeight<1)throw new Error('Invalid page dimensions.');
 const height=Math.max(viewportHeight,Math.ceil(documentHeight));
 if(height>MAX_CAPTURE_HEIGHT||width*height>MAX_CAPTURE_PIXELS)throw new Error('Page exceeds full-page capture limit. Select a smaller viewport or capture the visible screen.');
 return {x:0,y:0,width,height};
}
