import {useEffect,useRef} from 'react';
import L from 'leaflet';
import type {LatLng,RouteResult} from '../lib/pricing';

export function DeliveryMap({points,route,move}:{points:LatLng[];route:RouteResult|null;move:(i:number,p:LatLng)=>void}){
  const container=useRef<HTMLDivElement>(null);
  const map=useRef<L.Map|null>(null);
  const callback=useRef(move);
  callback.current=move;
  useEffect(()=>{
    const m=L.map(container.current!,{scrollWheelZoom:false});
    map.current=m;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',maxZoom:19
    }).addTo(m);
    const observer=new ResizeObserver(()=>m.invalidateSize());
    observer.observe(container.current!);
    return ()=>{observer.disconnect();m.remove();map.current=null};
  },[]);
  useEffect(()=>{
    const m=map.current!;
    const group=L.layerGroup().addTo(m);
    const bounds=L.latLngBounds(points);
    if(route?.geometry.length){
      const line=L.polyline(route.geometry,{color:'#164e63',weight:5}).addTo(group);
      bounds.extend(line.getBounds());
    }
    const back=points[0]===points[2];
    points.forEach((p,i)=>{
      if(back && i===2)return;
      const icon=L.divIcon({className:'pin mapPin',html:back && !i?'1 / 3':String(i+1),iconSize:[38,38]});
      const marker=L.marker(p,{icon,draggable:true}).addTo(group);
      marker.on('dragend',()=>{const {lat,lng}=marker.getLatLng();callback.current(i,{lat,lng})});
    });
    m.fitBounds(bounds,{padding:[38,38],maxZoom:16,animate:false});
    return ()=>{group.remove()};
  },[points,route]);
  return <div ref={container} aria-label="Mapa de la carrera" className="h-72 rounded-2xl"/>;
}
