import {scoringHealth,allowDuringReview} from './league-health.js';
import {handlePlayer,PlayerCloud,leaguePlayer,endLeagueSession} from './player-cloud.js';
export {PlayerCloud};
import * as cf from 'cloudflare:workers';
const {DurableObject}=cf;
import {chiefBrief} from '../dist/onboarding.js';
import {withMiraTrace} from './agent-tracing.js';
import {collectAnalytics,collectFunnel} from './analytics.js';
import {handleSuperadmin} from './superadmin.js';
import {METRICS_OBJECT,metricsStub,handleMetrics} from './gameplay-metrics.js';
import {emailSettings,sendLeagueEmail} from './league-email.js';
import {SCORING_VERSION,upgradeCareer,reviewReady,sustainedSales,VERSION,HORIZON,CAPACITY,MAX_ACTIONS,LEAGUE_INSTANCE,OPEN_SEASON,TERMS_VERSION,LeagueError,reject,fields,label,newCareer,publicMetrics,parseAction,executeAction,rankRows,parseRegistration,stateStatus} from './league-rules.js';

const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const json=(data,status=200,extra={})=>new Response(JSON.stringify(data),{status,headers:{...headers,...extra}});
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const secret=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
const tokenOk=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
function sameOrigin(req){const o=req.headers.get('Origin');if((o&&o!==new URL(req.url).origin)||req.headers.get('Sec-Fetch-Site')==='cross-site')reject(403,'Cross-origin request denied.')}
async function admin(req,env){const key=env.LEAGUE_ADMIN_TOKEN,t=req.headers.get('Authorization')?.replace(/^Bearer /,'')||'';if(typeof key!=='string'||key.length<32)reject(503,'Organizer not configured.');if(t.length>512)reject(401,'Organizer authorization required.');const a=await hash(key),b=await hash(t);let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);if(diff)reject(401,'Organizer authorization required.')}
function cookie(req){return (req.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('league_session='))?.slice('league_session='.length)||''}
function session(req,t,age=2592000){const local=['localhost','127.0.0.1'].includes(new URL(req.url).hostname);return 'league_session='+t+'; Path=/api/league; HttpOnly; SameSite=Strict; Max-Age='+age+(local?'':'; Secure')}
async function body(req){if(!req.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))reject(415,'Expected JSON.');
 if(Number(req.headers.get('Content-Length')||0)>8192)reject(413,'Request too large.');
 const reader=req.body?.getReader();if(!reader)reject(400,'Missing body.');
 const chunks=[];let len=0;while(true){const {done,value}=await reader.read();if(done)break;len+=value.byteLength;if(len>8192){await reader.cancel();reject(413,'Request too large.')}chunks.push(value)}
 const buf=new Uint8Array(len);let offset=0;for(const v of chunks){buf.set(v,offset);offset+=v.byteLength}
 try{return JSON.parse(new TextDecoder().decode(buf))}catch{reject(400,'Invalid JSON.')}
}
function publicSeason(s,now){if(!s)return null;return {id:s.id,name:s.name,startsAt:s.startsAt,endsAt:s.endsAt,rulesVersion:s.rulesVersion,scoringVersion:s.scoringVersion||null,sustainedSales:sustainedSales(s),certified:!!s.finalized,status:s.finalized?'closed':now<s.startsAt?'upcoming':now>=s.endsAt?'expired':'open',horizon:HORIZON,capacity:CAPACITY,scoreMethod:'Simulated founder equity value; net cash tie-break',openEntry:true}}
function assertOpen(s,now){if(!s||s.finalized||now<s.startsAt||now>=s.endsAt)reject(409,'Season is not open.');if(s.rulesVersion!==VERSION)reject(409,'Season engine version unavailable.')}
import {install,manage,tick,preferences,record} from './reminders.js';
export default {
 async scheduled(_,env){
  const res=await env.LEAGUE.get(env.LEAGUE.idFromName(LEAGUE_INSTANCE)).fetch('https://internal.invalid/__reminders/tick',{method:'POST'});
  if(!res.ok)throw Error('League reminder job failed');
 },
 async fetch(req,env){const url=new URL(req.url);if(url.pathname.startsWith('/api/player/'))return handlePlayer(req,env);if(url.pathname.startsWith('/api/superadmin/'))return handleSuperadmin(req,env);if(url.pathname==='/api/analytics')return collectAnalytics(req,env);if(url.pathname==='/api/funnel')return collectFunnel(req,env);if(url.pathname==='/'){url.pathname='/index.html';return env.ASSETS.fetch(new Request(url,req))}if(!url.pathname.startsWith('/api/league/'))return env.ASSETS.fetch(req);
 try{if(!['GET','POST'].includes(req.method))reject(405,'Method not allowed.');if(req.method==='POST')sameOrigin(req);if(url.pathname==='/api/league/admin/gameplay'){if(req.method!=='POST')reject(405,'Use POST.');await admin(req,env);fields(await body(req),[]);return await metricsStub(env).fetch('https://internal.invalid/__metrics/read')}if(['/api/league/join','/api/league/link','/api/league/recover'].includes(url.pathname)&&req.method==='POST'&&env.PLAYER_LIMIT?.limit&&!(await env.PLAYER_LIMIT.limit({key:'league-join:'+(req.headers.get('CF-Connecting-IP')||'local')})).success)reject(429,'Too many attempts. Try again in a minute.');return await env.LEAGUE.get(env.LEAGUE.idFromName(LEAGUE_INSTANCE)).fetch(req)}
 catch(e){return json({ok:false,error:e instanceof LeagueError?e.message:'League temporarily unavailable.'},e instanceof LeagueError?e.status:503)}
}};
export class FounderLeague extends DurableObject {
 constructor(ctx,env){super(ctx,env);this.ctx=ctx;this.env=env;this.sql=ctx.storage.sql;
  this.sql.exec('CREATE TABLE IF NOT EXISTS season (id INTEGER PRIMARY KEY CHECK(id=1), config TEXT NOT NULL)');
  this.sql.exec('CREATE TABLE IF NOT EXISTS invitations (digest TEXT PRIMARY KEY, issued_at INTEGER NOT NULL, entry_id TEXT UNIQUE)');
  this.sql.exec('CREATE TABLE IF NOT EXISTS entries (id TEXT PRIMARY KEY, alias TEXT NOT NULL, company TEXT NOT NULL, state TEXT NOT NULL, revision INTEGER NOT NULL, status TEXT NOT NULL, metrics TEXT NOT NULL, updated_at INTEGER NOT NULL)');
  this.sql.exec('CREATE TABLE IF NOT EXISTS actions (entry_id TEXT NOT NULL, action_key TEXT NOT NULL, revision INTEGER NOT NULL, request TEXT NOT NULL, outcome TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY(entry_id,action_key), UNIQUE(entry_id,revision))');
  this.sql.exec('CREATE TABLE IF NOT EXISTS moderation (id INTEGER PRIMARY KEY, entry_id TEXT NOT NULL, reason TEXT NOT NULL, created_at INTEGER NOT NULL)');
  this.sql.exec('CREATE TABLE IF NOT EXISTS email_attempts (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, created_at INTEGER NOT NULL)');
  // This additive table leaves existing runs, progress and invitation hashes intact.
  this.sql.exec('CREATE TABLE IF NOT EXISTS google_links (entry_id TEXT PRIMARY KEY, account_hash TEXT NOT NULL UNIQUE)');
  // Private sign-up details for prize payment. Never returned by a public route.
  this.sql.exec('CREATE TABLE IF NOT EXISTS registrations (entry_id TEXT PRIMARY KEY, full_name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, phone TEXT NOT NULL UNIQUE, state TEXT NOT NULL, terms_version TEXT NOT NULL, agreed_at INTEGER NOT NULL)');
  // Keep an immutable cutover point, including the prior score and company.
  this.sql.exec('CREATE TABLE IF NOT EXISTS scoring_checkpoints (entry_id TEXT NOT NULL, version TEXT NOT NULL, revision INTEGER NOT NULL, state TEXT NOT NULL, metrics TEXT NOT NULL, status TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY(entry_id,version))');
  // Repair (Dec 2026): earlier builds let a temporary cash crisis froze a run as eliminated.
  // The published rules only eliminate a shut-down company or one that ends day 90 below zero.
  this.ctx.storage.transactionSync(()=>{if(JSON.parse(this.first('SELECT config FROM season WHERE id=1')?.config||'{}').finalized)return;
   for(const e of this.sql.exec("SELECT id,state FROM entries WHERE status='eliminated'").toArray()){let s;try{s=JSON.parse(e.state)}catch{continue}if(stateStatus(s)==='active')this.sql.exec("UPDATE entries SET status='active' WHERE id=?",e.id)}});
 }
 correctScores(){
  const season=this.season();
  if(!season||season.finalized||season.scoringVersion===SCORING_VERSION)return;
  // A single SQLite transaction. Preserve action keys, account links, revisions
  // and activity times. A failed reconciliation rolls back every update.
  this.ctx.storage.transactionSync(()=>{
   const pending=this.sql.exec("SELECT id FROM entries WHERE COALESCE(json_extract(metrics,'$.scoringVersion'),'')<>?",SCORING_VERSION).toArray();
   for(const {id} of pending){
    const e=this.first('SELECT * FROM entries WHERE id=?',id);
    const state=upgradeCareer(season,JSON.parse(e.state),()=>{
     const log=this.sql.exec('SELECT revision,request FROM actions WHERE entry_id=? ORDER BY revision',id).toArray();
     if(log.length!==e.revision)throw Error('Incomplete decision log');
     return log;
    });
    const updated=publicMetrics(state);
    this.sql.exec('INSERT INTO scoring_checkpoints VALUES(?,?,?,?,?,?,?)',id,SCORING_VERSION,e.revision,e.state,e.metrics,e.status,Date.now());
    this.sql.exec('UPDATE entries SET state=?,metrics=? WHERE id=?',JSON.stringify(state),JSON.stringify(updated),id);
   }
   this.sql.exec('UPDATE season SET config=? WHERE id=1',JSON.stringify({...season,scoringVersion:SCORING_VERSION}));
  });
 }
 reserveEmail(kind,inTransaction=false){const reserve=()=>{const now=Date.now(),last=this.first('SELECT MAX(created_at) AS last FROM email_attempts').last||0;if(now-last<60000)reject(429,'Wait one minute between organizer emails.');if(this.first('SELECT COUNT(*) AS n FROM email_attempts WHERE created_at>?',now-86400000).n>=20)reject(429,'Daily organizer email limit reached.');this.sql.exec('INSERT INTO email_attempts(kind,created_at) VALUES(?,?)',kind,now)};return inTransaction?reserve():this.ctx.storage.transactionSync(reserve)}
 rankedStats(){const entries=this.sql.exec('SELECT status, COUNT(*) AS count FROM entries GROUP BY status').toArray(),invites=this.first('SELECT COUNT(*) AS n FROM invitations').n,used=this.first('SELECT COUNT(*) AS n FROM invitations WHERE entry_id IS NOT NULL').n,actions=this.first('SELECT COUNT(*) AS n FROM actions').n,active24h=this.first('SELECT COUNT(DISTINCT entry_id) AS n FROM actions WHERE created_at>?',Date.now()-86400000).n,registrations=this.first('SELECT COUNT(*) AS n FROM registrations').n;const registrations7d=this.first('SELECT COUNT(*) n FROM registrations WHERE agreed_at>=?',Math.floor(Date.now()/86400000)*86400000-6*86400000).n;
  return {invites,used,entries,actions,active24h,registrations,registrations7d,health:scoringHealth(this,SCORING_VERSION),asOf:Date.now()};}
 first(q,...p){return this.sql.exec(q,...p).toArray()[0]}
 season(){const r=this.first('SELECT config FROM season WHERE id=1');return r?JSON.parse(r.config):null}
 openSeason(){if(this.ctx.id.toString()!==this.env.LEAGUE.idFromName(LEAGUE_INSTANCE).toString())return;this.ctx.storage.transactionSync(()=>{if(!this.season())this.sql.exec('INSERT INTO season VALUES(1,?)',JSON.stringify({...OPEN_SEASON,autoOpened:true}))})}
 auth(digest){const e=this.first('SELECT e.* FROM entries e JOIN invitations i ON e.id=i.entry_id WHERE i.digest=?',digest);if(!e)reject(401,'Join the league, or enter your recovery code to continue.');return e}
 link(e,key){
  const match=this.first('SELECT entry_id,account_hash FROM google_links WHERE entry_id=? OR account_hash=?',e.id,key);
  if(match){
   if(match.entry_id===e.id&&match.account_hash===key)return;
   reject(409,'A different link already exists. Your current run has not changed.');
  }
  this.sql.exec('INSERT INTO google_links (entry_id,account_hash) VALUES(?,?)',e.id,key);
 }
 async credential(req){
  const t=cookie(req);
  if(tokenOk(t))return hash(t);
  if(/^g\.[a-f0-9]{64}$/.test(t)){
   const player=await leaguePlayer(req,this.env);
   if(player?.key&&player.marker===t){
    const row=this.first('SELECT i.digest FROM google_links g JOIN invitations i ON i.entry_id=g.entry_id WHERE g.account_hash=?',player.key);
    if(row)return row.digest;
   }
  }
  reject(401,'Resume with Google or your recovery code.');
 }
 owner(e,extra={}){return {ok:true,...(this.first('SELECT 1 AS linked FROM google_links WHERE entry_id=?',e.id)?{googleLinked:true}:{}),entryId:e.id,revision:e.revision,status:e.status,state:JSON.parse(e.state),metrics:JSON.parse(e.metrics),...extra}}
 list(now){const s=this.season(),rows=this.sql.exec('SELECT id,alias,company,status,metrics,updated_at FROM entries').toArray().map(e=>({id:e.id,alias:e.alias,company:e.company,status:e.status==='active'&&(s?.finalized||now>=s?.endsAt)?'incomplete':e.status,metrics:JSON.parse(e.metrics),updatedAt:e.updated_at}));return {ok:true,season:publicSeason(s,now),...rankRows(rows),asOf:now}}
 async fetch(req){try{
  if(this.ctx.id.toString()===this.env.LEAGUE.idFromName(METRICS_OBJECT).toString())return await handleMetrics(req,this.ctx,this.env);
  if(new URL(req.url).hostname==='internal.invalid'&&new URL(req.url).pathname==='/__superadmin/ranked'&&req.method==='GET')return json({ok:true,stats:this.rankedStats()});
  if(req.url==='https://internal.invalid/__league/forget'&&req.method==='POST'){
   const key=await req.text();
   if(!tokenOk(key))reject(400,'Invalid request.');
   this.sql.exec('DELETE FROM google_links WHERE account_hash=?',key);
   return json({ok:true});
  }
  if(req.url==='https://internal.invalid/__reminders/manage'&&req.method==='POST'){
   install(this);return json(manage(this,await body(req),Date.now()));
  }
  if(req.url==='https://internal.invalid/__reminders/tick'&&req.method==='POST'){
   install(this);
   if(this.season()?.scoringVersion===SCORING_VERSION)this.scoresReady=true;
   await tick(this,Date.now());return json({ok:true});
  }
  const path=new URL(req.url).pathname.replace('/api/league/',''),method=req.method;
  if(path==='reminders'&&method==='POST'){
   const b=await body(req);
   install(this);
   if(b.action==='stop'&&typeof b.token==='string'&&b.token.length===36){
    this.sql.exec('DELETE FROM subscriptions WHERE stop=?',b.token);
    return json({ok:true});
   }
   const e=this.auth(await this.credential(req));
   if(b.entryId&&b.entryId!==e.id)reject(409,'Reload your run.');
   return json(await preferences(this,e,b,Date.now()));
  }
  if(!path.startsWith('admin/'))this.openSeason();
  let recoveryBody;
  if(!this.scoresReady){
   // On failure, keep serving the previous read-only results and allow
   // recovery. Do not mix rule sets or accept moves until reconciled.
   try{this.correctScores();this.scoresReady=!!this.season()}
   catch(err){console.error('Scoring review required',err?.name);
    if(path==='join'&&method==='POST')recoveryBody=await body(req);
    if(!allowDuringReview(method,path,recoveryBody))reject(503,'Scoring review in progress. Your last confirmed move is safe.');
   }
  }
  if(path==='season'&&method==='GET')return json({ok:true,season:publicSeason(this.season(),Date.now())});
  if(path==='leaderboard'&&method==='GET')return json(this.list(Date.now()));
  if(path==='logout'&&method==='POST'){
   sameOrigin(req);
   const response=json({ok:true},200,{'Set-Cookie':session(req,'',0)});
   const clear=await endLeagueSession(req,this.env);
   if(clear)response.headers.append('Set-Cookie',clear);
   return response;
  }
  if(path.startsWith('admin/')){
   if(method!=='POST')reject(405,'Use POST.');await admin(req,this.env);const b=await body(req);
   if(path==='admin/configure'){
    fields(b,['startsAt','endsAt','seed']);
    if(!Number.isSafeInteger(b.startsAt)||!Number.isSafeInteger(b.endsAt)||b.endsAt<=b.startsAt||b.endsAt<=Date.now()||b.endsAt-b.startsAt>30*86400000||!Number.isSafeInteger(b.seed)||b.seed<0||b.seed>2147483647)reject(400,'Invalid dates or seed (max 30-day season).');
    const s={id:'season-01',name:'Founders League · Season 01',startsAt:b.startsAt,endsAt:b.endsAt,seed:b.seed,rulesVersion:VERSION,scoringVersion:SCORING_VERSION,finalized:false};
    this.ctx.storage.transactionSync(()=>{const prior=this.season();if(prior&&!(prior.autoOpened&&this.first('SELECT COUNT(*) AS n FROM entries').n===0))reject(409,'Season rules are already locked.');this.sql.exec('INSERT OR REPLACE INTO season VALUES(1,?)',JSON.stringify(s))});return json({ok:true,season:publicSeason(s,Date.now())},201)
   }
   if(path==='admin/registrations'){
    fields(b,[]);const rows=this.sql.exec('SELECT r.entry_id,r.full_name,r.email,r.phone,r.state,r.terms_version,r.agreed_at,e.alias,e.company,e.status,e.metrics FROM registrations r JOIN entries e ON e.id=r.entry_id ORDER BY r.agreed_at').toArray().map(r=>({entryId:r.entry_id,fullName:r.full_name,email:r.email,phone:r.phone,state:r.state,termsVersion:r.terms_version,agreedAt:r.agreed_at,alias:r.alias,company:r.company,status:r.status,score:JSON.parse(r.metrics).score}));return json({ok:true,registrations:rows});
   }
   if(path==='admin/stats'){
    fields(b,[]);return json({ok:true,stats:this.rankedStats()});
   }
   if(path==='admin/email-test'){
    fields(b,[]);emailSettings(this.env);this.reserveEmail('test');return json({ok:true,email:await sendLeagueEmail(this.env,'test')});
   }
   if(path==='admin/invite')reject(410,'Use the league registration form. Existing recovery codes still work.');
   if(path==='admin/finalize'){
    fields(b,[]);this.ctx.storage.transactionSync(()=>{const s=this.season();if(!reviewReady(s,Date.now()))reject(409,'Certify after the seven-day review period.');if(!s.finalized){s.finalized=true;this.sql.exec('UPDATE season SET config=? WHERE id=1',JSON.stringify(s));this.sql.exec("UPDATE entries SET status='incomplete' WHERE status='active'")}});return json(this.list(Date.now()))
   }
   if(path==='admin/confirm-paid'){
    fields(b,['seasonId','confirm']);this.ctx.storage.transactionSync(()=>{
     const s=this.season();
     if(!s?.finalized||s.id!==b.seasonId||b.confirm!=='PRIZES PAID')reject(409,'Certify the current season and confirm its payout first.');
     if(!s.paid)this.sql.exec('UPDATE season SET config=? WHERE id=1',JSON.stringify({...s,paid:Date.now()}));
    });return json({ok:true})
   }
   if(path==='admin/disqualify'){
    fields(b,['entryId','reason']);if(typeof b.entryId!=='string'||b.entryId.length>80||typeof b.reason!=='string'||!b.reason.trim()||b.reason.length>300)reject(400,'Invalid moderation record.');
    this.ctx.storage.transactionSync(()=>{const season=this.season();if(season?.paid)reject(409,'Payout has been confirmed.');const e=this.first('SELECT status FROM entries WHERE id=?',b.entryId);if(!e)reject(404,'Entry not found.');if(e.status==='disqualified')reject(409,'Already disqualified.');this.sql.exec("UPDATE entries SET status='disqualified' WHERE id=?",b.entryId);this.sql.exec('INSERT INTO moderation(entry_id,reason,created_at) VALUES(?,?,?)',b.entryId,b.reason,Date.now());
    if(season?.finalized)this.sql.exec('UPDATE season SET config=? WHERE id=1',JSON.stringify({...season,finalized:false}))});return json({ok:true})
   }
   reject(404,'Unknown organizer endpoint.')
  }
  if((path==='recover'||path==='link')&&method==='POST'){
   sameOrigin(req);
   if(req.headers.get('Origin')!==new URL(req.url).origin)reject(403,'Return to the league to continue.');
   const b=await body(req);
   if(path==='recover'){
    fields(b,[]);
    const player=await leaguePlayer(req,this.env);
    if(!player)reject(401,'Sign in with Google to resume.');
    const row=player.key&&this.first('SELECT entry_id FROM google_links WHERE account_hash=?',player.key);
    if(!row)reject(404,'No run is linked to this Google account. Use your recovery code once, then link Google from inside your run.');
    // Never replace a current run just because the player signed into a different account.
    const current=cookie(req);
    if(tokenOk(current)){
     const old=this.first('SELECT entry_id FROM invitations WHERE digest=?',await hash(current));
     if(old?.entry_id&&old.entry_id!==row.entry_id)reject(409,'Sign out of your current run first.');
    }
    return json({ok:true},200,{'Set-Cookie':session(req,player.marker)});
   }
   fields(b,['entryId','email']);
   const digest=await this.credential(req);
   const player=await leaguePlayer(req,this.env,true);
   if(!player?.key||b.email!==player.email)reject(401,'Sign in again and confirm your Google account.');
   return this.ctx.storage.transactionSync(()=>{
    const e=this.auth(digest);
    if(e.id!==b.entryId)reject(409,'Your open run changed. Reload before linking.');
    const reg=this.first('SELECT email FROM registrations WHERE entry_id=?',e.id);
    if(reg&&reg.email!==player.email)reject(409,'Use the Google account with the email you entered for this run. Your recovery code still works.');
    this.link(e,player.key);
    return json({ok:true,googleLinked:true});
   });
  }
  if(path==='join'&&method==='POST'){
   sameOrigin(req);const b=recoveryBody??await body(req);fields(b,['code','alias','company','consent','fullName','email','phone','state','adult','resident','agree','google'],[]);
   if(b.code===undefined||b.code===''){
    const reg=parseRegistration(b);if(b.consent!==true)reject(400,'Confirm public profile visibility.');const alias=label(b.alias),company=label(b.company),code=secret(),digest=await hash(code);
    let player=null;
    if(b.google!==undefined){
     if(b.google!==true||req.headers.get('Origin')!==new URL(req.url).origin)reject(400,'Confirm Google recovery from the league.');
     player=await leaguePlayer(req,this.env,true);
     if(!player?.key||player.email!==reg.email)reject(401,'Your Google account changed. Sign in again or enter with email.');
    }
    const e=this.ctx.storage.transactionSync(()=>{const s=this.season();assertOpen(s,Date.now());
     if(this.first('SELECT COUNT(*) AS n FROM entries').n>=CAPACITY)reject(409,'The league is full for this season.');
     const mailKey=email=>{const [local,domain]=email.split('@');return ['gmail.com','googlemail.com'].includes(domain)?local.split('+')[0].replaceAll('.','')+'@gmail.com':email};
     if(this.first('SELECT entry_id FROM registrations WHERE email=? OR phone=?',reg.email,reg.phone)
        ||(mailKey(reg.email).endsWith('@gmail.com')&&this.sql.exec("SELECT email FROM registrations WHERE email LIKE '%@gmail.com' OR email LIKE '%@googlemail.com'").toArray().some(r=>mailKey(r.email)===mailKey(reg.email))))reject(409,'This email or phone number already has an entry. Resume with Google or your recovery code.');
     const state=newCareer(s,company,alias),id=crypto.randomUUID(),now=Date.now();
     if(player)this.link({id},player.key);
     this.sql.exec('INSERT INTO entries VALUES(?,?,?,?,?,?,?,?)',id,alias,company,JSON.stringify(state),0,'active',JSON.stringify(publicMetrics(state)),now);
     this.sql.exec('INSERT INTO invitations(digest,issued_at,entry_id) VALUES(?,?,?)',digest,now,id);
     this.sql.exec('INSERT INTO registrations VALUES(?,?,?,?,?,?,?)',id,reg.fullName,reg.email,reg.phone,reg.state,TERMS_VERSION,now);return this.auth(digest)});
    return json(this.owner(e,{recoveryCode:code}),201,{'Set-Cookie':session(req,code)})
   }
   if(!tokenOk(b.code))reject(401,'That recovery code is not valid.');const digest=await hash(b.code);
   // Codes can resume their original entry only. All new players use registration.
   const e=this.auth(digest);
   return json(this.owner(e),200,{'Set-Cookie':session(req,b.code)})
  }
  const digest=await this.credential(req);
  if(path==='state'&&method==='GET')return json(this.owner(this.auth(digest)));
  if(path==='advisor'&&method==='GET'){const e=this.auth(digest);return withMiraTrace(this.env.MIRA_TRACING==='enabled'?cf.tracing:null,e.id,'review_company',()=>json({ok:true,revision:e.revision,brief:chiefBrief(JSON.parse(e.state))}));}
  if(path==='actions'&&method==='POST'){
   sameOrigin(req);const raw=await body(req),expectedEntry=raw.entryId,clientScoring=raw.scoringVersion;delete raw.entryId;delete raw.scoringVersion;
   const action=parseAction(raw);
   return this.ctx.storage.transactionSync(()=>{
    const e=this.auth(digest);
    if(expectedEntry!==undefined&&e.id!==expectedEntry)reject(409,'The active run changed. Reload before continuing.');
    const prior=this.first('SELECT request,outcome FROM actions WHERE entry_id=? AND action_key=?',e.id,action.idempotencyKey);
    const canonical=JSON.stringify([action.type,Object.fromEntries(Object.entries(action.payload).sort(([a],[b])=>a.localeCompare(b))),action.expectedRevision]);
    if(prior){if(prior.request!==canonical)reject(409,'Action key already used with different content.');return json(this.owner(e,{outcome:JSON.parse(prior.outcome),duplicate:true}))}
    if(clientScoring!==undefined&&clientScoring!==SCORING_VERSION)reject(409,'Close all game tabs and reopen Founders League to update. Your confirmed moves are safe.');
    assertOpen(this.season(),Date.now());if(e.status!=='active')reject(409,'This run is no longer active.');if(action.expectedRevision!==e.revision)reject(409,'State changed. Reload and review.');if(e.revision>=MAX_ACTIONS)reject(409,'Pilot action budget reached.');
    const run=()=>executeAction(JSON.parse(e.state),action);
    const next=action.type==='applyAdvice'||action.type==='requestAdvice'?withMiraTrace(this.env.MIRA_TRACING==='enabled'?cf.tracing:null,e.id,action.type==='applyAdvice'?'apply_recommendation':'request_recommendation',run):run(),revision=e.revision+1,now=Date.now();
    this.sql.exec('UPDATE entries SET state=?,revision=?,status=?,metrics=?,updated_at=? WHERE id=?',JSON.stringify(next.state),revision,next.status,JSON.stringify(next.metrics),now,e.id);
    this.sql.exec('INSERT INTO actions VALUES(?,?,?,?,?,?)',e.id,action.idempotencyKey,revision,canonical,JSON.stringify(next.outcome),now);
    try{if(this.reminderInstalled||this.first("SELECT 1 FROM sqlite_master WHERE name='notices'"))record(this,e.id,'resumed',now)}catch{}
    return json(this.owner(this.auth(digest),{outcome:next.outcome}))
   })
  }
  reject(404,'Unknown league endpoint.')
 }catch(e){if(!(e instanceof LeagueError))console.error('League operation failed',e?.name);return json({ok:false,error:e instanceof LeagueError?e.message:'League operation failed. No result was committed.'},e instanceof LeagueError?e.status:500)}}
}
