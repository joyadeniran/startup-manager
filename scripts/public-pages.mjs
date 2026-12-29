// Apply only the league wording and common brand to the existing public documents.
// Keep the original corporate disclosures in one place. Check the generated pages
// during the offline build as well as when compiling Worker assets.
const rules='league-rules.html',privacy='privacy.html';
const pages=new Set([rules,privacy,'terms.html']);
const icon='<link rel="icon" href="./favicon.svg?v=2" type="image/svg+xml"><link rel="apple-touch-icon" href="./startup-180.png">';
const mark='<img class="sm-symbol" src="./brand.svg" alt="" width="26" height="23" style="vertical-align:middle;margin-right:8px">';
export function publicPage(name,buffer){
 if(!pages.has(name))return buffer;
 let s=buffer.toString('utf8')
  .replace('<link rel="icon" href="./favicon.svg">','\n'+icon)
  .replace('class="eyebrow">STARTUP MANAGER','class="eyebrow">'+mark+'STARTUP MANAGER')
  .replaceAll('Founder League','Founders League');
 if(name===rules){
  s=s.replace('Fill in the sign-up form with your full name as it appears on your bank account, your email address, your Nigerian mobile number and your state of residence.',
   'Use Google or email to enter. Add your full name, email address, Nigerian mobile number and state of residence.')
   .replace(/Prizes are cash, paid by bank transfer into a [^<]*?before payout\./,
    'Prizes are paid by bank transfer to an account in the winner&#x27;s own name. We contact winners directly about payment after the league closes.')
   .replace('a GTBank 737 account in that same name','a bank account in that same name');
 }
 if(name===privacy){
  s=s.replace('GTBank 737 account number','bank account number')
   .replace('Proof of identity and 737 account details','Proof of identity and bank account details')
   .replace('has its own switch beside Gameplay analytics.', 'has its own switch beside Gameplay analytics. On the league page these switches are under Privacy choices in the footer.')
   .replace('only so the Cloud saves page can show which account is signed in.',
    'to show which account is signed in and to fill in the email field if you choose to use it for the league. The league keeps the email you submit with your entry separately. If you enter with Google or link an existing run, we use a private recovery key and its hashed counterpart to reconnect your account to that run. Deleting your cloud account disables Google recovery. Your league entry, results and original recovery code remain separate.')
   .replace('Signing out removes it for that device, deleting your cloud account removes it everywhere,','Signing out clears the session email for that device, deleting your cloud account clears all session emails,');
 }
 if(!s.includes(icon)||!s.includes(mark)||/GTBank|\b737\b|Founder League/.test(s)
  ||(name===rules&&(!s.includes('Use Google or email')||!s.includes('contact winners directly')))
  ||(name===privacy&&!s.includes('disables Google recovery')))throw Error('Check the league disclosures in '+name);
 return Buffer.from(s);
}
