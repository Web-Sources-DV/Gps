import {useEffect,useState} from 'react';
import {Download} from 'lucide-react';

interface InstallPrompt extends Event {
  prompt():Promise<void>;
  userChoice:Promise<{outcome:'accepted'|'dismissed'}>;
}

export function InstallApp(){
  const [prompt,setPrompt]=useState<InstallPrompt>();
  const [help,showHelp]=useState(false);
  const [installed,setInstalled]=useState(()=>{
    const ios=navigator as Navigator & {standalone?:boolean};
    return ios.standalone || matchMedia('(display-mode: standalone)').matches;
  });
  useEffect(()=>{
    function ready(event:Event){
      event.preventDefault();
      setPrompt(event as InstallPrompt);
      showHelp(false);
    }
    function complete(){setInstalled(true)}
    window.addEventListener('beforeinstallprompt',ready);
    window.addEventListener('appinstalled',complete);
    return ()=>{
      window.removeEventListener('beforeinstallprompt',ready);
      window.removeEventListener('appinstalled',complete);
    };
  },[]);
  async function install(){
    if(!prompt){showHelp(!help);return}
    setPrompt(undefined);
    try{
      await prompt.prompt();
      if((await prompt.userChoice).outcome==='accepted')setInstalled(true);
    }catch{showHelp(true)}
  }
  if(installed)return null;
  return <div className="mb-5">
    <button className="flex items-center justify-center gap-2 w-full rounded-xl bg-teal-50 text-teal-900 font-bold py-3" type="button" onClick={install}>
      <Download size={18}/> Instalar SVS Envíos
    </button>
    {help&&<div role="status" className="text-sm mt-3 space-y-2">
      <p><b>Android</b> · Abre esta página en Chrome, toca ⋮ y elige «Añadir a pantalla de inicio» y luego «Instalar».</p>
      <p><b>iPhone</b> · Abre en Safari, toca Compartir y elige «Añadir a pantalla de inicio».</p>
    </div>}
  </div>;
}
