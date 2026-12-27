#[tauri::command]
fn dav_secret(operation: String, value: Option<String>) -> Result<Option<String>, String> {
    if !cfg!(any(
        target_os = "windows",
        target_os = "macos",
        target_os = "ios"
    )) {
        return Err("当前系统暂不支持保存密码".into());
    }
    let message = "无法访问系统凭据库，请检查访问权限";
    let entry = keyring::Entry::new("com.alisa.lucid.webdav", "lucid").map_err(|_| message)?;
    match operation.as_str() {
        "save" => {
            entry
                .set_password(&value.ok_or("缺少凭据")?)
                .map_err(|_| message)?;
            Ok(None)
        }
        "load" => match entry.get_password() {
            Ok(secret) => Ok(Some(secret)),
            Err(keyring::Error::NoEntry) => Ok(None),
            Err(_) => Err(message.into()),
        },
        "clear" => match entry.delete_credential() {
            Ok(()) | Err(keyring::Error::NoEntry) => Ok(None),
            Err(_) => Err(message.into()),
        },
        _ => Err("无效操作".into()),
    }
}

#[tauri::command]
async fn dav(
    url: String,
    method: String,
    auth: String,
    body: String,
) -> Result<(u16, String), String> {
    use reqwest::{Client, Method, Url, redirect::Policy};
    let target = Url::parse(&url).map_err(|_| "地址无效")?;
    if !matches!(target.scheme(), "http" | "https")
        || !matches!(method.as_str(), "GET" | "PUT" | "PROPFIND")
    {
        return Err("不支持的请求".into());
    }
    let client = Client::builder()
        .redirect(Policy::none())
        .timeout(std::time::Duration::from_secs(25))
        .build()
        .map_err(|_| "无法创建连接")?;
    let mut req = client.request(Method::from_bytes(method.as_bytes()).unwrap(), target);
    if !auth.is_empty() {
        req = req.header("Authorization", auth);
    }
    if method == "PROPFIND" {
        req = req
            .header("Depth", "1")
            .header("Content-Type", "application/xml")
            .body(body);
    } else if method == "PUT" {
        req = req.header("Content-Type", "application/json").body(body);
    }
    let mut response = req
        .send()
        .await
        .map_err(|_| "连接失败，请检查网络、证书与地址")?;
    let code = response.status().as_u16();
    let mut bytes = Vec::new();
    while let Some(part) = response.chunk().await.map_err(|_| "读取响应失败")? {
        if bytes.len() + part.len() > 16 * 1024 * 1024 {
            return Err("响应过大，请使用专用目录".into());
        }
        bytes.extend_from_slice(&part);
    }
    Ok((code, String::from_utf8_lossy(&bytes).into_owned()))
}

#[cfg(any(target_os = "macos", target_os = "windows"))]
#[tauri::command]
async fn desktop_update(
    app: tauri::AppHandle,
    install: Option<String>,
) -> Result<Option<String>, String> {
    use tauri_plugin_updater::UpdaterExt;
    let updater = app
        .updater_builder()
        .timeout(std::time::Duration::from_secs(90))
        .build()
        .map_err(|_| "更新配置不可用")?;
    let Some(update) = updater
        .check()
        .await
        .map_err(|_| "无法连接更新服务，请稍后重试")?
    else {
        return Ok(None);
    };
    if let Some(version) = install {
        if version != update.version {
            return Err("可用版本已变化，请重新检查".into());
        }
        update
            .download_and_install(|_, _| {}, || {})
            .await
            .map_err(|_| "下载、签名验证或安装未成功，请稍后重试")?;
        app.restart();
    }
    Ok(Some(update.version))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    #[cfg(any(target_os = "macos", target_os = "windows"))]
    let builder = builder
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![dav, dav_secret, desktop_update]);
    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    let builder = builder.invoke_handler(tauri::generate_handler![dav, dav_secret]);
    builder
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
