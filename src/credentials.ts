import Dexie from 'dexie'
import type {Settings} from './dav'

const invoke=(window as any).__TAURI__?.core.invoke
export const native=!!invoke
const vault=new Dexie('lucid-local-credentials')
vault.version(1).stores({secrets:''})
const secrets=vault.table<{key:CryptoKey,iv:Uint8Array<ArrayBuffer>,bytes:ArrayBuffer},string>('secrets')
const encode=new TextEncoder()
const slot='webdav'
type Identity=Pick<Settings,'address'|'user'>
const binding=(x:Identity)=>JSON.stringify([x.address,x.user])

export async function storeSecret(config:Settings){
 const value=JSON.stringify({for:binding(config),password:config.password})
 if(native)return invoke('dav_secret',{operation:'save',value})
 if(!crypto.subtle)throw Error('保存密码需要 HTTPS 或 localhost')
 const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encode.encode(value))
 await secrets.put({key,iv,bytes},slot)
}

export async function readSecret(config:Identity):Promise<string>{
 let value:string|null
 if(native)value=await invoke('dav_secret',{operation:'load'})
 else{
  const record=await secrets.get(slot)
  value=record?new TextDecoder().decode(await crypto.subtle.decrypt(
   {name:'AES-GCM',iv:record.iv},record.key,record.bytes)):null
 }
 if(value){
  const saved=JSON.parse(value)
  if(saved.for===binding(config)&&saved.password)return saved.password
 }
 throw Error('未找到匹配的密码，请重新输入')
}

export async function clearSecret(){
 if(native)await invoke('dav_secret',{operation:'clear'})
 else await secrets.delete(slot)
}

