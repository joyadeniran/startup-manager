import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {scoringHealth,allowDuringReview} from '../server/league-health.js';
import {SCORING_VERSION as version} from '../server/league-rules.js';
import {createRankedClient} from '../dist/ranked-client.js';

const sql=new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE entries(id TEXT,revision INTEGER,metrics TEXT);
 CREATE TABLE scoring_checkpoints(entry_id TEXT,revision INTEGER,version TEXT);`);
const db={first:(q,...args)=>sql.prepare(q).get(...args),season:()=>({scoringVersion:version})};
sql.prepare("INSERT INTO entries VALUES('a',2,?)").run(JSON.stringify(db.season()));
assert.deepEqual(scoringHealth(db,version),{version,ready:true,total:1,current:1,checkpoints:0,invalid:0});
sql.prepare("INSERT INTO scoring_checkpoints VALUES('a',3,?)").run(version);
assert.equal(scoringHealth(db,version).ready,false);
sql.exec("UPDATE scoring_checkpoints SET revision=1; INSERT INTO entries VALUES('b',1,'bad')");
assert.equal(scoringHealth(db,version).current,1);
assert.equal(scoringHealth(db,version).ready,false);
for(const path of ['actions','admin/configure','admin/finalize','join'])assert.equal(allowDuringReview('POST',path,{}),false);
for(const path of ['recover','logout'])assert.ok(allowDuringReview('POST',path));
assert.ok(allowDuringReview('POST','join',{code:'a'.repeat(64)}));
assert.equal(allowDuringReview('POST','join',{code:''}),false);

const client=createRankedClient();
let scoringVersion='old',offline=false,entryId='a';
const requests=[];
globalThis.fetch=async(url,opts)=>{
 if(offline)throw Error('offline');
 if(url.endsWith('season'))return Response.json({ok:true,season:{status:'open',scoringVersion}});
 if(url.endsWith('actions')){
  requests.push(JSON.parse(opts.body));
  if(requests.length===1)throw Error('lost response');
 }
 return Response.json({ok:true,entryId,revision:requests.length?1:0,state:{day:1}});
};
await assert.rejects(client.load(),/update/);
scoringVersion=version;
await client.load();
assert.ok((await client.send('research',{})).uncertain);
offline=true;
await assert.rejects(client.reload());
assert.ok(client.pending);
offline=false;entryId='b';
await assert.rejects(client.reload(),/changed/);
assert.ok(client.pending);
entryId='a';
assert.ok((await client.send(null,null,{retry:true})).ok);
assert.deepEqual(requests[0],requests[1]);
assert.equal(requests[0].scoringVersion,version);
console.log('PASS scoring health, recovery during review, stale client and interrupted retry');
