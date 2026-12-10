// The public game never needs a playtest link. Check-ins have a separate, explicit send.
export function createPlaytest(){
 const enabled=['startupmanager.app','localhost','127.0.0.1'].includes(location.hostname)&&new URLSearchParams(location.search).get('playtest')==='1';
 const key='sm27:playtest:sent';
 let offered=false;
 try{offered=sessionStorage.getItem(key)==='yes'}catch{}
 return {notice:enabled?'<p class="small">Playtest mode: after your first move, you can optionally tell the organizer you played.</p>':'',unlock(){
  if(!enabled||offered)return;
  offered=true;
  const id=crypto.randomUUID();
  const panel=document.createElement('aside');
  panel.className='playtest-checkin';
  panel.setAttribute('aria-label','Optional playtest check-in');
  panel.innerHTML='<form><strong>Let the organizer know you played?</strong><label>Nickname <input name="alias" autocomplete="off" required maxlength="32"></label><p>Only the organizer can see your nickname and check-in date, for up to 30 days. This is separate from gameplay analytics. <a href="./privacy.html">Privacy</a></p><button type="submit">Send check-in</button> <button type="button">Skip</button><p role="status"></p></form>';
  document.body.append(panel);
  const form=panel.querySelector('form'),send=form.querySelector('[type=submit]'),skip=form.querySelector('[type=button]'),status=form.querySelector('[role=status]');
  skip.onclick=()=>panel.remove();
  form.onsubmit=async ev=>{
   ev.preventDefault();if(send.disabled)return;
   const alias=form.elements.alias.value.trim();
   if(!validAlias(alias)){status.textContent='Use 1–32 letters, numbers, spaces, hyphens or underscores.';return}
   send.disabled=true;skip.disabled=true;
   try{
    const r=await fetch('/api/playtest',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,alias}),credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'});
    if(!r.ok)throw Error();
    try{sessionStorage.setItem(key,'yes')}catch{}
    status.textContent='Check-in sent.';form.elements.alias.remove();send.remove();skip.textContent='Close';
   }catch{status.textContent='Could not send the check-in. You can retry or skip.';send.disabled=false}
   finally{skip.disabled=false}
  };
 }};
}
export const validAlias=s=>typeof s==='string'&&s.length>=1&&s.length<=32&&s===s.trim()&&/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} _-]*$/u.test(s);
