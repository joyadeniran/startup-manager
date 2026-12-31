// Regenerates dist/sw.js's precache list and version from the files that ship.
// The version is a content hash, so any change to a shipped file produces a new service worker,
// which installs in the background and takes over the next time the game is opened.
// Usage: node scripts/build-offline.mjs          (write)
//        node scripts/build-offline.mjs --check  (fail if dist/sw.js is stale; used by the release gate)
import {publicPage} from './public-pages.mjs';
import {cpSync,rmSync,readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
import {join,relative} from 'node:path';
import {createHash} from 'node:crypto';
const dist=new URL('../dist/',import.meta.url).pathname;
// Operator consoles require the network and are deliberately not cached offline.
const EXCLUDE=new Set(['sw.js','superadmin.html','superadmin.js','superadmin.css','league-admin.html','league-admin.js','league-players.html','league-players.js']);
const walk=d=>readdirSync(d).flatMap(f=>{const p=join(d,f);return statSync(p).isDirectory()?walk(p):[p]});
const files=walk(dist).map(p=>relative(dist,p).split('\\').join('/')).filter(f=>!EXCLUDE.has(f)&&!f.endsWith('.txt')).sort();
const render=f=>publicPage(f,readFileSync(join(dist,f)));
const hash=createHash('sha256');for(const f of files){hash.update(f);hash.update(render(f))}
const version=hash.digest('hex').slice(0,16);
const assets=['./',...files.map(f=>'./'+f)];
const swPath=join(dist,'sw.js'),current=readFileSync(swPath,'utf8');
// A merge can leave conflict markers in sw.js or a shipped file; a broken worker silently disables offline play.
for(const f of [...files,'sw.js'])if(/^(<{7}|>{7}) /m.test(readFileSync(join(dist,f),'utf8')))throw Error('Merge conflict markers in dist/'+f);
const next=current.replace(/const VERSION='[^']*';/,`const VERSION='${version}';`).replace(/const ASSETS=\[[^\]]*\];/,`const ASSETS=${JSON.stringify(assets)};`);
if(process.argv.includes('--check')||process.argv.includes('--site')){
 if(next!==current){console.error('dist/sw.js is stale. Run: node scripts/build-offline.mjs');process.exit(1)}
 console.log(`PASS offline precache current: ${assets.length} assets, version ${version}`);
}else{writeFileSync(swPath,next);console.log(`dist/sw.js: ${assets.length} assets, version ${version}`)}

// Stage the Worker assets without modifying source files or any player data.
if(process.argv.includes('--site')){
 const out=new URL('../artifacts/league-site/',import.meta.url);
 rmSync(out,{recursive:true,force:true});
 cpSync(dist,out,{recursive:true});
 for(const f of files)if(f.endsWith('.html'))writeFileSync(new URL(f,out),render(f));
}
