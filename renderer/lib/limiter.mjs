export function createLimiter({max=6,windowMs=60000,parallel=1,now=Date.now}={}){
 const clients=new Map();let active=0;
 return {
  acquire(key){
   const time=now();
   for(const [id,record] of clients)if(record.until<=time)clients.delete(id);
   const current=clients.get(key)||{count:0,until:time+windowMs};
   if(current.count>=max||active>=parallel||(!clients.has(key)&&clients.size>=1000))return null;
   current.count++;clients.set(key,current);active++;
   let released=false;return ()=>{if(!released){released=true;active--;}};
  }
 };
}
