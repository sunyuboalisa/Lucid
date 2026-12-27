# Lucid（清醒）

[下载安装包](https://github.com/sunyuboalisa/Lucid/releases) · [构建记录](https://github.com/sunyuboalisa/Lucid/actions/workflows/release.yml) · [版本路线与发版说明](ROADMAP.md)

用「过去、现在、未来」回顾经历、整理当前事务和规划下一步。基于 React、TypeScript、Tauri 2 与 IndexedDB，支持本地使用和可选的 WebDAV 同步。

## 在 Mac 上构建 DMG

先准备 Xcode 命令行工具（`xcode-select --install`）、Node.js 22.12+、pnpm 10 和 rustup 安装的 Rust stable 1.92+。首次拉取私有仓库需要 GitHub 登录权限。

```bash
git clone https://github.com/sunyuboalisa/Lucid.git
cd Lucid
bash scripts/build-mac.sh
```

已有副本时，在项目目录执行 `git pull --ff-only` 再运行脚本。脚本安装两个 Rust 编译目标和锁定的前端依赖，生成兼容 Apple Silicon 与 Intel 的通用安装包，检查签名、双架构和磁盘镜像。产物在 `src-tauri/target/universal-apple-darwin/release/bundle/dmg/`。默认使用本地临时签名，未经过 Apple 公证。正式分发需配置 Developer ID 与公证。

## 在 Windows 上构建安装包

安装下述桌面开发工具后，执行 `pnpm install --frozen-lockfile` 和 `pnpm exec tauri build --ci --bundles nsis`。安装程序位于 `src-tauri/target/release/bundle/nsis/`。

## 本地运行
安装 Node 22.12+ 和 pnpm 10 后执行 `pnpm install --frozen-lockfile`。
- 网页开发环境使用 `pnpm dev`，访问 http://localhost:1420。
- Windows 桌面开发使用 `pnpm tauri dev`，需要 Rust MSVC、Visual Studio C++ 构建工具和 WebView2。它会自行启动前端服务。
- 执行 `pnpm build` 后可运行 `pnpm exec playwright test`，默认使用本机 Edge。
- Rust 检查使用 `cargo check --manifest-path src-tauri/Cargo.toml`。

## 0.1 本地版
事务每次保存产生一条快照。首页展示进行中和等待中的事务，其他状态在已完成与搁置中查看。轨迹按保存顺序展示全部记录，点击标题可编辑事务。每日觉察按星期切换问题，暂未启用系统通知。

当前所有记录保存在各自浏览器或 WebView 的 IndexedDB 中。设备、浏览器、域名和端口不同会看到不同数据。清理网站数据会删除记录。更多菜单中的导出按钮可导出明文 JSON，请妥善保管。支持 WebDAV 同步，尚未实现手动导入和离线启动网页。


## WebDAV
在更多菜单中填写已有的专用目录 URL。建议 HTTPS。网页跨域访问需要 WebDAV 配置 CORS，支持 PROPFIND、GET、PUT、OPTIONS 和 Authorization、Depth、Content-Type 请求头。测试连接只读，立即同步会保存配置并合并所有本地与远端快照。不同设备需分别设置。远端文件为明文 JSON，请勿使用公共目录。初次同步会逐条处理所有历史记录。

记住密码和自动同步默认关闭。Windows 使用系统凭据库，网页在当前来源的 IndexedDB 保存密文与不可导出的 CryptoKey，不能抵御同源恶意脚本。取消记住密码并保存会清除已保存的凭据。自动同步在启动、回到前台、恢复联网、修改后约 3 秒及前台每 5 分钟触发。退出应用后不运行。最新状态依赖设备时间，历史版本保留。请先导出备份。

### 本机网页版的 WebDAV 转发
在项目根目录的 .env.local 写入 LUCID_DAV_ROOT=https://example.com/webdav/lucid/（只填目录，不放密码），重启 pnpm dev 或 pnpm exec vite preview --host 127.0.0.1 --port 1420。仅同源、回环地址和匹配的 HTTPS 目录会使用转发。服务支持 HTTPS_PROXY。更换目录时同步修改配置文件与界面设置。其他地址仍直接请求，要求远端 CORS。只部署 dist 静态文件不会包含转发服务。不要将开发或预览服务公开到互联网。
