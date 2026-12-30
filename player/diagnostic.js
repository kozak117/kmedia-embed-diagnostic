"use strict";
// HELD for explicit approved publication/qualification only. Bound exact route and sole ID;
// no provider request until the separate genuine checked consent and trusted click.
const LIVE_APPROVED=true;
const APPROVED_ORIGIN="https://kozak117.github.io";
const APPROVED_PATH="/kmedia-embed-diagnostic/player/";
const VIDEO_ID="TTfgOYb1Fn8";
const consent=document.getElementById("consent");
const load=document.getElementById("load");
const construct=document.getElementById("construct");
const close=document.getElementById("close");
const statusLine=document.getElementById("status");
const stateLine=document.getElementById("state");
const slot=document.getElementById("slot");
let phase="REVIEW_DISABLED", generation=0, timer=null, monitor=null, lifetime=null, player=null, ownedIframe=null, scriptNode=null, teardownStarted=false;
const terminalStates=new Set(["REVIEW_DISABLED","CLOSED","ERROR","TIMEOUT"]);
const playerStates=new Map([[-1,"UNSTARTED"],[0,"ENDED"],[1,"PLAYING"],[2,"PAUSED"],[3,"BUFFERING"],[5,"CUED"]]);
function siteOK(){
 return LIVE_APPROVED===true && typeof APPROVED_ORIGIN==="string" && typeof APPROVED_PATH==="string" &&
  location.protocol==="https:" && location.origin===APPROVED_ORIGIN && location.pathname===APPROVED_PATH &&
  location.search==="" && location.hash==="";
}
function visibleRect(element){
 if(!element?.isConnected)return false;
 const b=element.getBoundingClientRect(), css=getComputedStyle(element);
 return !document.hidden && document.visibilityState==="visible" &&
  [b.width,b.height,b.top,b.left,b.bottom,b.right,innerWidth,innerHeight].every(Number.isFinite) &&
  css.display!=="none" && css.visibility==="visible" && Number(css.opacity)===1 &&
  b.width>=480 && b.height>=270 && b.top>=0 && b.left>=0 && b.bottom<=innerHeight && b.right<=innerWidth;
}
function visible(){
 try{
  if(!visibleRect(slot))return false;
  if(!player)return ownedIframe===null;
  const frame=player.getIframe(), frames=slot.querySelectorAll("iframe");
  return frame instanceof HTMLIFrameElement && frame===ownedIframe && frames.length===1 &&
   frames[0]===frame && slot.contains(frame) && visibleRect(frame);
 }catch{return false}
}
function bindIframe(){
 try{
  if(!player||ownedIframe!==null)return false;
  const frame=player.getIframe(), frames=slot.querySelectorAll("iframe");
  if(!(frame instanceof HTMLIFrameElement)||frames.length!==1||frames[0]!==frame||!slot.contains(frame)||!visibleRect(frame))return false;
  ownedIframe=frame;
  return true;
 }catch{return false}
}
function authorized(){return siteOK() && consent.checked && visible()}
function setStatus(next,description){phase=next;statusLine.textContent=description||next}
function clearTimer(){if(timer!==null){clearTimeout(timer);timer=null}}
function finish(next,description){
 if(teardownStarted)return;
 teardownStarted=true;
 ++generation;clearTimer();
 if(monitor!==null){clearInterval(monitor);monitor=null}
 if(lifetime!==null){clearTimeout(lifetime);lifetime=null}
 load.disabled=true;construct.disabled=true;consent.disabled=true;
 setStatus(next,description);stateLine.textContent="PLAYER_STATE: NONE";
 // Keep the original references through teardown. Never remove a guessed node.
 const prior=player, frame=ownedIframe;
 let destroyFailed=false, fallback=false, detached=false, scriptDetached=true;
 if(prior){try{prior.destroy()}catch{destroyFailed=true}}
 try{
  if(prior&&frame instanceof HTMLIFrameElement){
   detached=frame.isConnected===false;
   if(!detached){
    const frames=slot.querySelectorAll("iframe");
    // Only the exact previously bound element, still uniquely in our own slot.
    if(frame.isConnected===true&&frame===ownedIframe&&frames.length===1&&frames[0]===frame&&slot.contains(frame)){
     fallback=true;frame.remove();detached=frame.isConnected===false;
    }
   }
   // Unexpected additional iframe(s) prevent verified cleanup even if the original detached.
   detached=detached&&slot.querySelectorAll("iframe").length===0;
  }else if(!prior&&frame===null){
   detached=slot.querySelectorAll("iframe").length===0;
  }
 }catch{detached=false}
 if(scriptNode){try{scriptNode.remove();scriptDetached=scriptNode.isConnected===false}catch{scriptDetached=false}if(scriptDetached)scriptNode=null}
 if(detached&&scriptDetached){
  player=null;ownedIframe=null;
  if(destroyFailed||fallback)statusLine.textContent+="; DISPOSAL_DETACHED_AFTER_"+(destroyFailed?"DESTROY_ERROR":"EXACT_FRAME_REMOVE");
 }else{
  // Ordinary page-owned title/status, not a provider or native JS bridge.
  // The future native exact-title guard must synchronously close this owned surface.
  // Until that runtime is independently validated, live activation remains HOLD.
  setStatus("ERROR","DISPOSAL_UNVERIFIED_NATIVE_CLOSE_REQUIRED");
  document.title="DISPOSAL_UNVERIFIED_NATIVE_CLOSE_REQUIRED";
 }
}
function delay(next,seconds,expectedGen){
 clearTimer();timer=setTimeout(()=>{if(generation===expectedGen&&phase===next)finish("TIMEOUT",next+"_TIMEOUT")},seconds*1000);
}
function checkAuthorized(){
 if(!terminalStates.has(phase)&&phase!=="IDLE"&&!authorized())finish("CLOSED","CLOSED: authorization or visibility lost");
}
function same(event,expectedGen){return generation===expectedGen && player!==null && event?.target===player}
function acceptEvent(event,expectedGen){
 if(generation!==expectedGen||terminalStates.has(phase))return false;
 if(!authorized()||!same(event,expectedGen)){finish("ERROR","PLAYER_EVENT_SCOPE_LOST");return false}
 return true;
}
if(siteOK())setStatus("IDLE","Await checked consent and a real click");
else{load.disabled=true;construct.disabled=true;consent.disabled=true}
load.addEventListener("click",event=>{
 if(!event.isTrusted||phase!=="IDLE"||!authorized())return;
 load.disabled=true;setStatus("SCRIPT_LOADING","SCRIPT_LOADING");
 const g=++generation;
 monitor=setInterval(()=>{if(generation===g)checkAuthorized()},250);
 lifetime=setTimeout(()=>{if(generation===g&&!terminalStates.has(phase))finish("TIMEOUT","DIAGNOSTIC_LIFETIME_TIMEOUT")},420000);
 window.onYouTubeIframeAPIReady=()=>{
  if(generation!==g||phase!=="SCRIPT_LOADING")return;
  if(!authorized()||typeof window.YT?.Player!=="function"){finish("ERROR","SCRIPT_READY_SCOPE_LOST");return}
  clearTimer();setStatus("SCRIPT_READY","SCRIPT_READY: official constructor available; no player yet.");
  construct.disabled=false;
 };
 scriptNode=document.createElement("script");
 scriptNode.src="https://www.youtube.com/iframe_api";
 scriptNode.async=true;
 scriptNode.onerror=()=>{if(generation===g&&phase==="SCRIPT_LOADING")finish("ERROR","OFFICIAL_SCRIPT_ERROR")};
 delay("SCRIPT_LOADING",15,g);
 document.head.appendChild(scriptNode);
});
construct.addEventListener("click",event=>{
 if(!event.isTrusted||phase!=="SCRIPT_READY"||!authorized())return;
 construct.disabled=true;setStatus("CONSTRUCTOR_REQUESTED","CONSTRUCTOR_REQUESTED");
 const g=generation;
 try{
  player=new window.YT.Player("player",{
   width:"100%",height:"100%",videoId:VIDEO_ID,
   playerVars:{autoplay:0,controls:1,playsinline:1,origin:APPROVED_ORIGIN},
   events:{
    onReady:event=>{
     if(!acceptEvent(event,g))return;
     if(phase!=="CONSTRUCTOR_REQUESTED"){finish("ERROR","UNEXPECTED_READY");return}
     clearTimer();setStatus("PLAYER_READY","PLAYER_READY: use official Play control; readiness is not playback.");
    },
    onStateChange:event=>{
     if(!acceptEvent(event,g))return;
     const label=playerStates.get(event.data);
     if(!label){finish("ERROR","UNRECOGNIZED_PLAYER_STATE");return}
     if(event.data===1&&phase!=="PLAYER_READY"){finish("ERROR","PLAYING_BEFORE_READY");return}
     stateLine.textContent="PLAYER_STATE: "+label;
    },
    onError:event=>{
     if(!acceptEvent(event,g))return;
     const allowed=new Set([2,5,100,101,150,153]);
     finish("ERROR",allowed.has(event.data)?"PROVIDER_ERROR "+event.data:"PROVIDER_ERROR UNKNOWN");
    }
   }
  });
  if(!bindIframe()||!authorized()){finish("ERROR","PLAYER_IFRAME_VISIBILITY_OR_OWNERSHIP_LOST");return}
  delay("CONSTRUCTOR_REQUESTED",20,g);
 }catch{finish("ERROR","CONSTRUCTOR_ERROR")}
});
close.addEventListener("click",event=>{if(event.isTrusted)finish("CLOSED","CLOSED: user requested")});
consent.addEventListener("change",checkAuthorized);
document.addEventListener("visibilitychange",checkAuthorized);
window.addEventListener("resize",checkAuthorized);
document.addEventListener("scroll",checkAuthorized,true);
window.addEventListener("scroll",checkAuthorized,true);
window.addEventListener("pagehide",()=>finish("CLOSED","CLOSED: page hidden"));
