import { readFileSync, writeFileSync } from 'node:fs'
const {version}=JSON.parse(readFileSync('package.json','utf8'))
const base='https://github.com/sunyuboalisa/Lucid/releases/download/v'+version+'/'
function asset(suffix){
 const name='Lucid-'+version+'-'+suffix
 const signature=readFileSync('artifacts/'+name+'.sig','utf8').trim()
 if(!signature) throw Error('Missing update signature for '+name)
 return {signature,url:base+name}
}
const mac=asset('macOS-universal.app.tar.gz')
const manifest={
 version,notes:readFileSync('releases/v'+version+'.md','utf8'),
 pub_date:new Date().toISOString(),
 platforms:{'darwin-aarch64':mac,'darwin-x86_64':mac,'windows-x86_64':asset('Windows-x64.msi')}
}
writeFileSync('artifacts/latest.json',JSON.stringify(manifest,null,2)+'\n')

