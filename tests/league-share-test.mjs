// Share-your-score card: links carry only public leaderboard fields and the
// league's campaign tags, and the markup escapes player-chosen names.
import assert from 'node:assert/strict';
import {shareText,shareLinks,shareCard,shareMoney,runShare,leagueLink} from '../dist/league-share.js';
import {CHANNELS,parseCampaign} from '../dist/league-campaign.js';
const row={id:'e1',company:'Glossiva',alias:'vanessa',rank:5,status:'active',metrics:{day:62,score:4851043200,cash:1,debt:0}};
assert.equal(shareMoney(48510432),'$48.5M');
assert.equal(shareMoney(1725199520),'$1.7B');
assert.equal(shareMoney(950000),'$950,000');
const t=shareText(row,{endsAt:Date.UTC(2026,11,31,23)});
assert.match(t,/^Day 62 of 90 running Glossiva: my founder stake is worth \$48\.5M\. I'm #5 in the Startup Manager Founders League so far\./);
assert.match(t,/closes 31 Dec\.$/);
assert.match(shareText({...row,status:'complete'},{complete:true}),/^I finished 90 days running Glossiva/);
assert.ok(!/—|–/.test(t),'no dashes in share text');
const l=shareLinks(row,{origin:'https://startupmanager.app'});
for(const [net,src] of [['whatsapp','whatsapp'],['x','x'],['linkedin','linkedin']]){
 const target=decodeURIComponent(l[net]).match(/https:\/\/startupmanager\.app\/league\.html\?[^ &]*(&[^ ]*)?/)[0];
 assert.equal(parseCampaign(new URL(target).search),src,net+' link is counted as '+src);
}
for(const secret of ['vanessa','e1'])assert.ok(!Object.values(l).some(v=>v.includes(secret)),'no alias or entry id in links');
assert.equal(leagueLink('https://startupmanager.app/'),'https://startupmanager.app/league.html');
for(const c of ['instagram','facebook','threads','tiktok'])assert.ok(CHANNELS.includes(c),c+' is a counted channel');
const html=shareCard({...row,company:'<img src=x onerror=alert(1)>'},{},k=>'data-k="'+k+'"');
assert.ok(!html.includes('<img'),'company name is escaped');
assert.ok(!html.includes('share-more'),'no More button without a native share sheet');
assert.ok(shareCard(row,{native:true}).includes('share-more'));
assert.ok(html.includes('rel="noopener noreferrer"'));
let copied='';
assert.equal(await runShare('copy',row,{origin:'https://startupmanager.app'},{clipboard:{writeText:async x=>{copied=x}}}),'Message copied. Paste it anywhere.');
assert.match(copied,/Can you beat me\?.* https:\/\/startupmanager\.app\/league\.html$/);
let shared=null;
assert.equal(await runShare('native',row,{origin:'https://startupmanager.app'},{share:async x=>{shared=x}}),'');
assert.equal(shared.url,'https://startupmanager.app/league.html');
assert.equal(await runShare('copy',row,{},{clipboard:{writeText:async()=>{throw Error('denied')}}}),'Select the message above and copy it.');
console.log('PASS share text, tagged links, escaping, native share and copy fallback');
