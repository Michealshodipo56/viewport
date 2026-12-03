import {renderScreenshot} from './browser.mjs';
process.once('message',async({input,proxy})=>{
 try{const png=await renderScreenshot(input,proxy);process.send?.({ok:true,png});}
 catch{process.send?.({ok:false});}
});
process.on('disconnect',()=>process.exit(0));
