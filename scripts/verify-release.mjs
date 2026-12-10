import {spawn,spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {createServer} from 'node:net';
const npm=process.platform==='win32'?'npm.cmd':'npm',npx=process.platform==='win32'?'npx.cmd':'npx';
function run(command,args,env=process.env){const r=spawnSync(command,args,{stdio:'inherit',env});if(r.error||r.status!==0)throw Error(command+' '+args.join(' ')+' failed')}
if(!process.argv.includes('--http-only'))for(const test of ['test','audit','test:3d','test:scene-status','test:advisor','test:league','test:mira','test:tutorial','test:ui-hotfix','test:analytics'])run(npm,['run',test]);
// Real isolated local Worker/SQLite, not the production account. Test credentials are random and disposable.
const probe=createServer();await new Promise((resolve,reject)=>{probe.once('error',reject);probe.listen(0,'127.0.0.1',resolve)});const port=String(probe.address().port);await new Promise(resolve=>probe.close(resolve));
const dir=mkdtempSync(join(tmpdir(),'sm27-release-')),secret=randomBytes(32).toString('hex'),url='http://127.0.0.1:'+port;
const child=spawn(npx,['--yes','wrangler@4.173.0','dev','--local','--ip','127.0.0.1','--port',port,'--persist-to',dir,'--var','LEAGUE_ADMIN_TOKEN:'+secret],{stdio:['ignore','ignore','pipe'],env:{...process.env,WRANGLER_SEND_METRICS:'false'},detached:process.platform!=='win32'});
let diagnostics='';child.stderr?.on('data',b=>{diagnostics=(diagnostics+String(b)).slice(-3000)});
try{
 let ready=false;for(let i=0;i<90;i++){if(child.exitCode!==null)break;try{const r=await fetch(url+'/api/league/season',{signal:AbortSignal.timeout(1000)});if(r.ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,1000))}
 if(!ready)throw Error('Isolated local Worker failed to start. '+diagnostics.replaceAll(secret,'[local test secret]'));
 run(npm,['run','test:league:http'],{...process.env,LEAGUE_URL:url,LEAGUE_ADMIN_TOKEN:secret});
 const r=await fetch(url+'/api/analytics',{method:'POST',headers:{Origin:url,'Content-Type':'application/json'},body:JSON.stringify({events:[{mode:'offline',event:'tutorial_step',detail:'hq',viewport:'small'}]})});if(r.status!==204)throw Error('Local analytics integration HTTP '+r.status);
 console.log('PASS real local analytics endpoint');
}finally{try{if(process.platform==='win32')child.kill();else process.kill(-child.pid,'SIGTERM')}catch{}await new Promise(r=>setTimeout(r,500));rmSync(dir,{recursive:true,force:true})}
if(!process.argv.includes('--http-only'))run(npx,['--yes','wrangler@4.173.0','deploy','--dry-run','--outdir',join(tmpdir(),'sm27-release-bundle')]);
console.log('PASS release gate');
