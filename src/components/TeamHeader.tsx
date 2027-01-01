import {LogOut, ArrowLeft} from 'lucide-react';
import {BrandLogo} from './BrandLogo';

function CityLines(){
  return <svg className="cityLines" viewBox="0 0 620 244" aria-hidden="true">
    <defs>
      <pattern id="blocks" width="112" height="80" patternUnits="userSpaceOnUse">
        <path d="M0 0H112V80H0ZM0 39H112M23 0V80M74 0V80M23 21H74M23 58H74M48 39V80M92 0V39M0 66H23M74 54H112" fill="none" stroke="#b5bec9" strokeWidth=".65"/>
      </pattern>
      <pattern id="west" href="#blocks" patternTransform="rotate(26) scale(.76)"/>
      <pattern id="east" href="#blocks" patternTransform="rotate(-19) scale(.69)"/>
    </defs>
    <g opacity=".32">
      <path fill="url(#west)" d="M0 0H234L258 58L181 160L134 187L0 163Z"/>
      <path fill="url(#east)" d="M249 0H620V175L485 145L407 175L364 154L330 197L278 213L227 196L187 161L265 58Z"/>
      <g fill="none" stroke="#c5cbd1" strokeWidth="1.3">
        <path d="M0 117L55 95L180 158L230 196Q303 231 364 153L407 175L485 144L620 175M240 0L262 58L163 187M0 47L220 154L499 56L532 160M382 0L440 164M78 0L23 111"/>
        <path d="M36 151Q198 186 310 47L457 0M381 171L367 205L387 210L406 177M330 196L347 215L360 206L342 182M518 0L469 35L498 110L620 69"/>
      </g>
    </g>
    <path id="cityRoute" className="trace" d="M119 136L168 109Q175 105 183 109L212 123Q221 128 230 116L249 88Q256 80 265 83L323 98Q338 102 347 94L390 53Q396 48 408 52L461 72" fill="none" stroke="#f5f6f8" strokeWidth="3" strokeLinecap="round" pathLength="1"/>
    {[ [119,136],[461,72] ].map(([cx,cy])=><circle key={cx} cx={cx} cy={cy} r="6" fill="#121317" stroke="white" strokeWidth="3"/>)}
    <circle className="routeLight" r="6" fill="white">
      <animateMotion dur="10s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.24;1" keySplines="0 0 .58 1;0 0 1 1" keyPoints="0;1;1"><mpath href="#cityRoute"/></animateMotion>
    </circle>
  </svg>
}
export function TeamHeader({title,email,exit,client}:{title:string;email?:string|null;exit?:()=>void;client?:boolean}){
  return <header className="teamHead">
    <div className="frame">
      <CityLines/>
      <div className="mast">
        <a href="./" aria-label="SVS · Volver al cotizador">
          <BrandLogo className="shield"/><span>SVS</span><small>Custodia legal<br/>y logística</small>
        </a>
        {client?null:email?<button aria-label="Cerrar sesión" onClick={exit}><LogOut size={19}/><span>Cerrar sesión</span></button>:
          <a className="back" href="./"><ArrowLeft size={18}/> Cotizador</a>}
      </div>
      <h1>{title}</h1>
      {email&&<p>{email}</p>}
    </div>
  </header>
}
