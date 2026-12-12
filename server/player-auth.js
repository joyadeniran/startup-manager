import {createRemoteJWKSet,jwtVerify} from 'jose';

const SIGN_IN='https://accounts.google.com/o/oauth2/v2/auth',EXCHANGE='https://oauth2.googleapis.com/token';
const ISSUERS=['https://accounts.google.com','accounts.google.com'];
const keys=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'),{timeoutDuration:5000});
const bytes=s=>new TextEncoder().encode(s);
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
export const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
export const sha=async value=>hex(await crypto.subtle.digest('SHA-256',bytes(value)));
export const token=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const b64url=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const fromHex=s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16));
async function key(secret){return crypto.subtle.importKey('raw',fromHex(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])}
const mac=async (secret,data)=>hex(await crypto.subtle.sign('HMAC',await key(secret),bytes(data)));
const validMac=async (secret,data,sig)=>token(sig)&&crypto.subtle.verify('HMAC',await key(secret),fromHex(sig),bytes(data));
export const accountKey=(secret,sub)=>mac(secret,'google-sub:'+sub);
export const sessionSigningKey=(secret,audience,pilotEmail)=>mac(secret,'session-scope:'+audience+':'+(pilotEmail||''));
const destinations=['league','resume','link'];
export function leagueReturn(cookie){
 const first=cookie?.split('.')[0];
 return destinations.includes(first)?first:'';
}
export async function authState(secret,now=Date.now(),destination=''){
 const target=destinations.includes(destination)?destination:'';
 const state=random(),exp=now+10*60*1000;
 return {state,cookie:(target?target+'.':'')+[state,exp,await mac(secret,`oauth:${state}:${exp}${target?':'+target:''}`)].join('.')};
}
export async function verifyState(secret,cookie,expected,now=Date.now()){
 const target=leagueReturn(cookie);
 const [state,expires,sig,extra]=(target?cookie.slice(target.length+1):cookie||'').split('.');
 const time=Number(expires);
 return extra===undefined&&token(state)&&state===expected&&Number.isSafeInteger(time)&&time>now&&time<=now+10*60*1000&&await validMac(secret,`oauth:${state}:${time}${target?':'+target:''}`,sig);
}
export async function sessionValue(key,id,secret){
 return [id,secret,await mac(key,`session:${id}:${secret}`)].join('.');
}
export async function parseSession(key,value){
 const [id,secret,sig,extra]=(value||'').split('.');
 if(extra!==undefined||!token(id)||!token(secret)||!await validMac(key,`session:${id}:${secret}`,sig))return null;
 return {id,digest:await sha(secret)};
}
export async function authParams(config,state){
 const nonce=await mac(config.key,'nonce:'+state),verifier=await mac(config.key,'pkce:'+state);
 const challenge=b64url(await crypto.subtle.digest('SHA-256',bytes(verifier)));
 return {nonce,verifier,challenge};
}
export async function googleStart(config,state){
 const {nonce,challenge}=await authParams(config,state);
 const url=new URL(SIGN_IN);
 url.search=new URLSearchParams({client_id:config.client,redirect_uri:config.origin+'/api/player/callback',response_type:'code',scope:'openid email',state,nonce,code_challenge:challenge,code_challenge_method:'S256',prompt:'select_account'}).toString();
 return url.toString();
}
export async function verifyIdentity(idToken,client,nonce,publicKeys=keys,pilotEmail=null){return (await verifyIdentityDetails(idToken,client,nonce,publicKeys,pilotEmail)).sub}
// The verified email is for display and optional league prefill. It never identifies the account.
export async function verifyIdentityDetails(idToken,client,nonce,publicKeys=keys,pilotEmail=null){
 const {payload}=await jwtVerify(idToken,publicKeys,{issuer:ISSUERS,audience:client,algorithms:['RS256'],requiredClaims:['iat','exp','sub','nonce'],maxTokenAge:'10 minutes',clockTolerance:10});
 if(payload.nonce!==nonce||(payload.azp!==undefined&&payload.azp!==client)||(Array.isArray(payload.aud)&&payload.aud.length>1&&payload.azp!==client)||
   typeof payload.sub!=='string'||!payload.sub||payload.sub.length>255)throw Error('Invalid identity');
 if(pilotEmail&&(payload.email_verified!==true||typeof payload.email!=='string'||payload.email.toLowerCase()!==pilotEmail))throw Error('Account not eligible for the private pilot');
 const email=payload.email_verified===true&&typeof payload.email==='string'&&payload.email.length<=320?payload.email:null;
 return {sub:payload.sub,email};
}
export async function exchangeGoogle(config,code,state){
 const {nonce,verifier}=await authParams(config,state);
 const response=await fetch(EXCHANGE,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code,client_id:config.client,client_secret:config.clientSecret,redirect_uri:config.origin+'/api/player/callback',grant_type:'authorization_code',code_verifier:verifier}),signal:AbortSignal.timeout(8000),redirect:'manual'});
 // Cloudflare Workers reject redirect:'error' at this compatibility date, so a redirect is refused by the ok check instead.
 if(!response.ok)throw Error('Identity provider did not confirm sign-in');
 return verifyIdentityDetails((await response.json()).id_token,config.client,nonce,keys,config.pilotEmail);
}
