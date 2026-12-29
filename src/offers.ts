import {doc,runTransaction,serverTimestamp,type Firestore,type Timestamp} from 'firebase/firestore';

export type Queue={order:string[];line?:string[];off?:string[]};
export function available(q:Queue){
  return (q.line??q.order).filter(id=>!q.off?.includes(id));
}
export function offer(driver:string,skipped:string[]=[]){
  return {driver,skipped,since:serverTimestamp()};
}

// Read only routing metadata. Firestore validates the deadline and next rider.
export async function expire(db:Firestore,id:string){
  const ref=doc(db,'offers',id);
  await runTransaction(db,async tx=>{
    const current=(await tx.get(ref)).data();
    if(!current||current.since.toMillis()+60000>Date.now())return;
    const q=(await tx.get(doc(db,'dispatch','rotation'))).data() as Queue;
    const skipped=[...current.skipped,current.driver];
    const driver=available(q).find(x=>!skipped.includes(x))??'';
    tx.update(doc(db,'jobs',id),{driver,state:driver?'offered':'pending',updated:serverTimestamp()});
    if(driver){
      tx.set(ref,offer(driver,skipped));
      const line=[...(q.line??q.order).filter(x=>x!==driver),driver];
      tx.update(doc(db,'dispatch','rotation'),{line,fallback:id});
    }
    else tx.delete(ref);
  });
}
export function schedule(db:Firestore,id:string,since:Timestamp){
  let stopped=false;
  let timer=setTimeout(attempt,Math.max(0,since.toMillis()+60100-Date.now()));
  async function attempt(){
    try{await expire(db,id)}
    catch{if(!stopped)timer=setTimeout(attempt,5000)}
  }
  return ()=>{stopped=true;clearTimeout(timer)};
}
