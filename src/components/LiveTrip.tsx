import {useEffect,useState} from 'react';
import {doc,onSnapshot,type Timestamp} from 'firebase/firestore';
import {connection,type Details,type State} from '../dispatch';
import {DeliveryMap} from './DeliveryMap';

type Fix={lat:number;lng:number;measured:Timestamp};
export function LiveTrip({id,state}:{id:string;state:State}){
  const [details,setDetails]=useState<Details>();
  const [fix,setFix]=useState<Fix>();
  const [now,tick]=useState(Date.now);
  const [error,fail]=useState(false);
  const [gpsError,failGps]=useState(false);
  const moving=['driving','picked','processing','delivering'].includes(state);
  useEffect(()=>{
    const db=connection!.db;
    const stops=onSnapshot(doc(db,'details',id),s=>setDetails(s.data() as Details),()=>fail(true));
    return stops;
  },[id]);
  useEffect(()=>{
    setFix(undefined);failGps(false);
    if(!moving)return;
    const position=onSnapshot(doc(connection!.db,'locations',id),s=>setFix(s.data() as Fix|undefined),()=>{setFix(undefined);failGps(true)});
    const clock=setInterval(()=>tick(Date.now()),5000);
    return ()=>{position();clearInterval(clock)};
  },[id,moving]);
  const age=fix?Math.max(0,Math.floor((now-fix.measured.toMillis())/1000)):Infinity;
  const status=state==='offered'?'Esperando aceptación':state==='pending'?'En espera de asignación':
    state==='assigned'?'GPS al iniciar recorrido':gpsError?'GPS no disponible':!fix?'Esperando GPS':
    age>30?'Sin señal desde las '+fix.measured.toDate().toLocaleTimeString('es-PA'):'En vivo · hace '+age+' s';
  return <section className="liveTrip">
    <div className="flex flex-wrap justify-between gap-1">
      <b>{moving||state==='assigned'?'Tu motorizado':'Tu recorrido'}</b>
      <span>{status}</span>
    </div>
    {error&&<p>No se pudieron cargar los puntos de la carrera.</p>}
    {details&&<DeliveryMap points={details.points} route={null} rider={age<=30?fix:undefined}/>}
    {details&&<p className="mapKey"><span>Retiro</span><span>Entrega</span>{age<=30&&<span>Motorizado</span>}</p>}
    {moving&&age>30&&<p className="mt-2">La ubicación aparecerá cuando el motorizado comparta una señal GPS reciente.</p>}
  </section>;
}
