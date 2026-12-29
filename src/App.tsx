import {enabled,staffPage,demo} from './dispatch';
import {Order,Tracking,Team} from './components/Dispatch';
import {useEffect,useMemo,useState} from 'react';
import {Plus, MessageCircle, X} from 'lucide-react';
import {BrandLogo} from './components/BrandLogo';
import {AddressField,type Point} from './components/AddressField';
import {DeliveryMap} from './components/DeliveryMap';
import {WhatsAppSheet} from './components/WhatsAppSheet';
import {calculateFare,fetchRoute,formatUsd,haversineKm,type RouteResult} from './lib/pricing';

export default function App(){
  return <>
    {demo&&<div className="bg-amber-100 text-center p-2">Demo local · Usa solo datos ficticios</div>}
    {enabled&&staffPage?<Team/>:<Client/>}
  </>;
}
function Client(){
  const [places,setPlaces]=useState<(Point|null)[]>([null,null,null]);
  const [notes,setNotes]=useState(['','','']);
  const [stop,setStop]=useState(false);
  const [back,setBack]=useState(false);
  const [open,setOpen]=useState(false);
  const [quote,setQuote]=useState<{points:Point[],route:RouteResult}|null>(null);
  const points=useMemo(()=>{
    const [a,b,c]=places;
    const end=back?a:c;
    if(!a||!end||(stop&&!b))return [];
    return stop && b?[a,b,end]:[a,end];
  },[places,back,stop]);
  const duplicate=points.some((p,i)=>i>0&&haversineKm(p,points[i-1])<0.01);
  const route=quote?.points===points?quote.route:null;
  const fare=calculateFare(route?.distanceKm??0);
  useEffect(()=>{
    if(!points.length||duplicate)return;
    const controller=new AbortController();
    const timer=setTimeout(async()=>{
      try{
        const result=await fetchRoute(points,controller.signal);
        if(!controller.signal.aborted)setQuote({points,route:result});
      }catch(error){if(!controller.signal.aborted)console.error(error)}
    },400);
    return ()=>{clearTimeout(timer);controller.abort()};
  },[points,duplicate]);

  function note(i:number,value:string){setNotes(prev=>prev.map((s,j)=>i===j?value:s))}
  function choose(i:number,p:Point|null){
    setPlaces(prev=>prev.map((s,j)=>i===j?p:s));
    if(!p)note(i,'');
  }
  const titles=['Retiro','Parada','Entrega'];
  function field(i:number){
    return <AddressField key={i} title={titles[i]} index={i===2&&!stop?2:i+1}
      point={places[i]} detail={notes[i]} update={s=>note(i,s)} select={p=>choose(i,p)}/>;
  }
  const estimated=route?.source==='estimate';
  const message=[
    '*SVS · Solicitud de envío de documentos*',
    ...points.map((p,i)=>{
      const k=stop?i:i*2;
      const title=back&&i===2?'Regreso al retiro':titles[k];
      const detail=notes[back&&i===2?0:k].trim();
      return ['*'+(i+1)+'. '+title+'* · '+p.name,detail,
        'https://maps.google.com/?q='+p.lat.toFixed(6)+','+p.lng.toFixed(6)].filter(Boolean).join('\n');
    }),
    'Moto · Evitar autopistas y peajes',
    (estimated?'Estimación sin ruta verificada':'Ruta en moto')+' · '+fare.distanceKm.toFixed(1)+' km',
    '*Total aproximado '+formatUsd(fare.totalUsd)+' USD* · Por confirmar'
  ].join('\n\n');
  return <main className="mx-auto max-w-xl px-4 py-7 sm:py-12">
    <header className="flex items-center gap-3 mb-7">
      <BrandLogo variant="crest" className="w-10 h-12"/>
      <div><div className="font-serif-brand tracking-widest text-2xl">SVS</div>
        <p className="uppercase tracking-[.2em] text-[10px] text-slate-600">Custodia legal y logística</p></div>
    </header>
    <article className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-8 shadow-sm">
      <h1 className="text-3xl font-bold tracking-tight">Cotiza tu envío</h1>
      <div className="my-7 space-y-5">
        {field(0)}
        <button className="flex items-center gap-2 text-sm text-cyan-900 font-bold py-1" onClick={()=>{
          if(stop){choose(1,null);setBack(false)}
          setStop(!stop);
        }}>{stop?<X size={18}/>:<Plus size={18}/>}{stop?'Quitar parada':'Agregar parada'}</button>
        {stop&&field(1)}
        {stop&&<label className="flex gap-2 items-center text-sm font-semibold cursor-pointer">
          <input type="checkbox" checked={back} onChange={e=>setBack(e.target.checked)}/>
          Regresar al punto de retiro</label>}
        {back?<div className="flex gap-3 items-center text-sm font-bold"><span className="pin">3</span>Regreso · {places[0]?.name||'Punto de retiro'}</div>:field(2)}
      </div>
      {points.length>0&&<>
        <DeliveryMap points={points} route={route} move={(i,p)=>choose(stop?i:i*2,{...p,name:points[i].name.replace(/ · Pin ajustado$/, '')+' · Pin ajustado'})}/>
        <p className="text-xs text-slate-600 mt-2">Arrastra los pines para ajustar cada ubicación.</p>
        <div role="status" className="mt-5">
          {duplicate?'Elige puntos consecutivos distintos.':!route?'Calculando el recorrido…':<>
            <div className="flex items-center justify-between gap-2">
              <div><h2 className="font-semibold">Total aproximado</h2>
              <p className="text-sm text-slate-600">{fare.distanceKm.toFixed(1)} km{estimated && ' · Distancia estimada'}</p></div>
              <strong className="text-3xl">{formatUsd(fare.totalUsd)}</strong>
            </div>
            {estimated&&<p className="text-sm text-amber-900 mt-3">No pudimos verificar la ruta. Confirma la distancia y el precio por WhatsApp.</p>}
          </>}
        </div>
        {enabled&&route&&<Order km={fare.distanceKm} estimate={estimated} points={points.map((p,i)=>({name:p.name,lat:p.lat,lng:p.lng,detail:notes[back&&i===2?0:stop?i:i*2]}))}/>}
        {route&&<><button onClick={()=>setOpen(true)} className="mt-5 w-full rounded-xl bg-emerald-800 text-white flex gap-2 items-center justify-center font-bold py-4"><MessageCircle size={20}/>Solicitar por WhatsApp</button>
        <WhatsAppSheet open={open} onClose={()=>setOpen(false)} message={message} totalUsd={fare.totalUsd} distanceKm={fare.distanceKm}/></>}
      </>}
    </article>
    {enabled&&<Tracking/>}
    <footer className="text-center text-xs text-slate-500 mt-5">SVS · Panamá · +507 6316-4022</footer>
  </main>
}
