// Founders League transport for the full game. The league server holds the official
// company; this module only fetches confirmed state and sends canonical moves.
// Presentation that never affects the run (what you have read, sound, motion,
// graphics) stays on this device in a small overlay and is re-applied to every
// confirmed state, so reading your inbox never spends a move.
import {canonicalAction,validPayload,LOCAL_ONLY,HORIZON} from './ranked-actions.js';
export {HORIZON};
const SCORING_VERSION='daily-close-2026-12-14';

export class RankedError extends Error{constructor(message,status=0,kind='server'){super(message);this.status=status;this.kind=kind}}

async function api(path,data){
 let r;
 try{r=await fetch('./api/league/'+path,{method:data===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout?.(20000)})}
 catch{throw new RankedError('You are offline or the league did not answer. Your confirmed run is safe.',0,'network')}
 let j;try{j=await r.json()}catch{throw new RankedError('The league is not available on this host.',r.status,'network')}
 if(!r.ok||!j.ok)throw new RankedError(j.error||'The league is unavailable.',r.status,r.status>=500?'server':'rejected');
 return j;
}

const overlayKey=id=>'sm27:ranked-overlay-v1:'+id;
function readOverlay(id){try{const x=JSON.parse(localStorage.getItem(overlayKey(id))||'null');return {read:Array.isArray(x?.read)?x.read.filter(v=>typeof v==='string').slice(-2000):[],settings:x?.settings&&typeof x.settings==='object'?x.settings:{}}}catch{return {read:[],settings:{}}}}
function writeOverlay(id,o){try{localStorage.setItem(overlayKey(id),JSON.stringify({read:o.read.slice(-2000),settings:o.settings}))}catch{}}
const SETTING_KEYS=['sound','reduceMotion','graphics'];

export function createRankedClient(){
 let entry=null,season=null,board=null,busy=false,pending=null,overlay={read:[],settings:{}};
 const client={
  get entry(){return entry},get season(){return season},get board(){return board},get busy(){return busy},get pending(){return pending},
  // Day, revision and season status the shell shows on every screen.
  get info(){const status=entry?.status||'active',open=season?.status==='open';return {entryId:entry?.entryId,status,revision:entry?.revision||0,googleLinked:!!entry?.googleLinked,day:entry?.state?.day||0,horizon:HORIZON,season,open,playable:!!entry&&status==='active'&&open&&!pending,metrics:entry?.metrics||null,pending:!!pending}},
  // Merge device-only presentation into a confirmed state the game will render.
  present(state){const s=structuredClone(state),read=new Set(overlay.read);for(const m of s.messages||[])if(read.has(m.id))m.read=true;s.settings={...(s.settings||{}),...Object.fromEntries(SETTING_KEYS.filter(k=>k in overlay.settings).map(k=>[k,overlay.settings[k]]))};return s},
  // Called wherever solo play would save: remember reads and preferences only.
  remember(state){if(!entry)return;const read=new Set(overlay.read);for(const m of state.messages||[])if(m.read)read.add(m.id);overlay={read:[...read],settings:Object.fromEntries(SETTING_KEYS.filter(k=>state.settings&&k in state.settings).map(k=>[k,state.settings[k]]))};writeOverlay(entry.entryId,overlay)},
  async load(){
   const [s,e]=await Promise.all([api('season'),api('state').catch(err=>{if(err.status===401)return null;throw err})]);
   if(e&&s.season?.scoringVersion&&s.season.scoringVersion!==SCORING_VERSION)
    throw new RankedError('Close all game tabs and reopen Founders League to update.',409);
   if(entry&&e&&entry.entryId!==e.entryId)throw new RankedError('The active run changed. Reopen the league to continue.',409);
   season=s.season||null;entry=e;board=null;if(entry)overlay=readOverlay(entry.entryId);return entry;
  },
  // Season status comes from /season only; a refused move (409) reloads it, so it cannot go stale.
  async standings(){board=await api('leaderboard');return board},
  canonical(type,payload,state){if(LOCAL_ONLY.includes(type))return null;const c=canonicalAction(type,payload,state);return c&&validPayload(c.type,c.payload)?c:null},
  supports(type){return !!canonicalAction(type,{},null)},
  // Send one move. Returns {ok,message,...outcome,state} or {ok:false,message}.
  // A lost connection keeps the exact move (same key) so a retry can never apply it twice.
  async send(type,payload,{retry=false}={}){
   if(busy)return {ok:false,message:'Your last move is still being confirmed.',busy:true};
   if(!entry)return {ok:false,message:'Your league run is not loaded.'};
   if(pending&&!retry)return {ok:false,message:'Confirm your last move first: retry it or reload your run.',pendingBlock:true};
   const action=retry?pending:{type,payload,expectedRevision:entry.revision,idempotencyKey:crypto.randomUUID()};
   if(!action)return {ok:false,message:'Nothing to retry.'};
   busy=true;pending=action;
   try{
    const before=entry;
    entry=await api('actions',{...action,entryId:entry.entryId,scoringVersion:SCORING_VERSION});
    pending=null;
    const outcome=entry.outcome||{};
    return {ok:true,...outcome,message:outcome.message||'Move confirmed.',duplicate:!!entry.duplicate,before:before.state,state:entry.state};
   }catch(e){
    // A clear refusal never changed the run; anything else might have, so keep it for retry.
    if(e.kind==='rejected'){
     pending=null;
     if(e.status===409){
      try{if(!await client.load())return {ok:false,status:401,message:'Resume your league run.'}}
      catch(err){return {ok:false,status:err.status,message:err.message}}
     }
     return {ok:false,message:e.message,status:e.status,refreshed:e.status===409};
    }
    return {ok:false,message:e.message,uncertain:true};
   }finally{busy=false}
  },
  async reload(){
   if(busy)throw new RankedError('Wait for move confirmation.');
   const confirmed=await client.load();
   if(!confirmed)throw new RankedError('Resume your league run.',401);
   pending=null;return confirmed;
  },
  async logout(){await api('logout',{});entry=null;pending=null;try{sessionStorage.removeItem('sm27:ranked-recovery')}catch{}},
  async link(email){await api('link',{entryId:entry.entryId,email});if(entry)entry.googleLinked=true},
  forgetPending(){pending=null}
 };
 return client;
}
