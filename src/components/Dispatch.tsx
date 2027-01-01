import {LiveTrip} from './LiveTrip';
import {schedule} from '../offers';
import {ArrowRight} from 'lucide-react';
import './team.css';
import {useEffect,useState} from 'react';
import {onAuthStateChanged,signInAnonymously} from 'firebase/auth';
import {collection,doc,onSnapshot,query,where} from 'firebase/firestore';
import {connection,labels,code,book,cancel,type Job,type Details,type Stop} from '../dispatch';
import {calculateFare,formatUsd} from '../lib/pricing';

const primary='rounded-xl bg-cyan-950 text-white px-4 py-3 font-semibold disabled:opacity-50';
const card='bg-white border border-slate-200 rounded-2xl p-5 space-y-3';
const failure='No se pudo confirmar la operación. Revisa tu conexión y los permisos.';
function useJobs(value:string){
  const [rows,set]=useState<Job[]>([]);
  const [error,fail]=useState(false);
  useEffect(()=>{
    set([]);
    if(!value)return;
    return onSnapshot(query(collection(connection!.db,'jobs'),where('owner','==',value)),snap=>{
      fail(false);
      set(snap.docs.filter(d=>!d.metadata.hasPendingWrites).map(d=>({...d.data(),id:d.id} as Job))
        .sort((a,b)=>(b.created?.seconds??0)-(a.created?.seconds??0)));
    },()=>{set([]);fail(true)});
  },[value]);
  useEffect(()=>{
    const stops=rows.flatMap(j=>j.state==='offered'&&j.updated?[schedule(connection!.db,j.id,j.updated)]:[]);
    return ()=>stops.forEach(stop=>stop());
  },[rows]);
  return {rows,error};
}
export function Order({points,km,estimate}:{points:Stop[];km:number;estimate:boolean}){
  const [busy,set]=useState(false);
  const [notice,say]=useState('');
  const [sent,mark]=useState(false);
  useEffect(()=>{mark(false);say('')},[JSON.stringify(points),km]);
  return <div className="request">

    {!sent&&<form className="space-y-3 mt-4" onSubmit={async e=>{
      e.preventDefault();
      if(busy)return;
      const data=new FormData(e.currentTarget);
      const field=(key:string)=>String(data.get(key)||'').trim();
      set(true);say('');
      try{
        const {auth}=connection!;
        await auth.authStateReady();
        if(!auth.currentUser)await signInAnonymously(auth);
        const number=await book({points,name:field('name'),phone:field('phone'),recipient:field('recipient'),payment:field('payment')},km,estimate);
        requestAnimationFrame(()=>document.getElementById('seguimiento')?.scrollIntoView({block:'start'}));
        mark(true);say(number+' · Carrera enviada al motorizado. Consulta Seguimiento arriba.');
      }catch(error){say(error instanceof Error && error.message==='NO_RIDERS'?'No hay motorizados habilitados. Inténtalo más tarde.':failure)}finally{set(false)}
    }}>
      <section className="space-y-2">
        <h2 className="font-bold text-lg">Contacto y pago</h2>
        <input autoComplete="name" required name="name" aria-label="Nombre" placeholder="Nombre" maxLength={100}/>
        <input required name="phone" autoComplete="tel" inputMode="numeric" type="tel" aria-label="Teléfono" placeholder="Teléfono" pattern="[0-9]{7,15}"/>
        <input name="recipient" placeholder="Destinatario y teléfono (opcional)" maxLength={150}/>
      </section>
      <label>Pago <select className="p-2" name="payment"><option>Yappy</option><option>Efectivo</option><option>Transferencia</option></select></label>
      <p className="text-sm">Tu contacto y direcciones se compartirán con SVS y el motorizado asignado. Precio por confirmar.</p>
      <button className="solid w-full" disabled={busy}>{busy?'Registrando…':'Pedir carrera'}<ArrowRight size={18}/></button>
    </form>}
    {notice&&<p role="status">{notice}</p>}
  </div>
}
function Info({id}:{id:string}){
  const [data,set]=useState<Details>();
  const [error,fail]=useState(false);
  useEffect(()=>onSnapshot(doc(connection!.db,'details',id),s=>set(s.data() as Details),()=>{set(undefined);fail(true)}),[id]);
  if(!data)return <p>{error?failure:'Cargando datos…'}</p>;
  return <div className="text-sm space-y-2">
    <p>{data.name} · <a className="underline" href={'tel:'+data.phone}>{data.phone}</a> · {data.payment}</p>
    {data.recipient&&<p>Recibe {data.recipient}</p>}
    {data.points.map((p,i)=><p key={i}><b>{i===0?'Retiro':i===data.points.length-1?'Entrega':'Parada'} · </b>
      <a className="underline" target="_blank" rel="noreferrer" href={'https://maps.google.com/?q='+p.lat+','+p.lng}>{p.name}</a> {p.detail}</p>)}
  </div>
}
function Ticket({job}:{job:Job}){
  const [busy,set]=useState(false);
  const [error,say]=useState('');
  const [expand,toggle]=useState(false);
  const s=job.state;
  async function cancelOrder(){
    if(!confirm('¿Cancelar la carrera?'))return;
    set(true);say('');
    try{await cancel(job)}catch{say('La carrera cambió o ya no está disponible.')}finally{set(false)}
  }
  return <article className={card}>
    <div className="flex flex-wrap justify-between gap-2"><b>{code(job.id)}</b><b className="text-teal-800">{labels[s]}</b></div>
    {s!=='done'&&s!=='cancelled'&&<LiveTrip id={job.id} state={s}/>}
    {s==='pending'&&<p>Nadie aceptó a tiempo. La carrera queda pendiente de asignación manual.</p>}
    <p>{job.stops} puntos · {job.tenths/10} km · {formatUsd(calculateFare(job.tenths/10).totalUsd)} aprox.{job.estimate?' · Ruta por verificar':''}</p>
    <button className="underline" onClick={()=>toggle(!expand)}>{expand?'Ocultar detalles':'Ver detalles'}</button>
    {expand&&<Info id={job.id}/>}
    {['pending','offered'].includes(s)&&<div className="flex flex-wrap gap-2 text-sm">{<button className={primary} disabled={busy} onClick={cancelOrder}>Cancelar</button>}</div>}
    {error&&<p>{error}</p>}
  </article>
}
export function Tracking({children}:{children:React.ReactNode}){
  const [uid,set]=useState('');
  useEffect(()=>{if(connection)return onAuthStateChanged(connection.auth,u=>set(u?.uid||''))},[]);
  const {rows,error}=useJobs(uid);
  const active=rows.filter(j=>j.state!=='cancelled'&&j.state!=='done');
  const closed=rows.filter(j=>j.state==='cancelled'||j.state==='done');
  return <>
    {uid&&<section id="seguimiento" className="trackingPanel space-y-3 mb-5" aria-label="Seguimiento">
      <h2>Seguimiento</h2>
      {error?<p role="alert">{failure}</p>:active.length===0?<p>No tienes carreras activas.</p>:
        active.map(j=><Ticket key={j.id} job={j}/>)}
    </section>}
    {children}
    {uid&&<section className="space-y-3 mt-5"><h2 className="font-bold">Historial</h2>
      {closed.length===0&&!error&&<p>Las carreras finalizadas aparecerán aquí.</p>}
      {closed.map(j=><Ticket key={j.id} job={j}/>)}
    </section>}
  </>;
}
