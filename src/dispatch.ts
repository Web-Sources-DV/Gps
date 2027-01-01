import {type Queue} from './offers';
import {placeOrder} from './rotation';
import {initializeApp} from 'firebase/app';
import {getAuth,connectAuthEmulator} from 'firebase/auth';
import {getFirestore,connectFirestoreEmulator,serverTimestamp,doc,runTransaction} from 'firebase/firestore';

export const demo=import.meta.env.VITE_EMULATORS==='true' && ['localhost','127.0.0.1'].includes(location.hostname);
export const enabled=demo || Boolean(import.meta.env.VITE_FIREBASE_CONFIG);
export function connect(){
  const config=demo ? {projectId:'demo-svs',apiKey:'demo-key',appId:'demo'} : JSON.parse(import.meta.env.VITE_FIREBASE_CONFIG);
  const app=initializeApp(config,'client');
  const auth=getAuth(app);
  const db=getFirestore(app);
  if(demo){
    connectAuthEmulator(auth,'http://127.0.0.1:9199',{disableWarnings:true});
    connectFirestoreEmulator(db,'127.0.0.1',8180);
  }
  return {auth,db};
}
export const connection=enabled?connect():null;
export type Stop={lat:number;lng:number;name:string;detail:string};
export type Details={points:Stop[];name:string;phone:string;recipient:string;payment:string};
export const labels={offered:'Por aceptar',pending:'Pendiente',assigned:'Aceptada',driving:'En camino',picked:'Recogido',processing:'En trámite',delivering:'En entrega',done:'Entregado',cancelled:'Cancelado'};
export type State=keyof typeof labels;
export type Job={id:string;owner:string;driver:string;state:State;tenths:number;estimate:boolean;stops:number;updated:import("firebase/firestore").Timestamp|null;created:{seconds:number}|null};
export const code=(id:string)=>'SVS-'+id.slice(0,8).toUpperCase();
export type Rotation=Queue & { pos:number; last:string};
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
export async function cancel(job:Job){
  const db=connection!.db;
  const ref=doc(db,'jobs',job.id);
  await runTransaction(db,async tx=>{
    const data=(await tx.get(ref)).data();
    if(!data || data.state!==job.state || data.driver!==job.driver || !['pending','offered'].includes(data.state))throw Error('changed');
    if(data.state==='offered')tx.delete(doc(db,'offers',job.id));
    tx.update(ref,{state:'cancelled',updated:serverTimestamp()});
  });
}
