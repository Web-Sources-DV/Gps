import {useEffect,useRef} from 'react';
import L from 'leaflet';
import type {LatLng,RouteResult} from '../lib/pricing';

export function DeliveryMap({points,route,move,rider}:{points:LatLng[];route:RouteResult|null;rider?:LatLng;move?:(i:number,p:LatLng)=>void}){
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
      L.polyline(route.geometry,{color:'white',weight:9,opacity:.9}).addTo(group);
      const line=L.polyline(route.geometry,{color:'#0f766e',weight:5}).addTo(group);
      bounds.extend(line.getBounds());
    }
    const back=points.length===3 && points[0].lat===points[2].lat && points[0].lng===points[2].lng;
    points.forEach((p,i)=>{
      if(back && i===2)return;
      const icon=L.divIcon({className:'pin mapPin '+(!i?'pickup':i===points.length-1?'destination':'stop'),html:back && !i?'1 / 3':String(i+1),iconSize:[38,38]});
      const marker=L.marker(p,{icon,draggable:!!move,title:!i?'Retiro':i===points.length-1?'Entrega':'Parada'}).addTo(group);
      marker.on('dragend',()=>{const {lat,lng}=marker.getLatLng();callback.current?.(i,{lat,lng})});
    });
    m.fitBounds(bounds,{padding:[38,38],maxZoom:16,animate:false});
    return ()=>{group.remove()};
  },[points,route]);
  useEffect(()=>{
    if(!rider)return;
    const m=map.current!;
    const icon=L.divIcon({className:'riderDot',iconSize:[24,24]});
    const marker=L.marker(rider,{title:'Motorizado',icon,zIndexOffset:500}).addTo(m);
    if(!m.getBounds().pad(-0.05).contains(rider)){
      m.fitBounds(L.latLngBounds(points).extend(rider),{padding:[32,32],maxZoom:16});
    }
    return ()=>{marker.remove()};
  },[points,rider]);
  return <div ref={container} aria-label="Mapa de la carrera" className="h-72 rounded-2xl"/>;
}
