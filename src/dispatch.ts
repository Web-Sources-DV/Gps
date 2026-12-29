import {initializeApp} from 'firebase/app';
import {getAuth,connectAuthEmulator} from 'firebase/auth';
import {getFirestore,connectFirestoreEmulator,serverTimestamp,collection,doc,writeBatch,runTransaction} from 'firebase/firestore';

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
export const labels={pending:'Pendiente',assigned:'Aceptada',driving:'En camino',picked:'Recogido',processing:'En trámite',delivering:'En entrega',done:'Entregado',cancelled:'Cancelado'};
export type State=keyof typeof labels;
export type Job={id:string;owner:string;driver:string;state:State;tenths:number;estimate:boolean;stops:number;created:{seconds:number}|null};
export const code=(id:string)=>'SVS-'+id.slice(0,8).toUpperCase();
export async function book(details:Details,km:number,estimate:boolean){
  const {db,auth}=connection!;
  const job=doc(collection(db,'jobs'));
  const batch=writeBatch(db);
  batch.set(job,{owner:auth.currentUser!.uid,driver:'',state:'pending',tenths:Math.round(km*10),estimate,
    stops:details.points.length,created:serverTimestamp(),updated:serverTimestamp()});
  batch.set(doc(db,'details',job.id),details);
  await batch.commit();
}
export async function change(job:Job,state:State,driver=job.driver){
  const ref=doc(connection!.db,'jobs',job.id);
  await runTransaction(connection!.db,async tx=>{
    const data=(await tx.get(ref)).data();
    if(!data || data.state!==job.state || data.driver!==job.driver)throw Error('changed');
    tx.update(ref,{state,driver,updated:serverTimestamp()});
  });
}
