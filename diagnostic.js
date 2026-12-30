"use strict";
(()=>{
const id=s=>document.getElementById(s);
const EXPECTED_SITE_ORIGIN="https://kozak117.github.io";
const EXPECTED_SITE_PATH="/kmedia-embed-diagnostic/";
const OFFICIAL_SCRIPT="https://www.youtube.com/iframe_api";
const consent=id("consent"), status=id("status");
let phase="IDLE",token=0,tag=null,timeout=null,check=null,scriptLoaded=false;
function local(){const r=id("area").getBoundingClientRect();return {origin:location.origin,secure:location.protocol==="https:"&&window.isSecureContext===true,viewport:[innerWidth,innerHeight],placeholder:[Math.round(r.width),Math.round(r.height)],visible:document.visibilityState==="visible",appIdentity:"UNVERIFIED"}}
function allowed(){const s=local();return s.origin===EXPECTED_SITE_ORIGIN&&location.pathname===EXPECTED_SITE_PATH&&location.search===""&&location.hash===""&&s.secure&&s.visible&&s.viewport[0]>=480&&s.viewport[1]>=270;}
function controls(){const ok=allowed()&&phase==="IDLE";consent.disabled=!ok;id("load").disabled=!ok||!consent.checked;id("close").disabled=phase==="IDLE"||phase==="CLOSED";}
function show(s,msg){phase=s;status.textContent=s+" — "+msg;controls()}
function close(reason){++token;clearTimeout(timeout);clearInterval(check);timeout=null;check=null;window.onYouTubeIframeAPIReady=()=>{};if(tag){tag.onload=null;tag.onerror=null;tag.remove();tag=null}consent.checked=false;show("CLOSED",reason+" Close/dispose the entire native WebSurface. No retry.")}
function load(e){
 if(!e.isTrusted||phase!=="IDLE"||!allowed()||!consent.checked)return;
 const t=++token;scriptLoaded=false;show("CONNECTING","Official script only. No selected media.");
 window.onYouTubeIframeAPIReady=()=>{
  if(t!==token||phase!=="CONNECTING")return;
  if(!allowed()){close("Visibility/origin changed.");return}
  if(typeof window.YT?.Player!=="function"){close("Official constructor unavailable.");return}
  clearTimeout(timeout);timeout=null;
  show("API_READY","Official API constructor is available. No player constructed; no identity or playback proof. Close/dispose the native WebSurface.");
 };
 tag=document.createElement("script");tag.src=OFFICIAL_SCRIPT;tag.referrerPolicy="strict-origin-when-cross-origin";
 tag.onload=()=>{if(t===token){scriptLoaded=true;if(phase==="CONNECTING")show("CONNECTING","Official loader script received. Awaiting API readiness.")}};
 tag.onerror=()=>{if(t===token)close("Official loader script error.")};
 timeout=setTimeout(()=>{if(t===token&&phase==="CONNECTING")close(scriptLoaded?"Loader received; API readiness timed out.":"Official loader timed out.")},15000);
 check=setInterval(()=>{if(t===token&&!allowed())close("Visibility/origin changed.")},200);
 document.head.append(tag);
}
id("origin").textContent=location.origin;
id("neutral").addEventListener("click",()=>{id("local").textContent=JSON.stringify(local(),null,2);controls()});
consent.addEventListener("change",controls);id("load").addEventListener("click",load);id("close").addEventListener("click",()=>close("User closed diagnostic."));
document.addEventListener("visibilitychange",()=>{if(phase!=="IDLE"&&phase!=="CLOSED"&&!allowed())close("Page hidden.");else controls()});
window.addEventListener("pagehide",()=>{if(phase!=="IDLE"&&phase!=="CLOSED")close("Page hidden.")});
window.addEventListener("resize",controls);
controls();
})();
