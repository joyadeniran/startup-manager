const $=id=>document.getElementById(id);
const fmt=new Intl.NumberFormat(),number=v=>Number.isFinite(v)?fmt.format(v):'Unavailable';
let token='',snapshot=null,proposal=null,busy=false,epoch=0,timer,controller,topic='overview';
const keys=[['sessions','Session starts','Anonymous events'],['careers','Career starts','Includes repeat starts'],['returning','Returning starts','Local returning marker'],['tutorialCompletions','Tutorial completions','Includes replays'],['engaged5m','5-minute engagement','Visible play milestone'],['errors','Runtime error reports','Not a health uptime metric'],['activeRanked','Active ranked entries','Accepted action in last 24h'],['joined','Joined invitations','Verified league records']];
const STAGES=[['visit','Opened the game'],['career','Started a career'],['tutorial','Finished the tutorial'],['day7','Reached game day 7'],['day30','Reached game day 30'],['day90','Reached game day 90'],['day365','Reached game day 365']],EXTRAS=[['signin','Signed in'],['cloud','Turned on cloud save'],['ranked','Joined Founders League']];
const pct=(a,b)=>b?Math.round(a/b*100)+'%':'–';
const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x};
function line(parent,label,value){const row=el('div',undefined,'data-row');row.append(el('span',label),el('strong',value));parent.append(row)}
function message(id,s){$(id).replaceChildren(el('p',s,'muted'))}
function clearApproval(){proposal=null;$('approval').hidden=true;$('confirm-word').value=''}
function updateControls(){
 for(const b of document.querySelectorAll('#console button'))b.disabled=busy;
 $('prepare').disabled=busy||!snapshot?.control;
 $('mira-propose').disabled=busy||!snapshot?.brief?.action;
 $('approve').disabled=busy||!proposal;
 $('refresh').disabled=busy;$('event-filter').disabled=busy||!snapshot?.gameplay;
 $('login-form').querySelector('button').disabled=busy;
}
function touch(){clearTimeout(timer);if(token)timer=setTimeout(()=>lock('Console locked after 10 minutes of inactivity.'),600000)}
function lock(reason='Console locked.'){
 if($('note-report')){
  $('note-report').replaceChildren();$('note-queue').replaceChildren();$('note-copy').value='';$('note-time').value='';resetPreview();
 }
 epoch++;controller?.abort();controller=null;clearTimeout(timer);token='';snapshot=null;topic='overview';busy=false;clearApproval();
 for(const id of ['kpis','brief','daily','breakdown','league-data','campaign-data','audit','event-filter','funnel-totals','funnel-steps','funnel-extras','funnel-return','funnel-daily'])$(id)?.replaceChildren();
 for(const id of ['funnel-window','cap','as-of','flag-state','status','proposal-title','proposal-description'])$(id).textContent='';
 $('token').value='';$('login').hidden=false;$('console').hidden=true;$('lock').hidden=true;$('session-status').textContent='Locked';$('login-status').textContent=reason;updateControls();
}
async function api(path,data,signal){
 const r=await fetch('./api/superadmin/'+path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},credentials:'omit',cache:'no-store',signal,body:JSON.stringify(data)});
 let j;try{j=await r.json()}catch{throw Error('Superadmin service returned an unreadable response.')}
 if(!r.ok||!j.ok){const e=Error(j.error||'Request failed.');e.status=r.status;throw e}return j;
}
async function run(fn,login=false){
 if(busy||!token)return;const generation=epoch;busy=true;controller=new AbortController();const signal=controller.signal;updateControls();touch();
 try{const value=await fn(signal);if(generation===epoch){return value}}
 catch(e){if(generation!==epoch||e.name==='AbortError')return;if(login||e.status===401)lock(e.message);else $('status').textContent=e.message+' Refresh and review before retrying.'}
 finally{if(generation===epoch){busy=false;controller=null;updateControls()}}
}
function renderBrief(){
 const b=snapshot?.brief,host=$('brief');host.replaceChildren();if(!b){message('brief','Mira briefing unavailable.');return}
 for(const [title,items] of [['Observed signals',b.lines],['Interpretation & limits',b.notes],['Recommended next steps',b.recommendations]]){
  if(!items?.length)continue;host.append(el('h3',title));const list=el('ul');for(const item of items)list.append(el('li',item));host.append(list)
 }
 $('mira-propose').hidden=!b.action;$('mira-propose').textContent=b.action?'Review: '+b.action.label:'';
 for(const button of document.querySelectorAll('[data-topic]'))button.setAttribute('aria-pressed',String(button.dataset.topic===topic));
}
function renderBreakdown(){
 const g=snapshot?.gameplay,host=$('breakdown');host.replaceChildren();
 if(!g){message('breakdown','Gameplay telemetry unavailable.');return}
 const rows=g.counts.filter(x=>x.event===$('event-filter').value).sort((a,b)=>b.count-a.count||a.detail.localeCompare(b.detail));
 if(!rows.length){message('breakdown','No recorded events in this category.');return}
 for(const x of rows)line(host,x.mode+' / '+x.detail+' / '+x.viewport,number(x.count));
}
function funnelRow(parent,label,count,max,note,drop){const row=el('div',undefined,'funnel-row'),bar=el('progress'),info=el('span');bar.max=Math.max(1,max);bar.value=count;bar.setAttribute('aria-label',label+': '+count+' players');const name=el('span',label);if(drop)name.append(el('small',drop,'drop'));info.append(el('strong',number(count)),el('small',note));row.append(name,bar,info);parent.append(row)}
function renderFunnel(){
 const f=snapshot?.funnel;for(const id of ['funnel-totals','funnel-steps','funnel-extras','funnel-return','funnel-daily'])$(id).replaceChildren();
 if(!f){$('funnel-window').textContent='';message('funnel-steps','Player funnel unavailable.');return}
 $('funnel-window').textContent=f.from+' to '+f.through+' UTC';
 for(const [label,value,description] of [['New players',f.players,'First seen in '+f.windowDays+' days'],['Came back',f.returned,pct(f.returned,f.players)+' visited on a later day'],['Active this week',f.active.week,number(f.active.today)+' today'],['Played 3+ days',f.days3,pct(f.days3,f.players)+' of new players']]){const box=el('article',undefined,'fkpi');box.append(el('span',label),el('strong',number(value)),el('span',description));$('funnel-totals').append(box)}
 if(!f.players){message('funnel-steps','No anonymous players recorded in this window yet.');return}
 const by=Object.fromEntries(f.stages.map(x=>[x.stage,x.players])),top=by.visit||f.players;
 STAGES.forEach(([stage,label],i)=>{const n=by[stage]||0,prev=i?by[STAGES[i-1][0]]||0:0,lost=i&&prev?prev-n:0;funnelRow($('funnel-steps'),label,n,top,pct(n,top)+' of players',lost>0?pct(lost,prev)+' dropped from the step before':'')});
 for(const [stage,label] of EXTRAS)funnelRow($('funnel-extras'),label,by[stage]||0,top,pct(by[stage]||0,top)+' of players');
 for(const r of f.retention)line($('funnel-return'),'Back after '+r.days+(r.days===1?' day':' days'),r.eligible?number(r.returned)+' of '+number(r.eligible)+' · '+pct(r.returned,r.eligible):'Not enough history yet');
 if(!f.daily.length)message('funnel-daily','No new players in the last 14 days.');
 for(const d of f.daily)line($('funnel-daily'),d.day.slice(5)+' · '+number(d.players)+' new',number(d.career)+' career · '+number(d.tutorial)+' tutorial · '+number(d.returned)+' back');
}
function render(){
 const j=snapshot;if(!j)return;const facts={...j.brief?.facts,joined:j.ranked?.used};
 $('as-of').textContent='Snapshot: '+new Date(j.asOf).toLocaleString();
 $('kpis').replaceChildren();for(const [key,label,description] of keys){const box=el('article',undefined,'kpi');box.append(el('span',label),el('strong',number(facts[key])),el('span',description));$('kpis').append(box)}
 renderBrief();renderFunnel();
 const g=j.gameplay;$('daily').replaceChildren();$('cap').textContent='';const filter=$('event-filter'),previous=filter.value;filter.replaceChildren();
 if(!g){message('daily','Gameplay telemetry unavailable.');filter.append(el('option','Unavailable'))}
 else{
  const map=new Map(g.daily.map(x=>[x.day,x.count])),dates=[];for(let i=6;i>=0;i--){const day=new Date(Date.parse(g.through+'T00:00:00Z')-i*86400000).toISOString().slice(0,10);dates.push(day)}
  const max=Math.max(1,...map.values());
  for(const day of dates){const n=map.get(day)||0,row=el('div',undefined,'daily-row'),bar=el('progress');bar.max=max;bar.value=n;bar.setAttribute('aria-label',day+': '+n+' recorded events');row.append(el('span',day.slice(5)),bar,el('span',number(n)));$('daily').append(row)}
  $('cap').textContent=g.from+' to '+g.through+' UTC · daily collection cap '+number(g.dailyCap)+' · retention '+g.retentionDays+' days.';
  const events=[...new Set(g.counts.map(x=>x.event))].sort();if(!events.length)filter.append(el('option','No recorded events'));else for(const event of events){const opt=el('option',event.replaceAll('_',' '));opt.value=event;filter.append(opt)}
  if(events.includes(previous))filter.value=previous;
 }
 const campaigns=$('campaign-data');
 if(campaigns){
  campaigns.replaceChildren();
  if(!g)message('campaign-data','Campaign counts unavailable.');
  else for(const [source,label] of [['linkedin','LinkedIn'],['x','X'],['whatsapp','WhatsApp'],['instagram','Instagram'],['facebook','Facebook'],['threads','Threads'],['tiktok','TikTok'],['untagged','Untagged']]){
   const count=event=>g.counts.filter(x=>x.mode==='ranked'&&x.event===event&&x.detail===source).reduce((n,x)=>n+x.count,0);
   line(campaigns,label,number(count('league_visit'))+' visits · '+number(count('league_entry'))+' entries');
  }
 }
 renderBreakdown();const league=$('league-data');league.replaceChildren();
 if(j.ranked){const h=j.ranked.health;
  if(h){
   line(league,'Scoring · '+h.version,(h.ready?'Current':'Review required')+' · '+h.current+' of '+h.total+' entries current');
   line(league,'Historical checkpoints',h.checkpoints+' · '+h.invalid+' inconsistent');
  }
  line(league,'Registered runs',number(j.ranked.registrations));
  if(g&&Number.isInteger(j.ranked.registrations7d)){
   const tracked=g.counts.filter(x=>x.mode==='ranked'&&x.event==='league_entry').reduce((n,x)=>n+x.count,0);
   line(league,'Last 7 UTC days',j.ranked.registrations7d+' registrations · '+tracked+' reported entries');
   line(league,'Coverage','Privacy choices and blocked requests affect counts. GA4 requires separate consent and is reported separately.');
  }
  line(league,'Accepted actions',number(j.ranked.actions));line(league,'Active entries (24 hours)',number(j.ranked.active24h));for(const item of j.ranked.entries||[])line(league,'Entry status: '+item.status,number(item.count))}
 else message('league-data','Ranked participation unavailable.');
 line(league,'Season',j.season?j.season.name+' / '+j.season.status:'No verified season information');
 const control=j.control;$('flag-state').textContent=control?'Optional analytics: '+(control.paused?'PAUSED':'ENABLED')+' · revision '+control.revision:'Control unavailable';
 $('prepare').textContent=control?(control.paused?'Prepare resume':'Prepare pause'):'Prepare change';
 $('audit').replaceChildren();if(!control)message('audit','Audit unavailable.');else if(!control.audit?.length)message('audit','No committed control changes.');else for(const item of control.audit)line($('audit'),new Date(item.at).toLocaleString()+' · revision '+item.revision,item.paused?'Paused':'Resumed');
 updateControls();
}
async function load(signal,selected='overview'){
 const generation=epoch,j=await api(selected==='overview'?'snapshot':'mira',selected==='overview'?{}:{topic:selected},signal);
 if(generation!==epoch)return;
 snapshot=j;topic=selected;clearApproval();render();$('login').hidden=true;$('console').hidden=false;$('lock').hidden=false;$('session-status').textContent='Unlocked';$('status').textContent='Snapshot refreshed. Sources may be partially unavailable.';$('token').value='';
}
$('login-form').addEventListener('submit',e=>{e.preventDefault();if(busy)return;const input=$('token');if(!/^[a-f0-9]{64}$/.test(input.value)){$('login-status').textContent='Enter the 64-character lowercase hex token.';return}token=input.value;input.value='';$('login-status').textContent='Verifying credential…';run(signal=>load(signal),true)});
$('lock').addEventListener('click',()=>lock());$('refresh').addEventListener('click',()=>run(signal=>load(signal,topic)));
for(const button of document.querySelectorAll('[data-topic]'))button.addEventListener('click',()=>run(signal=>load(signal,button.dataset.topic)));
$('event-filter').addEventListener('change',renderBreakdown);
function prepare(paused){run(async signal=>{if(!snapshot?.control)return;const generation=epoch,revision=snapshot.control.revision;clearApproval();const j=await api('prepare',{paused,revision},signal);if(generation!==epoch)return;proposal=j.proposal;const word=proposal.paused?'PAUSE':'RESUME';$('proposal-title').textContent=word==='PAUSE'?'Pause optional analytics':'Resume optional analytics';$('proposal-description').textContent='This affects collection only. Type '+word+' to approve before '+new Date(proposal.expires).toLocaleTimeString()+'. A new proposal supersedes this one.';$('confirm-word').value='';$('approval').hidden=false;$('approval').scrollIntoView({block:'nearest'});$('confirm-word').focus();$('status').textContent='Proposal created. No control change has occurred.'})}
$('prepare').addEventListener('click',()=>{if(snapshot?.control)prepare(!snapshot.control.paused)});
$('mira-propose').addEventListener('click',()=>{const a=snapshot?.brief?.action;if(a)prepare(a.paused)});
$('cancel').addEventListener('click',()=>{clearApproval();updateControls();$('status').textContent='Approval dismissed. No control change has occurred.'});
$('approval').addEventListener('submit',e=>{e.preventDefault();if(!proposal||busy)return;const p=proposal,word=p.paused?'PAUSE':'RESUME';if($('confirm-word').value!==word){$('status').textContent='Type the exact approval word: '+word;return}if(Date.now()>=p.expires){clearApproval();updateControls();$('status').textContent='Proposal expired. Refresh and prepare again.';return}run(async signal=>{const generation=epoch;clearApproval();await api('confirm',{proposalId:p.id,confirmation:word},signal);if(generation!==epoch)return;await load(signal,topic);if(generation===epoch)$('status').textContent='Control change committed and audited.'})});
for(const event of ['pointerdown','keydown'])document.addEventListener(event,touch,{passive:true});
window.addEventListener('pagehide',()=>lock());
updateControls();

let preview=null;
function resetPreview(){
 preview=null;$('note-send').hidden=true;$('note-preview-text').textContent='';
}
function showReport(j){
 const box=$('note-report');box.replaceChildren();$('note-queue').replaceChildren();
 function line(value){const p=document.createElement('p');p.textContent=value;box.append(p)}
 line(j.audience+' matching runs before consent and daily limits.');
 if(j.reach){
  const r=j.reach;
  line('Estimated now · '+r.push+' push · '+r.email+' email · '+r.whatsapp+' WhatsApp · '+r.inbox+' inbox only · '+r.limited+' on cooldown');
  line('External sends run from 8 am to 9 pm WAT, up to 15 every 10 minutes. Eligibility is checked again at send time.');
 }
 for(const [name,ready] of Object.entries(j.ready)){
  line(name+' · '+(ready?'configured':'unavailable')+' · '+(j.subscriptions.find(x=>x.channel===name)?.total||0)+' subscribed');
 }
 line('All campaigns · Delivery is unverified. Visits and moves within 24 hours may be organic. Failed or uncertain sends are never retried automatically.');
 for(const row of j.results)line(row.channel+' · '+row.result+' '+row.total+' · '+row.clicks+' link opens · '+row.visits+' visits · '+row.moves+' runs with activity · '+(row.afterClick??'—')+' with a move after a link open');
 for(const c of j.campaigns){
  const p=document.createElement('p'),button=document.createElement('button');
  p.textContent=new Date(c.due).toLocaleString()+' · '+c.audience+' · '+c.copy+' ';
  button.textContent='Cancel remaining';
  button.onclick=()=>requestNote({action:'cancel',id:c.id});p.append(button);$('note-queue').append(p);
 }
}
function requestNote(payload){
 const group=$('note-group').value,copy=$('note-copy').value.trim(),when=$('note-time').value;
 resetPreview();
 run(async signal=>{
  const result=await api('notifications',{group,...payload},signal);
  if(signal.aborted)return;
  showReport(result);
  if(payload.action==='stats'&&copy&&copy===$('note-copy').value.trim()&&when===$('note-time').value&&group===$('note-group').value){
   preview={action:'schedule',id:crypto.randomUUID(),copy,group,due:when?new Date(when).getTime():Date.now()};
   $('note-preview-text').textContent='Mira · '+copy+' — '+group+' · '+(when?new Date(when).toLocaleString():'next sweep');
   $('note-send').hidden=false;
  }else if(payload.action==='schedule')$('note-preview-text').textContent='Scheduled. Refresh counts after the next sweep.';
 });
}
if($('note-preview')){
 for(const key of ['note-group','note-copy','note-time'])$(key).oninput=resetPreview;
 $('note-preview').onclick=()=>requestNote({action:'stats'});
 $('note-send').onclick=()=>{if(preview)requestNote({...preview,due:$('note-time').value?preview.due:Date.now()})};
}
