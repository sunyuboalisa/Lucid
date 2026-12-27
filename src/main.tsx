import {Updater,supportsUpdates} from './Updater'
import {useDav} from './useDav'
import {Sync} from './Sync'
import {Landscape} from './Landscape'
import {Week} from './Week'
import {useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import Dexie from 'dexie'
import {Layers,Plus,ChevronRight,ArrowRight,HardDrive,Download,X,Feather,History,Check,Mountain} from 'lucide-react'
import './style.css'
import './records.css'
import {Journal,Excerpt} from './Records'

export type Entry={seq?:number,id:string,kind:string,title:string,status:string,next:string,block:string,body:string,time:number}
const db=new Dexie('lucid')
db.version(1).stores({entries:'++seq,id,time'})
const entries=db.table<Entry,number>('entries')
const states=['进行中','等待中','已搁置','已完成']
const prompts=['今天最值得推进的一件事是什么？','做决定前，还有哪个事实需要确认？','哪件事可以先花五分钟试一试？','最近有什么小进展值得记下来？','什么可以暂时放下？','哪次选择让你更了解自己？','今天最想给自己留出什么时间？']
const date=(time:number)=>new Date(time).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})
function blank(kind:string,title=''):Entry{
 return {id:crypto.randomUUID(),kind,title,status:states[0],next:'',block:'',body:'',time:0}
}
const pages = [['past','过去'],['now','现在'],['future','未来']] as const
function currentPage(){
 return pages.find(([key])=>location.hash==='#'+key)?.[0]??'now'
}
function App(){
 const [page,setPage]=useState(currentPage)
 useEffect(()=>{
  function navigate(){setPage(currentPage());show(false);window.scrollTo(0,0)}
  window.addEventListener('hashchange',navigate)
  return ()=>window.removeEventListener('hashchange',navigate)
 },[])
 const [log,setLog]=useState<Entry[]>([]),[draft,edit]=useState<Entry|null>(null)
 const [error,fail]=useState(''),[saving,busy]=useState(false),[today,setDay]=useState(new Date())
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
  const sub=Dexie.liveQuery(()=>entries.orderBy("time").reverse().toArray()).subscribe({next:setLog,error:()=>fail('无法读取本地存储，请检查浏览器权限。')})
  const timer=setInterval(()=>setDay(new Date()),60000)
  return ()=>{sub.unsubscribe();clearInterval(timer)}
 },[])
 useEffect(()=>{if(draft)dialog.current?.showModal()},[!!draft])
 const prompt=prompts[today.getDay()]
 const latest=Array.from(new Map([...log].reverse().map(x=>[x.id,x])).values()).sort((a,b)=>b.time-a.time)
 const tasks=latest.filter(x=>x.kind==='事务')
 const active=tasks.filter(x=>states.indexOf(x.status)<2)
 function start(x:Entry){edit({...x,seq:undefined})}
 async function save(draft:Entry|null,quick=false){
  if(!draft||saving)return
  busy(true)
  try{
   const {seq,...snapshot}=draft; await entries.add({...snapshot,title:draft.title.trim(),body:draft.body.trim(),time:Date.now()})
   dav.changed();if(quick)setText('');edit(null);fail('');
  }catch{fail('保存失败，请检查本地存储空间。')}
  finally{busy(false)}
 }
 function backup(){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(log,null,2)],{type:'application/json'}))
  a.download='Lucid-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 const task=draft?.kind==='事务'
 const [text,setText]=useState('')
 const [note,setNote]=useState(false)
 const [sync,openSync]=useState(false)
 const dav=useDav(entries)
 const [checks,requestCheck]=useState(0)
 const [more,show]=useState(false)
 const menu=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  if(!more)return
  function outside(e:Event){
   if(!menu.current?.contains(e.target as Node))show(false)
  }
  function escape(e:KeyboardEvent){
   if(e.key==='Escape'){
    show(false)
    menu.current?.querySelector('button')?.focus()
   }
  }
  document.addEventListener('pointerdown',outside)
  document.addEventListener('focusin',outside)
  document.addEventListener('keydown',escape)
  return ()=>{
   document.removeEventListener('pointerdown',outside)
   document.removeEventListener('focusin',outside)
   document.removeEventListener('keydown',escape)
  }
 },[more])
 const past=log.filter(x=>x.kind!=='未来方向')
 const notes=log.filter(x=>x.kind==='随手记')
 const unplanned=active.filter(x=>!x.next.trim())
 const steps=active.filter(x=>x.next.trim())
 const intention=log.find(x=>x.kind==='未来方向')
 function line(x:Entry){
  const done=x.status==='已完成'
  return <div className="line" key={x.id}>
   <button className="circle" disabled={saving} aria-label={(done?'恢复':'完成')+x.title}
    onClick={()=>save({...x,status:done?'进行中':'已完成'})}>{done&&<Check/>}</button>
   <button className="title" aria-label={x.title} onClick={()=>start(x)}>
    <span className="recordHead"><b>{x.title}</b><small className="badge" data-status={x.status}>{x.status}</small></span>
    {x.body&&<span className="progress">{x.body}</span>}
    {x.block&&<span className="obstacle">阻碍 · {x.block}</span>}
    {x.next&&!done&&<span className="next"><ArrowRight/>{x.next}</span>}
    <time>{date(x.time)} 更新</time>
   </button>
  </div>
 }
 return <main data-page={page}>
 <header><strong><img src="/lucid.svg" width="38" height="38" alt=""/>Lucid</strong>
 <div ref={menu} className="menu">
 <button onClick={()=>show(!more)} aria-expanded={more} aria-controls={more?'tools':undefined}>更多 <ChevronRight/></button>
 {more&&<section id="tools" className="tools" onClick={e=>{if((e.target as Element).closest("button"))show(false)}}>
 <button onClick={()=>start(blank('个人现状'))}>我的现状</button>
 <button onClick={()=>start(blank('个人认知'))}>个人认知</button>
 <button onClick={()=>start(blank('每日觉察',prompt))}>每日觉察</button>
 <button onClick={()=>openSync(true)}>WebDAV 同步</button>
 {supportsUpdates&&<button onClick={()=>requestCheck(n=>n+1)}>检查更新</button>}
 <button onClick={backup}><Download/>导出记录</button>
 </section>}
 </div></header>
 <nav aria-label="时间">
 {pages.map(([key,label])=><a key={key} href={'#'+key} aria-current={page===key?'page':undefined}>{label}</a>)}
 </nav><Landscape page={page} today={today}/>
 {error&&!draft&&<p role="alert">{error}</p>}
 {page==='past'&&<section className="period past">
 <div className="heading"><h2>回顾</h2><button onClick={()=>start(blank('回顾','回头看，我学到了什么？'))}>写回顾</button></div>
 <Week today={today} log={log} write={(title,previous)=>start(previous??blank("周回顾",title))}/>
 <Journal items={past} today={today}/>
 </section>}
 {page==='now'&&<section className="period now">
 <div className="heading"><h2>{note?'随手记':'正在做的事'}</h2><button className="switch" onClick={()=>setNote(!note)}>{note?<Layers/>:<Feather/>}{note?'返回事务':'随手记'}</button></div>
 
 <form className="quick" onSubmit={e=>{
  e.preventDefault()
  if(text.trim())save(note?{...blank('随手记'),body:text}:blank('事务',text),true)
 }}>
 <input aria-label="快速输入" placeholder={note?'写下一个想法…':'添加一件事…'} value={text} disabled={saving} onChange={e=>setText(e.target.value)}/>
 <button aria-label={note?'保存笔记':'添加事务'} disabled={saving||!text.trim()} className="primary">{note?<Check/>:<Plus/>}</button>
 </form>

 
 {!note&&!active.length&&<p className="quiet">暂无进行中的事务</p>}
 {!note&&active.map(line)}
 {!note&&tasks.length>active.length&&<details><summary>已完成与搁置 · {tasks.length-active.length}</summary>
 {tasks.filter(x=>!active.includes(x)).map(line)}</details>}
 {note&&!notes.length&&<p className="quiet">还没有随手记</p>}
 {note&&notes.map(x=><article className="paper" key={x.seq}><time>{date(x.time)}</time><Excerpt text={x.body}/></article>)}
  </section>
 }{page==='future'&&<section className="period future">
 <div className="heading"><h2>方向与下一步</h2><button onClick={()=>start(blank('未来方向','接下来，我想往哪个方向走？'))}>写方向</button></div>
 
 {intention?<blockquote><small>我的方向</small><Excerpt text={intention.body}/><time>{date(intention.time)}</time></blockquote>:
 <p className="quiet">还没写下方向。接下来，最想改变什么？</p>}
 {!!steps.length&&<h3 className="subhead">下一步</h3>}
 {steps.map((x,i)=><button className="step" key={x.id} onClick={()=>start(x)}>
  <em>{String(i+1).padStart(2,'0')}</em><span><small>{x.title}</small><b>{x.next}</b></span><ChevronRight/>
 </button>)}
 {!!unplanned.length&&<details className="unplanned"><summary>还没定下一步 · {unplanned.length}</summary>
 {unplanned.map(x=><button key={x.id} onClick={()=>start(x)}><Plus/>{x.title}</button>)}</details>}
 </section>}
 {page==='past'&&<details className="history"><summary>历史记录</summary>
 {log.length===0&&<p>还没有记录</p>}
 <Journal items={log} today={today} all/>
 </details>}
 {supportsUpdates&&<Updater requested={checks} blocked={!!draft||sync||dav.busy||saving||!!text}/>}
 <footer>{dav.prefs.address?<button onClick={()=>openSync(true)}>WebDAV · {dav.prefs.auto?'自动同步':'手动同步'} {dav.busy?'同步中…':dav.status}</button>:'仅保存在本机'}</footer>
 {sync&&<Sync dav={dav} close={()=>openSync(false)}/>}  {draft&&<dialog ref={dialog} onCancel={()=>edit(null)}><form onSubmit={e=>{e.preventDefault();save(draft)}}>
 <div className="heading"><h3>{task?(draft.time?'更新事务':'新建事务'):draft.kind}</h3><button type="button" aria-label="关闭" onClick={()=>edit(null)}><X/></button></div>
 {task?<><label>事务名称<input autoFocus required value={draft.title} onChange={e=>edit({...draft,title:e.target.value})}/></label>
 <label>状态<select value={draft.status} onChange={e=>edit({...draft,status:e.target.value})}>{states.map(s=><option key={s}>{s}</option>)}</select></label></>:<p>{draft.title}</p>}
 <label>{task?'当前进展':'记录内容'}<textarea autoFocus={!task} rows={task?3:6} placeholder={task?'这次推进了什么？':'写下一句话也可以…'} value={draft.body} onChange={e=>edit({...draft,body:e.target.value})}/></label>
 {task&&<><label>遇到的阻碍<input value={draft.block} onChange={e=>edit({...draft,block:e.target.value})}/></label><label>下一步<input value={draft.next} onChange={e=>edit({...draft,next:e.target.value})}/></label></>}
 {error&&<p role="alert">{error}</p>}
 <button className="primary" disabled={saving||!(task?draft.title:draft.body).trim()}><Check/>保存</button>
 {draft.time>0&&<details><summary>历史进展</summary>{log.filter(x=>x.id===draft.id).map((x,i)=><p key={i}>{date(x.time)} · {x.status} {x.body} {x.next}</p>)}</details>}
 </form></dialog>}
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
