import {spawn,spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {createServer} from 'node:net';
const npm=process.platform==='win32'?'npm.cmd':'npm',npx=process.platform==='win32'?'npx.cmd':'npx';
function run(command,args,env=process.env){const r=spawnSync(command,args,{stdio:'inherit',env});if(r.error||r.status!==0)throw Error(command+' '+args.join(' ')+' failed')}
// Browser-enabled gates (CI sets PLAYER_BROWSER=1) also run the game's real-browser acceptance suite (F11).
if(!process.argv.includes('--http-only')&&process.env.PLAYER_BROWSER==='1')run(npm,['run','test:browser']);
if(!process.argv.includes('--http-only'))for(const test of ['test:pilot','test','audit','test:3d','test:scene-status','test:advisor','test:league','test:league-share','test:mira','test:greeting','test:tutorial','test:ui-hotfix','test:analytics','test:superadmin','test:player-auth','test:engine-safety','test:equity','test:save-safety','check:offline'])run(npm,['run',test]);
// Real isolated local Worker/SQLite, not the production account. Test credentials are random and disposable.
const probe=createServer();await new Promise((resolve,reject)=>{probe.once('error',reject);probe.listen(0,'127.0.0.1',resolve)});const port=String(probe.address().port);await new Promise(resolve=>probe.close(resolve));
const dir=mkdtempSync(join(tmpdir(),'sm27-release-')),secret=randomBytes(32).toString('hex'),superSecret=randomBytes(32).toString('hex'),url='http://127.0.0.1:'+port;
const child=spawn(npx,['--yes','wrangler@4.173.0','dev','tests/fixtures/player-worker.js','--local','--ip','127.0.0.1','--port',port,'--persist-to',dir,'--var','LEAGUE_ADMIN_TOKEN:'+secret,'--var','SUPERADMIN_TOKEN:'+superSecret,'--var','PLAYER_TEST_FIXTURE:local-only','--var','PLAYER_ACCOUNTS_ENABLED:true','--var','PLAYER_SIGNIN_AUDIENCE:public','--var','PLAYER_ACCOUNTS_ORIGIN:'+url,'--var','PLAYER_ACCOUNT_ID_KEY:'+randomBytes(32).toString('hex'),'--var','PLAYER_SESSION_KEY:'+randomBytes(32).toString('hex'),'--var','PLAYER_GOOGLE_CLIENT_ID:fixture.apps.googleusercontent.com','--var','PLAYER_GOOGLE_CLIENT_SECRET:local-not-a-provider-secret'],{stdio:['ignore','ignore','pipe'],env:{...process.env,WRANGLER_SEND_METRICS:'false'},detached:process.platform!=='win32'});
let diagnostics='';child.stderr?.on('data',b=>{diagnostics=(diagnostics+String(b)).slice(-3000)});
try{
 let ready=false;for(let i=0;i<90;i++){if(child.exitCode!==null)break;try{const r=await fetch(url+'/api/league/season',{signal:AbortSignal.timeout(1000)});if(r.ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,1000))}
 if(!ready)throw Error('Isolated local Worker failed to start. '+diagnostics.replaceAll(secret,'[local test secret]').replaceAll(superSecret,'[local test secret]'));
 run(npm,['run','test:league:http'],{...process.env,LEAGUE_URL:url,LEAGUE_ADMIN_TOKEN:secret});
 const e={mode:'offline',event:'tutorial_step',detail:'hq',viewport:'small'};
 const analytics=events=>fetch(url+'/api/analytics',{method:'POST',headers:{Origin:url,'Content-Type':'application/json'},body:JSON.stringify({events})});
 const report=token=>fetch(url+'/api/league/admin/gameplay',{method:'POST',headers:{Origin:url,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:'{}'});
 const ranked=()=>fetch(url+'/api/league/admin/stats',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+secret},body:'{}'}).then(r=>r.json());
 const before=await ranked();
 const r=await analytics([e,e]);if(r.status!==204)throw Error('Local analytics integration HTTP '+r.status);
 if((await analytics([e])).status!==204)throw Error('Repeated analytics write failed');
 if((await report()).status!==401)throw Error('Unauthenticated gameplay report exposed');
 const response=await report(secret),j=await response.json();if(!response.ok||!j.ok||j.metrics.daily.length!==1||j.metrics.daily[0].count!==3||j.metrics.counts.length!==1||j.metrics.counts[0].count!==3)throw Error('Aggregate counts wrong: '+JSON.stringify(j));
 const denied=await fetch(url+'/__metrics/read');if(denied.ok)throw Error('Internal metrics route exposed');
 const after=await ranked();for(const k of ['invites','used','actions','active24h'])if(before.stats[k]!==after.stats[k])throw Error('Analytics changed ranked data');
 console.log('PASS real local analytics endpoint, durable aggregate counts, private report and unchanged ranked state');
 run(npm,['run','test:superadmin:http'],{...process.env,LEAGUE_URL:url,LEAGUE_ADMIN_TOKEN:secret,SUPERADMIN_TOKEN:superSecret});
 run(process.execPath,['tests/player-cloud-http.mjs'],{...process.env,LEAGUE_URL:url});
 if(process.env.PLAYER_BROWSER==='1'){run(process.execPath,['tests/player-cloud-browser.mjs'],{...process.env,LEAGUE_URL:url});run(process.execPath,['tests/offline-sync-browser.mjs'],{...process.env,LEAGUE_URL:url});run(process.execPath,['tests/equity-browser.mjs']);run(process.execPath,['tests/title-layout-browser.mjs']);run(process.execPath,['tests/inbox-mobile-browser.mjs']);run(process.execPath,['tests/analytics-notice-browser.mjs']);}
 run(process.execPath,['tests/league-recovery-http.mjs'],{...process.env,LEAGUE_URL:url});
 if(process.env.PLAYER_BROWSER==='1'){run(process.execPath,['tests/league-entry-browser.mjs'],{...process.env,LEAGUE_URL:url});run(process.execPath,['tests/league-play-browser.mjs'],{...process.env,LEAGUE_URL:url});}
 if(process.env.RUN_SUPERADMIN_BROWSER==='1')run(process.execPath,['tests/superadmin-browser-test.mjs'],{...process.env,LEAGUE_URL:url,LEAGUE_ADMIN_TOKEN:secret,SUPERADMIN_TOKEN:superSecret});
}finally{try{if(process.platform==='win32')child.kill();else process.kill(-child.pid,'SIGTERM')}catch{}await new Promise(r=>setTimeout(r,500));rmSync(dir,{recursive:true,force:true})}
if(!process.argv.includes('--http-only'))run(npx,['--yes','wrangler@4.173.0','deploy','--dry-run','--outdir',join(tmpdir(),'sm27-release-bundle')]);
console.log('PASS release gate');
