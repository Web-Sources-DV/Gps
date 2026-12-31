import {offer,type Queue} from './offers';
import {placeOrder} from './rotation';
import {initializeApp} from 'firebase/app';
import {getAuth,connectAuthEmulator} from 'firebase/auth';
import {getFirestore,connectFirestoreEmulator,serverTimestamp,doc,runTransaction} from 'firebase/firestore';

export const demo=import.meta.env.VITE_EMULATORS==='true' && ['localhost','127.0.0.1'].includes(location.hostname);
export const enabled=demo || Boolean(import.meta.env.VITE_FIREBASE_CONFIG);
export function connect(staff:boolean){
  const config=demo ? {projectId:'demo-svs',apiKey:'demo-key',appId:'demo'} : JSON.parse(import.meta.env.VITE_FIREBASE_CONFIG);
  const app=initializeApp(config,staff?'staff':'client');
  const auth=getAuth(app);
  const db=getFirestore(app);
  if(demo){
    connectAuthEmulator(auth,'http://127.0.0.1:9199',{disableWarnings:true});
    connectFirestoreEmulator(db,'127.0.0.1',8180);
  }
  return {auth,db};
}
export const staffPage=new URLSearchParams(location.search).has('equipo') || location.hash==='#equipo';
export const connection=enabled?connect(staffPage):null;
export type Stop={lat:number;lng:number;name:string;detail:string};
export type Details={points:Stop[];name:string;phone:string;recipient:string;payment:string};
export const labels={offered:'Por aceptar',pending:'Pendiente',assigned:'Aceptada',driving:'En camino',picked:'Recogido',processing:'En trámite',delivering:'En entrega',done:'Entregado',cancelled:'Cancelado'};
export type State=keyof typeof labels;
export type Job={id:string;owner:string;driver:string;state:State;tenths:number;estimate:boolean;stops:number;updated:import("firebase/firestore").Timestamp|null;created:{seconds:number}|null};
export const code=(id:string)=>'SVS-'+id.slice(0,8).toUpperCase();
export type Rotation=Queue & { pos:number; last:string};
export function rotationRef(){return doc(connection!.db,'dispatch','rotation')}
export async function setRider(id:string,enable:boolean){
  const {db}=connection!;
  const ref=doc(db,'staff',id);
  await runTransaction(db,async tx=>{
    const q=(await tx.get(rotationRef())).data() as Rotation;
    const current=(await tx.get(ref)).data();
    if(!current||!['rider','pending','disabled'].includes(current.role))throw Error('Invalid staff');
    if((current.role==='rider')===enable)return;
    const remaining=q.order.filter(x=>x!==id);
    const order=[...remaining];
    if(enable){
      // Older accounts are ranked by their original registration, not approval time.
      const others=await Promise.all(remaining.map(x=>tx.get(doc(db,'staff',x))));
      const index=others.findIndex(s=>s.data()?.joinedAt?.toMillis()>current.joinedAt?.toMillis());
      order.splice(index<0?order.length:index,0,id);
    }
    const line=(q.line??q.order).filter(x=>x!==id);
    if(enable){
      const successor=order.slice(order.indexOf(id)+1).find(x=>line.includes(x));
      const index=successor?line.indexOf(successor):-1;
      line.splice(index<0||(!index&&q.last)?line.length:index,0,id);
    }
    tx.update(ref,{role:enable?'rider':'disabled'});
    tx.update(rotationRef(),{order,line,off:(q.off??[]).filter(x=>x!==id)});
  });
}
// Firestore is authoritative. The minute sweep recovers missed notifications.
async function notifyTurn(id:string){
  if(demo)return;
  try{
    const token=await connection!.auth.currentUser?.getIdToken();
    if(!token)return;
    await fetch('https://svs-avisos.svs-envios-76006.workers.dev/'+id,{
      method:'POST',headers:{Authorization:'Bearer '+token},keepalive:true,redirect:'error'
    });
  }catch{ /* A saved order must never be submitted twice on a network error. */ }
}
export async function book(details:Details,km:number,estimate:boolean){
  const {db,auth}=connection!;
  const id=await placeOrder(db,auth.currentUser!.uid,details,km,estimate);
  void notifyTurn(id);
  return code(id);
}
export async function change(job:Job,state:State,driver=job.driver){
  const ref=doc(connection!.db,'jobs',job.id);
  await runTransaction(connection!.db,async tx=>{
    const data=(await tx.get(ref)).data();
    if(!data || data.state!==job.state || data.driver!==job.driver)throw Error('changed');
    const timer=doc(connection!.db,'offers',job.id);
    if(state==='offered')tx.set(timer,offer(driver));
    else if(job.state==='offered')tx.delete(timer);
    tx.update(ref,{state,driver,updated:serverTimestamp()});
  });
  if(state==="offered")void notifyTurn(job.id);
}
