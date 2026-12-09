# Atomic RTL

[نسخه فارسی (README.fa.md)](README.fa.md)

Atomic RTL adds automatic Persian and Arabic RTL layout, custom Persian typography (`Vazirmatn` by default), optional UI translation, Update Auto-Guard, and a local desktop GUI manager to Atomic Chat on Windows via a native extension (`@atomic-rtl/persian-rtl-extension`) without modifying `Atomic-Chat.exe`.

## Screenshots

![Atomic RTL GUI live preview](docs/screenshots/gui-preview.png)

![Atomic RTL GUI execution log](docs/screenshots/gui-logs.png)

## What it does

- Detects mixed Persian/Arabic and English text per block across user bubbles, Streamdown Markdown paragraphs, headings, lists, blockquotes, and reasoning sections, ignoring leading URLs, file paths, emojis, and list markers.
- Votes across table cells so leading numeric or English columns do not force Persian tables into LTR.
- Keeps code blocks (`pre`, `code`), `KaTeX` math formulas, and native `AtomicEmoji` glyphs `LTR` and untouched.
- Applies `Vazirmatn` (or any installed Persian font), resets non-zero `letter-spacing` on Arabic/Persian text, adjusts text scale and line-height live, and supports optional `ss01` Persian digits.
- Adds a native `RTL` trigger button in Atomic Chat's NavigationRail along with an in-app floating control panel, four presets (`Standard`, `Full Persian`, `Reading`, `Developer`), and zero-restart live config sync.
- Includes a local desktop GUI manager (`install-gui.cmd`) with a real-time interactive Atomic Chat preview (including a live composer input), one-click Windows installation for eight SIL OFL Persian fonts (`Vazirmatn`, `Estedad`, `Shabnam`, `Sahel`, `Mikhak`, `Samim`, `Parastoo`, `Tanha`), live system status pills, and color-coded execution logs.
- Registers an Update Auto-Guard (`AtomicRTL-AutoGuard`) that automatically restores the extension if an Atomic Chat update resets `extensions/`.

## Requirements

- Windows 10 or Windows 11
- Node.js 22 or newer on `PATH`
- Atomic Chat Desktop

## Installation

### Desktop GUI (recommended)

1. Clone this repository or download it as a ZIP archive:

```powershell
git clone https://github.com/Prot0nX/atomic-rtl.git
cd atomic-rtl
```

2. Double-click `install-gui.cmd`, or start it from a terminal:

```powershell
npm run gui
```

3. Choose a preset and Persian font (if the selected font is missing on Windows, click «نصب فونت برای ویندوز» / "Install to Windows").
4. Click «نصب و فعال‌سازی فارسی‌ساز» ("Install & Activate") or «ذخیره و اعمال زنده» ("Save & Sync Live") after initial setup. Review the execution log tab to confirm every step passed.
5. Click «اجرای Atomic Chat» ("Launch Atomic Chat"), or «راه‌اندازی مجدد Atomic Chat» ("Restart Atomic Chat") if Atomic Chat is already running.

### Command line

Double-click `install.cmd` for default settings, or run `Patch-AtomicRTL.ps1` with parameters:

```powershell
# Install with defaults (Standard preset, Vazirmatn, Auto-Guard enabled)
.\install.cmd

# Install Full Persian profile with UI translation and Persian digits
powershell -NoProfile -ExecutionPolicy Bypass -File .\Patch-AtomicRTL.ps1 -Preset full-fa -Font Vazirmatn -LocalizeUi -PersianDigits

# Sync settings only without reinstalling extension files
powershell -NoProfile -ExecutionPolicy Bypass -File .\Patch-AtomicRTL.ps1 -SyncOnly

# Preview the patch without writing to Atomic Chat files
powershell -NoProfile -ExecutionPolicy Bypass -File .\Patch-AtomicRTL.ps1 -DryRun

# Check Atomic Chat, extension, Auto-Guard, and font status
npm run status
```

Available `Patch-AtomicRTL.ps1` switches: `-NoGuard`, `-SyncOnly`, `-DryRun`, `-Status`, `-Restore`, and `-DataDir <path>`.

## Keyboard shortcuts

Shortcuts work inside Atomic Chat when the window has focus:

| Shortcut | Action |
| :--- | :--- |
| `Ctrl+Alt+Shift+S` | Toggle the in-app RTL settings panel |
| `Ctrl+Alt+Shift+R` | Toggle RTL mode on or off |
| `Ctrl+Alt+Shift+D` | Copy a diagnostic report to clipboard |

## How it works

The installer stages backup runtime files under `%LOCALAPPDATA%\atomic-rtl` without modifying `Atomic-Chat.exe`. It installs the native extension `@atomic-rtl/persian-rtl-extension` into `%APPDATA%\Atomic Chat\data\extensions\@atomic-rtl\persian-rtl-extension` (`package.json`, `dist/index.js`, and `config.json`), creates a reversible backup `extensions.json.artl-orig`, and registers the extension in `extensions.json` while preserving all existing Atomic Chat extensions.

Changes written to `config.json` sync live into Atomic Chat without restarting the app. A user-level Scheduled Task named `AtomicRTL-AutoGuard` (with a `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` fallback when scheduled task registration is restricted) runs `guard-atomic-rtl.vbs` silently at logon to restore the extension after Atomic Chat upgrades.

## Uninstall and restore

You can revert all changes in any of three ways:

- Open `install-gui.cmd` and click «حذف و بازگردانی» ("Restore Original").
- Double-click `uninstall.cmd`.
- Run `npm run uninstall-rtl` (or `.\Patch-AtomicRTL.ps1 -Restore`).

Uninstalling removes the `@atomic-rtl/persian-rtl-extension` entry from `extensions.json`, deletes the `@atomic-rtl` extension folder, removes `AtomicRTL-AutoGuard` from Task Scheduler and `HKCU\...\Run`, and deletes `%LOCALAPPDATA%\atomic-rtl`.

## Development

Atomic RTL uses built-in Node.js modules with zero external npm dependencies:

```powershell
# Assemble payload/atomic-rtl-extension.mjs and payload/atomic-rtl.js from src/payload/
npm run build

# Run unit tests
npm test

# Open the GUI manager locally
npm run gui
```

## License

MIT. See [LICENSE](LICENSE).
