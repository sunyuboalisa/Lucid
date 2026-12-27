import {useEffect,useState,useRef} from 'react'
import type {Table} from 'dexie'
import type {Entry} from './main'
import {syncDav,type Settings} from './dav'
import {clearSecret,readSecret,storeSecret} from './credentials'

export type Preferences=Omit<Settings,'password'>&{auto:boolean,remember:boolean}
const key='dav.preferences'
function load():Preferences{
 const saved=localStorage.getItem(key)
 return saved?JSON.parse(saved):{address:localStorage.getItem('dav.url')||'',user:localStorage.getItem('dav.user')||'',auto:false,remember:false}
}
function message(e:unknown){
 return e instanceof TypeError?'地址或响应格式异常':String(e).replace(/^Error: /,'')
}

export function useDav(table:Table<Entry,number>){
 const [prefs,setPrefs]=useState(load)
 const [status,setStatus]=useState('')
 const [busy,setBusy]=useState(false)
 const running=useRef(false)
 const schedule=useRef(()=>{})
 const generation=useRef(0)

 async function execute(config:Preferences,password:string,action:'check'|'save'|'sync'|'auto'){
  if(running.current)throw Error('正在同步，请稍候')
  running.current=true
  setBusy(true)
  const version=generation.current
  try{
   const {address,user,remember,auto}=config
   const isSaving=action==='save'||action==='sync'
   if(isSaving){
    if(remember&&password)await storeSecret({address,user,password})
    if(!remember&&prefs.remember)await clearSecret()
    localStorage.setItem(key,JSON.stringify(config))
    localStorage.removeItem('dav.url')
    localStorage.removeItem('dav.user')
    setPrefs(config)
    setStatus('')
   }
   if(action==='save')return address?(auto?'已保存，将自动同步':'配置已保存'):'已取消配置'
   if(!password&&remember)password=await readSecret(config)
   const result=await syncDav({address,user,password},action==='check'?undefined:table)
   if(action!=='check'){
    const stamp=new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})
    setStatus(version===generation.current?'上次同步 '+stamp:'有新记录待同步')
   }
   return result
  }catch(e){
   if(action!=='check')setStatus('失败 · '+message(e))
   throw Error(message(e))
  }finally{
   running.current=false
   setBusy(false)
  }
 }
 useEffect(()=>{
  const update=(e:StorageEvent)=>{if(e.key===key||e.key===null){setPrefs(load());setStatus('')}}
  window.addEventListener('storage',update)
  return ()=>window.removeEventListener('storage',update)
 },[])
 useEffect(()=>{
  if(!prefs.auto||!prefs.address)return
  let timer:number
  function trigger(delay=400){
   clearTimeout(timer)
   timer=window.setTimeout(()=>{
    if(running.current){trigger(2000);return}
    if(!navigator.onLine){setStatus('离线，联网后重试');return}
    if(JSON.stringify(load())!==JSON.stringify(prefs))return
    execute(prefs,'','auto').catch(()=>{})
   },delay)
  }
  schedule.current=()=>trigger(3000)
  const visible=()=>{if(document.visibilityState==='visible')trigger()}
  const online=()=>trigger()
  const interval=window.setInterval(visible,300000)
  document.addEventListener('visibilitychange',visible)
  window.addEventListener('online',online)
  window.addEventListener('focus',visible)
  trigger()
  return ()=>{
   clearTimeout(timer);clearInterval(interval)
   schedule.current=()=>{}
   window.removeEventListener('online',online)
   window.removeEventListener('focus',visible)
   document.removeEventListener('visibilitychange',visible)
  }
 },[prefs])
 function changed(){
  generation.current++
  if(prefs.address)setStatus('有新记录待同步')
  schedule.current()
 }
 return {prefs,status,busy,execute,changed}
}

