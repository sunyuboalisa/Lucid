// A fixed seed keeps the print identical when a journal entry changes.
export function Landscape({page,today}:{page:'past'|'now'|'future',today:Date}){
 const past=page==='past',future=page==='future'
 let seed=713
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 const colors={
  now:['#e7e8cd','#f6eaca','#aac5ad','#739f90','#427870','#1d514e','#113d3a','#e99552'],
  past:['#f5dfbc','#f8dfbb','#e4ba8e','#cf956d','#a8664a','#73433a','#502f2b','#d9603e'],
  future:['#23395e','#f0b6aa','#a490ad','#706f98','#414d76','#263557','#172545','#fff4ce']
 }[page]
 const trees=Array.from({length:9},(_,i)=>{
  const y=14+i*9,w=(i+2)*1.9
  return <path key={i} d={`M0 ${y-14}L${-w} ${y+8}l${w*.36} -2 -3 5 L0 ${y+6}l${w} 6 -4 -6 5 1Z`}/>
 })
 function ridge(n:number){
  const points=Array.from({length:301},(_,i)=>{
   const x=i*4,t=x/1200
   const y=198+n*16-(.4+n*.12)*Math.pow(t,2)*210+(20+n*5)*Math.sin(13*t+n*1.3)+9*Math.sin(35*t+n)+4*Math.sin(i/4)+rand()*4
   return [x,y]
  })
  return <g key={n} fill={colors[n+2]}>
   <path d={'M'+points.join(' L')+' V250 H0Z'}/>
   {n>=2&&points.map(([x,y],i)=> <use key={i} href="#pine" transform={`translate(${x} ${y+4}) scale(${.03+rand()*.19*x/1200})`}/>)}
  </g>
 }
 const sunX=past?745:future?885:800
 return <div className="print">
 <svg aria-hidden="true" viewBox="0 0 1200 340" preserveAspectRatio="xMidYMid slice">
 <defs>
  <linearGradient id="sky" x2="0" y2="1"><stop stopColor={colors[0]}/><stop offset=".72" stopColor={colors[1]}/></linearGradient>
  <linearGradient id="lake" x2="0" y2="1"><stop stopColor={colors[2]}/><stop offset="1" stopColor={colors[4]}/></linearGradient>
  <linearGradient id="veil"><stop stopColor={colors[0]}/><stop offset=".55" stopColor={colors[0]} stopOpacity="0"/></linearGradient>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" stitchTiles="stitch"/></filter>
  <g id="pine"><path d="M0 -100l2 100h-4Z"/><g transform="translate(0 -100)">{trees}</g></g>
 </defs>
 <rect width="1200" height="340" fill="url(#sky)"/>
 {future&&Array.from({length:110},(_,i)=><circle key={i} cx={rand()*1200} cy={rand()*145} r={rand()*1.4} fill="white"/>)}
 <circle cx={sunX} cy={future?83:122} r={future?32:60} fill={colors[7]}/>
 {[0,1,2,3].map(ridge)}
 <rect y="242" width="1200" height="100" fill="url(#lake)"/>
 {Array.from({length:270},(_,i)=><rect key={i} x={i%3?rand()*1200:sunX+(rand()-.5)*110} y={243+rand()*97} width={rand()*57} height={rand()*2} fill={i%3?colors[5]:colors[1]} opacity={i%3?.22:.58}/>)}
 <g fill={colors[6]}>
 <path d="M720 340Q820 315 874 318L959 294 982 296 1057 269 1174 252 1200 220V340Z"/>
 {Array.from({length:52},(_,i)=><use key={i} href="#pine" transform={`translate(${960+i*5} ${308-i*1.22}) scale(${(.15+rand()*.86)*(i/28+.24)})`}/>)}
 {future?<g transform="translate(916 304)"><path d="M-12 0L-6 -73H6L12 0M-12 -76H12V-72H-12ZM-12 -91L0 -103 12 -91Z"/><path fill="#ffedac" d="M-7 -90H7V-77H-7Z"/><path fill="#fff4bf" opacity=".5" d="M-7 -90L-350 -133V-56L-7 -77Z"/></g>:
 <g transform={past?'translate(700 295)':'translate(760 284) scale(.77)'}><path d="M-42 0H36L25 8H-27Z M0 0V-67H2V0Z"/><path fill="#fff5d9" d="M-3 -63L-33 -5H-3ZM5 -55V-5H25Z"/></g>}
 </g>
 {!future&&[0,1,2,3,4].map((i)=><path key={i} d="M-12 0Q-4 0 0 5Q3 -2 12 -4Q4 1 0 9Q-4 3 -12 0" fill={colors[6]} transform={`translate(${590+i*32} ${91+Math.sin(i*2)*16-i*5}) scale(${1-i*.12})`}/>)}
 <rect width="1200" height="340" fill="url(#veil)"/>
 <rect width="1200" height="340" filter="url(#grain)" opacity=".24" style={{mixBlendMode:'soft-light'}}/>
 </svg>
 <div className="caption">
 <small>{today.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'})}</small>
 <h1>{past?'过去':future?'未来':'现在'}</h1>
 <p>{past?'回头看，我学到了什么？':future?'接下来，我想往哪个方向走？':'此刻，我在把时间花在哪儿？'}</p>
 </div></div>
}
