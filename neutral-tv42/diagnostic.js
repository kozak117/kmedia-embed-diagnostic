"use strict";
const state=document.getElementById("state");
const button=document.getElementById("click");
const geometry=document.getElementById("geometry");
function size(){geometry.textContent="Viewport "+innerWidth+" x "+innerHeight+" � "+location.origin;}
addEventListener("resize",size);
size();
button.addEventListener("click",e=>{if(!e.isTrusted)return;state.textContent="TRUSTED CLICK CONFIRMED";state.classList.add("passed");document.title="TV42 NEUTRAL CLICKED";});
