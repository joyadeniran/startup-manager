// A once-only greeting from Mira on Christmas Day and the day after, Lagos time.
// Display only: it never touches the company, the clock, saves, analytics or the league server.
const LAGOS=3600000;
export const CHRISTMAS='Mira · Merry Christmas, founder. Go and eat. Your company will be here when you get back.';
// Returns the greeting due at this moment, or null on every other day of the year.
export function greetingFor(now){
 const d=new Date(now+LAGOS),day=d.getUTCDate();
 return d.getUTCMonth()===11&&(day===25||day===26)?{id:'sm27:greeting:christmas-'+d.getUTCFullYear(),text:CHRISTMAS}:null;
}
// Waits for a quiet moment in the game, shows the greeting once on this device, then stops.
export function greetOnce({ready,show,store,clock=Date.now,every=2000,timer=setInterval,stop=clearInterval}){
 const seen=id=>{try{return store.getItem(id)==='seen'}catch{return false}};
 const due=greetingFor(clock());if(!due||seen(due.id))return null;
 const check=()=>{
  const g=greetingFor(clock());if(!g||seen(g.id))return stop(id);
  if(!ready())return;
  stop(id);try{store.setItem(g.id,'seen')}catch{}
  show(g.text);
 };
 const id=timer(check,every);return id;
}
