// Only handle app navigation. Never cache orders, sessions or GPS data.
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.mode!=='navigate'||req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
  event.respondWith(fetch(req).catch(()=>new Response(
    `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>SVS · Sin conexión</title><main style="margin:15vh auto;padding:24px;max-width:360px;font:18px system-ui;color:#163638">
    <b>SVS · Clientes</b><h1>Sin conexión</h1><p>Comprueba tu conexión a internet para continuar.</p>
    <a href="" style="color:#075e54">Volver a intentar</a></main></html>`,
    {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}
  )));
});
