#!/usr/bin/env python3
"""Apply the Nolvya Docs presentation layer to a clean WordCraft v0.19.1 checkout.

No changes to document formats, internal command IDs, cloud bridge or upstream licenses.
This is a source-stage patch: compile and test before replacing the deployed WebAssembly.
"""
from pathlib import Path
import re
import subprocess
import sys

PIN = "5d658dc033f3139926839bffd6ae0eef558c210c"
root = Path(sys.argv[1]).resolve() if len(sys.argv) == 2 else None
if root is None:
    sys.exit("Usage: python3 scripts/nolvya_docs_theme.py /path/to/wordcraft")
if subprocess.check_output(["git", "-C", str(root), "rev-parse", "HEAD"], text=True).strip() != PIN:
    sys.exit("Use the pinned WordCraft v0.19.1 source commit: " + PIN)

changes = {}

def read(path):
    return changes.get(path, (root / path).read_text(encoding="utf-8"))

def save(path, text):
    changes[path] = text

def once(text, old, new):
    if text.count(old) != 1:
        raise ValueError("Expected exactly one anchor: " + old[:100])
    return text.replace(old, new, 1)

def rgb(value):
    return "Color32::from_rgb(" + ", ".join("0x" + value[i:i+2].upper() for i in (0, 2, 4)) + ")"

# Palette from the deployed Pulse CSS. Keep document content and semantic colors independent.
light = dict(title_bar="ffffff", ribbon="f8f9f6", tab_strip="ffffff", canvas="f5f6f2",
    panel="ffffff", border="e2e6de", border_strong="aeb9a9", text="20251f",
    text_dim="606b60", icon="40543b", hover="e7efdc", pressed="dfe9d7",
    checked="dfe9d7", accent="c5f36a", nav="203329", accent_text="354b2a",
    on_accent="23351b", input_border="879580", group_label="606b60",
    ruler="ffffff", ruler_margin="dfe9d7", ruler_tick="536451", status_bar="ffffff",
    markup_area="f8f9f6", markup_edge="e2e6de")
dark = dict(title_bar="242a24", ribbon="202620", tab_strip="242a24", canvas="191d19",
    panel="242a24", border="353f35", border_strong="596957", text="e9eee5",
    text_dim="a0ab9e", icon="d7e5d1", hover="353f35", pressed="3b4934",
    checked="3b4934", accent="c5f36a", nav="203329", accent_text="d7f3b0",
    on_accent="1b2b15", input="191d19", input_border="798e76", group_label="a0ab9e",
    ruler="353f35", ruler_margin="242a24", ruler_tick="cbd8c7", status_bar="242a24",
    balloon="242a24", markup_area="191d19", markup_edge="353f35", menu="242a24")

p = "crates/ui-egui/src/theme.rs"
s = read(p)
start = s.index("pub fn light() -> Self {")
middle = s.index("pub fn dark() -> Self {", start)
end = s.index("pub fn get(ctx:", middle)
def recolor(block, palette, alpha):
    for field, color in palette.items():
        pattern = r"(?m)^(\s*" + field + r": )[^,\n]*(?:\([^\n]*\))?,\s*$"
        # Match each complete initializer, including RGB arguments separated by commas.
        pattern = r"(?m)^([ \t]*" + field + r": )[^\n]+,\s*$"
        block, n = re.subn(pattern, lambda m: m.group(1) + rgb(color) + ",", block)
        if n != 1:
            raise ValueError("Palette field missing or ambiguous: " + field)
    block, n = re.subn(r"(?m)^([ \t]*selection: )[^\n]+,", lambda m: m.group(1) + 
        "Color32::from_rgba_unmultiplied(0x86, 0xB0, 0x56, " + alpha + "),", block)
    if n != 1:
        raise ValueError("Selection color anchor missing")
    return block
s = s[:start] + recolor(s[start:middle], light, "0x48") + recolor(s[middle:end], dark, "0x55") + s[end:]
# Keep APP_COLOR dark enough for existing white-on-color usage outside the main palette.
s = once(s, "pub const APP_COLOR: Color32 = Color32::from_rgb(0x3B, 0x5B, 0xDB);",
         "pub const APP_COLOR: Color32 = " + rgb("36734e") + ";")
s = once(s, "pub const APP_INK: Color32 = Color32::from_rgb(0x2B, 0x47, 0xB5);",
         "pub const APP_INK: Color32 = " + rgb("354b2a") + ";")
save(p, s)

# Localized presentation labels only. Never rename the saved tab keys or API commands.
p = "crates/ui-egui/src/i18n.rs"
s = read(p)
anchor = "pub fn t(s: &str) -> &str {\n    tr(current(), s)\n}"
labels = """
/// Nolvya-facing editor navigation; existing IDs and upstream translation keys remain unchanged.
pub fn nolvya_label(s: &str) -> &str {
    let locale = current().code();
    let portuguese = locale.eq_ignore_ascii_case("pt") || locale.eq_ignore_ascii_case("pt-br");
    let english = locale.eq_ignore_ascii_case("en");
    let pair = match s {
        "File" => ("Documento", "Document"),
        "Home" => ("Escrita", "Writing"),
        "Insert" => ("Elementos", "Elements"),
        "Draw" => ("Traços", "Sketch"),
        "Design" => ("Identidade", "Appearance"),
        "Layout" => ("Página", "Page"),
        "References" => ("Fontes e citações", "Sources & citations"),
        "Mailings" => ("Documentos em série", "Batch documents"),
        "Review" => ("Revisão", "Review"),
        "View" => ("Exibição", "Display"),
        "Developer" => ("Avançado", "Advanced"),
        "SmartArt Design" => ("Diagramas", "Diagrams"),
        "Clipboard" => ("Copiar e colar", "Clipboard"),
        "Font" => ("Tipografia", "Typography"),
        "Paragraph" => ("Composição", "Paragraph"),
        "Paragraph Tools" => ("Estrutura do texto", "Text structure"),
        "Styles" => ("Estilos de texto", "Text styles"),
        "Editing" => ("Organização", "Editing"),
        _ => return t(s),
    };
    if portuguese { pair.0 } else if english { pair.1 } else { t(s) }
}
"""
s = once(s, anchor, anchor + "\n" + labels)
save(p, s)

p = "crates/ui-egui/src/ribbon.rs"
s = read(p)
if s.count("tl!(tab)") != 2:
    raise ValueError("Unexpected tab label rendering")
save(p, s.replace("tl!(tab)", "crate::i18n::nolvya_label(tab)"))

p = "crates/ui-egui/src/ribbon/common.rs"
s = read(p)
save(p, once(s, "let name = ui.label(egui::RichText::new(tl!(label)).small());",
    "let name = ui.label(egui::RichText::new(crate::i18n::nolvya_label(label)).small());"))

p = "crates/ui-egui/src/backstage.rs"
s = read(p)
s = s.replace('tl!("Browse in WordCraft…")', 'tl!("Browse files…")')
s = s.replace('tl!("Open a file with WordCraft\'s own browser when the system file dialog doesn\'t appear.")',
              'tl!("Open a file with the editor when the system file dialog doesn\'t appear.")')
save(p, s)

p = "apps/wordcraft-web/index.html"
s = read(p)
s = once(s, "<title>WordCraft</title>", "<title>Nolvya Docs</title>")
s = once(s, "Loading WordCraft&hellip;", "Abrindo Nolvya Docs&hellip;")
s = once(s, "background: #e6e6e6;", "background: #f5f6f2;")
s = once(s, "color: #555;", "color: #40543b;")
s = once(s, "</style>", "@media (prefers-color-scheme: dark) { html, body { background: #191d19; } #wordcraft_loading { color: #e9eee5; } }\n  </style>")
save(p, s)

p = "apps/wordcraft-web/src/web.rs"
s = read(p)
save(p, once(s, "WordCraft failed to start:", "Nolvya Docs failed to start:"))


# Remove promotional Discord entry points without changing upstream copyright notices.
p = "crates/ui-egui/src/chrome.rs"
s = read(p)
s = once(s, "TitleBarFit::new(room, app.ui.show_discord, control_h)", "TitleBarFit::new(room, false, control_h)")
s = once(s, "if app.ui.show_discord {", "if false {")
s = once(s, '"WordCraft".to_string()', '"Nolvya Docs".to_string()')
save(p, s)
p = "crates/ui-egui/src/backstage.rs"
s = read(p)
s = once(s, 'if app.ui.show_discord {', 'if false {')
save(p, s)
p = "crates/ui-egui/src/dialogs/dispatch.rs"
s = read(p)
s = once(s, '            ui.hyperlink_to(tl!("Join us on Discord: discord.gg/artcraft"), "https://discord.gg/artcraft");\n', '')
s = once(s, 'tl!("WordCraft")).font(semibold(22.0))', 'tl!("Nolvya Docs")).font(semibold(22.0))')
save(p, s)


# Nolvya: hand native Save and AutoSave to the asynchronous MySQL-backed page.
p = "crates/ui-egui/src/services.rs"
s = read(p)
s = once(s, "    pub host_save: Option<HostSaveFn>,", """    pub host_save: Option<HostSaveFn>,
    /// Nolvya's authenticated cloud save, with stable engine document identity.
    pub cloud_save: Option<Box<dyn Fn(&str, &[u8], bool, u64) -> Result<(), String>>>,""")
save(p, s)

p = "crates/ui-egui/src/app/commands.rs"
s = read(p)
s = once(s, "            let delivered = match (&self.services.host_save, &self.services.download) {", """            let delivered = if let Some(cloud) = self.services.cloud_save.as_ref().filter(|_| marked_saved) {
                cloud(&name, &bytes, new_file, self.session.document_id())
            } else { match (&self.services.host_save, &self.services.download) {""")
s = once(s, "                (None, None) => Ok(()),\n            };", "                (None, None) => Ok(()),\n            }};")
save(p, s)

p = "crates/ui-egui/src/app/files.rs"
s = read(p)
s = once(s, '            && !self.legacy_word_path()\n            && let Some(name)', '            && !self.legacy_word_path()\n            && (self.services.cloud_save.is_none() || self.session.path.as_ref().is_some_and(|p| keeps_everything(&p.to_string_lossy())))\n            && let Some(name)')
s = once(s, "    pub fn autosave_block(&self) -> Option<AutoSaveBlock> {\n", "    pub fn autosave_block(&self) -> Option<AutoSaveBlock> {\n        if self.services.cloud_save.is_some() && self.has_document() { return None; }\n")
s = once(s, '            if let Err(e) = self.session.run("file.save", &json!({})) {', """            if self.services.cloud_save.is_some() && self.save_unconfirmed() { return; }
            let result = if self.services.cloud_save.is_some() {
                self.execute("file.save", json!({}))
            } else {
                self.session.run("file.save", &json!({})).map_err(|e| e.to_string())
            };
            if let Err(e) = result {
                if self.services.cloud_save.is_some() {
                    self.autosave = false;
                    self.session.autosave = false;
                }""")
s = once(s, "                        if save.marked_saved && save.document == current {\n                            self.session.dirty = true;", """                        if save.marked_saved && save.document == current {
                            self.session.dirty = true;
                            if self.services.cloud_save.is_some() {
                                self.autosave = false;
                                self.session.autosave = false;
                            }""")
save(p, s)

p = "apps/wordcraft-web/src/web.rs"
s = read(p)
s = once(s, "                        bridge.connect(&mut services, inbox.clone(), cc.egui_ctx.clone());", """                        bridge.connect(&mut services, inbox.clone(), cc.egui_ctx.clone());
                        if let Some(window) = web_sys::window() {
                            if let Ok(handler) = js_sys::Reflect::get(&window, &wasm_bindgen::JsValue::from_str("NolvyaDocsSave")) {
                                if handler.is_function() {
                                    let handler = js_sys::Function::from(handler);
                                    let tickets = saves.clone();
                                    let ctx = cc.egui_ctx.clone();
                                    services.async_saves = Some(saves.clone());
                                    services.cloud_save = Some(Box::new(move |name, bytes, new_file, document| {
                                        use wasm_bindgen::JsValue;
                                        let bytes = js_sys::Uint8Array::from(bytes);
                                        let promise = handler.call4(&JsValue::UNDEFINED, &JsValue::from_str(name),
                                            bytes.as_ref(), &JsValue::from_bool(new_file), &JsValue::from_f64(document as f64))
                                            .map_err(|e| format!("{e:?}"))?;
                                        let promise = promise.dyn_into::<js_sys::Promise>().map_err(|_| "Cloud save must return a Promise".to_string())?;
                                        let ticket = tickets.start();
                                        let tickets = tickets.clone();
                                        let ctx = ctx.clone();
                                        wasm_bindgen_futures::spawn_local(async move {
                                            let outcome = match wasm_bindgen_futures::JsFuture::from(promise).await {
                                                Ok(_) => SaveOutcome::Saved,
                                                Err(e) => SaveOutcome::Failed(e.as_string().or_else(|| {
                                                    js_sys::Reflect::get(&e, &JsValue::from_str("message")).ok().and_then(|m| m.as_string())
                                                }).unwrap_or_else(|| "Nolvya: falha ao salvar na nuvem".to_string())),
                                            };
                                            tickets.finish(ticket, outcome);
                                            ctx.request_repaint();
                                        });
                                        Ok(())
                                    }));
                                }
                            }
                        }""")
save(p, s)

# In page-host mode there is no external picker for document saves; explicit exports remain copies.

# Apply only after every exact-source anchor has validated.
for path, updated in changes.items():
    (root / path).write_text(updated, encoding="utf-8")
    print("Patched:", path)
print("Source customization applied. Compile and validate before production deployment.")
