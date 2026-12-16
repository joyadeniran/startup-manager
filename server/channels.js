const encode=value=>btoa(String.fromCharCode(...new Uint8Array(value))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const part=value=>encode(new TextEncoder().encode(JSON.stringify(value)));
export function pushURL(value){
 if(typeof value!=='string'||value.length>2048)return false;
 try{
  const u=new URL(value);
  return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&u.pathname.length>5&&
   /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)?push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/.test(u.hostname);
 }catch{return false}
}
export async function keys(db){
 let row=db.first('SELECT * FROM reminder_keys');
 if(!row){
  const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  const pub=encode(await crypto.subtle.exportKey('raw',pair.publicKey));
  const priv=JSON.stringify(await crypto.subtle.exportKey('jwk',pair.privateKey));
  db.sql.exec('INSERT OR IGNORE INTO reminder_keys VALUES(1,?,?)',pub,priv);
  row=db.first('SELECT * FROM reminder_keys');
 }
 return row;
}
export function available(env){
 return {email:!!(env.RESEND_API_KEY&&env.REMINDER_FROM),
 whatsapp:!!(env.WA_TOKEN&&env.WA_PHONE_ID&&env.WA_VERSION&&env.WA_CONFIRM_TEMPLATE&&env.WA_REMINDER_TEMPLATE),push:true};
}
export async function deliver(db,channel,to,message,code=false){
 const env=db.env, opts={method:'POST',redirect:'error',signal:AbortSignal.timeout(8000)};
 if(channel==='push'){
  if(!pushURL(to))throw Error('Unsupported push service');
  const {pub,priv}=await keys(db);
  const key=await crypto.subtle.importKey('jwk',JSON.parse(priv),{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  const input=part({typ:'JWT',alg:'ES256'})+'.'+part({aud:new URL(to).origin,exp:Math.floor(Date.now()/1000)+3600,sub:'mailto:joy@startupmanager.app'});
  const sig=encode(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,new TextEncoder().encode(input)));
  // Empty pushes wake the worker. It reads copy from the current league session.
  return fetch(to,{...opts,headers:{TTL:'900',Authorization:'vapid t='+input+'.'+sig+', k='+pub}});
 }
 const mail=channel==='email';
 const payload=mail?{from:env.REMINDER_FROM,to:[to],subject:code?'Confirm your Founders League reminders':'Founders League · A note from Mira',text:message}:
 {messaging_product:'whatsapp',to:to.replace(/^\+/,''),type:'template',template:{
  name:code?env.WA_CONFIRM_TEMPLATE:env.WA_REMINDER_TEMPLATE,language:{code:env.WA_LANGUAGE||'en_US'},
  components:[{type:'body',parameters:[{type:'text',text:message.replaceAll('\n',' ')}]}]}};
 return fetch(mail?'https://api.resend.com/emails':'https://graph.facebook.com/'+env.WA_VERSION+'/'+env.WA_PHONE_ID+'/messages',
 {...opts,headers:{'Content-Type':'application/json',Authorization:'Bearer '+(mail?env.RESEND_API_KEY:env.WA_TOKEN)},body:JSON.stringify(payload)});
}
