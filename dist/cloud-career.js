import {validate} from './engine.js?v=2.2.0-beta.5';
import {replaceActive} from './persistence.js?v=2.2.0-beta.5';
import {linkCareer} from './cloud-sync.js?v=2.2.0-beta.5';

// Install a downloaded cloud career as the active career. The career currently on this device is archived
// as an automatic backup in the same storage transaction; if that cannot be written, nothing changes.
export async function installCloudCareer(state,cloudRevision,accountId,{expectedRevision,expectedLink}={}){
 if(state?.warRoom||!validate(state).ok)throw Error('The cloud career could not be validated. Your local career was not replaced.');
 const r=await replaceActive(state,'Before loading cloud career',{expectedRevision});
 if(!r.ok)throw Error(r.code==='quota'?'This device is out of storage, so the local career could not be backed up. Nothing was replaced.':'Could not back up the local career. Nothing was replaced.');
 if(Number.isSafeInteger(cloudRevision))await linkCareer(state,cloudRevision,r.revision,accountId,expectedLink);
 return r;
}
