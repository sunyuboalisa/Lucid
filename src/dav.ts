import type {Entry} from './main'
import type {Table} from 'dexie'

export type Settings={address:string,user:string,password:string}
const invoke=(window as any).__TAURI__?.core.invoke
const query='<?xml version="1.0"?><d:propfind xmlns:d="DAV:"><d:prop><d:resourcetype/></d:prop></d:propfind>'
const encoder=new TextEncoder()

function canonical(x:Entry){
 const {id,kind,title,status,next,block,body,time}=x
 if(!id||![id,kind,title,status,next,block,body].every(s=>typeof s==='string')||
 !Number.isSafeInteger(time)||time<0||time>8640000000000000)throw Error('远端记录格式异常')
 return JSON.stringify({id,kind,title,status,next,block,body,time})
}
async function hash(data:string){
 const digest=await crypto.subtle.digest('SHA-256',encoder.encode(data))
 return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
}
async function filename(data:string){
 return 'lucid-v1-'+await hash(data)+'.json'
}
async function localRelay(root:URL){
 if(invoke||!['127.0.0.1','localhost','[::1]'].includes(location.hostname)||root.protocol!=='https:')return ''
 try{
  const response=await fetch('/__lucid_dav/service',{headers:{'X-Lucid-Client':'1'},credentials:'omit',redirect:'error',cache:'no-store'})
  const id=await hash(root.href)
  if(response.ok&&(await response.text())===id)return id
 }catch{ /* Standalone deployments can still use WebDAV with CORS. */ }
 return ''
}
export async function syncDav(config:Settings,table?:Table<Entry,number>){
 let root:URL
 try{root=new URL(config.address.trim())}catch{throw Error('请输入完整的 WebDAV 目录地址')}
 if(!['http:','https:'].includes(root.protocol)||root.username||root.password||root.search||root.hash)
  throw Error('请填写 HTTP 或 HTTPS 目录地址，不含账号、密码、查询参数或片段')
 if(!root.pathname.endsWith('/'))root.pathname+='/'
 if(!invoke&&location.protocol==='https:'&&root.protocol==='http:')throw Error('HTTPS 网页请使用 HTTPS WebDAV 地址')
 if(config.password&&!config.user)throw Error('请填写用户名')
 const relay=await localRelay(root)
 const auth=config.user?'Basic '+btoa(String.fromCharCode(...encoder.encode(config.user+':'+config.password))):''
 async function request(method:string,name='',body=''){
  const url=root.href+name
  let code:number,data:string
  if(invoke){
   ;[code,data]=await invoke('dav',{method,url,auth,body})
  }else{
   const headers:Record<string,string>={}
   if(relay){headers['X-Lucid-Client']='1';headers['X-Lucid-Directory']=relay}
   if(auth)headers.Authorization=auth
   if(method==='PROPFIND'){headers.Depth='1';headers['Content-Type']='application/xml'}
   if(method==='PUT')headers['Content-Type']='application/json'
   try{
    const response=await fetch(relay?'/__lucid_dav/'+name:url,{method,headers,body:body||undefined,signal:AbortSignal.timeout(25000),
     credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'})
    code=response.status;data=await response.text()
   }catch{throw Error('浏览器连接失败，请检查网络、HTTPS 证书、重定向及跨域设置（CORS）')}
  }
  if(code===401||code===403)throw Error('认证失败或权限不足（'+code+'）')
  if(relay&&code===502)throw Error('本地转发无法连接 WebDAV，请检查网络、代理及证书')
  if(code===404)throw Error('未找到目录或文件，请检查路径并预先创建专用目录')
  if(code<200||code>=300)throw Error(method+' 请求失败（'+code+'）')
  return data
 }
 const xml=new DOMParser().parseFromString(await request('PROPFIND','',query),'application/xml')
 if(xml.documentElement.localName!=='multistatus'||!xml.getElementsByTagNameNS('DAV:','collection').length)
  throw Error('未识别到 WebDAV 目录，请确认填写的是目录地址')
 const remote=new Set<string>()
 for(const href of Array.from(xml.getElementsByTagNameNS('DAV:','href'))){
  const name=(href.textContent||'').trim().split('/').pop()!
  if(/^lucid-v1-[0-9a-f]{64}\.json$/.test(name))remote.add(name)
 }
 if(!table)return '目录可读取，找到 '+remote.size+' 条记录。未测试写入。'
 if(!crypto.subtle)throw Error('同步需要 HTTPS 或 localhost 环境')
 const local=new Map<string,string>()
 for(const x of await table.toArray()){
  const data=canonical(x)
  local.set(await filename(data),data)
 }
 const incoming:Entry[]=[]
 for(const name of remote){
  if(local.has(name))continue
  const data=canonical(JSON.parse(await request('GET',name)))
  if(await filename(data)!==name)throw Error('记录校验失败，已停止同步')
  incoming.push(JSON.parse(data))
 }
 if(incoming.length)await table.db.transaction('rw',table,async()=>{
  const known=new Set((await table.toArray()).map(canonical))
  await table.bulkAdd(incoming.filter(x=>!known.has(canonical(x))))
 })
 let sent=0
 for(const [name,data] of local){
  if(remote.has(name))continue
  await request('PUT',name,data)
  sent++
 }
 return '同步完成 · 上传 '+sent+' 条，下载 '+incoming.length+' 条'
}
