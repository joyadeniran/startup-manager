// The public lobby owns discovery and registration only. No entry is created
// until the player confirms the last step. Drafts live only in this form.
const states='Abia|Adamawa|Akwa Ibom|Anambra|Bauchi|Bayelsa|Benue|Borno|Cross River|Delta|Ebonyi|Edo|Ekiti|Enugu|FCT Abuja|Gombe|Imo|Jigawa|Kaduna|Kano|Katsina|Kebbi|Kogi|Kwara|Lagos|Nasarawa|Niger|Ogun|Ondo|Osun|Oyo|Plateau|Rivers|Sokoto|Taraba|Yobe|Zamfara'.split('|');
const arrow='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12H21M14 5L21 12L14 19"/></svg>';
const back='<a class="back" href="#home"><svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 10H2M9 3 2 10 9 17"/></svg>&nbsp; Back to league</a>';
const googleMark=`<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20">
 <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.09Z"/>
 <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.99.66-2.25 1.05-3.71 1.05-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z"/>
 <path fill="#FBBC05" d="M5.84 14.1a6.64 6.64 0 0 1 0-4.2V7.06H2.15a11 11 0 0 0 0 9.88Z"/>
 <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.58 10.58 0 0 0 12 1a11 11 0 0 0-9.85 6.06L5.84 9.9C6.71 7.3 9.14 5.38 12 5.38Z"/>
</svg>`;

export function closingTime(season){
 if(!season)return '';
 const options={timeZone:'Africa/Lagos',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'};
 return new Date(season.endsAt-60000).toLocaleString('en-GB',options)+' WAT';
}
function prizes(){
 const medal=`<svg width="54" height="54" viewBox="0 0 52 52" aria-hidden="true" fill="currentColor">
  <g id="leaves"><path d="M22 45Q3 35 10 14Q5 35 23 44ZM9 17Q8 9 16 5Q15 13 9 17ZM8 24Q2 21 3 13Q9 18 8 24ZM8 27Q7 18 16 15Q14 23 8 27ZM9 33Q2 30 1 23Q8 26 9 33ZM11 35Q7 28 15 24Q15 30 11 35ZM15 40Q6 39 3 33Q12 33 15 40ZM17 41Q10 35 18 30Q20 36 17 41ZM23 45Q14 49 9 42Q18 40 23 45Z"/></g>
  <use href="#leaves" transform="translate(52 0) scale(-1 1)"/>
 </svg>`;
 return `<section class="prizes" aria-label="Cash prizes">
  ${[['1st','250,000'],['2nd','150,000'],['3rd','100,000']].map(([place,amount],i)=>`<div class="place">
    <span class="medal" aria-hidden="true">${medal.replaceAll('leaves','leaves'+i)}<b>${i+1}</b></span>
    <span>${place} place<strong>₦${amount}</strong></span></div>`).join('')}
 </section>`;
}
function landing(season,online){
 const december=season?.id==='founders-2026-12';
 const open=online&&season?.status==='open';
 const status=!online?'Offline':open?'Entries open':season?.status==='upcoming'?'Coming soon':'Entries closed';
 const action=!online?'<button class="cta" data-refresh>Retry connection</button>':open?
  `<button class="cta" id="enter">Enter for free ${arrow}</button>`:
  `<a class="cta" href="#standings">View standings ${arrow}</a>`;
 return `<section class="kickoff">
  <div class="title-art">
   <img src="./league-assets/cup.svg" width="900" height="700" alt="" fetchpriority="high">
   <div class="kicker"><span class="${open?'live':''}">${status}</span>${december?'<i></i>Dec 2026':''}</div>
   <h1>Founders<br><em>League</em></h1>
  </div>
  <div class="pitch">
   ${december?'<h2><strong>₦500,000</strong> in cash prizes</h2>':''}
   <p>${online?'Run a Lagos startup with $180,000 in game cash. After 90 game days, the founder with the most valuable stake wins.':'You need a connection to enter or resume. You can still play a solo career.'}</p>
   <div class="pitch-actions">${action}<button id="how" type="button">How to play <span aria-hidden="true"><svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13 13 3M4 3H13V12"/></svg></span></button></div>
   <div class="eligibility">${open?'Nigerian residents · 18+ <span>Closes '+closingTime(season)+'</span>':online?'You can still <a href="#resume">view your run</a>.':''}</div>
  </div>
 </section>${december?prizes()+'<p class="muted" style="text-align:center;padding:0 16px">14 Dec · Growth now compares exactly 30 game days. <a href="./league-scoring.html">Read the scoring update</a></p>':''}`;
}
function explain(dialog){
 dialog.innerHTML=`<div class="entry-choice">
  <form method="dialog"><button aria-label="Close" class="dismiss">×</button></form>
  <p class="kicker">How to play</p>
  <h2 id="how-title">Take the founder’s seat</h2>
  <p><b>Day 1.</b> Everyone gets the same Lagos software startup and $180,000 in game cash. Do you hire an engineer or spend on sales?</p>
  <p><b>Grow your stake.</b> Launch products, win customers and negotiate funding. Sell too many shares and you’ll own less of what you build.</p>
  <p><b>Day 90.</b> Finish before the deadline with cash of zero or more. Your score is the company’s value multiplied by the share you own. Contracts add recurring sales. Customers pay later. Investment adds company cash and reduces ownership. The highest score wins.</p>
  <p class="fine">One official run. <a href="./index.html">Practise solo</a> or read the <a href="./league-rules.html">full rules</a>.</p>
  <form method="dialog"><button class="cta">Got it</button></form>
 </div>`;
 dialog.setAttribute('aria-labelledby','how-title');
 dialog.addEventListener('close',()=>dialog.removeAttribute('aria-labelledby'),{once:true});
 dialog.showModal();
}
function choice(dialog,account,failed){
 dialog.innerHTML=`<div class="entry-choice">
  <form method="dialog"><button aria-label="Close" class="dismiss">×</button></form>
  <p class="kicker">Free entry · 18+ · Nigeria</p>
  <h2 id="choice-title">Join the league</h2>
  <p>Choose a name and set up your startup. Use Google to pick up your run on another device.</p>
  ${failed?'<p role="alert">Google sign-in didn’t finish. Try again or use email.</p>':''}
  ${account?.available?`<form method="post" action="/api/player/start?from=league"><button class="provider">${googleMark}Continue with Google</button></form>`:''}
  <button class="${account?.available?'manual':'cta'}" data-manual>Continue with email ${arrow}</button>
  <div class="google-choice" data-google-prompt hidden>
   <p>Allow Google Analytics?</p>
   <span>Optional. Google receives a browser ID, device details, campaign source, visits and game events including league entry. You can change this in Privacy choices.</span>
   <div><button type="button" data-google-answer="no">No thanks</button><button type="button" data-google-answer="yes">Allow</button></div>
  </div>
  <p class="fine" data-google-result role="status" hidden></p>
  <div class="google-choice" data-ads-prompt hidden>
   <p>Allow Google Ads measurement?</p>
   <span>Optional. Advertising cookies and click IDs help us measure completed league registrations from ads. We never send your name, contact details or player ID. No personalized ads. Change this in Privacy choices.</span>
   <div><button type="button" data-ads-answer="no">No thanks</button><button type="button" data-ads-answer="yes">Allow</button></div>
  </div>
  <p class="fine">Already entered? <a href="#resume">Resume your run</a></p>
 </div>`;
 const close=()=>dialog.close();
 dialog.querySelector('a').onclick=close;
 dialog.querySelector('[data-manual]').onclick=()=>{close();location.hash='setup'};
 dialog.dispatchEvent(new Event('league-choices',{bubbles:true}));
 dialog.setAttribute('aria-labelledby','choice-title');
 dialog.addEventListener('close',()=>dialog.removeAttribute('aria-labelledby'),{once:true});
 dialog.showModal();
}
const resume=`<section class="entry-panel">${back}
 <p class="kicker">Returning founder</p><h1>Resume your run</h1>
 <p>Use the Google account you linked or enter your private recovery code.</p>
 <p role="alert" id="resume-message"></p>
 <form method="post" action="/api/player/start?from=resume" id="google-resume" hidden><button class="provider">${googleMark}Continue with Google</button></form>
 <form id="resume"><label>Recovery code<input name="code" type="password" required maxlength="64" minlength="64" pattern="[0-9a-f]{64}" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
 <p role="alert"></p><button class="cta">Resume run ${arrow}</button></form></section>`;
const pass=`<div class="founder-pass">
 <span>Founders League</span><b data-company>Your startup</b><small data-alias>Your founder name</small>
</div>`;
const setup=`<section class="entry-panel">
 <a class="back" href="#home" id="previous"><svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 10H2M9 3 2 10 9 17"/></svg>&nbsp; Back</a>
 <form id="join" novalidate>
  <div class="progress" aria-live="polite"></div>
  <section data-step>
   <h1 tabindex="-1">Name your startup</h1>
   <p>Pick the two names other founders will see in the standings.</p>
   ${pass}
   <label>Startup name<input name="company" maxlength="48" placeholder="e.g. Lagoon Labs" autocomplete="off" required></label>
   <label>Founder name<input name="alias" maxlength="48" placeholder="Your nickname" autocomplete="nickname" required></label>
  </section>
  <section data-step hidden>
   <h1 tabindex="-1">How can we reach you?</h1>
   <p>We’ll email you if you win. Only your founder name, startup and results are public.</p>
   <label>Full name<input name="fullName" autocomplete="name" required maxlength="100"></label>
   <label>Email<input name="email" autocomplete="email" autocapitalize="none" type="email" required maxlength="254"></label>
   <label>Nigerian mobile number<input name="phone" type="tel" autocomplete="tel" placeholder="0803 123 4567" maxlength="24" required></label>
   <label>State of residence<select name="state" autocomplete="address-level1" required><option value="">Choose a state</option>${states.map(x=>'<option>'+x+'</option>').join('')}</select></label>
   <p class="fine" data-google-info hidden>You can resume this run with your Google account on any device. Keep your recovery code as a backup.</p>
  </section>
  <section data-step hidden>
   <h1 tabindex="-1">Ready to play?</h1>
   <p>You get one official run. Every founder starts with the same $180,000 in game cash. No restarts.</p>
   ${pass}
   <label class="check"><input type="checkbox" name="eligible" required><span>I’m 18 or older and live in Nigeria.</span></label>
   <label class="check"><input type="checkbox" name="consent" required><span>Show my founder name, startup name and game results in the public standings.</span></label>
   <label class="check"><input type="checkbox" name="agree" required><span>I agree to the <a href="./league-rules.html" target="_blank" rel="noopener">league rules</a>, <a href="./terms.html" target="_blank" rel="noopener">terms</a> and <a href="./privacy.html" target="_blank" rel="noopener">privacy policy</a>.</span></label>
  </section>
  <p role="alert"></p>
  <button type="submit" class="cta"></button>
  <a class="returning" href="#resume">Already entered? Resume your run</a>
 </form></section>`;
function setupSteps(root,email){
 const form=root.querySelector('#join'),fields=form.elements,steps=[...form.querySelectorAll('[data-step]')];
 const error=form.querySelector('[role=alert]');
 fields.email.value=email||'';
 if(email){
  fields.email.readOnly=true;
  form.dataset.google='true';
  form.querySelector('[data-google-info]').hidden=false;
 }
 let step=0;
 const update=()=>{
  root.querySelectorAll('[data-company]').forEach(b=>b.textContent=fields.company.value.trim()||'Your startup');
  root.querySelectorAll('[data-alias]').forEach(b=>b.textContent=fields.alias.value.trim()||'Your founder name');
 };
 const go=(next,focus=true)=>{
  step=next;
  error.textContent='';
  steps.forEach((s,i)=>s.hidden=i!==step);
  form.querySelector('.progress').textContent='Step '+(step+1)+' of 3';
  form.querySelector('.cta').innerHTML=(step===2?'Start my official run':'Continue')+' '+arrow;
  update();
  if(focus){steps[step].querySelector('h1').focus({preventScroll:true});window.scrollTo(0,0)}
 };
 root.querySelector('#previous').onclick=e=>{if(step){e.preventDefault();go(step-1)}};
 form.oninput=e=>{e.target.setCustomValidity?.('');update()};
 form.onsubmit=e=>{
  e.preventDefault();
  e.stopPropagation();
  for(const field of steps[step].querySelectorAll('input,select')){
   const value=field.value.trim().replace(/\s+/g,' ');
   if(field.required&&!value)field.setCustomValidity('Fill in this field to continue.');
   else if(field.name==='fullName'&&(!value.includes(' ')||!/^[\p{L}][\p{L}' .-]*[\p{L}.]$/u.test(value)))field.setCustomValidity('Enter your first and last name.');
   else if(field.name==='phone'&&!/^(?:\+?234|0)[789][01]\d{8}$/.test(value.replace(/[\s().-]/g,'')))field.setCustomValidity('Use a Nigerian number, for example 0803 123 4567.');
   else if(field.name==='email'&&!/^[^\s@]{1,64}@[^\s@]+\.[a-z]{2,}$/i.test(value))field.setCustomValidity('Enter your email address.');
   else field.setCustomValidity('');
   if(!field.reportValidity())return;
  }
  if(step<2){go(step+1);return}
  if(!form.checkValidity()){
   go(steps.findIndex(s=>s.querySelector(':invalid')));
   form.reportValidity();return;
  }
  form.dispatchEvent(new CustomEvent('league-entry',{bubbles:true}));
 };
 go(0,false);
}
export async function playerAccount(){
 const signal=globalThis.AbortSignal?.timeout?.(3500);
 const read=async path=>{
  const res=await fetch('/api/player/'+path,{cache:'no-store',credentials:'same-origin',signal});
  return res.ok?res.json():null;
 };
 try{
  if(!(await read('available'))?.publicEntry)return null;
  const session=await read('league-status').catch(()=>null);
  return {available:true,email:session?.account?.email};
 }catch{return null}
}
// Keep the detached form only for an excursion to the public table. No personal
// details go into a URL, a browser storage key or a tracking event.
let draft=null;
export function renderLobby({root,dialog,season,online,account,signin,standings}){
 const route=location.hash;
 if(route==='#standings'){
  const join=root.querySelector('#join');
  if(join)draft={panel:join.closest('.entry-panel'),route:join.dataset.route};
  root.innerHTML=`<section class="table-view">${back}<h1>Standings</h1>
    <p>Founder value is the company valuation times the founder’s ownership. Tap a company for its cash and score breakdown. <a href="./league-scoring.html">Scoring update · 14 Dec</a></p><div id="ranks" aria-live="polite">Loading standings…</div></section>`;
  if(draft){
   const link=root.querySelector('.back');
   link.href=draft.route;
   link.textContent='Back to setup';
  }
  standings(root.querySelector('#ranks'));
 }else if(route==='#resume'&&online){
  draft=null;root.innerHTML=resume;
  const button=root.querySelector('#google-resume');
  Promise.resolve(account).then(a=>button.hidden=!a?.available);
  if(signin==='resume-retry')root.querySelector('#resume-message').textContent='Sign-in didn’t finish. Try again or enter your code.';
  if(signin==='no-link')root.querySelector('#resume-message').textContent='This Google account has no linked run. Enter your code once, then choose Link Google inside your run.';
 }
 else if((route==='#setup'||route==='#google')&&online&&season?.status==='open'){
  if(draft?.route===route)root.replaceChildren(draft.panel);
  else{
   root.innerHTML=setup;
   root.querySelector('#join').dataset.route=route;
   setupSteps(root,route==='#google'?account?.email:'');
  }
  draft=null;
 }else{
  draft=null;root.innerHTML=landing(season,online);
  root.querySelector('#how').onclick=()=>explain(dialog);
  const enter=root.querySelector('#enter');
  if(enter){
   enter.onclick=async()=>{
    const label=enter.innerHTML;
    enter.disabled=true;enter.textContent='Opening…';
    const current=await account;
    enter.disabled=false;enter.innerHTML=label;
    if(enter.isConnected&&!document.querySelector('dialog[open]'))choice(dialog,current,false);
   };
   if(signin==='retry')choice(dialog,account,true);
  }
 }
}
