require('tsx/cjs');
const {expire,offer}=require('../src/offers.ts');
const {placeOrder}=require('../src/rotation.ts');
const {initializeTestEnvironment,assertFails}=require('@firebase/rules-unit-testing');
const {doc,setDoc,updateDoc,getDoc,writeBatch,serverTimestamp,runTransaction,collection}=require('firebase/firestore');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
const env=await initializeTestEnvironment({projectId:'demo-svs',firestore:{host:'127.0.0.1',port:8180,rules:fs.readFileSync('firestore.rules','utf8')}});
try{
const db=id=>env.authenticatedContext(id,{firebase:{sign_in_provider:'anonymous'}}).firestore();
const ids=['riderA','riderB','riderC'];
const [a,b,c]=ids.map(db),customer=db('client'),other=db('other'),admin=db('admin');
const q=d=>doc(d,'dispatch','rotation');
const job=(d,id)=>doc(d,'jobs',id),data=(d,id)=>doc(d,'details',id);
await env.withSecurityRulesDisabled(async ctx=>{
 const d=ctx.firestore();
 for(const id of [...ids,'admin'])await setDoc(doc(d,'staff',id),{role:id==='admin'?'admin':'rider',email:id+'@example.com'});
 await setDoc(q(d),{order:ids,pos:0,last:''});
});
async function request(d,wrong=false){
 if(!wrong){
   const p={name:'test',lat:9,lng:-79,detail:''};
   const id=await placeOrder(d,d===customer?'client':'other',{name:'test',phone:'60000000',recipient:'',payment:'Yappy',points:[p,{...p,lat:9.01}]},5.1,false);
   return {id,driver:(await getDoc(job(d,id))).data().driver};
 }
 const ref=doc(collection(d,'jobs'));
 return runTransaction(d,async tx=>{
  const {order,pos}=(await tx.get(q(d))).data();
  const driver=order[(pos+Number(wrong))%order.length];
  tx.set(ref,{owner:d===customer?'client':'other',driver,state:'offered',created:serverTimestamp(),updated:serverTimestamp(),tenths:51,estimate:false,stops:2});
  const p={name:'test',lat:9,lng:-79,detail:''};
  tx.set(data(d,ref.id),{name:'test',phone:'60000000',recipient:'',payment:'Yappy',points:[p,p]});
  tx.update(q(d),{last:ref.id,pos:(pos+1)%order.length});
  return {id:ref.id,driver};
 });
}
await assertFails(request(customer,true));
await assertFails(updateDoc(q(customer),{pos:2}));
const first=await request(customer);
assert.equal(first.driver,ids[0]);
await assertFails(getDoc(data(other,first.id)));
await assertFails(getDoc(data(b,first.id)));
await assertFails(getDoc(job(c,first.id)));
await assertFails(updateDoc(job(b,first.id),{driver:ids[1],state:'assigned',updated:serverTimestamp()}));
await getDoc(data(a,first.id));
const timer=(d,id)=>doc(d,'offers',id);
const accept=writeBatch(a);
accept.delete(timer(a,first.id));
accept.update(job(a,first.id),{state:'assigned',updated:serverTimestamp()});
await accept.commit();
const fix=d=>doc(d,'locations',first.id);
const report=(d,lat,accuracy=10,measured=serverTimestamp())=>setDoc(fix(d),{lat,lng:-79,accuracy,measured,updated:serverTimestamp()});
const step=state=>updateDoc(job(a,first.id),{state,updated:serverTimestamp()});
await report(a,9.001);
assert.equal((await getDoc(fix(customer))).data().lat,9.001);
await step('driving');
await assertFails(step('picked'));
await assertFails(report(b,9));
await assertFails(report(a,9,60));
await assertFails(report(a,9,10,new Date(Date.now()-60000)));
await report(a,9.001);
await assertFails(step('picked'));
await assertFails(getDoc(fix(other)));
assert.equal((await getDoc(fix(customer))).data().lat,9.001);
await report(a,9.0005);
await step('picked');
await step('delivering');
async function finish(){
 const batch=writeBatch(a);
 batch.delete(fix(a));
 batch.update(job(a,first.id),{state:'done',updated:serverTimestamp()});
 await batch.commit();
}
await assertFails(finish());
await report(a,9.01);
await assertFails(step('done'));
await finish();
await assertFails(getDoc(fix(customer)));
await assertFails(report(a,9.01));
console.log('PASS geofences, accuracy, freshness, location privacy and cleanup');
const pair=await Promise.all([request(customer),request(other)]);
assert.deepEqual(pair.map(x=>x.driver).sort(),ids.slice(1));
assert.equal((await request(other)).driver,ids[0]);
const manual=writeBatch(admin);
manual.set(timer(admin,pair[0].id),offer(ids[0]));
manual.update(job(admin,pair[0].id),{driver:ids[0],state:'offered',updated:serverTimestamp()});
await manual.commit();
await assertFails(updateDoc(q(b),{off:[ids[2]]}));
await updateDoc(q(b),{off:[ids[1]]});
const test=await request(customer);
assert.equal(test.driver,ids[2]);
await updateDoc(q(b),{off:[]});
async function age(){
 await env.withSecurityRulesDisabled(async ctx=>{
  const d=ctx.firestore(),past=new Date(Date.now()-61000);
  await updateDoc(timer(d,test.id),{since:past});
  await updateDoc(job(d,test.id),{updated:past});
 });
}
const early=writeBatch(b);
early.update(job(b,test.id),{driver:ids[1],state:'offered',updated:serverTimestamp()});
early.set(timer(b,test.id),offer(ids[1],[ids[2]]));
await assertFails(early.commit());
for(const expected of [ids[1],ids[0],'']){
 await age();
 await expire(b,test.id);
 assert.equal((await getDoc(job(customer,test.id))).data().driver,expected);
}
assert.equal((await getDoc(job(customer,test.id))).data().state,'pending');
await assertFails(getDoc(data(pair[0].driver===ids[1]?b:c,pair[0].id)));
await assertFails(updateDoc(doc(admin,'staff',ids[1]),{role:'disabled'}));
const batch=writeBatch(admin);
batch.update(doc(admin,'staff',ids[1]),{role:'disabled'});
batch.update(q(admin),{order:[ids[0],ids[2]],line:[ids[2],ids[0]]});
await batch.commit();
assert.equal((await request(customer)).driver,ids[2]);
await updateDoc(q(admin),{order:[ids[0]],line:[ids[0]]});
assert.equal((await request(customer)).driver,ids[0]);
assert.equal((await request(customer)).driver,ids[0]);
const lastTrip=await request(customer);
const take=writeBatch(a);
take.delete(timer(a,lastTrip.id));
take.update(job(a,lastTrip.id),{state:'assigned',updated:serverTimestamp()});
await take.commit();
await assertFails(updateDoc(job(admin,lastTrip.id),{state:'driving',updated:serverTimestamp()}));
await updateDoc(job(a,lastTrip.id),{state:'driving',updated:serverTimestamp()});
const location=doc(a,'locations',lastTrip.id);
await setDoc(location,{lat:9,lng:-79,accuracy:10,measured:serverTimestamp(),updated:serverTimestamp()});
const cancel=writeBatch(admin);
cancel.delete(doc(admin,'locations',lastTrip.id));
cancel.update(job(admin,lastTrip.id),{state:'cancelled',updated:serverTimestamp()});
await cancel.commit();
await env.withSecurityRulesDisabled(async ctx=>{
 const store=ctx.firestore();
 for(const id of [first.id,lastTrip.id])assert.equal((await getDoc(doc(store,'locations',id))).exists(),false);
});
console.log('PASS GPS cleanup after cancellation and delivery');
console.log('PASS rotation, concurrency, privacy, lifecycle, reassignment, disabled and single rider');
}finally{await env.cleanup()}
})();
