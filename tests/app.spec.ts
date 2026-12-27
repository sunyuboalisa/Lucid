import {test,expect} from '@playwright/test'
test('快速添加、编辑、完成、恢复与记录',async({page})=>{
 await page.goto('/')
 const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
 const input=page.getByLabel('快速输入')
 await input.fill('看书')
 await input.press('Enter')
 await click('看书')
 await page.getByLabel('下一步').fill('读第一章')
 await click('保存')
 await page.getByRole('link',{name:'未来'}).click()
 await expect(page.locator('.future .step')).toContainText('读第一章')
 await page.getByRole('link',{name:'现在'}).click()
 await click('完成看书')
 await page.getByText(/已完成与搁置/).click()
 await click('恢复看书')
 await expect(page.locator('.now > .line')).toContainText('看书')
 await page.setViewportSize({width:375,height:812})
 await click('随手记')
 await input.fill('一条笔记')
 await click('保存笔记')
 await expect(page.locator('.now > article')).toContainText('一条笔记')
 await click('返回事务')
 await page.getByRole('link',{name:'过去'}).click()
 await click('写回顾')
 await page.locator('textarea').fill('早晨更专注')
 await click('保存')
 await expect(page.locator('.past')).toContainText('早晨更专注')
 await page.getByRole('link',{name:'未来'}).click()
 await click('写方向')
 await page.locator('textarea').fill('保持阅读')
 await click('保存')
 await expect(page.locator('.future')).toContainText('保持阅读')
 await page.reload()
 await expect(page.locator('.future')).toContainText('保持阅读')
 await page.getByRole('link',{name:'过去'}).click()
 await expect(page.locator('.future')).toHaveCount(0)
 await expect(page.locator('.past')).not.toContainText('保持阅读')
 await page.getByText('历史记录').click()
 await expect(page.locator('.history article')).toHaveCount(7)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})


test('按周去重、跨周补写与刷新',async({page})=>{
 await page.clock.setFixedTime(new Date(2026,11,27,17))
 await page.goto('/')
 const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
 await page.getByLabel('快速输入').fill('完成一章')
 await click('添加事务')
 await page.getByRole('link',{name:'现在'}).click()
 await click('完成完成一章')
 await expect(page.locator('.now > .line')).toHaveCount(0)
 await page.getByRole('link',{name:'过去'}).click()
 await page.locator('.weekly > summary').click()
 await expect(page.locator('.weekly')).toContainText('记录了 1 件事务，其中 1 件已完成')
 await page.clock.setFixedTime(new Date(2026,11,28,10))
 await page.reload()
 await page.locator('.weekly > summary').click()
 await expect(page.locator('.weekly')).toContainText('这周还没有活动记录')
 await click('上一周')
 await expect(page.locator('.weekly')).toContainText('完成一章')
 await click('写周回顾')
 await page.locator('textarea').fill('每天读一点')
 await click('保存')
 await expect(page.locator('.weekly')).toContainText('每天读一点')
 await page.reload()
 await page.locator('.weekly > summary').click()
 await expect(page.locator('.weekly')).not.toContainText('每天读一点')
 await click('上一周')
 await expect(page.locator('.weekly')).toContainText('每天读一点')
})

test('三个页面在桌面和手机均能完整显示',async({page},info)=>{
 await page.goto('/')
 for(const width of [1160,375]){
  await page.setViewportSize({width,height:760})
  for(const [i,name] of ['过去','现在','未来'].entries()){
   await page.getByRole('link',{name}).click()
   await expect(page.getByRole('heading',{name,exact:true})).toBeVisible()
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
   await page.screenshot({path:info.outputPath(width+'-'+i+'.png')})
  }
 }
})
test('有内容的三页及长文',async({page},info)=>{
 await page.goto('/')
 const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
 const input=page.getByLabel('快速输入')
 for(const title of ['整理旅行照片','设计新首页']){
  await input.fill(title)
  await input.press('Enter')
  await click(title)
  await page.getByLabel('当前进展').fill(title==='整理旅行照片'?'已经按拍摄日期整理好相册。':'已经确定了两种方案，准备周末再对比。')
  await page.getByLabel('下一步').fill(title==='整理旅行照片'?'选出十张照片送去冲印':'选出最喜欢的一版')
  await page.getByLabel('遇到的阻碍').fill(title==='整理旅行照片'?'':'还有部分素材待确认')
  await click('保存')
  await expect(page.locator('dialog')).toHaveCount(0)
 }
 await click('随手记')
 await input.fill('今天把首页的两个版本放在一起看，才发现自己更喜欢留白多的那一版。下次先把最重要的内容摆好，再考虑要加什么。周末也想留出一个下午，整理这次旅行拍的照片，洗几张寄给朋友。' .repeat(2))
 await click('保存笔记')
 await click('展开全文')
 await expect(page.locator('.paper p')).toHaveText('今天把首页的两个版本放在一起看，才发现自己更喜欢留白多的那一版。下次先把最重要的内容摆好，再考虑要加什么。周末也想留出一个下午，整理这次旅行拍的照片，洗几张寄给朋友。' .repeat(2))
 await click('返回事务')
 await page.getByRole('link',{name:'未来'}).click()
 await click('写方向')
 await page.locator('textarea').fill('留出更多时间，专注手头的创作。')
 await click('保存')
 await expect(page.locator('blockquote')).toBeVisible()
 for(const [i,name] of ['过去','现在','未来'].entries()){
  await page.setViewportSize({width:375,height:900})
  await page.getByRole('link',{name}).click()
  await expect(page.locator('.period')).toContainText('设计新首页')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await page.screenshot({path:info.outputPath('filled'+i+'.png')})
  await page.setViewportSize({width:1440,height:960})
  await page.screenshot({path:info.outputPath('desktop'+i+'.png'),fullPage:true})
 }
 await expect(page.locator('.step')).toHaveCount(2)
})

test('更多菜单不推动导航、插画和正文',async({page})=>{
 await page.goto('/')
 for(const width of [1180,375]){
  await page.setViewportSize({width,height:800})
  for(const name of ['过去','现在','未来']){
   await page.getByRole('link',{name}).click()
   await expect(page.locator('.print h1')).toHaveText(name)
   const boxes=()=>Promise.all(['nav','.print','.period'].map(s=>page.locator(s).boundingBox()))
   const before=await boxes()
   const trigger=page.getByRole('button',{name:'更多'})
   await trigger.click()
   await expect(page.locator('#tools')).toBeVisible()
   expect(await boxes()).toEqual(before)
   await page.keyboard.press('Escape')
   await expect(trigger).toBeFocused()
   await trigger.click()
   await page.locator('strong').click()
   await expect(page.locator('#tools')).toHaveCount(0)
  }
 }
 await page.getByRole('button',{name:'更多'}).click()
 await page.getByRole('button',{name:'我的现状'}).click()
 await expect(page.locator('dialog')).toBeVisible()
 await expect(page.locator('#tools')).toHaveCount(0)
})
test('不同内容高度下切换页面，插画尺寸和位置不变',async({page})=>{
 await page.goto('/')
 await page.addStyleTag({content:'main[data-page="past"]::after{content:"";display:block;height:120vh}'})
 for(const width of [1180,1440,375]){
  await page.setViewportSize({width,height:950})
  const bounds=async()=>Promise.all(['.print','.print svg'].map(selector=>page.locator(selector).boundingBox()))
  const before=await bounds()
  for(const name of ['过去','现在','未来','现在']){
   await page.getByRole('link',{name}).click()
   await expect(page.locator('.print h1')).toHaveText(name)
   expect(await page.evaluate(()=>document.documentElement.scrollHeight>innerHeight)).toBe(name==='过去')
   const [frame,art]=await bounds()
   expect(frame).toEqual(before[0])
   // The mobile lighthouse illustration has an intentional horizontal crop.
   if(width===375 && name==='未来') expect(art).toEqual({...before[1],x:art?.x})
   else expect(art).toEqual(before[1])
  }
 }
})

test('自定义 WebDAV 目录只读测试与两设备合并',async({browser,baseURL})=>{
 const files=new Map<string,string>()
 for(const [i,title] of ['第一条','第二条','第一条'].entries()){
  const page=await browser.newPage({baseURL})
  await page.route('**/dav/custom/**',async route=>{
   const r=route.request(),name=r.url().split('/').pop()!
   if(r.method()==='PROPFIND')return route.fulfill({status:207,body:'<d:multistatus xmlns:d="DAV:"><d:collection/>'+Array.from(files.keys(),k=>'<d:href>/dav/custom/'+k+'</d:href>').join('')+'</d:multistatus>'})
   if(r.method()==='PUT'){files.set(name,r.postData()!);return route.fulfill({status:201})}
   return route.fulfill({body:files.get(name)})
  })
  await page.goto('/')
  if(i<2){
   await page.getByLabel('快速输入').fill(title)
   await page.getByLabel('快速输入').press('Enter')
   await expect(page.locator('.line')).toHaveCount(1)
  }
  await page.getByText('更多').click()
  await page.getByText('WebDAV 同步',{exact:true}).click()
  await page.getByLabel('WebDAV 目录地址').fill(baseURL+'/dav/custom')
  await page.getByText('测试连接').click()
  await expect(page.getByRole('status')).toContainText('目录可读取')
  expect(files.size).toBe(i)
  await page.getByText('立即同步').click()
  await expect(page.getByRole('status')).toContainText('同步完成')
  await page.getByLabel('关闭').click()
  await expect(page.locator('.line')).toHaveCount(Math.min(i+1,2))
  expect(files.size).toBe(Math.min(i+1,2))
  await page.close()
 }
})
test('记住密码、刷新、修改触发同步和移除凭据',async({page,baseURL})=>{
 let checks=0,uploads=0
 await page.route('**/auto/**',async route=>{
  const r=route.request()
  if(r.headers().authorization!=='Basic '+Buffer.from('demo:example-password').toString('base64'))
   return route.fulfill({status:401})
  if(r.method()==='PROPFIND'){
   checks++
   return route.fulfill({status:207,body:'<d:multistatus xmlns:d="DAV:"><d:collection/></d:multistatus>'})
  }
  if(r.method()==='PUT')uploads++
  await route.fulfill({status:201})
 })
 await page.goto('/')
 const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
 await click('更多')
 await click('WebDAV 同步')
 await page.getByLabel('WebDAV 目录地址').fill(baseURL+'/auto/')
 await page.getByLabel('用户名').fill('demo')
 await page.getByLabel('密码',{exact:true}).fill('example-password')
 await page.getByLabel('记住密码').check()
 await page.getByLabel('自动同步').check()
 await click('保存配置')
 await expect.poll(()=>checks).toBeGreaterThan(0)
 expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain('example-password')
 const before=checks
 await page.reload()
 await expect.poll(()=>checks).toBeGreaterThan(before)
 await page.getByLabel('快速输入').fill('一次修改')
 await page.getByLabel('快速输入').press('Enter')
 await expect.poll(()=>uploads,{timeout:12000}).toBe(1)
 await page.locator('footer button').click()
 await expect(page.getByLabel('记住密码')).toBeChecked()
 await page.getByLabel('记住密码').uncheck()
 await expect(page.getByLabel('自动同步')).not.toBeChecked()
 await click('保存配置')
 await expect(page.getByRole('status')).toContainText('已保存')
 await page.reload()
 await expect(page.locator('footer')).toContainText('手动同步')
 const count=await page.evaluate(()=>new Promise<number>(resolve=>{
  const db=indexedDB.open('lucid-local-credentials')
  db.onsuccess=()=>{
   const req=db.result.transaction('secrets').objectStore('secrets').count()
   req.onsuccess=()=>resolve(req.result)
  }
 }))
 expect(count).toBe(0)
})

test('桌面更新须确认，网页不显示入口',async({page})=>{
 await page.goto('/')
 await page.getByRole('button',{name:'更多'}).click()
 await expect(page.getByText('检查更新')).toHaveCount(0)
 await page.addInitScript(()=>{
  const w=window as any
  w.calls=[]
  w.__TAURI__={core:{invoke:async(command:string,args:{install:string|null})=>{
   if(command!=='desktop_update') throw Error(command)
   w.calls.push(args.install)
   return args.install?null:'0.1.3'
  }}}
 })
 await page.reload()
 await expect(page.getByText('发现新版本 0.1.3')).toBeVisible({timeout:10000})
 await page.getByText('稍后').click()
 expect(await page.evaluate(()=>(window as any).calls)).toEqual([null])
 await page.getByRole('button',{name:'更多'}).click()
 await page.getByText('检查更新').click()
 await page.getByText('下载并安装').click()
 expect(await page.evaluate(()=>(window as any).calls)).toEqual([null,null,'0.1.3'])
})
