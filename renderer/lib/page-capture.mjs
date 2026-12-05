import {fullPageClip} from './capture-size.mjs';
export async function capturePage(page,{width,height,fullPage=false}){
  if(!fullPage)return await page.screenshot({type:'png',fullPage:false,timeout:5000});
  // Trigger common lazy-loaded sections, without chasing infinite feeds.
  await page.evaluate(async()=>{
    const pause=()=>new Promise(resolve=>setTimeout(resolve,120));
    for(let i=1;i<=12;i++){
      const bottom=Math.max(document.documentElement.scrollHeight,document.body?.scrollHeight||0)-innerHeight;
      const next=Math.min(i*innerHeight,bottom,16000);
      if(next<=scrollY)break;
      window.scrollTo({top:next,behavior:'instant'});await pause();
    }
    window.scrollTo({top:0,behavior:'instant'});
  });
  const documentHeight=await page.evaluate(()=>Math.max(innerHeight,document.documentElement.scrollHeight,document.body?.scrollHeight||0));
  const clip=fullPageClip(width,height,documentHeight);
  const png=await page.screenshot({type:'png',fullPage:true,clip,timeout:5000});
  if(png.length>24*1024*1024)throw new Error('Screenshot exceeds the download limit.');
  return png;
}
