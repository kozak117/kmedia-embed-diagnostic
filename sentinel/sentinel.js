"use strict";
const SENTINEL_LIVE_APPROVED=true, APPROVED_ORIGIN="https://kozak117.github.io", APPROVED_PATH="/kmedia-embed-diagnostic/sentinel/";
const statusLine=document.getElementById("status");
let timer=null, terminal=false;
function live(){return SENTINEL_LIVE_APPROVED===true&&typeof APPROVED_ORIGIN==="string"&&typeof APPROVED_PATH==="string"&&location.protocol==="https:"&&location.origin===APPROVED_ORIGIN&&location.pathname===APPROVED_PATH&&location.search===""&&location.hash===""&&!document.hidden&&document.visibilityState==="visible"&&innerWidth>=480&&innerHeight>=270}
function cancel(){if(timer!==null)clearTimeout(timer);timer=null;terminal=true}
function check(){if(!live())cancel()}
if(live()){
 statusLine.textContent="NEUTRAL_SENTINEL_ARMED — title changes after eight seconds";
 timer=setTimeout(()=>{
  timer=null;
  if(terminal||!live())return;
  terminal=true;
  statusLine.textContent="NEUTRAL_SENTINEL_EMITTED — no provider or media";
  document.title="DISPOSAL_UNVERIFIED_NATIVE_CLOSE_REQUIRED";
 },8000);
}
document.addEventListener("visibilitychange",check);
window.addEventListener("resize",check);
window.addEventListener("pagehide",cancel);
