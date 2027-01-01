import {useEffect,useState} from 'react';
import {doc,onSnapshot,type Timestamp} from 'firebase/firestore';
import {connection,type Details,type State} from '../dispatch';
import {fetchRoute,haversineKm,type RouteResult} from '../lib/pricing';
import {DeliveryMap} from './DeliveryMap';

type Fix={lat:number;lng:number;measured:Timestamp};
export function LiveTrip({id,state}:{id:string;state:State}){
  const [details,setDetails]=useState<Details>();
  const [fix,setFix]=useState<Fix>();
  const [now,tick]=useState(Date.now);
  const [error,fail]=useState(false);
  const [gpsError,failGps]=useState(false);
  const moving=['assigned','driving','picked','processing','delivering'].includes(state);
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
  const live=moving && age<=30?fix:undefined;
  const pickup=state==='assigned'||state==='driving';
  const via=details?.points.length===3 && (state==='picked'||state==='processing');
  const destination=pickup?'retiro':via?'parada':'entrega';
  const target=details?.points[pickup?0:via?1:details.points.length-1];
  const near=live && target && haversineKm(live,target)<=0.075;
  const [plan,setPlan]=useState<{destination:string;route:RouteResult;origin:Fix}>();
  useEffect(()=>{
    if(!live || !target || near){setPlan(undefined);return}
    if(plan?.destination===destination && live.measured.toMillis()-plan.origin.measured.toMillis()<30000)return;
    const controller=new AbortController();
    fetchRoute([live,target],controller.signal,'tracking').then(route=>{
      if(!controller.signal.aborted)setPlan({destination,route,origin:live});
    }).catch(()=>{/* A new position or stage cancels the previous request. */});
    return ()=>controller.abort();
  },[live,target,destination,near,plan]);
  const route=live && !near && plan?.destination===destination?plan.route:null;
  const eta=route?.durationMin;
  const arrival=eta!=null && plan?new Date(plan.origin.measured.toMillis()+Math.max(1,eta)*60000).toLocaleTimeString('es-PA',{hour:'2-digit',minute:'2-digit'}):null;
  const status=state==='offered'?'Esperando aceptación':state==='pending'?'En espera de asignación':
    gpsError?'GPS no disponible':!fix?'Esperando GPS':
    age>30?'Sin señal desde las '+fix.measured.toDate().toLocaleTimeString('es-PA'):'En vivo · hace '+age+' s';
  return <section className="liveTrip">
    <div className="flex flex-wrap justify-between gap-1">
      <b>{moving?'Tu motorizado':'Tu recorrido'}</b>
      <span>{status}</span>
    </div>
    {error&&<p>No se pudieron cargar los puntos de la carrera.</p>}
    {live&&target&&<p className="my-2 text-sm" aria-live="polite">
      <strong>{near?'Cerca del punto de':'Ruta estimada al punto de'} {destination}</strong>
      {!near && (arrival && eta!=null ? <> · {Math.max(1,eta)} min · Llegada aprox. {arrival}</> :
        route?' · Ruta y tiempo no disponibles':' · Calculando llegada…')}
    </p>}
    {details&&<DeliveryMap points={details.points} route={route} rider={live}/>}
    {details&&<p className="mapKey"><span>Retiro</span><span>Entrega</span>{age<=30&&<span>Motorizado</span>}</p>}
    {moving&&age>30&&<p className="mt-2">La ubicación aparecerá cuando el motorizado comparta una señal GPS reciente.</p>}
  </section>;
}
