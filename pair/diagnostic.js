"use strict";
// Private derivative of the pinned Y1 player. No endpoint is approved for Y2.
const LIVE_APPROVED=true;
const APPROVED_ORIGIN="https://kozak117.github.io";
const APPROVED_PATH="/kmedia-embed-diagnostic/pair/";
const VIDEO_ID="TTfgOYb1Fn8";
const consent=document.getElementById("consent");
const load=document.getElementById("load");
const construct=document.getElementById("construct");
const close=document.getElementById("close");
const statusLine=document.getElementById("status");
const stateLine=document.getElementById("state");
const eventLine=document.getElementById("event");
const geometryLine=document.getElementById("geometry");
const sample=document.getElementById("sample");
const slot=document.getElementById("slot");
let sampleNumber=0;
let playbackBlocks=0;
let phase="REVIEW_DISABLED", generation=0, timer=null, monitor=null, lifetime=null, player=null, ownedIframe=null, scriptNode=null, teardownStarted=false;
const terminalStates=new Set(["REVIEW_DISABLED","CLOSED","ERROR","TIMEOUT"]);
const playerStates=new Map([[-1,"UNSTARTED"],[0,"ENDED"],[1,"PLAYING"],[2,"PAUSED"],[3,"BUFFERING"],[5,"CUED"]]);
function siteReason(){
 if(LIVE_APPROVED!==true||typeof APPROVED_ORIGIN!=="string"||typeof APPROVED_PATH!=="string")return "REVIEW_DISABLED";
 if(location.protocol!=="https:")return "HTTPS_REQUIRED";
 if(location.origin!==APPROVED_ORIGIN)return "ORIGIN_MISMATCH";
 if(location.pathname!==APPROVED_PATH)return "PATH_MISMATCH";
 if(location.search!==""||location.hash!=="")return "QUERY_OR_FRAGMENT";
 if(window.isSecureContext!==true)return "SECURE_CONTEXT_REQUIRED";
 return null;
}
function siteOK(){return siteReason()===null}
// Script-only gate deliberately matches prior successful Y0: no player exists,
// so no slot/iframe geometry is required until the separate constructor action.
function baseReason(){
 const site=siteReason();if(site)return site;
 if(!document.hasFocus()||document.hidden||document.visibilityState!=="visible")return "DOCUMENT_NOT_VISIBLE";
 if(!Number.isFinite(innerWidth)||!Number.isFinite(innerHeight)||innerWidth<480||innerHeight<270)return "VIEWPORT_TOO_SMALL_OR_INVALID";
 if(consent.checked!==true)return "CONSENT_REQUIRED";
 return null;
}
function rectReport(element){
 const issues=[],bounds=null;
 try{
  if(!element?.isConnected)return {issues:["ELEMENT_NOT_CONNECTED"],bounds};
  const b=element.getBoundingClientRect(),css=getComputedStyle(element);
  const measured={width:b.width,height:b.height,left:b.left,top:b.top,right:b.right,bottom:b.bottom};
  if(document.hidden||document.visibilityState!=="visible")issues.push("DOCUMENT_NOT_VISIBLE");
  if(![b.width,b.height,b.top,b.left,b.bottom,b.right,innerWidth,innerHeight].every(Number.isFinite))issues.push("NONFINITE_RECT");
  if(css.display==="none")issues.push("CSS_DISPLAY_NONE");
  if(css.visibility!=="visible")issues.push("CSS_VISIBILITY");
  if(Number(css.opacity)!==1)issues.push("CSS_OPACITY");
  if(b.width<480||b.height<270)issues.push("RECT_TOO_SMALL");
  if(b.top<0||b.left<0||b.bottom>innerHeight||b.right>innerWidth)issues.push("RECT_OUTSIDE_VIEWPORT");
  return {issues,bounds:measured};
 }catch{return {issues:["RECT_READ_FAILED"],bounds}}
}
function rectReason(element){return rectReport(element).issues[0]??null}
function visibleRect(element){return rectReason(element)===null}
// Display-only numeric diagnostics; no rounding or tolerance in acceptance.
function displayNumber(n){return Number.isFinite(n)&&Math.abs(n)<=100000?n.toFixed(2):"INVALID"}
function describeRect(name,report){
 const r=report.bounds,f=displayNumber;
 return name+" "+(r?f(r.width)+"×"+f(r.height)+" bounds "+f(r.left)+","+f(r.top)+"→"+f(r.right)+","+f(r.bottom):"UNAVAILABLE")+" "+(report.issues.length?report.issues.join("|"):"OK");
}
function showGeometry(){
 const lines=["VIEWPORT "+displayNumber(innerWidth)+"×"+displayNumber(innerHeight),describeRect("SLOT",rectReport(slot))];
 if(ownedIframe)lines.push(describeRect("IFRAME",rectReport(ownedIframe)));
 const text=lines.join(" | ");
 if(geometryLine.textContent!==text)geometryLine.textContent=text;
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
function authorized(){return baseReason()===null && visible()}
function scriptOnlyAuthorized(){return baseReason()===null}
function eventStatus(message){eventLine.textContent="LAST_INPUT: "+message}
function updateIdleControls(){
 if(phase!=="IDLE")return;
 const reason=baseReason();load.disabled=reason!==null;
 statusLine.textContent=reason?"LOAD_BLOCKED: "+reason:"Await checked consent and a real click";
}
function setStatus(next,description){phase=next;statusLine.textContent=description||next}
function clearTimer(){if(timer!==null){clearTimeout(timer);timer=null}}
function finish(next,description){
 if(teardownStarted)return;
 teardownStarted=true;
 ++generation;clearTimer();
 if(monitor!==null){clearInterval(monitor);monitor=null}
 if(lifetime!==null){clearTimeout(lifetime);lifetime=null}
 load.disabled=true;construct.disabled=true;consent.disabled=true;sample.disabled=true;
 document.title=next==="CLOSED"?"KM2 CLOSED":"KM2 STOP";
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
 showGeometry();
 if(phase==="IDLE"){updateIdleControls();return}
 if(terminalStates.has(phase))return;
 if(phase==="SCRIPT_LOADING"||phase==="SCRIPT_READY"){
  const reason=baseReason();if(reason)finish("CLOSED","CLOSED: "+reason);return;
 }
 if(!authorized())finish("CLOSED","CLOSED: authorization or visibility lost");
}
function same(event,expectedGen){return generation===expectedGen && player!==null && event?.target===player}
function acceptEvent(event,expectedGen){
 if(generation!==expectedGen||terminalStates.has(phase))return false;
 if(!authorized()||!same(event,expectedGen)){finish("ERROR","PLAYER_EVENT_SCOPE_LOST");return false}
 return true;
}
showGeometry();
if(siteOK()){setStatus("IDLE","Await checked consent and a real click");updateIdleControls()}
else{load.disabled=true;construct.disabled=true;consent.disabled=true;statusLine.textContent="LOAD_BLOCKED: "+siteReason()}
for(const [button,name] of [[load,"LOAD"],[construct,"CONSTRUCT"]]){
 button.addEventListener("focus",()=>eventStatus(name+"_FOCUS_ONLY_NOT_CLICK"));
 button.addEventListener("pointerdown",event=>eventStatus(name+(event.isTrusted?"_TRUSTED_POINTERDOWN":"_UNTRUSTED_POINTERDOWN")));
}
load.addEventListener("click",event=>{
 if(!event.isTrusted){eventStatus("LOAD_REFUSED_UNTRUSTED_CLICK");return}
 if(phase!=="IDLE"){eventStatus("LOAD_REFUSED_WRONG_PHASE");return}
 const reason=baseReason();if(reason){eventStatus("LOAD_REFUSED_"+reason);updateIdleControls();return}
 eventStatus("LOAD_ACCEPTED_TRUSTED_CLICK");
 load.disabled=true;setStatus("SCRIPT_LOADING","SCRIPT_LOADING");
 const g=++generation;
 monitor=setInterval(()=>{if(generation===g)checkAuthorized()},250);
 lifetime=setTimeout(()=>{if(generation===g&&!terminalStates.has(phase))finish("TIMEOUT","DIAGNOSTIC_LIFETIME_TIMEOUT")},420000);
 window.onYouTubeIframeAPIReady=()=>{
  if(generation!==g||phase!=="SCRIPT_LOADING")return;
  if(!scriptOnlyAuthorized()||typeof window.YT?.Player!=="function"){finish("ERROR","SCRIPT_READY_SCOPE_LOST");return}
  clearTimer();setStatus("SCRIPT_READY","SCRIPT_READY: official constructor available; no player yet.");
  construct.disabled=false;
 };
 scriptNode=document.createElement("script");
 scriptNode.src="https://www.youtube.com/iframe_api";
 scriptNode.async=true;
 scriptNode.referrerPolicy="strict-origin-when-cross-origin";
 scriptNode.onerror=()=>{if(generation===g&&phase==="SCRIPT_LOADING")finish("ERROR","OFFICIAL_SCRIPT_ERROR")};
 delay("SCRIPT_LOADING",15,g);
 document.head.appendChild(scriptNode);
});
construct.addEventListener("click",event=>{
 if(!event.isTrusted){eventStatus("CONSTRUCT_REFUSED_UNTRUSTED_CLICK");return}
 if(phase!=="SCRIPT_READY"){eventStatus("CONSTRUCT_REFUSED_WRONG_PHASE");return}
 const reason=baseReason();if(reason){eventStatus("CONSTRUCT_REFUSED_"+reason);finish("CLOSED","CLOSED: "+reason);return}
 showGeometry();
 const slotFailure=rectReason(slot);if(slotFailure){eventStatus("CONSTRUCT_REFUSED_SLOT_"+slotFailure);return}
 if(!authorized()){eventStatus("CONSTRUCT_REFUSED_OWNERSHIP");return}
 eventStatus("CONSTRUCT_ACCEPTED_TRUSTED_CLICK");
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
     sample.disabled=event.data!==1&&event.data!==2;
    },
    onAutoplayBlocked:event=>{
     if(!acceptEvent(event,g))return;
     playbackBlocks++;sample.disabled=true;
     stateLine.textContent="Playback blocked. Use the official player controls.";
    },
    onError:event=>{
     if(!acceptEvent(event,g))return;
     const allowed=new Set([2,5,100,101,150,153]);
     finish("ERROR",allowed.has(event.data)?"PROVIDER_ERROR "+event.data:"PROVIDER_ERROR UNKNOWN");
    }
   }
  });
  if(!bindIframe()||!authorized()){showGeometry();finish("ERROR","PLAYER_IFRAME_VISIBILITY_OR_OWNERSHIP_LOST");return}
  showGeometry();
  delay("CONSTRUCTOR_REQUESTED",20,g);
 }catch{finish("ERROR","CONSTRUCTOR_ERROR")}
});
// Only measure a viewer-confirmed content frame. PLAYING alone cannot exclude ads.
// No commands to the player. The local mute and timeline are its own official controls.
sample.addEventListener("click",event=>{
 if(!event.isTrusted||phase!=="PLAYER_READY"||sample.disabled)return;
 if(!authorized()){finish("CLOSED","Player no longer visible");return}
 try{
  const state=player.getPlayerState();
  if(state!==1&&state!==2)return;
  const video=new URL(player.getVideoUrl());
  if(video.origin!=="https://www.youtube.com"||video.pathname!=="/watch"||
     video.searchParams.get("v")!==VIDEO_ID){finish("ERROR","Different video");return}
  const ms=Math.round(player.getCurrentTime()*1000), muted=player.isMuted();
  if(!Number.isSafeInteger(ms)||ms<0||ms>3600000||typeof muted!=="boolean")throw Error();
  document.title=["KM2",++sampleNumber,Date.now(),ms,Number(muted),state].join("|");
  eventStatus("Local sample "+sampleNumber+" at "+ms+" ms");
 }catch{finish("ERROR","Reading unavailable")}
});
window.addEventListener("focus",checkAuthorized);
window.addEventListener("blur",()=>{if(phase!=="IDLE"&&!document.hasFocus())finish("CLOSED","Focus lost")});
close.addEventListener("click",event=>{if(event.isTrusted)finish("CLOSED","CLOSED: user requested")});
consent.addEventListener("change",checkAuthorized);
document.addEventListener("visibilitychange",checkAuthorized);
window.addEventListener("resize",checkAuthorized);
document.addEventListener("scroll",checkAuthorized,true);
window.addEventListener("scroll",checkAuthorized,true);
window.addEventListener("pagehide",()=>finish("CLOSED","CLOSED: page hidden"));
