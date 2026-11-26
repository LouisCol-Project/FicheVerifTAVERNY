import {putPhoto,verificationPhotos} from './photo-storage.js';
const config={apiKey:"AIzaSyD14dNcDQW4SygSlo8YC8bJWisLYOh0Es",authDomain:"veriftav.firebaseapp.com",projectId:"veriftav",messagingSenderId:"401217101102",appId:"1:401217101102:web:dd375734d4f0464c146ebf"};
let firebasePromise;
async function firebase(){
  return firebasePromise ||= Promise.all([
    import('https://www.gstatic.com/firebasejs/10.4.0/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/10.4.0/firebase-firestore.js')
  ]).then(([a,f])=>({f,db:f.getFirestore((a.getApps().length?a.getApp():a.initializeApp(config)))})).catch(e=>{firebasePromise=null;throw e;});
}

export async function structure(id){const {f,db}=await firebase();const s=await f.getDoc(f.doc(db,'FICHEVerif',id));if(!s.exists())throw Error('Fiche absente de la base.');return s.data();}
export async function latest(nomDoc){const {f,db}=await firebase();const s=await f.getDocs(f.query(f.collection(db,'verifications'),f.where('nomDoc','==',nomDoc),f.orderBy('date','desc'),f.limit(1)));return s.empty?null:{id:s.docs[0].id,...s.docs[0].data()};}
export async function records(start,end){const {f,db}=await firebase();const s=await f.getDocs(f.query(f.collection(db,'verifications'),f.where('date','>=',start),f.where('date','<',end),f.orderBy('date','desc')));return s.docs.map(d=>({...d.data(),id:d.id}));}
export async function save(id,data){const {f,db}=await firebase();await f.setDoc(f.doc(db,'verifications',id),data);}
export async function login(username,password){const {f,db}=await firebase();const d=await f.getDoc(f.doc(db,'users',username));if(!d.exists()||d.data().password!==password)throw Error('Identifiants incorrects.');return d.data().role;}
export async function upload(path,blob){return putPhoto('photo_verif/'+path,blob);}
export async function photos(folder){return verificationPhotos(folder);}
export async function updateRecord(id,patch,original){
 const {f,db}=await firebase(),user=localStorage.getItem('currentUser');
 if(!user||!['OPS','admin'].includes(localStorage.getItem('userRole')))throw Error('Accès OPS requis.');
 await f.runTransaction(db,async tx=>{const u=await tx.get(f.doc(db,'users',user));const ref=f.doc(db,'verifications',id),r=await tx.get(ref);if(!u.exists()||!['OPS','admin'].includes(u.data().role))throw Error('Droits OPS indisponibles.');if(!r.exists())throw Error('Vérification introuvable.');const old=r.data();if(JSON.stringify(old.data)!==JSON.stringify(original.data)||old.commentaire!==original.commentaire||old.verificateur!==original.verificateur)throw Error('Cette vérification a changé. Ferme et recharge le détail.');tx.update(ref,{...patch,modifiedBy:user,modifiedAt:f.serverTimestamp()});});
}
