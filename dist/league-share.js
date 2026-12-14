// Share-your-score card for the Founders League. Builds links only: nothing is
// posted for the player, and no private sign-up detail ever goes into a link.
// Each network link carries the league's existing campaign tags so the admin
// page can count entries by channel (see league-campaign.js).
import {CAMPAIGN} from './league-campaign.js';

const USD=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
export const shareMoney=x=>{
 const n=Number(x)||0,a=Math.abs(n);
 if(a>=1e9)return '$'+(n/1e9).toFixed(1).replace(/\.0$/,'')+'B';
 if(a>=1e6)return '$'+(n/1e6).toFixed(1).replace(/\.0$/,'')+'M';
 return USD.format(n);
};

export function leagueLink(origin,source){
 const base=String(origin||'https://startupmanager.app').replace(/\/+$/,'')+'/league.html';
 return source?base+'?utm_source='+source+'&utm_medium=social&utm_campaign='+CAMPAIGN:base;
}

function closing(endsAt){
 if(!Number.isFinite(endsAt))return '';
 return new Date(endsAt-60000).toLocaleDateString('en-GB',{timeZone:'Africa/Lagos',day:'numeric',month:'short'});
}

// row: a public leaderboard row (company, rank, metrics.day, metrics.score in cents).
export function shareText(row,{complete=false,endsAt}={}){
 const value=shareMoney((row?.metrics?.score||0)/100),company=String(row?.company||'my startup').slice(0,60);
 const rank=row?.rank?'#'+row.rank:'';
 const lead=complete
  ?`I finished 90 days running ${company} and my founder stake is worth ${value}`
  :`Day ${Number(row?.metrics?.day)||0} of 90 running ${company}: my founder stake is worth ${value}`;
 const place=rank?(complete?`. I'm ${rank} in the Startup Manager Founders League.`:`. I'm ${rank} in the Startup Manager Founders League so far.`):' in the Startup Manager Founders League.';
 const date=closing(endsAt);
 return `${lead}${place} Can you beat me? Free to play, top 3 win cash prizes${date?', closes '+date:''}.`;
}

export function shareLinks(row,opts={}){
 const text=shareText(row,opts),origin=opts.origin;
 const e=encodeURIComponent;
 return {
  text,
  url:leagueLink(origin),
  whatsapp:'https://wa.me/?text='+e(text+' '+leagueLink(origin,'whatsapp')),
  x:'https://x.com/intent/post?text='+e(text)+'&url='+e(leagueLink(origin,'x')),
  linkedin:'https://www.linkedin.com/sharing/share-offsite/?url='+e(leagueLink(origin,'linkedin'))
 };
}

const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// The card markup. `attr(kind)` returns the attribute that wires the native
// share and copy buttons, so the lobby and the in-game page can each use their
// own click handling.
export function shareCard(row,opts={},attr=kind=>'data-share="'+kind+'"'){
 const l=shareLinks(row,opts),complete=!!opts.complete;
 const value=shareMoney((row?.metrics?.score||0)/100);
 const a=(href,label,net)=>`<a class="share-net share-${net}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
 return `<section class="share-card" aria-labelledby="share-title">
 <div class="share-score"><span class="share-kicker">${complete?'Final score':'Your score so far'}${row?.rank?' · #'+esc(row.rank):''}</span>
 <strong>${esc(value)}</strong><small>${esc(row?.company)} · Day ${Number(row?.metrics?.day)||0} of 90</small></div>
 <h2 id="share-title">Challenge your friends</h2>
 <p class="share-text">${esc(l.text)}</p>
 <div class="share-actions">${a(l.whatsapp,'WhatsApp','whatsapp')}${a(l.x,'X','x')}${a(l.linkedin,'LinkedIn','linkedin')}
 ${opts.native?`<button type="button" class="share-more" ${attr('native')}>More…</button>`:''}<button type="button" class="share-copy" ${attr('copy')}>Copy message</button></div></section>`;
}

export async function runShare(kind,row,opts={},nav=globalThis.navigator){
 const l=shareLinks(row,opts);
 if(kind==='native'&&typeof nav?.share==='function'){
  try{await nav.share({title:'Startup Manager Founders League',text:l.text,url:l.url});return ''}
  catch(e){if(e?.name==='AbortError')return '';}
 }
 try{await nav.clipboard.writeText(l.text+' '+l.url);return 'Message copied. Paste it anywhere.'}
 catch{return 'Select the message above and copy it.'}
}
