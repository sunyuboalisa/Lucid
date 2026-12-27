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

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![dav, dav_secret])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
