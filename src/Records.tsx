import {useState} from 'react'
import type {Entry} from './main'

export function Excerpt({text}:{text:string}){
 const [open,toggle]=useState(false)
 const chars=Array.from(text)
 const brief=chars.slice(0,100).join('').split('\n').slice(0,4).join('\n')
 if(!text)return null
 return <div className="excerpt">
  <p>{open||brief===text?text:brief+'…'}</p>
  {brief!==text&&<button aria-expanded={open} onClick={()=>toggle(!open)}>{open?'收起正文':'展开全文'}</button>}
 </div>
}

function dayLabel(d:Date,today:Date){
 const yesterday=new Date(today.getFullYear(),today.getMonth(),today.getDate()-1)
 if(d.toDateString()===today.toDateString())return '今天'
 if(d.toDateString()===yesterday.toDateString())return '昨天'
 return d.toLocaleDateString('zh-CN',{year:d.getFullYear()===today.getFullYear()?undefined:'numeric',month:'long',day:'numeric',weekday:'short'})
}

export function Journal({items,today,all=false}:{items:Entry[],today:Date,all?:boolean}){
 const days=new Map<string,Entry[]>()
 const seen=new Set<string>()
 for(const item of items){
  const day=dayLabel(new Date(item.time),today)
  const key=day+'-'+item.id
  if(!all&&seen.has(key))continue
  if(!all&&seen.size>=8)break
  seen.add(key)
  if(!days.has(day))days.set(day,[])
  days.get(day)!.push(item)
 }
 if(!items.length&&!all)return <p className="quiet">还没有回顾，写下一件值得记住的事吧。</p>
 return <div className="journal">{Array.from(days,([day,rows])=>
  <section key={day}>
   <h3 className="subhead">{day}</h3>
   {rows.map(x=><article key={x.seq}>
    <div className="stamp"><time>{new Date(x.time).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})}</time>
    <span>{x.kind==='事务'?x.status:x.kind}</span></div>
    {x.title&&(all||x.kind==='事务'||x.kind==='周回顾')&&<b>{x.title}</b>}
    <Excerpt text={x.body}/>
    {x.block&&<p className="obstacle">阻碍 · {x.block}</p>}
    {x.next&&all&&<p>下一步 · {x.next}</p>}
   </article>)}
  </section>)}</div>
}
