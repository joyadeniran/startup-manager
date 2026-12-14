// Only public standings data is used. The personalized image stays on the device.
import {CAMPAIGN,CHANNELS} from './league-campaign.js';
const cover='./league-assets/share-1200x630.jpg';
const dollars=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
export const shareMoney=x=>dollars.format(x);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function leagueLink(source){
 const base='https://startupmanager.app/league.html';
 return CHANNELS.includes(source)?base+'?utm_source='+source+'&utm_medium=social&utm_campaign='+CAMPAIGN:base;
}
function details(row,{season}={}){
 const complete=row.status==='complete',final=complete&&season?.certified;
 const open=season?.status==='open'&&!final&&(!season.endsAt||Date.now()<season.endsAt);
 const rank='#'+row.rank,group=complete?'completed runs':'active runs';
 const company=Array.from(String(row.company||'my startup').toWellFormed()).slice(0,48).join('');
 const value=shareMoney(row.metrics.score/100),day='Day '+row.metrics.day+' of 90';
 const place=final?'Finished '+rank:rank+' among '+group;
 const lead=complete?'I finished 90 game days at '+company+'.':day+' at '+company+'.';
 const text=lead+' My founder stake is worth '+value+'. '+(final?'I finished '+rank:'I’m currently '+place)+' in Startup Manager’s Founders League.'+(open?' Can you beat me?':'');
 return {company,value,day,place,text,open};
}
export function shareLinks(row,opts){
 const {text}=details(row,opts),e=encodeURIComponent;
 return {text,url:leagueLink(),
  whatsapp:'https://wa.me/?text='+e(text+' '+leagueLink('whatsapp')),
  x:'https://x.com/intent/post?text='+e(text)+'&url='+e(leagueLink('x')),
  linkedin:'https://www.linkedin.com/sharing/share-offsite/?url='+e(leagueLink('linkedin'))};
}
export function shareCard(row,opts={},attr=kind=>'data-share="'+kind+'"'){
 const l=shareLinks(row,opts),{company,value,day,place,open}=details(row,opts);
 const a=(href,label,net)=>`<a class="share-net share-${net}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
 return `<section class="share-card" aria-labelledby="share-title">
 <div class="share-poster">
 <img src="${cover}" width="1200" height="630" alt="Founders League · Startup Manager">
 <div class="share-score"><span class="share-kicker">Founder value</span>
 <strong>${esc(value)}</strong><small>${esc(company)} · ${esc(day)}</small><b>${esc(place)}</b></div></div>
 <div class="share-info"><h2 id="share-title">${open?'Challenge your friends':'Share your result'}</h2>
 <p class="share-text">${esc(l.text)} <span>${esc(l.url)}</span></p>
 <div class="share-actions">
 <button type="button" class="share-save" ${attr('save')}>Save card</button>
 <button type="button" class="share-copy" ${attr('copy')}>Copy message</button>
 ${a(l.whatsapp,'WhatsApp','whatsapp')}${a(l.x,'X','x')}${a(l.linkedin,'LinkedIn','linkedin')}
 ${opts.native?`<button type="button" class="share-more" ${attr('native')}>More…</button>`:''}</div>
 <small>LinkedIn shares the league link. Copy the message to add your score, or attach your saved card.</small></div></section>`;
}
// Render a square card at full resolution regardless of the phone screen size.
export function paintCard(ctx,image,row,opts){
 const {company,day,value,place}=details(row,opts);
 ctx.fillStyle='#031b1a';ctx.fillRect(0,0,1200,1200);ctx.drawImage(image,0,0,1200,630);
 const line=(text,y,size,color,weight=700)=>{
  ctx.font=weight+' '+size+'px system-ui, sans-serif';ctx.fillStyle=color;
  const chars=Array.from(text);
  if(ctx.measureText(text).width>1088){
   while(chars.length&&ctx.measureText(chars.join('')+'…').width>1088)chars.pop();
   text=chars.join('')+'…';
  }
  ctx.fillText(text,56,y);
 };
 line(company,735,64,'#fffef2');
 line(day+'   ·   '+place,813,44,'#c1fa60');
 ctx.fillStyle='#32514a';ctx.fillRect(56,870,1088,3);
 line('FOUNDER VALUE',959,38,'#bad2c9');
 let size=124;
 while(size>44){ctx.font='700 '+size+'px system-ui, sans-serif';if(ctx.measureText(value).width<=1088)break;size-=4}
 line(value,1107,size,'#fffef2');
}
async function saveCard(row,opts){
 const image=new Image();image.src=cover;await image.decode();
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1200;
 paintCard(canvas.getContext('2d'),image,row,opts);
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
 if(!blob)throw Error('Could not create image');
 const link=document.createElement('a');
 link.href=URL.createObjectURL(blob);link.download='founders-league.png';
 document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}
export async function runShare(kind,row,opts={},nav=globalThis.navigator){
 if(kind==='save'){
  try{await saveCard(row,opts);return ''}catch{return 'Could not save the card. You can still copy the message.'}
 }
 const l=shareLinks(row,opts);
 if(kind==='native'&&typeof nav?.share==='function'){
  try{await nav.share({title:'Startup Manager Founders League',text:l.text,url:l.url});return ''}
  catch(e){return e?.name==='AbortError'?'':'Sharing unavailable. Try Copy message.'}
 }
 if(kind!=='copy')return '';
 try{await nav.clipboard.writeText(l.text+' '+l.url);return 'Message copied. Paste it anywhere.'}
 catch{return 'Select the message above and copy it.'}
}
