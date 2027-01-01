import {useEffect,useState} from 'react';
import {doc,onSnapshot,type Timestamp} from 'firebase/firestore';
import {connection,type Details} from '../dispatch';
import {DeliveryMap} from './DeliveryMap';

type Fix={lat:number;lng:number;measured:Timestamp};
export function LiveTrip({id}:{id:string}){
  const [details,setDetails]=useState<Details>();
  const [fix,setFix]=useState<Fix>();
  const [now,tick]=useState(Date.now);
  const [error,fail]=useState(false);
  useEffect(()=>{
    const db=connection!.db;
    const stops=onSnapshot(doc(db,'details',id),s=>setDetails(s.data() as Details),()=>fail(true));
    const position=onSnapshot(doc(db,'locations',id),s=>setFix(s.data() as Fix|undefined),()=>{setFix(undefined);fail(true)});
    const clock=setInterval(()=>tick(Date.now()),5000);
    return ()=>{stops();position();clearInterval(clock)};
  },[id]);
  const age=fix?Math.max(0,Math.floor((now-fix.measured.toMillis())/1000)):Infinity;
  return <section className="liveTrip">
    <div className="flex flex-wrap justify-between gap-1">
      <b>Tu motorizado</b>
      <span>{error?'Seguimiento no disponible':!fix?'Esperando GPS':age>30?'Sin señal reciente · '+fix.measured.toDate().toLocaleTimeString('es-PA'): 'En vivo · hace '+age+' s'}</span>
    </div>
    {details&&<DeliveryMap points={details.points} route={null} rider={age<=30?fix:undefined}/>}
    <p className="mapKey"><span>Retiro</span><span>Entrega</span>{age<=30&&<span>Motorizado</span>}</p>
  </section>;
}
