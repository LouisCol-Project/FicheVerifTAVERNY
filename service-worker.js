importScripts('./drive-config.js');
const CACHE='verif-tav-v63-20261126';
const PHOTO_CACHE='verif-drive-photos-v1';
const SHELL=['./index.html','./app.css','./mobile.css','./app.js','./model.js','./backend.js','./photo-storage.js','./drive-config.js','./upgrade.css','./assets-index.js','./manifest.json','./icon.svg','./icon-192.png','./icon-512.png','./icon-maskable.png','./assets/logo.png','./assets/centre.webp',...['VSSUAP','FPTGP','CCFM','VSRM','VTU'].map(v=>'./assets/vehicles/'+v+'.webp')];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE&&(k.startsWith('verif-tav-')||k.startsWith('cis-tav-'))).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==self.location.origin)return;
  const base=new URL('./',self.location.href);
  if(!u.pathname.startsWith(base.pathname))return;
  const path='./'+u.pathname.slice(base.pathname.length);
  if(path==='./drive-media'){e.respondWith(driveMedia(r));return;}
  if(r.mode==='navigate'&&(path==='./'||path==='./index.html')){
    e.respondWith(fetch(r).catch(()=>caches.match('./index.html')));return;
  }
  if(SHELL.includes(path)||path.startsWith('./assets/reference/')||path.startsWith('./assets/splash/'))e.respondWith(fetch(r).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(path,copy));}return res;}).catch(()=>caches.match(path)));
});

const inFlight=new Map();
async function driveMedia(r){
 const key=r.url,cache=await caches.open(PHOTO_CACHE),old=await cache.match(key),age=old?Date.now()-Number(old.headers.get('X-Cached-At')||0):Infinity;
 if(old&&age<(old.status===404?3600000:86400000))return old;
 if(inFlight.has(key))return (await inFlight.get(key)).clone();
 const work=(async()=>{try{
  if(!self.VERIF_DRIVE_API)throw Error('API non configurée');
  const url=new URL(self.VERIF_DRIVE_API);url.searchParams.set('action','image');url.searchParams.set('path',new URL(key).searchParams.get('path'));
  const res=await fetch(url,{credentials:'omit',cache:'no-store',redirect:'follow',signal:AbortSignal.timeout?AbortSignal.timeout(12000):undefined});const d=await res.json();let response;
  if(d.missing)response=new Response(null,{status:404,headers:{'X-Cached-At':String(Date.now())}});
  else {if(!d.ok||!/^image\/(jpeg|png|webp)$/.test(d.mime))throw Error('Image indisponible');const bytes=Uint8Array.from(atob(d.base64),c=>c.charCodeAt(0));response=new Response(bytes,{headers:{'Content-Type':d.mime,'X-Cached-At':String(Date.now()),'Cache-Control':'no-store'}});}
  try{await cache.put(key,response.clone());}catch{}return response;
 }catch{return old||new Response(null,{status:503});}})();inFlight.set(key,work);try{return (await work).clone();}finally{inFlight.delete(key);}
}
