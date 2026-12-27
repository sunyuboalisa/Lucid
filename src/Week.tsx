import {useState} from 'react'
import type {Entry} from './main'

function shift(d:Date,n:number){
 return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n)
}
const short=(d:Date)=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join('.')
const day=(t:number)=>'周'+'日一二三四五六'[new Date(t).getDay()]

export function Week({log,today,write}:{log:Entry[],today:Date,write:(title:string,previous?:Entry)=>void}){
 const [offset,select]=useState(0)
 const monday=shift(today,-((today.getDay()+6)%7)+offset*7)
 const end=shift(monday,7)
 const range=short(monday)+' – '+short(shift(monday,6))
 const title=range+' 周回顾'
 const review=log.find(x=>x.kind==='周回顾'&&x.title===title)
 const rows=log.filter(x=>x.time>=+monday&&x.time<+end&&x.kind!=='周回顾'&&x.kind!=='未来方向')
 const groups=new Map<string,Entry[]>()
 for(const x of rows){
  if(x.kind!=='事务')continue
  if(!groups.has(x.id))groups.set(x.id,[])
  groups.get(x.id)!.push(x)
 }
 const tasks=[...groups.values()]
 const notes=rows.filter(x=>x.kind!=='事务')
 return <details className="weekly">
  <summary>每周回顾 · {offset===0?'本周':offset===-1?'上周':short(monday)} · {tasks.length} 件事务</summary>
  <div className="heading">
   <button onClick={()=>select(offset-1)}>上一周</button>
   <small>{range}</small>
   <button disabled={!offset} onClick={()=>select(offset+1)}>下一周</button>
  </div>
  {offset!==0&&<button onClick={()=>select(0)}>回到本周</button>}
  {!rows.length?<small>这周还没有活动记录。</small>:<>
   <p>记录了 {tasks.length} 件事务，其中 {tasks.filter(([x])=>x.status==='已完成').length} 件已完成</p>
   {tasks.map(([x,...older])=><article key={x.id}>
    <small>{day(x.time)} · {x.status}</small>
    <b>{x.title}</b>{x.body&&<p>{x.body}</p>}
    {x.block&&<small>阻碍 · {x.block}</small>}
    {older.length>0&&<details><summary>此前的 {older.length} 次记录</summary>
     {older.map(y=><p key={y.seq}>{day(y.time)} · {y.status}　{y.body||y.title}</p>)}
    </details>}
   </article>)}
   {!!notes.length&&<details><summary>随笔与想法 · {notes.length}</summary>
    {notes.map(x=><article key={x.seq}><small>{day(x.time)} · {x.kind}</small><p>{x.body}</p></article>)}
   </details>}
  </>}
  {review?<p>{review.body}</p>:<p className="question">这周哪件事最值得记住？下周想做什么调整？</p>}
  <button className="primary" onClick={()=>write(title,review)}>{review?'编辑周回顾':'写周回顾'}</button>
 </details>
}

