import {metrics,advisor,advisorActions} from './engine.js';

// Deterministic game advisor. No LLM, special rewards or automatic mutations.
export function chiefBrief(s){
 const m=metrics(s),a=advisor(s),critical=s.messages.find(x=>x.critical&&!x.resolved&&!x.archived&&x.choices?.length),meeting=s.deal?.status==='active';
 const first=s.day<7,early=s.day<30;
 const steps=[
  {id:'hq',page:'home',title:'Read the room',detail:'Inspect cash, recurring costs, ownership and runway before spending.'},
  {id:'inbox',page:'inbox',title:'Meet your chief of staff',detail:'Read critical decisions and use Mira’s actionable recommendations.'},
  {id:'people',page:'talent',title:'Build the right team',detail:'Compare skills, salary and equity. Payroll is recurring.'},
  {id:'product',page:'products',title:'Know what you sell',detail:'Review product progress, quality, pricing and reliability.'},
  {id:'sales',page:'sales',title:'Win your first customers',detail:'Work the pipeline and negotiate without sacrificing margins.'},
  {id:'league',page:'competitors',title:'Measure the results',detail:'Compare performance and inspect the league. Advance time when ready.'}
 ];
 let headline=first?'Your first day starts here.':a.title;
 let message=first?'I’m Mira, your chief of staff. I’ll explain what matters, suggest actions and help you navigate the company. You make every decision.':a.text;
 let page=first?'inbox':a.actionPage;
 if(critical){headline='A decision needs your attention.';message='Resolve the critical inbox decision before advancing time. Read its consequences and choose your response.';page='inbox'}
 if(meeting){headline='We are in a live negotiation.';message='Finish or leave the meeting before taking another management action. Review the current offer, confidence and transcript.';page='sales'}
 if(s.ended){headline='Your career has concluded.';message='Review your outcome and compare strategies in a practice career.';page='competitors'}
 const actions=meeting||critical||s.ended?[]:advisorActions(s).map(({key,label,hint})=>({key,label,hint}));
 return {headline,message,page,phase:first?'Launch week':early?'First month':'Growth phase',day:s.day,cash:m.cash,runway:m.burn>0&&Number.isFinite(m.runway)?Math.max(0,m.runway):null,steps,actions,critical:!!critical,meeting};
}
