param(
    [ValidateSet("standard", "full-fa", "reading", "dev")]
    [string]$Preset = "standard",
    [string]$Font = "Vazirmatn",
    [switch]$LocalizeUi,
    [switch]$PersianDigits,
    [switch]$NoGuard,
    [switch]$SyncOnly,
    [switch]$DryRun,
    [switch]$Status,
    [switch]$Restore,
    [string]$DataDir = ""
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Error "Node.js (v22+) not found in PATH."
    exit 1
}

if ($Status) {
    $js = @'
const detect = require('./tools/atomic-detect');
const sys = detect.inspectSystem({ customDataDir: process.env.ARTL_DATA_DIR || '' });
console.log('Atomic Chat Exe   :', sys.exeExists ? sys.exePath : 'Not Found');
console.log('Atomic Version    :', sys.appVersion || 'Unknown');
console.log('Data Folder       :', sys.dataExists ? sys.dataDir : 'Not Found');
console.log('Running           :', sys.running ? 'Yes' : 'No');
console.log('Extension Active  :', sys.extensionInstalled ? 'Yes' : 'No');
console.log('Update Auto-Guard :', sys.autoGuard.installed ? ('Yes (' + sys.autoGuard.method + ')') : 'No');
console.log('Installed Fonts   :', sys.fonts.map(f => f.family).join(', ') || 'None');
'@
    $env:ARTL_DATA_DIR = $DataDir
    node -e $js --
    exit $LASTEXITCODE
}

if ($Restore) {
    $js = @'
const inst = require('./tools/extension-installer');
const res = inst.uninstallExtension({
  dataDir: process.env.ARTL_DATA_DIR || '',
  dryRun: process.env.ARTL_DRY_RUN === '1',
  logger: (lvl, msg) => console.log(`[${lvl}] ${msg}`)
});
if (!res.ok) process.exit(1);
'@
    $env:ARTL_DATA_DIR = $DataDir
    $env:ARTL_DRY_RUN = if ($DryRun) { "1" } else { "0" }
    Push-Location $Root
    try { node -e $js } finally { Pop-Location }
    exit $LASTEXITCODE
}

$buildScript = Join-Path $Root "tools\build-payload.js"
if (-not (Test-Path (Join-Path $Root "payload\atomic-rtl-extension.mjs"))) {
    node $buildScript
}

$env:ARTL_PRESET = $Preset
$env:ARTL_FONT = $Font
$env:ARTL_LOCALIZE = if ($LocalizeUi) { "1" } else { "0" }
$env:ARTL_DIGITS = if ($PersianDigits) { "1" } else { "0" }
$env:ARTL_NO_GUARD = if ($NoGuard) { "1" } else { "0" }
$env:ARTL_SYNC_ONLY = if ($SyncOnly) { "1" } else { "0" }
$env:ARTL_DRY_RUN = if ($DryRun) { "1" } else { "0" }
$env:ARTL_DATA_DIR = $DataDir

$runJs = @'
const cfgApi = require('./src/payload/config');
const detect = require('./tools/atomic-detect');
const inst = require('./tools/extension-installer');

const dataDir = process.env.ARTL_DATA_DIR || detect.getDefaultDataDir();
const saved = detect.loadSavedProfile(dataDir) || {};
let cfg = cfgApi.buildDefaults(saved);
cfg = cfgApi.applyPreset(cfg, process.env.ARTL_PRESET || 'standard');
if (process.env.ARTL_FONT) cfg.fontName = process.env.ARTL_FONT;
if (process.env.ARTL_LOCALIZE === '1') cfg.localizeUi = true;
if (process.env.ARTL_DIGITS === '1') cfg.persianDigits = true;

const dryRun = process.env.ARTL_DRY_RUN === '1';
const log = (lvl, msg) => console.log(`[${lvl}] ${msg}`);

if (process.env.ARTL_SYNC_ONLY === '1') {
  inst.syncConfig({ dataDir, config: cfg, dryRun, logger: log });
} else {
  inst.installExtension({
    dataDir,
    config: cfg,
    dryRun,
    installGuard: process.env.ARTL_NO_GUARD !== '1',
    logger: log
  });
}
'@

Push-Location $Root
try {
    node -e $runJs
} finally {
    Pop-Location
}
exit $LASTEXITCODE
