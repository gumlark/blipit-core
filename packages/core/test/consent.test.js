import test from "node:test";
import assert from "node:assert/strict";
import {createConsent} from "@gumlark/blipit-core/consent";
const origin = "https://benchboss.blipit.net";
const options = {mode:"counts",enabled:true};
const storage = () => {
 const values=new Map();
 return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};
};
function browser(){
 const win=Object.assign(new EventTarget(),{location:{origin,search:""},navigator:{userAgent:"Synthetic",onLine:true},sessionStorage:storage(),localStorage:storage(),document:Object.assign(new EventTarget(),{cookie:""})});
 const answer = a=>{win.document.cookie="blipit_player="+encodeURIComponent(JSON.stringify({a,at:Date.now()}))};
 return {win,answer};
}
test("disabled, staging, aliases, bots, DNT and GPC never grant",()=>{
 for(const host of [origin,"https://staging.benchboss.blipit.net","https://benchboss.blipit.net.example","https://dynasty.blipit.net","https://legends.blipit.net","http://benchboss.blipit.net"]){
  const {win}=browser();win.location.origin=host;
  const state=createConsent(win,host===origin?undefined:options);state.write("yes");assert.equal(state.read(),"off");assert.equal(win.localStorage.getItem("blipit:gameCounts"),null);
 }
 for(const signal of [{doNotTrack:"1"},{globalPrivacyControl:true},{webdriver:true},{userAgent:"HeadlessChrome"}]){
  const {win}=browser();Object.assign(win.navigator,signal);const state=createConsent(win,options);state.write("yes");assert.equal(state.read(),"off");
 }
});
test("tab exclusions survive navigation and recording is not enabled",()=>{
 for(const query of ["off","test"]){
 const {win}=browser();win.location.search="?count="+query;const state=createConsent(win,options);win.location.search="";state.write("yes");assert.equal(state.read(),"off");
 }
 assert.equal(createConsent(browser().win,{enabled:true,mode:"recording"}).read(),"off");
});
test("shared OK is not permission for hockey, and a local answer never grants recording",()=>{
 const {win,answer}=browser();answer("yes");const initial=win.document.cookie;
 const state=createConsent(win,options);assert.equal(state.read(),undefined);
 const changes=[];const stop=state.subscribe(()=>changes.push(state.read()));
 state.write("yes");assert.equal(state.read(),"yes");assert.equal(win.document.cookie,initial);
 answer("no");win.dispatchEvent(new Event("focus"));assert.equal(state.read(),"no");
 answer("yes");state.refresh();assert.equal(state.read(),undefined);
 stop();state.write("no");assert.deepEqual(changes,["yes","no",undefined]);state.dispose();assert.equal(state.read(),"off");
});
test("adopt offline refusal from another host, retry failed cleanup and stop after confirmation",async()=>{
 const {win,answer}=browser();answer("yes");let calls=0;
 const state=createConsent(win,{...options,withdraw:async()=>++calls>1});
 state.write("yes");win.navigator.onLine=false;answer("off");win.dispatchEvent(new Event("pageshow"));
 assert.equal(state.read(),"off");assert.equal(calls,0);
 win.navigator.onLine=true;win.dispatchEvent(new Event("online"));await Promise.resolve();
 assert.equal(calls,1);state.refresh();await Promise.resolve();state.refresh();assert.equal(calls,2);
 assert.equal(win.localStorage.getItem("blipit:profileWithdrawal"),null);
});
test("blocked storage and malformed cookies fail closed",()=>{
 const {win}=browser();const state=createConsent(win,options);state.write("yes");
 win.document.cookie="blipit_player=%";assert.equal(state.read(),"off");
 win.document.cookie="";win.localStorage.getItem=()=>{throw Error("blocked")};assert.equal(state.read(),"off");
});
