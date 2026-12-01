use std::fs;
use tauri_plugin_dialog::DialogExt;

#[tauri::command]
async fn save_export_file(
    app: tauri::AppHandle,
    filename: String,
    bytes: Vec<u8>,
) -> Result<String, String> {
    let ext = filename
        .rsplit('.')
        .next()
        .unwrap_or("png")
        .to_lowercase();

    let filter_name = if ext == "svg" {
        "Scalable Vector Graphics"
    } else {
        "PNG Image"
    };

    let (tx, rx) = std::sync::mpsc::channel();
    app.dialog()
        .file()
        .set_file_name(&filename)
        .add_filter(filter_name, &[&ext])
        .save_file(move |file_path| {
            let _ = tx.send(file_path);
        });

    let selected = rx
        .recv()
        .map_err(|e| format!("Dialog channel error: {e}"))?
        .ok_or_else(|| String::from("Export cancelled"))?;

    let path = selected
        .into_path()
        .map_err(|e| format!("Invalid export path: {e}"))?;

    fs::write(&path, &bytes).map_err(|e| format!("Failed to write file: {e}"))?;
    Ok(path.to_string_lossy().into_owned())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![save_export_file])
        .run(tauri::generate_context!())
        .expect("error while running MechTeX Studio");
}
