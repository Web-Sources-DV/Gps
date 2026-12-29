import {available,offer} from './offers';
import {collection,doc,getDocFromServer,runTransaction,serverTimestamp,type Firestore} from 'firebase/firestore';
import type {Details,Rotation} from './dispatch';

export async function placeOrder(db:Firestore,owner:string,details:Details,km:number,estimate:boolean){
  const job=doc(collection(db,'jobs'));
  const queue=doc(db,'dispatch','rotation');
  for(let attempt=0; ;attempt++){
    let before:Rotation|undefined;
    try{
      await runTransaction(db,async tx=>{
        const q=(await tx.get(queue)).data() as Rotation;
        before=q;
        const driver=available(q)[0];
        if(!driver)throw Error('NO_RIDERS');
        tx.set(job,{owner,driver,state:'offered',tenths:Math.round(km*10),estimate,
          stops:details.points.length,created:serverTimestamp(),updated:serverTimestamp()});
        tx.set(doc(db,'details',job.id),details);
        tx.set(doc(db,'offers',job.id),offer(driver));
        const line=[...(q.line??q.order).filter(x=>x!==driver),driver];
        tx.update(queue,{line,last:job.id});
      },{maxAttempts:10});
      return job.id;
    }catch(error){
      // Rules can reject a stale turn before the SDK detects the transaction conflict.
      if(!before || attempt>=6 || (error as {code?:string}).code!=='permission-denied')throw error;
      const current=(await getDocFromServer(queue)).data() as Rotation;
      if(current.last===job.id)return job.id;
      if(current.last===before.last && current.pos===before.pos && available(current).join()===available(before).join())throw error;
      await new Promise(resolve=>setTimeout(resolve,40+Math.random()*120));
    }
  }
}
