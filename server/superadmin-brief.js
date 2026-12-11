// Deterministic, read-only interpretation of operational aggregates.
export function buildBrief(gameplay,ranked,control,topic='overview'){
 const counts=Array.isArray(gameplay?.counts)?gameplay.counts:null;
 const total=(event,detail)=>counts===null?null:counts.filter(x=>x.event===event&&(detail===undefined||x.detail===detail)).reduce((n,x)=>n+x.count,0);
 const facts={sessions:total('session_start'),returning:total('session_start','returning'),careers:total('career_start'),tutorialStarts:total('tutorial_start'),tutorialCompletions:total('tutorial_complete'),engaged5m:total('engagement','5m'),errors:total('runtime_error'),activeRanked:ranked?.active24h??null};
 const notes=[],recommendations=[],lines=[];
 if(!counts)notes.push('Gameplay data is unavailable, not zero.');
 else if(!counts.length)notes.push('No opted-in gameplay events recorded for this seven-day window; this does not mean nobody played.');
 if(!ranked)notes.push('Verified ranked participation is unavailable.');
 if(!control)notes.push('Analytics control state unavailable.');
 else if(control.paused)notes.push('Optional gameplay collection is paused; historical counters remain available.');
 if(topic==='overview'||topic==='activity'){
  if(counts)lines.push(`${facts.sessions} opted-in session-start events, ${facts.careers} career starts and ${facts.returning} locally marked returning starts.`);
  recommendations.push('Compare website traffic with these events directionally. These are not unique players or retention cohorts.');
 }
 if(topic==='overview'||topic==='tutorial'){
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
