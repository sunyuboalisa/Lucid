#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
[[ "$(uname -s)" == Darwin ]] || { echo '请在 macOS 上运行'; exit 1; }
xcode-select -p >/dev/null || { echo '请先运行 xcode-select --install'; exit 1; }
for tool in node pnpm cargo rustup; do
  command -v "$tool" >/dev/null || { echo "缺少 $tool，请参阅 README.md"; exit 1; }
done
rustup target add aarch64-apple-darwin x86_64-apple-darwin
pnpm install --frozen-lockfile
export CARGO_TARGET_DIR="$PWD/src-tauri/target"
export MACOSX_DEPLOYMENT_TARGET=11.0
export APPLE_SIGNING_IDENTITY="${APPLE_SIGNING_IDENTITY:--}"
pnpm exec tauri build --ci --target universal-apple-darwin --bundles dmg
bundle="$CARGO_TARGET_DIR/universal-apple-darwin/release/bundle"
# Tauri removes the staging .app for DMG-only builds. Verify the actual download.
version=$(node scripts/version.mjs)
disk="$bundle/dmg/Lucid_${version}_universal.dmg"
hdiutil verify "$disk"
mount_dir=$(mktemp -d)
hdiutil attach -readonly -nobrowse -mountpoint "$mount_dir" "$disk"
trap 'hdiutil detach "$mount_dir" && rmdir "$mount_dir"' EXIT
app="$mount_dir/Lucid.app"
cmp src-tauri/icons/icon.icns "$app/Contents/Resources/icon.icns"
codesign --verify --deep --strict "$app"
exe=$(/usr/libexec/PlistBuddy -c "Print :CFBundleExecutable" "$app/Contents/Info.plist")
lipo "$app/Contents/MacOS/$exe" -verify_arch arm64 x86_64
if [[ "${GITHUB_ACTIONS:-}" == true ]]; then
  COPYFILE_DISABLE=1 tar -czf "$PWD/artifacts/Lucid-$version-macOS-universal.app.tar.gz" -C "$mount_dir" Lucid.app
fi
echo "安装包 $disk"
