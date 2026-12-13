// Founders League action contract, shared by the browser and the league server.
// The browser turns whatever the solo screens send into one canonical payload;
// the server accepts only that canonical shape. The engine still owns every rule
// (costs, cooldowns, eligibility); these checks only bound types and sizes.
export const HORIZON=90;

const text=(max=100)=>x=>typeof x==='string'&&x.trim().length>0&&x.length<=max&&!/[\u0000-\u001f\u007f]/.test(x);
const range=(min,max)=>x=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const whole=(min,max)=>x=>Number.isInteger(x)&&x>=min&&x<=max;
const oneOf=(...xs)=>x=>xs.includes(x);
const id=text(100);
const nullableId=x=>x===null||id(x);

export const FACILITIES=Object.freeze(['engineering','sales','operations','boardroom','infrastructure','workspace','training']);
export const STRATEGIES=Object.freeze(['Balanced','Balanced growth','Aggressive growth','Profitability first','Profitability','Product leadership']);
export const PRESS_STYLES=Object.freeze(['Transparent','Confident','Diplomatic','Humorous','Defensive','Aggressive']);
export const DEAL_TYPES=Object.freeze(['enterprise','investment','partnership','acquisition']);
export const TACTICS=Object.freeze(['value','listen','data','concede','firm','relationship','observe','break','delegate','walk']);

export const SCHEMAS=Object.freeze({
 hire:{id,salary:range(500,100000),equity:range(0,25)},
 scout:{id},train:{id},dismiss:{id},promote:{id},promise:{id},renew:{id},
 assign:{id,department:text(50)},
 improveProduct:{id},launch:{id},retireProduct:{id},
 setPrice:{id,price:range(5,10000)},
 buildProduct:{name:text(60),price:range(5,10000),budget:range(5000,1000000),complexity:oneOf(1,2,3)},
 campaign:{channel:text(50),budget:range(250,1000000),duration:range(7,180)},
 setBudget:{key:text(40),value:range(0,1000000)},
 advanceLead:{id},infrastructure:{},compliance:{},research:{},
 upgradeFacility:{facility:oneOf(...FACILITIES)},
 boardStrategy:{strategy:oneOf(...STRATEGIES)},
 borrow:{amount:range(1000,1000000)},repay:{amount:range(.01,1000000000)},
 dividend:{amount:range(1,1000000000)},
 expand:{location:text(60)},
 partnership:{id},acquire:{id},
 press:{style:oneOf(...PRESS_STYLES),response:x=>x===''||text(500)(x)},
 rescueRound:{},windDown:{},
 resolveMessage:{id,choice:id},postponeMessage:{id},archiveMessage:{id},
 requestAdvice:{},applyAdvice:{messageId:nullableId,key:id},
 advance:{days:whole(1,HORIZON)},
 beginDeal:{type:oneOf(...DEAL_TYPES),targetId:nullableId},
 dealTurn:{tactic:oneOf(...TACTICS),concession:range(0,30)}
});

// Reading a message is presentation only and never reaches the server.
export const LOCAL_ONLY=Object.freeze(['readMessage']);

const numeric=v=>v===''||v===undefined||v===null?undefined:Number(v);
const title=v=>{const s=String(v??'').trim().toLowerCase();return s?s[0].toUpperCase()+s.slice(1):s};

// Map a solo-screen payload to the canonical ranked payload, or null when the action
// is not part of ranked play. `state` fills the same defaults the engine would use.
export function canonicalAction(type,p={},state=null){
 if(!Object.hasOwn(SCHEMAS,type))return null;
 const out={};
 switch(type){
  case 'hire':{const c=state?.talent?.find(x=>x.id===p.id);out.id=p.id;out.salary=numeric(p.salary)??c?.salary;out.equity=numeric(p.equity)??0;break}
  case 'assign':out.id=p.id;out.department=p.department;break;
  case 'setPrice':out.id=p.id;out.price=numeric(p.price);break;
  case 'buildProduct':out.name=String(p.name??'').trim();out.price=numeric(p.price);out.budget=numeric(p.budget);out.complexity=numeric(p.complexity)??1;break;
  case 'campaign':out.channel=String(p.channel||'Search advertising');out.budget=numeric(p.budget);out.duration=numeric(p.duration);break;
  case 'setBudget':out.key=p.key;out.value=numeric(p.value);break;
  case 'upgradeFacility':out.facility=p.facility||p.id;break;
  case 'boardStrategy':out.strategy=p.strategy||p.value||'Balanced growth';break;
  case 'borrow':case 'repay':case 'dividend':out.amount=numeric(p.amount);break;
  case 'expand':out.location=p.location||p.value;break;
  case 'press':out.style=title(p.style||'Transparent');out.response=String(p.response||p.text||'').trim().slice(0,500);break;
  case 'resolveMessage':out.id=p.id;out.choice=p.choice;break;
  case 'applyAdvice':out.messageId=p.messageId||null;out.key=p.key;break;
  case 'advance':out.days=Math.round(numeric(p.days)??1);break;
  case 'beginDeal':out.type=p.type||'enterprise';out.targetId=p.targetId??p.id??null;break;
  case 'dealTurn':out.tactic=p.tactic||'observe';out.concession=numeric(p.concession)??0;break;
  default:for(const k of Object.keys(SCHEMAS[type]))out[k]=p[k];
 }
 return {type,payload:out};
}

// True when every schema field is present and valid and no other field is sent.
export function validPayload(type,payload){
 const schema=SCHEMAS[type];if(!schema||!payload||typeof payload!=='object'||Array.isArray(payload))return false;
 const keys=Object.keys(schema);
 if(Object.keys(payload).some(k=>!keys.includes(k)))return false;
 return keys.every(k=>Object.hasOwn(payload,k)&&schema[k](payload[k]));
}
