import {defineConfig} from '@playwright/test'
export default defineConfig({
 webServer:{command:'pnpm exec vite preview --host 127.0.0.1 --port 4181',port:4181},
 use:{channel:'msedge',baseURL:'http://127.0.0.1:4181'},
 timeout:60000
})

