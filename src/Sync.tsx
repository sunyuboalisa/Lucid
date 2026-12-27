import {useEffect,useRef,useState} from 'react'
import {X} from 'lucide-react'
import type {useDav} from './useDav'
import {native} from './credentials'

export function Sync({dav,close}:{dav:ReturnType<typeof useDav>,close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null)
 const {prefs,busy}=dav
 const [address,setAddress]=useState(prefs.address)
 const [user,setUser]=useState(prefs.user)
 const [password,setPassword]=useState('')
 const [remember,keep]=useState(prefs.remember)
 const [auto,enable]=useState(prefs.auto)
 const [msg,report]=useState('')
 const matched=prefs.remember&&address.trim()===prefs.address&&user===prefs.user
 useEffect(()=>{ref.current?.showModal()},[])
 function reset(){
  keep(false);enable(false);setPassword('')
 }
 async function run(action:'save'|'check'|'sync'){
  try{
   const url=address.trim()
   if(url){
    const target=new URL(url)
    if(!['http:','https:'].includes(target.protocol)||target.username||target.password||target.hash||target.search)
     throw Error('请使用不含凭据和参数的 HTTP 或 HTTPS 目录地址')
    if(password&&!user)throw Error('请填写用户名')
    if(remember&&!password&&!matched)throw Error('请输入需要保存的密码')
    if(auto&&password&&!remember)throw Error('自动同步需要勾选记住密码，或使用免密目录')
   }
   const result=await dav.execute({address:url,user:url?user:'',remember:!!url&&remember,auto:!!url&&auto},password,action)
   if(action!=='check'&&remember)setPassword('')
   report(result)
  }catch(e){report(e instanceof TypeError?'请检查目录地址':String(e).replace(/^Error: /,''))}
 }
 return <dialog ref={ref} className="dav" onCancel={close}>
  <div className="heading"><h3>WebDAV 同步</h3><button aria-label="关闭" onClick={close}><X/></button></div>
  <fieldset disabled={busy} onChange={()=>report('')}>
   <label>WebDAV 目录地址<input type="url" placeholder="https://example.com/dav/Lucid/" value={address} onChange={e=>{setAddress(e.target.value);reset()}}/></label>
   <label>用户名（可选）<input value={user} onChange={e=>{setUser(e.target.value);reset()}}/></label>
   <label>密码<input type="password" autoComplete="off" placeholder={remember&&matched?'已保存，留空继续使用':'免密目录可留空'} value={password} onChange={e=>setPassword(e.target.value)}/></label>
   <label className="option"><input type="checkbox" checked={remember} onChange={e=>{keep(e.target.checked);if(!e.target.checked&&user)enable(false)}}/>记住密码</label>
   <small>{!remember&&prefs.remember?'保存后将移除原密码。':native?'保存在系统凭据库。':'加密保存在此浏览器，仅在私人设备上启用。'}</small>
   <label className="option"><input type="checkbox" checked={auto} onChange={e=>enable(e.target.checked)}/>自动同步</label>
   <small>启用后，打开应用、回到前台、联网和修改记录后自动同步，前台每 5 分钟检查一次。全部记录会合并到指定目录，以明文 JSON 保存。</small>
   {/^http:/i.test(address.trim())&&<p role="alert">HTTP 会明文传输记录和凭据，建议使用 HTTPS。</p>}
   <p role="status">{busy?'处理中…':msg||dav.status}</p>
   <div className="tools"><button onClick={()=>run('save')}>保存配置</button>
    <button disabled={!address.trim()} onClick={()=>run('check')}>测试连接</button>
    <button className="primary" disabled={!address.trim()} onClick={()=>run('sync')}>立即同步</button></div>
  </fieldset>
 </dialog>
}
