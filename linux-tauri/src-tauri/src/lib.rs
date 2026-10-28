//! Interstitium Labs — native Linux shell (Tauri v2, Rust).
//!
//! Doctrine: one estate web app, native shells per platform. This shell is NOT
//! a bare webview wrapper — it carries the native integrations the stores and
//! the owner demand: system tray, native notifications, `interstitiumlabs://`
//! deep links, single-instance focus, and an offline boot page bundled in
//! `dist/` that hands off to the live estate app the moment the network is
//! reachable. Canonical facts live server-side (671 programs · 32 courses;
//! $249/$549/$999 ladder; the Undocumented Lab is the only free offer) — the
//! shell never hardcodes prices or counts of its own.

use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, TrayIconBuilder, TrayIconEvent},
    Manager,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _argv, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_deep_link::init())
        .setup(|app| {
            // System tray: the Labs stay one click away on every Linux desktop.
            let open_item = MenuItem::with_id(app, "open", "Open Interstitium Labs", true, None::<&str>)?;
            let start_item = MenuItem::with_id(app, "start", "Start free — Undocumented Lab", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open_item, &start_item, &quit_item])?;
            let _tray = TrayIconBuilder::new()
                .menu(&menu)
                .tooltip("Interstitium Labs — Noah AI + Genesis AI")
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "open" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                    "start" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                            let _ = window.eval(
                                "window.location.href = 'https://interstitiumlabs.dev/start/';",
                            );
                        }
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, .. } = event {
                        let app = tray.app_handle();
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                })
                .build(app)?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running the Interstitium Labs application");
}
