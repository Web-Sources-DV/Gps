import {InstallApp} from './components/InstallApp';
import {enabled,demo} from './dispatch';
import {Order,Tracking} from './components/Dispatch';
import {useEffect,useMemo,useState} from 'react';
import {PlusCircle, X} from 'lucide-react';
import {TeamHeader} from './components/TeamHeader';
import './client.css';
import {AddressField,type Point} from './components/AddressField';
import {DeliveryMap} from './components/DeliveryMap';
import {calculateFare,fetchRoute,formatUsd,haversineKm,type RouteResult} from './lib/pricing';

export default function App(){
  return <>
    {demo&&<div className="bg-amber-100 text-center p-2">Demo local · Usa solo datos ficticios</div>}
    <Client/>
  </>;
}
function Client(){
  const [places,setPlaces]=useState<(Point|null)[]>([null,null,null]);
  const [notes,setNotes]=useState(['','','']);
  const [stop,setStop]=useState(false);
  const [back,setBack]=useState(false);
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
  return <main className="team client">
    <TeamHeader title="Cotiza tu envío" client/>
    <div className="frame content">
    <Tracking>
    <article className="quote">
      <InstallApp/>
      <h2 className="text-xl font-bold mb-5">¿Dónde recogemos y entregamos?</h2>
      <div className="locations">
        {field(0)}
        <button className="addStop" onClick={()=>{
          if(stop){choose(1,null);setBack(false)}
          setStop(!stop);
        }}>{stop?<X size={18}/>:<PlusCircle size={22}/>}{stop?'Quitar parada':'Agregar parada'}</button>
        {stop&&field(1)}
        {stop&&<label className="flex gap-2 items-center text-sm font-semibold cursor-pointer">
          <input type="checkbox" checked={back} onChange={e=>setBack(e.target.checked)}/>
          Regresar al punto de retiro</label>}
        {back?<div className="flex gap-3 items-center text-sm font-bold"><span className="pin">3</span>Regreso · {places[0]?.name||'Punto de retiro'}</div>:field(2)}
      </div>
      {points.length>0&&<>
        <DeliveryMap points={points} route={route} move={(i,p)=>choose(stop?i:i*2,{...p,name:points[i].name.replace(/ · Pin ajustado$/, '')+' · Pin ajustado'})}/>
        <p className="mapKey"><span>{back?'Retiro y regreso':'Retiro'}</span>{!back&&<span>Entrega</span>}</p>
        <p className="text-xs text-slate-600 mt-2">Arrastra los pines para ajustar cada ubicación.</p>
        <div role="status" className="fareSummary">
          {duplicate?'Elige puntos consecutivos distintos.':!route?'Calculando el recorrido…':<>
            <div className="flex items-center justify-between gap-2">
              <div><h2 className="font-semibold">Precio estimado</h2>
              <p className="text-sm text-slate-600">{fare.distanceKm.toFixed(1)} km{route.durationMin!=null&&!estimated&&" · "+Math.max(1,Math.round(route.durationMin))+" min de ruta"}{estimated && ' · Distancia estimada'}</p></div>
              <strong key={fare.totalUsd} className="amount">{formatUsd(fare.totalUsd)}</strong>
            </div>
            {estimated&&<p className="text-sm text-amber-900 mt-3">No pudimos verificar la ruta. Confirma el importe con el motorizado.</p>}
          </>}
        </div>
        {enabled&&route&&<Order km={fare.distanceKm} estimate={estimated} points={points.map((p,i)=>({name:p.name,lat:p.lat,lng:p.lng,detail:notes[back&&i===2?0:stop?i:i*2]}))}/>}
        {!enabled&&route&&<p>Pedidos temporalmente no disponibles.</p>}
      </>}
    </article>
    </Tracking>
    {location.hostname==="web-sources-dv.github.io"&&<p className="mt-5 text-sm text-center"><a className="underline" href="https://svs-envios-76006.web.app/">Consultar carreras del sitio anterior</a></p>}
    <footer className="text-center text-xs text-slate-500 mt-5">SVS · Panamá · +507 6316-4022</footer>
    </div>
  </main>
}
