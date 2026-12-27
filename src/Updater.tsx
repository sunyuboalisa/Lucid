import {useEffect, useRef, useState} from 'react'
import {Download, X} from 'lucide-react'
import {version} from '../package.json'

const invoke=(window as any).__TAURI__?.core.invoke
export const supportsUpdates=!!invoke && !/iPhone|iPad|Android/.test(navigator.userAgent)
export function Updater({requested,blocked}:{requested:number,blocked:boolean}){
 const dialog=useRef<HTMLDialogElement>(null)
 const [info,message]=useState('')
 const [available,setVersion]=useState('')
 const [installing,setInstalling]=useState(false)
 const checking=useRef(false)
 async function check(manual:boolean){
  if(checking.current||installing)return
  checking.current=true
  if(manual)message('正在检查更新…')
  try{
   const next=await invoke('desktop_update',{install:null})
   setVersion(next||'')
   message(next?'发现新版本 '+next:manual?'已是最新版本':'')
  }catch(e){if(manual)message(String(e))}
  finally{checking.current=false}
 }
 useEffect(()=>{
  const timer=window.setTimeout(()=>check(false),2000)
  const interval=window.setInterval(()=>check(false),6*3600000)
  return ()=>{clearTimeout(timer);clearInterval(interval)}
 },[])
 useEffect(()=>{if(requested)check(true)},[requested])
 useEffect(()=>{
  if(info&&!blocked&&!dialog.current?.open)dialog.current?.showModal()
 },[info,blocked])
 async function install(){
  setInstalling(true)
  try{
   await invoke('desktop_update',{install:available})
   message('已是最新版本')
  }catch(e){message(String(e))}
  finally{setInstalling(false);setVersion('')}
 }
 function dismiss(){dialog.current?.close();message('');setVersion('')}
 return <dialog ref={dialog} onCancel={e=>{e.preventDefault();if(!installing)dismiss()}}>
  <div className="heading"><h3>Lucid · {version}</h3><button aria-label="关闭更新" disabled={installing} onClick={dismiss}><X/></button></div>
  <p>{installing?'正在下载并验证更新…':info}</p>
  {available&&<>
   <p>安装后应用会重新启动，请先保存编辑中的内容。</p>
   <div className="tools">
    <button disabled={installing} onClick={dismiss}>稍后</button>
    <button disabled={installing} className="primary" onClick={install}><Download/>下载并安装</button>
   </div>
  </>}
 </dialog>
}

