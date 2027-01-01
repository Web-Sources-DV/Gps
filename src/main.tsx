import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {demo} from './dispatch';

const legacy=new URLSearchParams(location.search).has('equipo') || location.hash==='#equipo';
const adminUrl=demo?'http://127.0.0.1:5182/':import.meta.env.VITE_ADMIN_URL;
if(legacy && adminUrl){
  location.replace(adminUrl);
}else{
  createRoot(document.getElementById('root')!).render(
    legacy?<p>El panel de administración se trasladó. Solicita el nuevo enlace al responsable de SVS.</p>:<App/>
  );
}

if(import.meta.env.PROD && 'serviceWorker' in navigator){
  navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js').catch(()=>console.warn('No se pudo registrar el servicio de SVS.'));
}
