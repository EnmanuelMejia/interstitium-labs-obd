// Prevents an additional console window on Windows in release. Harmless on Linux.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    interstitium_labs_lib::run()
}
