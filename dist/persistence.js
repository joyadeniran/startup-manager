const PREFIX='startup-manager-2027:';
const VERSION=1;
export function readStorage(key,fallback=null){try{const v=localStorage.getItem(PREFIX+key);return v?JSON.parse(v):fallback;}catch{return fallback;}}
export function writeStorage(key,value){try{localStorage.setItem(PREFIX+key,JSON.stringify(value));return true;}catch{return false;}}
export function autoSave(state){return writeStorage('autosave',{version:VERSION,savedAt:new Date().toISOString(),state});}
export function loadAuto(){const save=readStorage('autosave');return save?.version===VERSION&&save?.state?.company?save.state:null;}
export function slots(){return readStorage('slots',[]);}
export function saveSlot(state,name){let list=slots();const item={id:Date.now().toString(36),name:name||state.company.name,day:state.day,company:state.company.name,founder:state.founder.name,savedAt:new Date().toISOString(),state:JSON.parse(JSON.stringify(state))};list.unshift(item);list=list.slice(0,8);return {ok:writeStorage('slots',list),item};}
export function loadSlot(id){const s=slots().find(x=>x.id===id);return s?JSON.parse(JSON.stringify(s.state)):null;}
export function deleteSlot(id){return writeStorage('slots',slots().filter(x=>x.id!==id));}
export function exportSave(state){const blob=new Blob([JSON.stringify({format:'startup-manager-2027',version:VERSION,savedAt:new Date().toISOString(),state},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`${state.company.name.replace(/[^a-z0-9]+/gi,'-').toLowerCase()}-day-${state.day}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
export async function importSave(file){if(!file||file.size>20*1024*1024)throw new Error('Choose a Startup Manager save smaller than 20 MB.');const raw=JSON.parse(await file.text());if(raw.format!=='startup-manager-2027'||raw.version!==VERSION||!raw.state?.company||!raw.state?.founder||!Number.isFinite(raw.state.day))throw new Error('This file is not a compatible Startup Manager 2027 save.');const s=raw.state;for(const key of ['employees','talent','products','leads','competitors','messages','news','history','ledger','capTable'])if(!Array.isArray(s[key]))throw new Error(`Save file is missing ${key}.`);if(JSON.stringify(raw).includes('"__proto__"'))throw new Error('Invalid save data.');return s;}
