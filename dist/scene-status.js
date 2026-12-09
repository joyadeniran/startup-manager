// Scene status is presentation-only. Never replace the canvas or its parent.
export function setSceneStatus(host,message,state='loading'){
 if(!host)return;
 host.dataset.sceneState=state;
 const label=host.querySelector('[data-scene-label]')||host.parentElement?.querySelector('[data-scene-label]');
 if(label&&label!==host&&!label.contains(host))label.textContent=message;
}
