const {initializeTestEnvironment,assertFails}=require('@firebase/rules-unit-testing');
const {doc,setDoc,updateDoc,getDoc,writeBatch,serverTimestamp,runTransaction}=require('firebase/firestore');
const fs=require('node:fs');
(async()=>{
const env=await initializeTestEnvironment({projectId:'demo-svs',firestore:{host:'127.0.0.1',port:8180,rules:fs.readFileSync('firestore.rules','utf8')}});
try{
const db=id=>env.authenticatedContext(id,{firebase:{sign_in_provider:'anonymous'}}).firestore();
const a=db('riderA'),b=db('riderB'),customer=db('client'),other=db('other');
const key='t'+Date.now();
const job=d=>doc(d,'jobs',key),data=d=>doc(d,'details',key);
await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();for(const id of ['riderA','riderB'])await setDoc(doc(d,'staff',id),{role:'rider',email:id+'@example.com'})});
const batch=writeBatch(customer);
batch.set(job(customer),{owner:'client',driver:'',state:'pending',created:serverTimestamp(),updated:serverTimestamp(),tenths:51,estimate:false,stops:2});
const p={name:'test',lat:9,lng:-79,detail:''};
batch.set(data(customer),{name:'test',phone:'60000000',recipient:'',payment:'Yappy',points:[p,p]});
await batch.commit();
await assertFails(getDoc(data(other)));await assertFails(getDoc(data(a)));await assertFails(getDoc(job(other)));
await assertFails(setDoc(doc(other,'staff','other'),{role:'admin'}));
await assertFails(updateDoc(job(a),{state:'done',updated:serverTimestamp()}));
async function take(d,driver){return runTransaction(d,async tx=>{const s=await tx.get(job(d));if(s.data().state!=='pending')throw Error('busy');tx.update(job(d),{state:'assigned',driver,updated:serverTimestamp()})})}
const result=await Promise.allSettled([take(a,'riderA'),take(b,'riderB')]);
if(result.filter(r=>r.status==='fulfilled').length!==1)throw Error(JSON.stringify(result));
const [win,lose]=result[0].status==='fulfilled'?[a,b]:[b,a];
await getDoc(data(win));await assertFails(getDoc(data(lose)));
for(const state of ['driving','picked','delivering','done'])await updateDoc(job(win),{state,updated:serverTimestamp()});
console.log('PASS privacy, admin escalation blocked, 1 winner, delivery');
await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();for(const r of [job(d),data(d),doc(d,'staff','riderA'),doc(d,'staff','riderB')])await require('firebase/firestore').deleteDoc(r)});
}finally{await env.cleanup()}
})();
