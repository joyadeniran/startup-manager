const status=document.querySelector('#status'),options=document.querySelector('#options');
const labels={push:['Browser notifications','Use this device for alerts. On iPhone, open the game from your Home Screen.'],email:['Email','Confirm your league email with a six-digit code.'],whatsapp:['WhatsApp','Major league announcements only. Confirm your league number with a code.']};
async function api(data){
 const res=await fetch('./api/league/reminders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 const j=await res.json();
 if(!j.ok)throw Error(j.error||'Please try again.');
 return j;
}
async function run(fn){
 options.inert=true;
 try{await fn()}catch(e){status.textContent=e.message||'Reconnect and try again.'}finally{options.inert=false}
}
function button(parent,label,fn){
 const el=document.createElement('button');el.textContent=label;
 el.onclick=()=>run(fn);parent.append(el);return el;
}
function draw(data){
 options.replaceChildren();
 for(const [channel,[label,description]] of Object.entries(labels)){
  const section=document.createElement('section'),on=data.subscribed.includes(channel);
  section.innerHTML='<h2>'+label+(on?' · On':'')+'</h2><p>'+description+'</p>';
  options.append(section);
  const ready=data.ready[channel]&&(channel!=='push'||('PushManager' in window&&'serviceWorker' in navigator&&'Notification' in window));
  const save=async payload=>{
   const result=await api({channel,...payload});
   draw(result);status.textContent=label+(result.subscribed.includes(channel)?' enabled.':' turned off.');
  };
  if(on)button(section,'Turn off',async()=>{
   await save({action:'off'});
   if(channel==='push')try{await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription().then(s=>s?.unsubscribe())}catch{}
  });
  else button(section,ready?(channel==='push'?'Allow push alerts':'Send confirmation code'):'Unavailable',async()=>{
   if(channel==='push'){
    if(await Notification.requestPermission()!=='granted')throw Error('Notifications are off in your browser.');
    await navigator.serviceWorker.register('./sw.js');
    const reg=await navigator.serviceWorker.ready;
    const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:data.key});
    return save({action:'enable',consent:true,endpoint:sub.endpoint});
   }
   await api({action:'request',channel,consent:true});
   status.textContent='Enter your code within 10 minutes.';
   section.querySelector('button').remove();
   const input=document.createElement('input');input.inputMode='numeric';input.maxLength=6;input.placeholder='Code';input.autocomplete='one-time-code';section.append(input);
   button(section,'Confirm '+label,()=>save({action:'enable',consent:true,code:input.value.trim()}));
  }).disabled=!ready;
 }
}
const token=new URLSearchParams(location.hash.slice(1)).get('stop');
if(token){
 status.textContent='Stop reminders on the channel that sent this message?';
 button(options,'Stop reminders',async()=>{await api({action:'stop',token});options.replaceChildren();status.textContent='Reminders stopped.';history.replaceState(null,'',location.pathname)});
}else run(async()=>{draw(await api({action:'read'}));status.textContent=''});
