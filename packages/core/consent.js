// This adapter handles anonymous game counts only. It cannot grant recording.
const key = "blipit:gameCounts";
const pending = "blipit:profileWithdrawal";
const day = 86400000;
const lifetime = 365 * day;
const valid = at => Number.isSafeInteger(at) && at <= Date.now() && Date.now() - at < lifetime;

function shared(win) {
  const cookies = win.document.cookie.split("; ").filter(part=>part.startsWith("blipit_player="));
  if (!cookies.length) return;
  if (cookies.length !== 1) return "off";
  const {a,at}=JSON.parse(decodeURIComponent(cookies[0].slice("blipit_player=".length)));
  if (a === "off") return "off";
  if ((a === "no" || a === "yes") && valid(at)) return a;
}

export function createConsent(win, options = {}) {
  const listeners=new Set();
  let disposed=false;
  let refusal;
  let busy=false;
  let last;
  let priorShared;
  const active = options.enabled === true && options.mode === "counts" &&
    win.location.origin === "https://benchboss.blipit.net";
  function eligible(){
    if (!active || disposed) return false;
    const n=win.navigator;
    if(n.globalPrivacyControl || n.doNotTrack==="1" || n.webdriver || /bot|crawl|spider|headless|lighthouse/i.test(n.userAgent))return false;
    const asked=new URLSearchParams(win.location.search).get("count");
    if(asked==="off"||asked==="test")win.sessionStorage.setItem("blipit:count",asked);
    return !win.sessionStorage.getItem("blipit:count");
  }
  function read(){
    try{
      if(!eligible())return "off";
      const other=shared(win);
      if(other==="off"||refusal==="off")return "off";
      if(other==="no"||refusal==="no")return "no";
      const raw=win.localStorage.getItem(key);
      if(!raw)return;
      const {answer,at}=JSON.parse(raw);
      if(answer==="off")return "off";
      if(valid(at)&&(answer==="no"||answer==="yes"))return answer;
    }catch{return "off";}
  }
  async function withdraw(){
    if(busy||!options.withdraw||win.navigator.onLine===false)return;
    try{
      if(win.localStorage.getItem(pending)!=="1"||shared(win)!=="off")return;
      busy=true;
      if(await options.withdraw()===true)win.localStorage.removeItem(pending);
    }catch{/* Retry on reconnect or focus. */}finally{busy=false;}
  }
  function refresh(){
    if(disposed)return;
    try{
      if(eligible()){
        const other=shared(win);
        if(other==="off"||other==="no"){
          win.localStorage.removeItem(key);
          if(other==="off"){
            if(priorShared==="yes")win.localStorage.setItem(pending,"1");
            void withdraw();
          }
        }
        priorShared=other;
      }
    }catch{/* read fails closed. */}
    const value=read();
    if(value===last)return;
    last=value;
    for(const listener of listeners)listener();
  }
  function write(answer){
    if(!active||disposed||!["yes","no","off"].includes(answer))return;
    try{
      if(!eligible())return;
      if(answer==="yes"&&["off","no"].includes(shared(win)))return;
      if(answer!=="yes")refusal=answer;
      const at=Math.floor(Date.now()/day)*day;
      if(answer==="off"){
        const flags="; Domain=blipit.net; Path=/; Secure; SameSite=Lax";
        win.document.cookie="blipit_player="+encodeURIComponent(JSON.stringify({a:"off"}))+"; Max-Age=34560000"+flags;
        win.document.cookie="blipit_id=; Max-Age=0"+flags;
        win.localStorage.setItem(pending,"1");
      }
      win.localStorage.setItem(key,JSON.stringify({answer,at}));
      if(answer==="yes")refusal=undefined;
    }catch{/* Never substitute a positive memory grant. */}
    refresh();
  }
  const events=["storage","focus","online","pageshow"];
  if(active){
    for(const event of events)win.addEventListener(event,refresh);
    win.document.addEventListener("visibilitychange",refresh);
    refresh();
  }
  return {read,write,refresh,subscribe(listener){
    if(!disposed)listeners.add(listener);
    return ()=>listeners.delete(listener);
  },dispose(){
    disposed=true;
    listeners.clear();
    if(!active)return;
    for(const event of events)win.removeEventListener(event,refresh);
    win.document.removeEventListener("visibilitychange",refresh);
  }};
}
