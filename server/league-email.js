import {reject} from './league-rules.js';

// Organizer-only email to one preconfigured verified recipient.
// No invite credentials, arbitrary recipients or user content are emailed.
export function emailSettings(env){
 const from=env.LEAGUE_EMAIL_FROM,to=env.LEAGUE_EMAIL_TO,origin=env.LEAGUE_PUBLIC_ORIGIN;
 const valid=x=>typeof x==='string'&&x.length<=254&&/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(x);
 if(!env.EMAIL?.send||!valid(from)||!valid(to))reject(503,'Email delivery is not configured. Verify sender and recipient in Cloudflare first.');
 let url;try{url=new URL(origin)}catch{reject(503,'Set the official HTTPS game origin.')}
 if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash)reject(503,'Set an HTTPS origin without a path.');
 return {from,to,url:url.origin+'/league.html'};
}
export async function sendLeagueEmail(env,kind){
 const {from,to,url}=emailSettings(env);
 const subject=kind==='test'?'Startup Manager · email connection test':'Founders League · invitation issued';
 const text=kind==='test'?'Mira here. Your Startup Manager email connection has accepted a test message. Game: '+url:'Mira here. A new official Founders League invitation was created. Use the organizer console to share its private code directly with the intended participant. Game: '+url;
 try{const r=await env.EMAIL.send({from,to,subject,text});return {accepted:true,messageId:r?.messageId||null}}
 catch{reject(502,'Email provider did not accept the message. Check verified addresses and sending configuration.')}
}
