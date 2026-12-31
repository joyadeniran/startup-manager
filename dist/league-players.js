const form=document.getElementById('load'),result=document.getElementById('result'),out=document.getElementById('out');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
form.onsubmit=async e=>{e.preventDefault();const input=form.elements.token,token=input.value.trim();input.value='';if(!token){result.textContent='Enter your organizer token.';return}
 result.textContent='Loading…';out.innerHTML='';
 try{const r=await fetch('./api/league/admin/registrations',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',body:'{}'});const j=await r.json().catch(()=>({}));if(!r.ok||!j.ok)throw Error(j.error||'Request failed.');
  const rows=(j.registrations||j.rows||[]).slice().sort((a,b)=>String(a.status).localeCompare(String(b.status)));
  const count=s=>rows.filter(x=>x.status===s).length;
  result.textContent=rows.length+' players: '+count('active')+' active, '+count('complete')+' finished.';
  out.innerHTML='<table class="players"><thead><tr><th>Status</th><th>Founder name</th><th>Company</th><th>Email</th><th>Entry</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+esc(x.status)+'</td><td>'+esc(x.alias)+'</td><td>'+esc(x.company)+'</td><td>'+esc(x.email)+'</td><td>'+esc(x.entryId)+'</td></tr>').join('')+'</tbody></table>';
 }catch(err){result.textContent=err.message||'Request failed.'}};
