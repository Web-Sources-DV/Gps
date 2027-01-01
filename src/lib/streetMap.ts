import L from 'leaflet';
import type {StyleSpecification} from 'maplibre-gl';

const attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const style:StyleSpecification={
  version:8,
  sources:{base:{type:'vector',url:'https://tiles.openfreemap.org/planet'}},
  glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  layers:[
    {id:'ground',type:'background',paint:{'background-color':'#eceff5'}},
    {id:'green',source:'base','source-layer':'landcover',type:'fill',
      filter:['in','class','wood','grass','farmland','scrub'],paint:{'fill-color':'#b6e2c1'}},
    {id:'parks',source:'base','source-layer':'park',type:'fill',paint:{'fill-color':'#b6e2c1'}},
    {id:'water',source:'base','source-layer':'water',type:'fill',paint:{'fill-color':'#afd8fa'}},
    {id:'rivers',source:'base','source-layer':'waterway',type:'line',minzoom:10,paint:{'line-color':'#afd8fa','line-width':2}},
    {id:'streets',source:'base','source-layer':'transportation',type:'line',minzoom:12,
      filter:['in','class','minor','tertiary','service','residential','unclassified','living_street'],
      paint:{'line-color':'#fff','line-width':['interpolate',['linear'],['zoom'],12,1,17,6]}},
    {id:'roads',source:'base','source-layer':'transportation',type:'line',
      filter:['in','class','primary','secondary','motorway','trunk'],
      paint:{'line-color':['match',['get','class'],['motorway','trunk'],'#8198c4','#ffffff'],
        'line-width':['interpolate',['linear'],['zoom'],7,1.4,12,3,17,9]}},
    {id:'names',source:'base','source-layer':'transportation_name',type:'symbol',minzoom:14,
      layout:{'symbol-placement':'line','text-field':['get','name'],'text-font':['Noto Sans Regular'],'text-size':12},
      paint:{'text-color':'#52627b','text-halo-color':'#fff','text-halo-width':1.5}},
    {id:'places',source:'base','source-layer':'place',type:'symbol',
      filter:['in','class','city','town','village','suburb','neighbourhood'],
      layout:{'text-field':['get','name'],'text-font':['Noto Sans Regular'],'text-size':15,'text-padding':16},
      paint:{'text-color':'#445470','text-halo-color':'#f4f7fc','text-halo-width':2}}
  ]
};

export function streetMap(map:L.Map){
  let disposed=false;
  let layer:L.Layer|undefined;
  let timer:number|undefined;
  map.setMaxZoom(19);
  map.setMinZoom(2);
  map.on('unload',()=>{disposed=true;clearTimeout(timer)});
  function fallback(){
    if(disposed || layer instanceof L.TileLayer)return;
    clearTimeout(timer);
    layer?.remove();
    layer=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution,maxZoom:19}).addTo(map);
  }
  map.whenReady(async()=>{
    try{
      if(!document.createElement("canvas").getContext("webgl2"))return fallback();
      const {maplibreGL}=await import('@maplibre/maplibre-gl-leaflet');
      if(disposed)return;
      const vector=maplibreGL({style,attributionControl:{customAttribution:
        '<a href="https://openfreemap.org">OpenFreeMap</a> · <a href="https://openmaptiles.org">OpenMapTiles</a> · '+attribution}});
      layer=vector;
      vector.addTo(map);
      const gl=vector.getMaplibreMap();
      timer=window.setTimeout(fallback,10000);
      gl.once('load',()=>clearTimeout(timer));
      gl.on('error',e=>{if('sourceId' in e && e.sourceId==='base')queueMicrotask(fallback)});
    }catch{fallback()}
  });
}
