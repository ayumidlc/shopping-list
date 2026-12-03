const V='10.12.2',B=`https://www.gstatic.com/firebasejs/${V}/`;
const SL=window.SL,CFG=window.FIREBASE_CONFIG;
const low=s=>String(s).trim().toLowerCase();
const toRemote=S=>({updated:S.updated||0,sample:!!S.sample,items:S.items,hist:Object.values(S.hist||{})});
const fromRemote=d=>{const hist={};for(const h of d.hist||[])hist[low(h.n)]=h;return{updated:d.updated||0,sample:!!d.sample,items:d.items||[],hist}};
let uid=null,pend={},signedIn=false;
function show(){
  if(!signedIn)return SL.status('Not signed in · saved on this phone only');
  if(!navigator.onLine)return SL.status('Offline · your changes will sync when you’re back online');
  SL.status(Object.values(pend).some(Boolean)?'Syncing…':'Synced · works with no signal too');
}
addEventListener('online',show);addEventListener('offline',show);
async function boot(){
  const [{initializeApp},A,F]=await Promise.all([import(B+'firebase-app.js'),import(B+'firebase-auth.js'),import(B+'firebase-firestore.js')]);
  const app=initializeApp(CFG);
  const auth=A.getAuth(app);
  const db=F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentSingleTabManager()})});
  A.getRedirectResult(auth).catch(()=>{});
  SL.onIn=async()=>{
    if(!navigator.onLine)return SL.status('You need signal to sign in the first time');
    const p=new A.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});
    try{await A.signInWithPopup(auth,p)}
    catch(e){const c=e.code||'';if(/popup-blocked|operation-not-supported|web-storage/.test(c))await A.signInWithRedirect(auth,p);else if(!/popup-closed|cancelled-popup/.test(c))SL.status('Couldn’t sign in ('+c+')')}
  };
  SL.onOut=()=>A.signOut(auth);
  const refs={},pushT={};let unsubs=[];
  window.SL_push=(id,S)=>{const ref=refs[id];if(!ref)return;clearTimeout(pushT[id]);pushT[id]=setTimeout(()=>F.setDoc(ref,toRemote(S)).catch(e=>SL.status('Sync problem ('+(e.code||e.message)+')')),300)};
  A.onAuthStateChanged(auth,user=>{
    unsubs.forEach(u=>u());unsubs=[];for(const k in refs)delete refs[k];pend={};
    signedIn=!!user;
    SL.signed(user?(user.email||'Google account'):null);show();
    if(!user)return;
    for(const {id,doc} of SL.lists){
      const ref=refs[id]=F.doc(db,'users',user.uid,'lists',doc);
      unsubs.push(F.onSnapshot(ref,{includeMetadataChanges:true},snap=>{
        pend[id]=snap.metadata.hasPendingWrites;
        const Lc=SL.get(id);
        if(snap.exists()){
          const R=fromRemote(snap.data());
          if(R.updated>(Lc.updated||0))SL.set(id,R);
          else if((Lc.updated||0)>R.updated&&!pend[id])window.SL_push(id,Lc);
        }else if(!snap.metadata.fromCache&&(Lc.items.length||Object.keys(Lc.hist||{}).length))window.SL_push(id,Lc);
        show();
      },e=>SL.status('Sync problem ('+(e.code||e.message)+')')));
    }
  });
}
if(CFG)boot().catch(e=>{console.error(e);SL.status(navigator.onLine?'Sync couldn’t start · saved on this phone':'Offline · saved on this phone')});
