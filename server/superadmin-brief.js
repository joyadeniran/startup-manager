const STEP={visit:'opening the game',career:'starting a career',tutorial:'finishing the tutorial',day7:'game day 7',day30:'game day 30'};
const pct=(a,b)=>b?Math.round(a/b*100)+'%':'n/a';
// Biggest step-to-step loss along the main path (visit → career → tutorial → day 7 → day 30).
export function biggestDrop(funnel){
 if(!funnel?.stages)return null;const by=Object.fromEntries(funnel.stages.map(x=>[x.stage,x.players]));
 const path=['visit','career','tutorial','day7','day30'];let worst=null;
 for(let i=1;i<path.length;i++){const from=by[path[i-1]],to=by[path[i]];if(!from)continue;const lost=from-to;if(!worst||lost/from>worst.share)worst={from:path[i-1],to:path[i],lost,share:lost/from}}
 return worst;
}
// Deterministic, read-only interpretation of operational aggregates.
export function buildBrief(gameplay,ranked,control,topic='overview',funnel=null){
 const counts=Array.isArray(gameplay?.counts)?gameplay.counts:null;
 const total=(event,detail)=>counts===null?null:counts.filter(x=>x.event===event&&(detail===undefined||x.detail===detail)).reduce((n,x)=>n+x.count,0);
 const facts={sessions:total('session_start'),returning:total('session_start','returning'),careers:total('career_start'),tutorialStarts:total('tutorial_start'),tutorialCompletions:total('tutorial_complete'),engaged5m:total('engagement','5m'),errors:total('runtime_error'),activeRanked:ranked?.active24h??null,newPlayers:funnel?.players??null,activeWeek:funnel?.active?.week??null};
 const stage=name=>funnel?.stages?.find(x=>x.stage===name)?.players??0,drop=biggestDrop(funnel),d7=funnel?.retention?.find(r=>r.days===7);
 const notes=[],recommendations=[],lines=[];
 if(!counts)notes.push('Gameplay data is unavailable, not zero.');
 else if(!counts.length)notes.push('No opted-in gameplay events recorded for this seven-day window; this does not mean nobody played.');
 if(!ranked)notes.push('Verified ranked participation is unavailable.');
 if(!control)notes.push('Analytics control state unavailable.');
 else if(control.paused)notes.push('Optional gameplay collection is paused; historical counters remain available.');
 if(!funnel)notes.push('Player funnel data is unavailable, not zero.');
 else if(!funnel.players)notes.push('No anonymous players recorded in the funnel window yet.');
 if(topic==='overview'||topic==='activity'){
  if(funnel?.players){lines.push(`${funnel.players} new anonymous players in ${funnel.windowDays} days: ${stage('career')} started a career (${pct(stage('career'),funnel.players)}), ${stage('tutorial')} finished the tutorial, ${stage('day7')} reached game day 7.`);if(d7?.eligible)lines.push(`${d7.returned} of ${d7.eligible} eligible players came back 7 or more days after their first visit (${pct(d7.returned,d7.eligible)}).`);if(drop?.lost>0)recommendations.push(`Largest drop-off is between ${STEP[drop.from]} and ${STEP[drop.to]}: ${pct(drop.lost,drop.lost/drop.share)} of players stop there. Start there.`)}
  if(counts)lines.push(`${facts.sessions} opted-in session-start events, ${facts.careers} career starts and ${facts.returning} locally marked returning starts.`);
  recommendations.push('Event counts are not unique players; use the player funnel for people, drop-off and return rates.');
 }
 if(topic==='overview'||topic==='tutorial'){
  if(funnel?.players&&topic==='tutorial')lines.push(`${stage('tutorial')} of ${stage('career')} anonymous players who started a career finished the tutorial (${pct(stage('tutorial'),stage('career'))}).`);
  if(counts)lines.push(`${facts.tutorialStarts} tutorial starts, ${facts.tutorialCompletions} completions and ${facts.engaged5m} five-minute visible-engagement events.`);
  recommendations.push('Review tutorial steps for possible friction; replays and opt-in coverage prevent a true conversion rate.');
 }
 if(topic==='overview'||topic==='health'){
  if(counts)lines.push(`${facts.errors} reported runtime-error events. Zero reports do not establish service health.`);
  if(facts.errors>0)recommendations.push('Inspect error categories and Worker logs before changing features.');
  if(control&&!control.paused&&gameplay?.daily?.some(d=>d.day===gameplay.through&&d.count>=gameplay.dailyCap*.8))recommendations.push('Today is at least 80% of the gameplay collection cap. Review shared quotas.');
  recommendations.push('Website traffic, geographic distribution, latency and billing are available separately in Cloudflare, not in these counters.');
 }
 if(topic==='overview'||topic==='league'){
  if(ranked)lines.push(`${ranked.used} joined invitations out of ${ranked.invites}; ${ranked.active24h} ranked entries took accepted actions in the last 24 hours.`);
  recommendations.push('Use the separate organizer console for league operations; Mira cannot edit player careers or standings.');
 }
 return {topic,facts,notes,lines,recommendations,action:topic==='health'&&control?{paused:!control.paused,label:control.paused?'Resume optional gameplay analytics':'Pause optional gameplay analytics'}:null};
}
