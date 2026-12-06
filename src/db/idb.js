const DB_NAME='type_forge_db_v1'
const DB_VERSION=1
const STORES=['designer_profile','font_library','glyph_projects','specimens_boards','offline_sync_queue']
let databasePromise
export function openVault(){
  if(!('indexedDB' in globalThis))return Promise.reject(new Error('IndexedDB is unavailable in this browser.'))
  if(databasePromise)return databasePromise
  databasePromise=new Promise((resolve,reject)=>{
    const request=indexedDB.open(DB_NAME,DB_VERSION)
    request.onupgradeneeded=()=>{const db=request.result
      for(const name of STORES){if(!db.objectStoreNames.contains(name)){if(name==='offline_sync_queue')db.createObjectStore(name,{keyPath:'id',autoIncrement:true});else db.createObjectStore(name,{keyPath:'id'})}}
    }
    request.onsuccess=()=>resolve(request.result)
    request.onerror=()=>reject(request.error||new Error('Could not open the local design vault.'))
    request.onblocked=()=>reject(new Error('The design vault upgrade is blocked by another tab.'))
  })
  return databasePromise
}
export async function saveRecord(store,record){
  const db=await openVault()
  if(!STORES.includes(store))throw new Error(`Unknown vault store: ${store}`)
  return new Promise((resolve,reject)=>{const tx=db.transaction(store,'readwrite');tx.objectStore(store).put(record);tx.oncomplete=()=>resolve(record);tx.onerror=()=>reject(tx.error||new Error('Vault write failed.'));tx.onabort=()=>reject(tx.error||new Error('Vault write was aborted.'))})
}
export async function getRecord(store,key){
  const db=await openVault()
  return new Promise((resolve,reject)=>{const request=db.transaction(store,'readonly').objectStore(store).get(key);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error||new Error('Vault read failed.'))})
}
export async function listRecords(store){
  const db=await openVault()
  return new Promise((resolve,reject)=>{const request=db.transaction(store,'readonly').objectStore(store).getAll();request.onsuccess=()=>resolve(request.result||[]);request.onerror=()=>reject(request.error||new Error('Vault read failed.'))})
}
export async function enqueueSync(type,payload){return saveRecord('offline_sync_queue',{type,payload,createdAt:Date.now(),retries:0,status:'pending'})}
