const moves=new Set('hire train dismiss promote renew assign improveProduct launch retireProduct setPrice buildProduct campaign advanceLead dealTurn setBudget infrastructure compliance research upgradeFacility boardStrategy borrow repay resolveMessage advance'.split(' '));
export function createCloudEntry(){
 let available=false,moved=false,offered=false;
 let skipped=false;try{skipped=sessionStorage.getItem('sm_cloud_offer')==='seen'}catch{}
 const reveal=()=>document.querySelectorAll('[data-cloud-career]').forEach(el=>{el.hidden=!available});
 function invite(){
  if(!available||!moved||offered||skipped)return;
  // Don't stack a cloud invitation over the separate playtest check-in.
  if(new URLSearchParams(location.search).get('playtest')==='1')return;
  offered=true;try{sessionStorage.setItem('sm_cloud_offer','seen')}catch{}
  const panel=document.createElement('aside');panel.className='cloud-career-offer';panel.setAttribute('aria-label','Optional cloud save');
  panel.innerHTML='<strong>Keep your career on another device?</strong><p><a href="./account.html">Save my career across devices</a></p><button type="button">Keep playing</button>';
  panel.querySelector('button').onclick=()=>panel.remove();document.body.append(panel);
 }
 if(['startupmanager.app','127.0.0.1'].includes(location.hostname))
  fetch('/api/player/available',{cache:'no-store',credentials:'omit'}).then(r=>r.ok?r.json():null).then(v=>{available=v?.publicEntry===true;reveal();invite()}).catch(()=>{});
 return {reveal,move(type){if(moves.has(type)){moved=true;invite()}},link:'<a href="./account.html" data-cloud-career hidden>Sign in / Cloud saves</a>'};
}
