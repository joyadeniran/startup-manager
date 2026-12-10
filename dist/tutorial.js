// UI-only founder tutorial. No calls into the simulation engine or network.
const lessons=[
 {id:'hq',title:'Meet your headquarters',text:'Cash is money available now. Runway is how long it may last. Drag the 3D scene to look around; Reset restores the camera.',offline:{page:'home',mode:'overview',target:'.world-metrics'},ranked:{page:'hq',target:'.metrics'}},
 {id:'talent',title:'Find your first teammate',text:'Compare skills, salary and equity before making an offer. In Career, browse in both directions or open the full talent market. Hiring is optional.',offline:{page:'home',mode:'talent',target:'.candidate-pagination,.talent-card,.world-overlay'},ranked:{page:'people',target:'[data-form-act="hire"],.panel'}},
 {id:'product',title:'Make something customers want',text:'Quality and reliability affect adoption. Development uses budget and time; launch when ready. Read the product cards before investing.',offline:{page:'products',target:'.v-product-list,.v-stat-grid'},ranked:{page:'product',target:'.panel'}},
 {id:'sales',title:'Learn Deal Day',text:'Move leads through the pipeline. A negotiation has rounds, tactics and concessions. Enter only when you choose; inspect participants without leaving the meeting.',offline:{page:'home',mode:'sales',target:'.sales-card'},ranked:{page:'sales',target:'.panel'}},
 {id:'inbox',title:'Ask Mira before acting',text:'Review critical inbox decisions and actionable advice. Choosing a recommendation changes your company immediately; costs and later effects are explained first.',offline:{page:'inbox',target:'[data-action="requestAdvice"],.v-inbox,.game-main'},ranked:{page:'inbox',target:'[data-act="requestAdvice"],.panel'}},
 {id:'league',title:'Know your competition',text:'Career compares you with simulated rivals. Founder League compares human-managed companies using server-confirmed performance. Never confuse the two.',offline:{page:'home',mode:'market',target:'.market-card'},ranked:{page:'league',target:'.panel'}},
 {id:'time',title:'You control the clock',text:'Choose a time step and advance only when ready. The simulation applies payroll, revenue, development and events. Ranked careers end after 90 game days.',offline:{page:'home',mode:'overview',target:'.world-continue'},ranked:{page:'hq',target:'.toolbar .actions'}}
];
export const TOUR_LENGTH=lessons.length;
const validStatus=new Set(['new','active','paused','done']);
export function normalizeTour(x){return {status:validStatus.has(x?.status)?x.status:'new',index:Number.isInteger(x?.index)?Math.max(0,Math.min(TOUR_LENGTH-1,x.index)):0}}
export function tutorialStep(index,mode){const l=lessons[normalizeTour({index}).index];return {...l,...l[mode==='ranked'?'ranked':'offline']}}
export function transitionTour(state,command){const s=normalizeTour(state);switch(command){case 'start':return {status:'active',index:s.status==='paused'||s.status==='active'?s.index:0};case 'next':return s.status!=='active'?s:s.index===TOUR_LENGTH-1?{status:'done',index:s.index}:{status:'active',index:s.index+1};case 'back':return s.status==='active'?{status:'active',index:Math.max(0,s.index-1)}:s;case 'pause':return {...s,status:'paused'};case 'reset':return {status:'new',index:0};default:return s}}
export function tourStore(mode,id,storage){const key='sm27:mira-tour-v1:'+mode+':'+String(id);let memory={status:'new',index:0};const disk=()=>storage===undefined?globalThis.localStorage:storage;try{memory=normalizeTour(JSON.parse(disk()?.getItem(key)||'null'))}catch{}
 return {get state(){return {...memory}},apply(command){memory=transitionTour(memory,command);try{disk()?.setItem(key,JSON.stringify(memory))}catch{}return {...memory}}}
}
export function tourLabel(s){return s.status==='paused'||s.status==='active'?'Resume quick tour':s.status==='done'?'Replay quick tour':'Start quick tour'}
export const SETUP_HINTS=Object.freeze({
 founderName:'Your in-game identity. A nickname is fine.',
 companyName:'Choose a company name you want to build under.',
 industry:'Changes your market, product economics and customer demand.',
 location:'Affects costs, market conditions and the 3D district.',
 businessModel:'Choose the way your company earns revenue.',
 capital:'More starting cash gives you room to experiment. These are simulated dollars.',
 cofounders:'More co-founders means less founder ownership.',
 difficulty:'First-time Founder is a good place to learn.',
 seed:'Keep the default for a familiar world; reuse a seed to compare strategies.'
});
export const JOIN_HINTS=Object.freeze({
 code:'Ask your organizer for a private code. Returning founders use the same code; never share it publicly.',
 alias:'New players: your public founder alias is shown in the league. A real name is not required.',
 company:'New players: pick your fictional startup name. Ranked starting economics are fixed.',
 consent:'Required for a new entry. Only the alias, company name and approved game metrics appear in public standings.'
});
export function attachFieldHints(form,hints){if(!form)return;for(const [name,text] of Object.entries(hints)){const field=form.elements.namedItem(name);if(!field?.parentElement||field.dataset.miraHint)continue;const hint=form.ownerDocument.createElement('small');hint.className='mira-field-hint';hint.id='mira-hint-'+form.id+'-'+name;hint.textContent=text;field.dataset.miraHint='1';field.setAttribute('aria-describedby',[field.getAttribute('aria-describedby'),hint.id].filter(Boolean).join(' '));if(field.type==='checkbox')field.parentElement.insertAdjacentElement('afterend',hint);else field.insertAdjacentElement('afterend',hint)}}
function element(doc,tag,className,text){const el=doc.createElement(tag);if(className)el.className=className;if(text)el.textContent=text;return el}
export function clearTour(root){if(!root)return;root.querySelectorAll('.mira-tour-rail').forEach(x=>x.remove());root.querySelectorAll('.mira-tour-target').forEach(x=>x.classList.remove('mira-tour-target'));root.classList.remove('mira-tour-active')}
export function showTour(root,state,mode,onCommand,{suspended=false}={}){
 clearTour(root);if(state.status!=='active')return;
 const doc=root.ownerDocument,step=tutorialStep(state.index,mode),rail=element(doc,'aside','mira-tour-rail');rail.setAttribute('aria-label','Mira quick tutorial');rail.dataset.step=step.id;
 const text=element(doc,'div','mira-tour-copy'),eyebrow=element(doc,'small','mira-tour-eyebrow','MIRA · QUICK TOUR '+(state.index+1)+' / '+TOUR_LENGTH),title=element(doc,'strong','mira-tour-title',suspended?'Finish your active meeting first':step.title),message=element(doc,'p','mira-tour-message',suspended?'Your current negotiation stays open. Resume the tutorial when the meeting ends.':step.text);text.append(eyebrow,title,message);
 const meter=element(doc,'div','mira-tour-meter');meter.setAttribute('role','progressbar');meter.setAttribute('aria-label','Tutorial progress');meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax',String(TOUR_LENGTH));meter.setAttribute('aria-valuenow',String(state.index+1));for(let i=0;i<TOUR_LENGTH;i++){const mark=element(doc,'i',i<=state.index?'is-seen':'');meter.append(mark)}text.append(meter);
 const controls=element(doc,'div','mira-tour-controls');const button=(command,label,disabled=false)=>{const b=element(doc,'button',command==='next'?'mira-tour-next':'',label);b.type='button';b.dataset.tourCommand=command;b.disabled=disabled;b.addEventListener('click',()=>onCommand(command));controls.append(b)};
 button('back','Back',state.index===0||suspended);button('show','Show me',suspended);button('next',state.index===TOUR_LENGTH-1?'Finish':'Next →',suspended);button('pause','Skip / pause');rail.append(text,controls);
 root.classList.add('mira-tour-active');if(mode==='ranked'){const anchor=root.querySelector('.toolbar');if(anchor)anchor.insertAdjacentElement('afterend',rail);else root.prepend(rail)}else root.append(rail);
 if(!suspended){const targets=Array.from(root.querySelectorAll(step.target));const target=targets.find(x=>x.getClientRects().length&&x.getBoundingClientRect().width>0&&x.getBoundingClientRect().height>0);target?.classList.add('mira-tour-target')}
}
export function revealTourTarget(root){const e=root.querySelector('.mira-tour-target');if(e)e.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});return !!e}
