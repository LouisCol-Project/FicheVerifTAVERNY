import './drive-config.js';
const API=self.VERIF_DRIVE_API;
let admin=null,fieldCode='';
export const storageReady=(async()=>{if(!('serviceWorker' in navigator))return false;try{await navigator.serviceWorker.register('./service-worker.js',{updateViaCache:'none'});if(navigator.serviceWorker.controller)return true;return await new Promise(resolve=>{const done=()=>resolve(!!navigator.serviceWorker.controller);navigator.serviceWorker.addEventListener('controllerchange',done,{once:true});setTimeout(done,4000);});}catch{return false;}})();
function endpoint(){if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(API||''))throw Error('Configurer drive-config.js avec l’URL Apps Script /exec.');return API;}
async function request(q,write=false){const url=new URL(endpoint());const options={credentials:'omit',redirect:'follow',cache:'no-store'};if(write){options.method='POST';options.headers={'Content-Type':'text/plain;charset=UTF-8'};options.body=JSON.stringify(q);}else Object.entries(q).forEach(([k,v])=>url.searchParams.set(k,v));const res=await fetch(url,options);const result=await res.json();if(!res.ok||!result.ok)throw Error(result.error||'Google Drive indisponible.');return result;}
export async function photoAdminLogin(email,password){await request({action:'login',email,code:password},true);admin={email,code:password};}
export async function photoAdminStatus(){return !!admin;}
export async function photoLogout(){admin=null;}
export function mediaUrl(path,revision){return new URL('./drive-media?path='+encodeURIComponent(path),import.meta.url).href;}
async function invalidate(path){if('caches' in self){const c=await caches.open('verif-drive-photos-v1');await c.delete(mediaUrl(path));}}
export async function putPhoto(path,blob){if(!/^image\/(jpeg|png|webp)$/.test(blob.type)||blob.size>5242880)throw Error('Image JPEG, PNG ou WebP de 5 Mo maximum.');let credentials=admin;if(!credentials){if(!path.startsWith('photo_verif/'))throw Error('Connexion administrateur photo requise.');fieldCode=fieldCode||prompt('Code photo terrain (fourni par le responsable)')||'';if(!fieldCode)throw Error('Envoi annulé.');credentials={code:fieldCode};}const base64=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=reject;r.readAsDataURL(blob);});try{await request({action:'put',path,mime:blob.type,base64,...credentials},true);}catch(e){if(!admin)fieldCode='';throw e;}await invalidate(path);}
export async function deletePhoto(path){if(!admin)throw Error('Connexion administrateur photo requise.');await request({action:'delete',path,...admin},true);await invalidate(path);}
export async function listFolder(path){return (await request({action:'list',path})).items.sort((a,b)=>a.name.localeCompare(b.name,'fr'));}
export async function verificationPhotos(folder){return (await listFolder('photo_verif/'+folder)).filter(x=>x.id).map(x=>mediaUrl(x.id));}
await storageReady;
