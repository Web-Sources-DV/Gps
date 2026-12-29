import {useEffect, useRef, useState} from 'react';
import L from 'leaflet';
import {CENTRAL_HUB} from '../data/panamaZones';
import type {LatLng} from '../lib/pricing';

export function LocationPicker({locationName,onConfirm,onCancel}:{
  locationName:string;
  onConfirm:(point:LatLng)=>void;
  onCancel:()=>void;
}){
  const container=useRef<HTMLDivElement>(null);
  const [point,setPoint]=useState<LatLng|null>(null);
  useEffect(()=>{
    const map=L.map(container.current!).setView([CENTRAL_HUB.lat,CENTRAL_HUB.lng],12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',maxZoom:19
    }).addTo(map);
    const icon=L.divIcon({className:'pin mapPin',html:'●',iconSize:[32,32]});
    const marker=L.marker(map.getCenter(),{icon,draggable:true});
    const update=()=>{
      const {lat,lng}=marker.getLatLng();
      setPoint({lat,lng});
    };
    marker.on('dragend',update);
    map.on('click',e=>{
      marker.setLatLng(e.latlng).addTo(map);
      update();
    });
    container.current?.scrollIntoView({block:'center'});
    return ()=>{map.remove()};
  },[]);
  return <div className="mt-2 space-y-2">
    <p className="text-sm">Amplía el mapa y toca el lugar de {locationName}. Puedes mover el pin.</p>
    <div ref={container} aria-label={'Marcar '+locationName} className="h-80 rounded-xl"/>
    <div className="flex items-center gap-3 text-sm">
      <button className="bg-emerald-800 text-white rounded-xl p-3 disabled:opacity-50" disabled={!point}
        onClick={()=>point&&onConfirm(point)}>Confirmar {locationName}</button>
      <button onClick={onCancel}>Cancelar</button>
    </div>
  </div>
}
