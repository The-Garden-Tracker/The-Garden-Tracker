// Email sign-in and cloud sync. Uses the page's data, render() and toast().
const V='https://www.gstatic.com/firebasejs/12.0.0/';
const [{initializeApp},A,F]=await Promise.all(['app','auth','firestore'].map(n=>import(V+'firebase-'+n+'.js')));
const app=initializeApp({apiKey:"AIzaSyAeT0nDcjoF8zQkKYUyg3knjrWujJ3vF5A",authDomain:"the-habit-tracker-22de0.firebaseapp.com",projectId:"the-habit-tracker-22de0",storageBucket:"the-habit-tracker-22de0.firebasestorage.app",messagingSenderId:"1002553146583",appId:"1:1002553146583:web:15c72e954f92bc47984492"});
const auth=A.getAuth(app),db=F.getFirestore(app),q=s=>document.querySelector(s);
let state={},ref,stopListening,timer,changes=0,sending,ready=false;
try{state=JSON.parse(localStorage.getItem('sync'))||{}}catch(e){}
const keep=()=>localStorage.setItem('sync',JSON.stringify(state));
const say=t=>q('#syncState').textContent=t;
const fresh=()=>({habits:[{name:'Pray',days:[]},{name:'Read the Bible',days:[]}],tasks:[]});

async function push(){
  const count=changes,updated=sending=Date.now();
  say('Saving…');
  try{
    await F.setDoc(ref,{json:JSON.stringify(data),updated});
    state.synced=updated;if(count==changes)state.dirty=false;keep();say('Synced');
  }catch(e){say('Not synced yet. Check your connection and Firestore rules.')}
}
function use(next){data=next;try{localStorage.setItem('garden',JSON.stringify(data))}catch(e){}render()}
// Keeps everything from both copies
function merge(a,b){
  const out={...b,...a,habits:[],tasks:[]};
  for(const h of [...a.habits,...b.habits]){
    const same=out.habits.find(x=>x.name==h.name);
    if(same)same.days=[...new Set([...same.days,...h.days])];else out.habits.push({...h});
  }
  for(const t of [...a.tasks,...b.tasks]){
    const same=out.tasks.find(x=>x.text==t.text&&x.added==t.added);
    if(same)same.done=same.done||t.done;else out.tasks.push({...t});
  }
  out.log=[...new Map([...(a.log||[]),...(b.log||[])].map(x=>[x.t,x])).values()];
  return out;
}
window.onLocalChange=()=>{
  changes++;state.dirty=true;keep();
  if(ready){clearTimeout(timer);timer=setTimeout(push,800)}
};
function receive(snap,uid){
  if(snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;
  const cloud=snap.data(),other=state.owner&&state.owner!=uid;
  let send=false;
  if(!cloud){if(other)use(fresh());send=true}
  else if(cloud.updated!=state.synced&&cloud.updated!=sending){
    const theirs=JSON.parse(cloud.json);
    if(!other&&(state.dirty||!state.owner)){use(merge(data,theirs));send=true}
    else{use(theirs);state.dirty=false}
    state.synced=cloud.updated;
  }else send=state.dirty;
  state.owner=uid;keep();ready=true;
  if(send)push();else say('Synced');
}
A.onAuthStateChanged(auth,user=>{
  stopListening?.();ready=false;clearTimeout(timer);
  q('#signedOut').hidden=!!user;q('#signedIn').hidden=!user;
  if(!user){say('Sign in to sync your devices.');return}
  q('#who').textContent=user.email;say('Connecting…');
  ref=F.doc(db,'gardens',user.uid);
  stopListening=F.onSnapshot(ref,{includeMetadataChanges:true},s=>receive(s,user.uid),()=>say('Could not reach your garden. Check the Firestore rules.'));
});
const why={'auth/invalid-credential':'Wrong email or password.','auth/email-already-in-use':'That email already has an account. Tap Sign in.','auth/weak-password':'Use at least 6 characters.','auth/invalid-email':'Check the email address.','auth/missing-password':'Type a password.','auth/network-request-failed':'No internet connection.'};
async function run(job){try{await job()}catch(e){say(why[e.code]||'Something went wrong: '+e.code)}}
const email=()=>q('#email').value.trim(),pass=()=>q('#password').value;
q('#signin').onclick=()=>run(()=>A.signInWithEmailAndPassword(auth,email(),pass()));
q('#signup').onclick=()=>run(()=>A.createUserWithEmailAndPassword(auth,email(),pass()));
q('#reset').onclick=()=>run(async()=>{await A.sendPasswordResetEmail(auth,email());say('Check your email for a reset link.')});
q('#signout').onclick=()=>run(()=>A.signOut(auth));
