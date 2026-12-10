// Control and audit live only in the existing isolated gameplay metrics object.
export const APPROVAL_TTL=300000;
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const fail=(status,error)=>json({ok:false,error},status);
export function ensureControl(sql){
 sql.exec('CREATE TABLE IF NOT EXISTS metrics_control (id INTEGER PRIMARY KEY CHECK(id=1),paused INTEGER NOT NULL,revision INTEGER NOT NULL)');
}
export function controlState(sql){
 const row=sql.exec('SELECT paused,revision FROM metrics_control WHERE id=1').toArray()[0];
 return {paused:!!row?.paused,revision:row?.revision??0};
}
export function decideApproval(p,b,state,now){
 if(!p||p.id!==b.proposalId||p.expires<=now||p.revision!==state.revision||!!p.paused===state.paused)return 409;
 return b.confirmation===(p.paused?'PAUSE':'RESUME')?200:400;
}
export async function handleControl(req,ctx){
 const path=new URL(req.url).pathname,sql=ctx.storage.sql;
 if(!(path==='/__metrics/control'&&req.method==='GET')&&!(['/__metrics/prepare','/__metrics/confirm'].includes(path)&&req.method==='POST'))return fail(404,'Unknown control endpoint.');
 let b;if(req.method==='POST'){try{b=await req.json()}catch{return fail(400,'Invalid JSON.')}if(!b||typeof b!=='object'||Array.isArray(b))return fail(400,'Invalid control request.')}
 if(path.endsWith('/prepare')&&(Object.keys(b).length!==2||typeof b.paused!=='boolean'||!Number.isSafeInteger(b.revision)||b.revision<0))return fail(400,'Invalid proposal.');
 if(path.endsWith('/confirm')&&(Object.keys(b).length!==2||typeof b.proposalId!=='string'||!['PAUSE','RESUME'].includes(b.confirmation)))return fail(400,'Invalid approval.');
 ensureControl(sql);
 sql.exec('CREATE TABLE IF NOT EXISTS metrics_proposal (slot INTEGER PRIMARY KEY CHECK(slot=1),id TEXT NOT NULL,paused INTEGER NOT NULL,revision INTEGER NOT NULL,expires INTEGER NOT NULL)');
 sql.exec('CREATE TABLE IF NOT EXISTS metrics_audit (revision INTEGER PRIMARY KEY,at INTEGER NOT NULL,paused INTEGER NOT NULL)');
 return ctx.storage.transactionSync(()=>{
  const state=controlState(sql),now=Date.now();
  if(path.endsWith('/control')){
   const audit=sql.exec('SELECT revision,at,paused FROM metrics_audit ORDER BY revision DESC LIMIT 100').toArray().map(x=>({...x,paused:!!x.paused}));
   return json({ok:true,control:{...state,audit}});
  }
  if(path.endsWith('/prepare')){
   if(b.revision!==state.revision||b.paused===state.paused)return fail(409,'Control changed. Refresh and review.');
   const proposal={id:crypto.randomUUID(),paused:b.paused,revision:state.revision,expires:now+APPROVAL_TTL};
   sql.exec('INSERT INTO metrics_proposal VALUES(1,?,?,?,?) ON CONFLICT(slot) DO UPDATE SET id=excluded.id,paused=excluded.paused,revision=excluded.revision,expires=excluded.expires',proposal.id,Number(proposal.paused),proposal.revision,proposal.expires);
   return json({ok:true,proposal});
  }
  const p=sql.exec('SELECT id,paused,revision,expires FROM metrics_proposal WHERE slot=1').toArray()[0],status=decideApproval(p,b,state,now);
  if(status!==200)return fail(status,status===400?'Type the exact approval word.':'Proposal expired, superseded or already used. Refresh and prepare again.');
  const next=state.revision+1;
  sql.exec('INSERT INTO metrics_control VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET paused=excluded.paused,revision=excluded.revision',p.paused,next);
  sql.exec('INSERT INTO metrics_audit VALUES(?,?,?)',next,now,p.paused);
  sql.exec('DELETE FROM metrics_proposal WHERE slot=1');
  sql.exec('DELETE FROM metrics_audit WHERE revision<=?',next-100);
  return json({ok:true,control:{paused:!!p.paused,revision:next}});
 });
}
