import {LocationPicker} from './LocationPicker';
import {useEffect, useRef, useState} from 'react';
import {LocateFixed, MapPin, Search, X} from 'lucide-react';
import {PANAMA_ZONES} from '../data/panamaZones';
import {searchPanamaAddress, type LatLng} from '../lib/pricing';

export type Point = LatLng & {name:string};
const normalize = (s:string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');

export function AddressField({index,title,point,select,detail,update}:{
  index:number; title:string; point:Point|null; select:(p:Point|null)=>void;
  detail:string; update:(s:string)=>void;
}) {
  const [picking,setPicking]=useState(false);
  const [query,setQuery]=useState('');
  const [open,setOpen]=useState(false);
  const [results,setResults]=useState<Point[]>([]);
  const [status,setStatus]=useState('');
  const current=useRef(0);
  useEffect(()=>()=>{current.current++},[]);
  const addressOnly=title!=="Parada";
  const locationName=title.toLowerCase();
  const showGps=title!=="Entrega" && !query.trim();
  const zones=addressOnly ? [] : PANAMA_ZONES.filter(z=>normalize(z.name).includes(normalize(query.trim())));
  function choose(p:Point|null){
    current.current++;
    setPicking(false); setQuery(''); setOpen(false); setStatus(''); setResults([]); select(p);
  }
  async function search(){
    if(status==="Buscando…") return;
    if(query.trim().length<3){
      if(addressOnly)setStatus("Escribe la calle, el edificio o un lugar de referencia.");
      return;
    }
    const id=++current.current;
    setResults([]); setStatus('Buscando…'); setOpen(true);
    try{
      const matches=await searchPanamaAddress(query,AbortSignal.timeout(6000));
      if(current.current!==id)return;
      const options=matches.map(m=>({
        lat:m.lat, lng:m.lng,
        name:addressOnly ? m.displayName : m.displayName.split(',').slice(0,3).join(', ')
      }));
      if(addressOnly && options.length===1){
        choose(options[0]);
        return;
      }
      setResults(options);
      if(addressOnly){
        setStatus(options.length ? '¿Cuál es la dirección de '+locationName+'?' : 'No encontramos esa dirección. Prueba con la calle, el edificio y la ciudad.');
      }else{
        setStatus(options.length?'':'Sin resultados. Elige una zona cercana y ajusta el pin después.');
      }
    }catch{
      if(current.current===id)setStatus('No se pudo consultar el mapa. Inténtalo de nuevo.');
    }
  }
  function gps(){
    const id=++current.current;
    const fail=()=>{if(current.current===id)setStatus('GPS no disponible. Escribe la dirección.')};
    if(!navigator.geolocation)return fail();
    setStatus('Localizando…');
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(current.current===id)choose({name:'Mi ubicación',lat:coords.latitude,lng:coords.longitude});
    },fail,{timeout:8000,enableHighAccuracy:true});
  }
  return <section className="flex gap-3">
    <span className="pin">{index}</span>
    <div className="flex-1 min-w-0">
      <h2 className="font-bold text-sm mb-2">{title}</h2>
      {point ? <>
        <div className="flex justify-between gap-2 items-center mb-2">
          <strong className="text-lg leading-tight break-words min-w-0">{point.name}</strong>
          <button aria-label={'Cambiar '+title} onClick={()=>choose(null)} className="p-2 rounded-full bg-slate-100"><X size={16}/></button>
        </div>
        <input aria-label={'Detalles de '+title} value={detail} onChange={e=>update(e.target.value)}
          placeholder={title==='Parada'?'Ej. Firmar en notaría':'Detalle opcional (piso, apto.)'}/>
      </> : picking ? <LocationPicker locationName={locationName}
        onCancel={()=>setPicking(false)}
        onConfirm={p=>choose({...p,name:query.trim() || title+' en el mapa'})}
      /> : <div onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false)}}>
        <div className="relative">
          <input aria-label={title} value={query} placeholder={addressOnly?'Dirección de '+locationName:'Dirección o zona'}
            enterKeyHint="search"
            onBlur={e=>{
              if(addressOnly && !e.currentTarget.parentElement?.parentElement?.contains(e.relatedTarget)
                && query.trim() && !status) void search();
            }}
            onFocus={()=>setOpen(true)} onChange={e=>{current.current++;setResults([]);setStatus('');setQuery(e.target.value);setOpen(true)}}
            onKeyDown={e=>{if(e.key==='Enter')search();if(e.key==='Escape')setOpen(false)}} style={{paddingRight:42}}/>
          <button className="absolute right-0 top-0 h-full px-3" aria-label={showGps?'Usar mi ubicación':'Buscar dirección'} onClick={showGps?gps:search}>
            {showGps?<LocateFixed size={19}/>:<Search size={19}/>}
          </button>
        </div>
        {(addressOnly ? results.length>0 : open) && <div className="options">
          {!addressOnly && query.trim().length>=3 && <button onClick={search}>Buscar «{query}» en Panamá</button>}
          {[...results,...zones].map((p,i)=><button key={i} onClick={()=>choose(p)}>{p.name}</button>)}
        </div>}
        {addressOnly && !status && <p className="text-xs text-slate-600 mt-2">Escribe la calle o el edificio y pulsa la lupa.</p>}
        {status && <p role="status" className="text-xs mt-2">{status}</p>}
        {addressOnly && <button className="flex items-center gap-2 text-sm font-semibold text-cyan-900 py-3"
          onClick={()=>{
            current.current++;
            setResults([]); setStatus(''); setPicking(true);
          }}><MapPin size={18}/>Marcar {locationName} en el mapa</button>}
      </div>}
    </div>
  </section>
}
