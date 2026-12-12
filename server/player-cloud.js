import {DurableObject} from 'cloudflare:workers';
import {LEAGUE_INSTANCE} from './league-rules.js';
import {validate} from '../dist/engine.js';
import {accountKey,authState,leagueReturn,exchangeGoogle,googleStart,parseSession,random,sessionSigningKey,sessionValue,sha,token,verifyState} from './player-auth.js';
const DAY=86400000, SESSION_AGE=30*DAY, DELETE_WINDOW=15*60000, MAX_SAVE=8000000, CHUNK=600000;
// A Durable Object SQLite value is limited to 2 MB. Saves are stored in chunks of at most 600,000 UTF-16 units
// (at most 1.8 MB as UTF-8), so a career up to MAX_SAVE bytes fits in one transactional write.
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const json=(value,status=200,extra={})=>new Response(JSON.stringify(value),{status,headers:{...headers,...extra}});
const fail=(status,error)=>json({ok:false,error},status);
const hasKeys=(b,keys)=>!!b&&typeof b==='object'&&!Array.isArray(b)&&Object.keys(b).length===keys.length&&keys.every(k=>Object.hasOwn(b,k));
function config(env,url){
 const origin=env.PLAYER_ACCOUNTS_ORIGIN,audience=env.PLAYER_SIGNIN_AUDIENCE;
 const pilotEmail=typeof env.PLAYER_PILOT_EMAIL==='string'?env.PLAYER_PILOT_EMAIL.trim().toLowerCase():'';
 const pilot=audience==='pilot'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(pilotEmail);
 if(!((origin==='https://startupmanager.app'||/^http:\/\/127\.0\.0\.1:\d+$/.test(origin||''))&&origin===url.origin&&
   env.PLAYER_ACCOUNTS_ENABLED==='true'&&(audience==='public'||pilot)&&env.PLAYER_ACCOUNTS?.get&&env.PLAYER_LIMIT?.limit&&
   typeof env.PLAYER_GOOGLE_CLIENT_ID==='string'&&env.PLAYER_GOOGLE_CLIENT_ID.endsWith('.apps.googleusercontent.com')&&
   typeof env.PLAYER_GOOGLE_CLIENT_SECRET==='string'&&env.PLAYER_GOOGLE_CLIENT_SECRET.length>=16&&token(env.PLAYER_ACCOUNT_ID_KEY)&&token(env.PLAYER_SESSION_KEY)&&env.PLAYER_ACCOUNT_ID_KEY!==env.PLAYER_SESSION_KEY))return null;
 return {origin,client:env.PLAYER_GOOGLE_CLIENT_ID,clientSecret:env.PLAYER_GOOGLE_CLIENT_SECRET,key:env.PLAYER_SESSION_KEY,idKey:env.PLAYER_ACCOUNT_ID_KEY,audience,pilotEmail:pilot?pilotEmail:null,secure:url.protocol==='https:'};
}
const readCookie=(req,k)=>(req.headers.get('Cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(k+'='))?.slice(k.length+1);
const cookieKey=(cfg,name)=>(cfg.secure?'__Host-':'')+'sm_player_'+name;
const cookie=(cfg,name,value,age,lax=false)=>`${cookieKey(cfg,name)}=${value}; Path=/; HttpOnly; SameSite=${lax?'Lax':'Strict'}; Max-Age=${age}${cfg.secure?'; Secure':''}`;
const redirect=(path,cookies=[])=>{const h=new Headers({...headers,Location:path});for(const c of cookies)h.append('Set-Cookie',c);return new Response(null,{status:303,headers:h})};
const stub=(env,id)=>env.PLAYER_ACCOUNTS.get(env.PLAYER_ACCOUNTS.idFromName('player:'+id));
const call=(env,id,path,b)=>stub(env,id).fetch('https://player.internal/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
async function read(req,limit){
 if(req.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/json')throw 415;
 if(Number(req.headers.get('Content-Length')||0)>limit)throw 413;
 const stream=req.body?.getReader();if(!stream)throw 400;
 const out=new Uint8Array(limit);let size=0;
 while(true){const {value,done}=await stream.read();if(done)break;if(size+value.byteLength>limit){await stream.cancel();throw 413}out.set(value,size);size+=value.byteLength}
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(out.subarray(0,size)))}catch{throw 400}
}
// League login is independently signed and cannot switch the destination of
// background solo sync on a shared device. It grants no cloud save access.
async function leagueSession(req,cfg){
 if(cfg?.audience!=='public')return null;
 const raw=readCookie(req,cookieKey(cfg,'league'));
 return raw?parseSession(await sessionSigningKey(cfg.key,'league',null),raw):null;
}
export async function endLeagueSession(req,env){
 const cfg=config(env,new URL(req.url));
 if(!cfg)return null;
 const session=await leagueSession(req,cfg);
 if(session){
  try{await call(env,session.id,'league-signout',{digest:session.digest})}
  catch{console.error('Unable to revoke league session')}
 }
 return cookie(cfg,'league','',0);
}
// Identity is derived only from the authenticated session. A fresh login
// after account deletion gets a new recovery key.
export async function leaguePlayer(req,env,create=false){
 const session=await leagueSession(req,config(env,new URL(req.url)));
 if(!session)return null;
 const r=await call(env,session.id,'league-identity',{digest:session.digest,create});
 if(!r.ok)return null;
 const {email,recovery}=await r.json();
 if(!email)return null;
 return {email:email.trim().toLowerCase(),key:recovery?await sha(LEAGUE_INSTANCE+':'+recovery):null,
  marker:'g.'+await sha('league-session:'+session.digest)};
}
export async function handlePlayer(req,env,{exchange=exchangeGoogle,start=googleStart}={}){
 const url=new URL(req.url),route=url.pathname.slice('/api/player/'.length),cfg=config(env,url);
 if(route==='available'&&req.method==='GET')return json({available:!!cfg,publicEntry:cfg?.audience==='public'});
 if(!cfg)return fail(503,'Player accounts are not enabled.');
 const origin=req.headers.get('Origin');
 if(req.method==='POST'&&(origin!==url.origin||req.headers.get('Sec-Fetch-Site')==='cross-site'))return fail(403,'Use the game page to continue.');
 try{
  if(!['GET','POST'].includes(req.method))return fail(405,'Method not allowed.');
  if(!['start','callback','status','league-status','download','save','signout','delete'].includes(route))return fail(404,'Unknown player account action.');
  if(!(await env.PLAYER_LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'local'})).success)return fail(429,'Too many requests. Try again in a minute.');
  if(route==='league-status'){
   if(req.method!=='GET')return fail(405,'Method not allowed.');
   const player=await leaguePlayer(req,env);
   return json({ok:true,account:player?{email:player.email}:null});
  }
  if(route==='start'&&req.method==='POST'){
   // Sign the allowlisted return screen. Never accept an arbitrary callback URL.
   const flow=await authState(cfg.key,Date.now(),cfg.audience==='public'?url.searchParams.get('from'):'');
   return redirect(await start(cfg,flow.state),[cookie(cfg,'oauth',flow.cookie,600,true)]);
  }
  if(route==='callback'&&req.method==='GET'){
   const state=url.searchParams.get('state'),code=url.searchParams.get('code'),flow=readCookie(req,cookieKey(cfg,'oauth'));
   const league=cfg.audience==='public'?leagueReturn(flow):'';
   const clear=cookie(cfg,'oauth','',0,true),error=()=>redirect(league?'/league.html?signin='+ (league==='league'?'retry':league+'-retry') :'/account.html?signin=retry',[clear]);
   if(!code||code.length>4096||!await verifyState(cfg.key,flow,state))return error();
   try{
    const who=await exchange(cfg,code,state),sub=typeof who==='string'?who:who?.sub,email=typeof who?.email==='string'?who.email:null;
    const id=await accountKey(cfg.idKey,sub),secret=random(),digest=await sha(secret);
    const r=await call(env,id,league?'league-login':'login',{digest,email});
    if(!r.ok)return error();
    const key=league?await sessionSigningKey(cfg.key,'league',null):await sessionSigningKey(cfg.key,cfg.audience,cfg.pilotEmail);
    const login=cookie(cfg,league?'league':'session',await sessionValue(key,id,secret),SESSION_AGE/1000);
    return redirect(league?'/league.html?signin='+league:'/account.html',[clear,login]);
   }catch{return error()}
  }
  if((['status','download'].includes(route)&&req.method!=='GET')||(['save','signout','delete'].includes(route)&&req.method!=='POST')||['start','callback'].includes(route))return fail(405,'Method not allowed.');
  const session=await parseSession(await sessionSigningKey(cfg.key,cfg.audience,cfg.pilotEmail),readCookie(req,cookieKey(cfg,'session')));
  if(!session)return fail(401,'Sign in first.');
  const payload=req.method==='POST'?await read(req,route==='save'?MAX_SAVE:512):null;
  const result=await call(env,session.id,route,{digest:session.digest,payload});
  if(route==='delete'&&result.ok){
   const {recovery}=await result.json();
   if(recovery){
    // The player key has already been erased along with all player sessions.
    // This removes the remaining (now unusable) digest, never an entry.
    const key=await sha(LEAGUE_INSTANCE+':'+recovery);
    try{
     await env.LEAGUE.get(env.LEAGUE.idFromName(LEAGUE_INSTANCE)).fetch('https://internal.invalid/__league/forget',{method:'POST',body:key});
    }catch{console.error('League link cleanup unavailable')}
   }
   return json({ok:true},200,{'Set-Cookie':cookie(cfg,'session','',0)});
  }
  if(route==='signout'&&(result.ok||result.status===401))
   return json({ok:true},200,{'Set-Cookie':cookie(cfg,'session','',0)});
  return result;
 }catch(e){
  const message={400:'Invalid request.',413:'This career is too large for cloud storage. Export a copy instead.',415:'Expected JSON.'}[e];
  return message?fail(e,message):fail(503,'Cloud saves are temporarily unavailable.');
 }
}
export class PlayerCloud extends DurableObject{
 constructor(ctx,env){
  super(ctx,env);this.ctx=ctx;this.sql=ctx.storage.sql;
  this.sql.exec('CREATE TABLE IF NOT EXISTS player_sessions (digest TEXT PRIMARY KEY, issued INTEGER NOT NULL, expires INTEGER NOT NULL)');
  // Added Dec 2026: the signed-in email, kept only with its session for account display and optional league email prefill.
  if(!this.sql.exec('PRAGMA table_info(player_sessions)').toArray().some(c=>c.name==='email'))this.sql.exec('ALTER TABLE player_sessions ADD COLUMN email TEXT');
  this.sql.exec('CREATE TABLE IF NOT EXISTS league_sessions (digest TEXT PRIMARY KEY, issued INTEGER NOT NULL, expires INTEGER NOT NULL, email TEXT NOT NULL)');
  this.sql.exec('CREATE TABLE IF NOT EXISTS player_league (slot INTEGER PRIMARY KEY CHECK(slot=1), recovery TEXT NOT NULL)');
  this.sql.exec('CREATE TABLE IF NOT EXISTS cloud_career (slot INTEGER PRIMARY KEY CHECK(slot=1), revision INTEGER NOT NULL, updated INTEGER NOT NULL, state TEXT NOT NULL)');
  this.sql.exec('CREATE TABLE IF NOT EXISTS cloud_chunks (idx INTEGER PRIMARY KEY, data TEXT NOT NULL)');
 }
 async fetch(req){
  if(req.method!=='POST')return fail(405,'Method not allowed.');
  const route=new URL(req.url).pathname.slice(1),b=await req.json();
  if(!token(b?.digest))return fail(400,'Invalid request.');
  const now=Date.now(),sql=this.sql;
  return this.ctx.storage.transactionSync(()=>{
   // Separate session limits keep league logins from evicting a solo player.
   const league=['league-login','league-signout','league-identity'].includes(route);
   const table=league?'league_sessions':'player_sessions';
   sql.exec(`DELETE FROM ${table} WHERE expires<=?`,now);
   if(route==='login'||route==='league-login'){
    const email=typeof b.email==='string'&&b.email.length<=320?b.email:null;
    if(league&&!email)return fail(401,'Verify your Google email first.');
    sql.exec(`INSERT INTO ${table}(digest,issued,expires,email) VALUES(?,?,?,?)`,b.digest,now,now+SESSION_AGE,email);
    sql.exec(`DELETE FROM ${table} WHERE digest NOT IN (SELECT digest FROM ${table} ORDER BY issued DESC, digest LIMIT 12)`);
    return json({ok:true});
   }
   if(route==='league-signout'){
    sql.exec('DELETE FROM league_sessions WHERE digest=?',b.digest);
    return json({ok:true});
   }
   const auth=sql.exec(`SELECT issued,email FROM ${table} WHERE digest=? AND expires>?`,b.digest,now).toArray()[0];
   if(!auth)return fail(401,'Sign in again to continue.');
   const recovery=()=>sql.exec('SELECT recovery FROM player_league WHERE slot=1').toArray()[0]?.recovery||null;
   if(route==='league-identity'){
    if(!auth.email)return fail(401,'Sign in with a verified Google account.');
    if(b.create&&!recovery())sql.exec('INSERT INTO player_league VALUES(1,?)',random());
    return json({email:auth.email,recovery:recovery()});
   }
   if(route==='signout'){
    if(!hasKeys(b.payload,[]))return fail(400,'Invalid request.');
    sql.exec('DELETE FROM player_sessions WHERE digest=?',b.digest);return json({ok:true});
   }
   if(route==='delete'){
    if(!hasKeys(b.payload,['confirm'])||b.payload.confirm!=='DELETE')return fail(400,'Type DELETE to confirm.');
    if(now-auth.issued>DELETE_WINDOW)return fail(403,'Sign in again before deleting your cloud account.');
    const prior=recovery();sql.exec('DELETE FROM player_league');sql.exec('DELETE FROM league_sessions');
    sql.exec('DELETE FROM cloud_career');sql.exec('DELETE FROM cloud_chunks');sql.exec('DELETE FROM player_sessions');return json({ok:true,recovery:prior});
   }
   const slot=()=>sql.exec('SELECT revision,updated,state FROM cloud_career WHERE slot=1').toArray()[0];
   const summarize=(row,career)=>({revision:row.revision,updated:row.updated,company:career.company.name,day:career.day,careerId:career.id});
   // Legacy rows hold the JSON inline; chunked rows store '' and keep the JSON in cloud_chunks.
   const stateOf=row=>row.state!==''?row.state:sql.exec('SELECT data FROM cloud_chunks ORDER BY idx').toArray().map(r=>r.data).join('');
   if(route==='status'||route==='download'){
    const row=slot();if(!row)return json({ok:true,save:null,account:{email:auth.email||null}});
    const state=JSON.parse(stateOf(row));
    return json({ok:true,save:summarize(row,state),account:{email:auth.email||null},...(route==='download'?{state}:{})});
   }
   if(route!=='save')return fail(404,'Unknown player account action.');
   const data=b.payload;
   if(!hasKeys(data,['state','expectedRevision'])||!Number.isSafeInteger(data.expectedRevision)||data.expectedRevision<0)return fail(400,'Invalid save request.');
   if(data.state?.warRoom||!validate(data.state).ok||data.state.company.name.length>120||data.state.founder.name.length>120)return fail(400,'Choose a valid solo career, not a War Room practice run.');
   const revision=(slot()?.revision||0)+1;
   if(data.expectedRevision!==revision-1)return fail(409,'Another device changed this cloud save. Refresh before deciding what to keep.');
   const text=JSON.stringify(data.state);sql.exec('DELETE FROM cloud_chunks');
   // Never split a surrogate pair: a lone surrogate would be corrupted when stored as UTF-8.
   for(let i=0,idx=0;i<text.length;idx++){let end=Math.min(text.length,i+CHUNK);const c=text.charCodeAt(end-1);if(end<text.length&&c>=0xD800&&c<=0xDBFF)end--;sql.exec('INSERT INTO cloud_chunks VALUES(?,?)',idx,text.slice(i,end));i=end;}
   sql.exec('INSERT INTO cloud_career VALUES(1,?,?,?) ON CONFLICT(slot) DO UPDATE SET revision=excluded.revision,updated=excluded.updated,state=excluded.state',revision,now,'');
   return json({ok:true,save:summarize({revision,updated:now},data.state)});
  });
 }
}
