import { readFileSync } from 'node:fs'
const read = file => readFileSync(file, 'utf8')
const version = JSON.parse(read('package.json')).version
const versions = [
  JSON.parse(read('src-tauri/tauri.conf.json')).version,
  read('src-tauri/Cargo.toml').match(/^version = "([^"]+)"/m)?.[1],
  read('src-tauri/Cargo.lock').match(/name = "lucid"\r?\nversion = "([^"]+)"/)?.[1],
]
if (!/^\d+\.\d+\.\d+$/.test(version) || versions.some(v => v !== version))
  throw Error('请统一 package.json、tauri.conf.json、Cargo.toml 和 Cargo.lock 的版本')
if (process.env.GITHUB_REF_TYPE === 'tag' && process.env.GITHUB_REF_NAME !== 'v' + version)
  throw Error('标签与应用版本不一致')
if (!read('releases/v'+version+'.md').trim()) throw Error('缺少版本说明')
console.log(version)

