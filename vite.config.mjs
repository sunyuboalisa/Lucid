import {defineConfig,loadEnv} from 'vite'
import {request} from 'node:https'
import {HttpsProxyAgent} from 'https-proxy-agent'
import {createHash} from 'node:crypto'

const prefix='/__lucid_dav/'
const loopback=new Set(['127.0.0.1','::1','::ffff:127.0.0.1'])
const limit=16*1024*1024

export default defineConfig(({mode})=>{
 const address=loadEnv(mode,process.cwd(),'LUCID_').LUCID_DAV_ROOT
 if(!address)return {}
 const root=new URL(address)
 if(root.protocol!=='https:'||root.username||root.password||root.hash||root.search)
  throw Error('LUCID_DAV_ROOT must be an HTTPS directory without credentials')
 if(!root.pathname.endsWith('/'))root.pathname+='/'
 const id=createHash('sha256').update(root.href).digest('hex')
 const proxy=process.env.HTTPS_PROXY||process.env.https_proxy
 const agent=proxy?new HttpsProxyAgent(proxy):undefined
 function install(server){
  server.middlewares.use((req,res,next)=>{
   if(!req.url.startsWith(prefix))return next()
   const fail=code=>{res.statusCode=code;res.end()}
   res.setHeader('Cache-Control','no-store')
   res.setHeader('X-Content-Type-Options','nosniff')
   const host=req.headers.host
   if(!loopback.has(req.socket.remoteAddress)||! /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(host)||
      req.headers['sec-fetch-site']!=='same-origin'||req.headers['x-lucid-client']!=='1'||
      (req.headers.origin&&req.headers.origin!=='http://'+host))return fail(403)
   const name=req.url.slice(prefix.length)
   if(name==='service'&&req.method==='GET')return res.end(id)
   if(req.headers['x-lucid-directory']!==id)return fail(403)
   const {method}=req
   if(method==='PROPFIND'?name!=='':(!['GET','PUT'].includes(method)||!/^lucid-v1-[a-f0-9]{64}\.json$/.test(name)))return fail(405)
   const headers={}
   if(req.headers.authorization)headers.Authorization=req.headers.authorization
   if(method==='PROPFIND'){headers.Depth='1';headers['Content-Type']='application/xml'}
   if(method==='PUT')headers['Content-Type']='application/json'
   if(method!=='GET'){
    const n=Number(req.headers['content-length'])
    if(!Number.isSafeInteger(n)||n<1||n>limit)return fail(413)
    headers['Content-Length']=n
   }
   const upstream=request(new URL(name,root),{method,headers,agent,signal:AbortSignal.timeout(22000)},reply=>{
    // Never relay redirects, cookies or authentication challenges to the app origin.
    const code=reply.statusCode
    if(code<200||code>=300){reply.resume();return fail(code)}
    const chunks=[]
    let size=0
    reply.on('error',()=>fail(502))
    reply.on('data',chunk=>{
     size+=chunk.length
     if(size>limit)reply.destroy(new Error('too large'))
     else chunks.push(chunk)
    })
    reply.on('end',()=>{
     res.statusCode=code
     res.setHeader('Content-Type','text/plain; charset=utf-8')
     res.end(Buffer.concat(chunks))
    })
   })
   upstream.on('error',()=>{if(!res.writableEnded)fail(502)})
   req.on('aborted',()=>upstream.destroy())
   req.pipe(upstream)
  })
 }
 return {plugins:[{name:'lucid-local-dav',configureServer:install,configurePreviewServer:install}]}
})

