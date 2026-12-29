import {Truck,Route,Layers,MapPin,ChevronDown,Users,Search,ArrowRight,Package,ChevronRight} from 'lucide-react';
import {TeamHeader} from './TeamHeader';
import './team.css';
import {useEffect,useState} from 'react';
import {sendPasswordResetEmail,onAuthStateChanged,signInAnonymously,signInWithEmailAndPassword,signOut} from 'firebase/auth';
import {collection,doc,limit,onSnapshot,orderBy,query,updateDoc,where,type QueryConstraint} from 'firebase/firestore';
import {connection,labels,code,book,change,type Job,type Details,type Stop,type State} from '../dispatch';
import {calculateFare,formatUsd} from '../lib/pricing';

const primary='rounded-xl bg-cyan-950 text-white px-4 py-3 font-semibold disabled:opacity-50';
const card='bg-white border border-slate-200 rounded-2xl p-5 space-y-3';
const failure='No se pudo confirmar la operación. Revisa tu conexión y los permisos.';
type Staff={id:string;email:string;role:string};
function useJobs(filter:string,value:string){
  const [rows,set]=useState<Job[]>([]);
  const [error,fail]=useState(false);
  useEffect(()=>{
    if(!value)return;
    const constraints:QueryConstraint[]=filter?[where(filter,'==',value)]:[orderBy('created','desc'),limit(100)];
    return onSnapshot(query(collection(connection!.db,'jobs'),...constraints),snap=>{
      fail(false);
      set(snap.docs.filter(d=>!d.metadata.hasPendingWrites).map(d=>({...d.data(),id:d.id} as Job))
        .sort((a,b)=>(b.created?.seconds??0)-(a.created?.seconds??0)));
    },()=>{set([]);fail(true)});
  },[filter,value]);
  return {rows,error};
}
export function Order({points,km,estimate}:{points:Stop[];km:number;estimate:boolean}){
  const [busy,set]=useState(false);
  const [notice,say]=useState('');
  const [sent,mark]=useState(false);
  useEffect(()=>{mark(false);say('')},[JSON.stringify(points),km]);
  return <details className="my-4 border-t pt-4" open={sent||undefined}>
    <summary className="cursor-pointer font-bold text-cyan-950">Solicitar en la aplicación</summary>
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
        await book({points,name:field('name'),phone:field('phone'),recipient:field('recipient'),payment:field('payment')},km,estimate);
        mark(true);say('Solicitud registrada. Consulta su estado en Mis carreras. No hace falta reenviarla por WhatsApp.');
      }catch{say(failure)}finally{set(false)}
    }}>
      <section className="space-y-2">
        <input required name="name" aria-label="Nombre" placeholder="Nombre" maxLength={100}/>
        <input required name="phone" type="tel" aria-label="Teléfono" placeholder="Teléfono" pattern="[0-9]{7,15}"/>
        <input name="recipient" placeholder="Destinatario y teléfono (opcional)" maxLength={150}/>
      </section>
      <label>Pago <select className="p-2" name="payment"><option>Yappy</option><option>Efectivo</option><option>Transferencia</option></select></label>
      <p className="text-sm">Tu contacto y direcciones se compartirán con SVS y el motorizado asignado. Precio por confirmar.</p>
      <button className={primary} disabled={busy}>{busy?'Registrando…':'Confirmar solicitud'}</button>
    </form>}
    <p role="status">{notice}</p>
  </details>
}
function Info({id,staff=false}:{id:string;staff?:boolean}){
  const [data,set]=useState<Details>();
  const [error,fail]=useState(false);
  useEffect(()=>onSnapshot(doc(connection!.db,'details',id),s=>set(s.data() as Details),()=>{set(undefined);fail(true)}),[id]);
  if(!data)return <p>{error?failure:'Cargando datos…'}</p>;
  return <div className="text-sm space-y-2">
    <p>{data.name} · <a className="underline" href={'tel:'+data.phone}>{data.phone}</a> · {data.payment}</p>
    {data.recipient&&<p>Recibe {data.recipient}</p>}
    {staff?data.points.map((p,i)=><a key={i} className="waypoint" href={'https://maps.google.com/?q='+p.lat+','+p.lng} target="_blank" rel="noreferrer"><MapPin size={19}/><span><b>{i===0?'Retiro':i===data.points.length-1?'Entrega':'Parada'}</b>{p.name}{p.detail&&<small>{p.detail}</small>}</span><ChevronRight size={18}/></a>):data.points.map((p,i)=><p key={i}><b>{i===0?'Retiro':i===data.points.length-1?'Entrega':'Parada'} · </b>
      <a className="underline" target="_blank" rel="noreferrer" href={'https://maps.google.com/?q='+p.lat+','+p.lng}>{p.name}</a> {p.detail}</p>)}
  </div>
}
function Ticket({job,mode,team=[],after}:{after?:(s:State)=>void;job:Job;mode:string;team?:Staff[]}){
  const [busy,set]=useState(false);
  const [error,say]=useState('');
  const [expand,toggle]=useState(false);
  const s=job.state,admin=mode==='admin',client=mode==='client';
  const next:Partial<Record<State,State>>={assigned:'driving',driving:'picked',picked:job.stops===3?'processing':'delivering',processing:'delivering',delivering:'done'};
  function action(state:State,text:string,driver?:string){
    return <button className={client?primary:state==='cancelled'||state==='pending'?'ghost':'solid'} disabled={busy} onClick={async()=>{
      if(state==='cancelled'&&!confirm('¿Cancelar la carrera?'))return;
      set(true);say('');
      try{await change(job,state,driver);after?.(state)}catch{say('La carrera cambió o ya no está disponible.')}finally{set(false)}
    }}>{text}{!client&&state!=='cancelled'&&state!=='pending'&&<ArrowRight size={18}/>}</button>;
  }
  const closed=s==='done'||s==='cancelled';
  const nextAction:Partial<Record<State,string>>={driving:'Iniciar recorrido',picked:'Confirmar retiro',processing:'Iniciar trámite',delivering:'Ir a la entrega',done:'Confirmar entrega'};
  const steps:State[]=['assigned','driving','picked',...(job.stops===3?['processing' as State]:[]),'delivering','done'];
  const [driver,pick]=useState('');
  if(!client)return <article className="ride">
    <header><Package size={22}/><span>{code(job.id)}</span><b data-state={s}>{labels[s]}</b></header>
    <div className="fare"><strong>{formatUsd(calculateFare(job.tenths/10).totalUsd)}</strong> aprox.
      <time>{job.created&&new Date(job.created.seconds*1000).toLocaleString('es-PA',{timeZone:'America/Panama',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</time>
    </div>
    <div className="journey"><Route size={17}/>{job.tenths/10} km <MapPin size={16}/>{job.stops} puntos</div>
    {job.estimate&&<small>Ruta por verificar</small>}
    {s!=='pending'&&s!=='cancelled'&&<div className="steps" aria-label={labels[s]}>{steps.map((key,i)=><i key={key} className={i<=steps.indexOf(s)?'filled':''}/>)}</div>}
    {admin&&job.driver&&<small>{team.find(t=>t.id===job.driver)?.email}</small>}
    {(admin||s!=='pending')&&<button className="toggle" aria-expanded={expand} onClick={()=>toggle(!expand)}>{expand?'Ocultar detalles':'Ver detalles'}<ChevronDown size={16}/></button>}
    {expand&&<div className="info"><Info id={job.id} staff/></div>}
    <div className="actions">
      {admin&&s==='pending'&&<>
        <select value={driver} aria-label="Elegir motorizado" onChange={e=>pick(e.target.value)}>
          <option value="">Elegir motorizado</option>
          {team.filter(t=>t.role==='rider').map(t=><option key={t.id} value={t.id}>{t.email}</option>)}
        </select>
        {driver&&team.some(t=>t.id===driver&&t.role==='rider')?action('assigned','Asignar',driver):<button disabled className='solid'>Asignar</button>}
      </>}
      {next[s]&&action(next[s]!,nextAction[next[s]!]!)}
      {admin&&s==='assigned'&&action('pending','Liberar','')}
      {admin&&!closed&&action('cancelled','Cancelar')}
    </div>
    {error&&<p role="alert">{error}</p>}
  </article>;

  return <article className={card}>
    <div className="flex flex-wrap justify-between gap-2"><b>{code(job.id)}</b><b className="text-teal-800">{labels[s]}</b></div>
    <p>{job.stops} puntos · {job.tenths/10} km · {formatUsd(calculateFare(job.tenths/10).totalUsd)} aprox.{job.estimate?' · Ruta por verificar':''}</p>
    <button className="underline" onClick={()=>toggle(!expand)}>{expand?'Ocultar detalles':'Ver detalles'}</button>
    {expand&&<Info id={job.id}/>}
    {s==='pending'&&<div className="flex flex-wrap gap-2 text-sm">{action('cancelled','Cancelar')}</div>}
    {error&&<p>{error}</p>}
  </article>
}
function History({uid}:{uid:string}){
  const {rows,error}=useJobs('owner',uid);
  return <section className="space-y-3 mt-5"><h2 className="font-bold">Mis carreras en este navegador</h2>
    {error&&<p>{failure}</p>}{rows.map(j=><Ticket key={j.id} job={j} mode="client"/>)}</section>
}
export function Tracking(){
  const [uid,set]=useState('');
  useEffect(()=>onAuthStateChanged(connection!.auth,u=>set(u?.uid||'')),[]);
  return <>{uid&&<History key={uid} uid={uid}/>}<a className="block text-center mt-6 underline text-sm" href="?equipo">Administración</a></>
}
function Board(){

  const [team,set]=useState<Staff[]>([]);
  const [error,fail]=useState(false);
  const jobs=useJobs('','latest');
  useEffect(()=>{
    return onSnapshot(collection(connection!.db,'staff'),s=>set(s.docs.map(d=>({...d.data(),id:d.id} as Staff))),()=>fail(true));
  },[]);
  const drivers=team.filter(t=>['pending','rider','disabled'].includes(t.role))
    .sort((a,b)=>Number(b.role==='pending')-Number(a.role==='pending'));
  const pending=drivers.filter(t=>t.role==='pending').length;
  const [view,show]=useState<'pending'|'active'|'closed'|null>(null);
  const [search,find]=useState('');
  const [staffFilter,filter]=useState('');
  const all=jobs.rows;
  const available=jobs.rows.filter(j=>j.state==='pending');
  const active=all.filter(j=>!['pending','done','cancelled'].includes(j.state));
  const closed=all.filter(j=>['done','cancelled'].includes(j.state));
  const tabs=[
    {key:'pending',name:'Por asignar',icon:Truck,list:available},
    {key:'active',name:'En curso',icon:Route,list:active},
    {key:'closed',name:'Historial',icon:Layers,list:closed}
  ] as const;
  const tab=tabs.find(t=>t.key===(view??'pending'))!;
  const visible=tab.list.filter(j=>code(j.id).includes(search.toUpperCase().trim()));
  const staffRows=drivers.filter(t=>t.email.toLowerCase().includes(staffFilter.trim().toLowerCase()));
  return <>
    <nav className="metrics" aria-label="Filtrar carreras">
      {tabs.map(({key,name,icon:Icon,list})=><button key={key} aria-pressed={tab.key===key}
        onClick={()=>{show(key);find('')}}>
        <Icon size={21}/><strong key={list.length}>{list.length}</strong><span>{name}</span>
      </button>)}
    </nav>
    {(jobs.error||error)&&<p role="alert">{failure}</p>}
    <div className="columns">
      <div>
        <div className="listTitle"><h2>{tab.key==='active'?'Carreras en curso':tab.name}</h2>
        <label><Search size={16}/><input aria-label="Buscar por código" type="search" placeholder="Código" value={search} onChange={e=>find(e.target.value)}/></label></div>
        <p className="caption">Últimas 100 solicitudes · Hora de Panamá</p>
        <div key={tab.key} className="rides">
          {visible.map(j=><Ticket key={j.id} job={j} mode="admin" team={team}
            after={state=>{show(state==='done'||state==='cancelled'?'closed':state==='pending'?'pending':'active');find('')}}/>)}
          {!visible.length&&<div className="empty"><tab.icon size={30}/>
            <b>{search?'Sin coincidencias':tab.key==='pending'?'No hay carreras pendientes':tab.key==='active'?'No hay carreras en curso':'Todavía no hay historial'}</b>
            {search?<button onClick={()=>find('')}>Limpiar búsqueda</button>:<small>{tab.key==='pending'?'Las nuevas solicitudes aparecerán aquí.':tab.key==='active'?'Aquí verás las carreras asignadas.':'Aquí aparecerán las entregas y cancelaciones.'}</small>}
          </div>}
        </div>
      </div>
      <section className="drivers">
        <h2><Users size={21}/> Motorizados</h2>
        <p className="caption">{pending} pendientes · {drivers.filter(t=>t.role==='rider').length} activos</p>
        <input aria-label="Buscar motorizado" type="search" placeholder="Buscar por correo" value={staffFilter} onChange={e=>filter(e.target.value)}/>
        {pending>0&&<p className="caption">Confirma el correo y el código antes de autorizar.</p>}
        {!staffRows.length&&<p>{staffFilter?'Sin coincidencias':'Las solicitudes de acceso aparecerán aquí.'}</p>}
        {staffRows.map(t=><div key={t.id} className="person">
          <span className="avatar">{t.email.slice(0,2).toUpperCase()}</span>
          <div><strong>{t.email}</strong><small>{t.role==='rider'?'Activo':t.role==='pending'?'Pendiente':'Desactivado'} · {t.id.slice(-8)}</small></div>
          <button className={t.role==='rider'?'ghost':'solid'} onClick={async()=>{
            const enable=t.role!=='rider';
            if(!confirm((enable?'¿Autorizar como motorizado a ':'¿Desactivar a ')+t.email+'?'))return;
            try{
              await updateDoc(doc(connection!.db,'staff',t.id),{role:enable?'rider':'disabled'});
              fail(false);
            }catch{fail(true)}
          }}>{t.role==='rider'?'Desactivar':t.role==='pending'?'Autorizar motorizado':'Reactivar'}</button>
        </div>)}
      </section>
    </div>
  </>
}

export function Team(){
  const {auth,db}=connection!;
  const [uid,set]=useState('');
  const [role,update]=useState('');
  const [notice,say]=useState('');
  const [reset,recover]=useState(false);
  useEffect(()=>onAuthStateChanged(auth,u=>{update('');set(u?.uid||'')}),[]);
  useEffect(()=>{
    if(!uid)return;
    return onSnapshot(doc(db,'staff',uid),s=>update(s.data()?.role||'unknown'),()=>say(failure));
  },[uid]);
  const board=role==='admin';
  return <main className={'team '+(board?role:'access')}>
    <TeamHeader title={role==='admin'?'Administración':reset?'Recuperar acceso':'Acceso administrativo'} email={uid?auth.currentUser?.email:null} exit={()=>signOut(auth)}/>
    <div className="frame content">
    {!uid?<form className="login" onSubmit={async e=>{
      e.preventDefault();say('');
      const data=new FormData(e.currentTarget);
      const email=String(data.get('email')).trim(),password=String(data.get('password'));
      try{
        if(reset){
          await sendPasswordResetEmail(auth,email);
          say("Si la cuenta existe, revisa tu correo y la carpeta de spam para elegir una contraseña.");
          recover(false);
        }else await signInWithEmailAndPassword(auth,email,password);
      }catch{say('Revisa tus datos de acceso y la conexión.')}
    }}>
      <section className="space-y-3"><input name="email" type="email" placeholder="Correo" required/>
      {!reset&&<input name="password" type="password" placeholder="Contraseña" minLength={1} required/>}</section>
      <button className={primary}>{reset?'Enviar enlace a mi correo':'Entrar'}</button>
      <button type="button" className="block underline" onClick={()=>{recover(!reset);say("")}}>{reset?"Volver al acceso":"Crear o recuperar contraseña"}</button>
    </form>:<>
      {board?<Board/>:<p className="login">{!role?'Verificando acceso…':'Esta cuenta no tiene acceso administrativo.'}</p>}
    </>}
    {notice&&<p role="status">{notice}</p>}
      {!board&&<a className="block mt-5 underline text-center" href="https://svs-motorizados.web.app/">Ir a la aplicación de motorizados</a>}
    </div>
  </main>
}
