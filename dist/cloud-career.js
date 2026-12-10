import {validate} from './engine.js?v=2.1.2';
import {loadAuto,autoSave,saveSlot,slots} from './persistence.js';

// Keep the overwritten career in the existing Load career list before changing the autosave.
export function installCloudCareer(state){
 if(state?.warRoom||!validate(state).ok)throw Error('The cloud career could not be validated. Your local career was not replaced.');
 const current=loadAuto();
 if(current){
  const backup=saveSlot(current,`${current.company.name} · before cloud restore`);
  if(!backup.ok||!slots().some(s=>s.id===backup.item.id&&s.state?.id===current.id&&s.state?.day===current.day))
   throw Error('Could not back up the local career. Nothing was replaced.');
 }
 if(!autoSave(state))throw Error('Could not write the cloud career to this device. The local career was not replaced.');
}
