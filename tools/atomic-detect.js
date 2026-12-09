'use strict';

var fs = require('node:fs');
var path = require('node:path');
var childProcess = require('node:child_process');
var cfgApi = require('../src/payload/config');

var EXT_NAME = '@atomic-rtl/persian-rtl-extension';

function getEnv(name, fallback) {
    return (process.env && process.env[name]) || fallback || '';
}

function getDefaultRuntimeDir() {
    var localAppData = getEnv('LOCALAPPDATA', path.join(getEnv('USERPROFILE', 'C:\\Users\\Default'), 'AppData', 'Local'));
    return path.join(localAppData, 'atomic-rtl');
}

function getDefaultExePath() {
    var localAppData = getEnv('LOCALAPPDATA', '');
    if (!localAppData) return '';
    return path.join(localAppData, 'Atomic Chat', 'Atomic-Chat.exe');
}

function getDefaultDataDir() {
    var appData = getEnv('APPDATA', '');
    if (!appData) return '';
    var settingsPath = path.join(appData, 'chat.atomic.app', 'settings.json');
    try {
        if (fs.existsSync(settingsPath)) {
            var parsed = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
            if (parsed && typeof parsed.data_folder === 'string' && parsed.data_folder.trim()) {
                return parsed.data_folder.trim();
            }
        }
    } catch (_) {}
    return path.join(appData, 'Atomic Chat', 'data');
}

function readJsonSafe(filePath, fallback) {
    try {
        if (!filePath || !fs.existsSync(filePath)) return fallback;
        return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''));
    } catch (_) {
        return fallback;
    }
}

function detectRunningProcess() {
    if (process.platform !== 'win32') return false;
    try {
        var out = childProcess.execFileSync('tasklist', ['/FI', 'IMAGENAME eq Atomic-Chat.exe', '/FO', 'CSV', '/NH'], {
            encoding: 'utf8',
            windowsHide: true,
            timeout: 4000
        });
        return /Atomic-Chat\.exe/i.test(out || '');
    } catch (_) {
        return false;
    }
}

function detectAutoGuard() {
    if (process.platform !== 'win32') return { installed: false, method: 'none' };
    try {
        childProcess.execFileSync('schtasks', ['/Query', '/TN', 'AtomicRTL-AutoGuard'], {
            stdio: 'ignore',
            windowsHide: true,
            timeout: 4000
        });
        return { installed: true, method: 'schtasks' };
    } catch (_) {}

    try {
        var out = childProcess.execFileSync('reg', ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run', '/v', 'AtomicRTL-AutoGuard'], {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
            windowsHide: true,
            timeout: 4000
        });
        if (/AtomicRTL-AutoGuard/i.test(out || '')) {
            return { installed: true, method: 'run-key' };
        }
    } catch (_) {}

    return { installed: false, method: 'none' };
}

function scanInstalledFonts() {
    var fontFiles = {};
    var installedFamilies = [];
    if (process.platform !== 'win32') {
        return { fonts: [], fontFiles: fontFiles };
    }

    var localFontsDir = path.join(getEnv('LOCALAPPDATA', ''), 'Microsoft', 'Windows', 'Fonts');
    var sysFontsDir = path.join(getEnv('WINDIR', 'C:\\Windows'), 'Fonts');
    var knownFamilies = cfgApi.DEFAULT_FONT_CHOICES.concat(['Tahoma', 'Segoe UI', 'Arial']);

    try {
        var psScript = [
            '$ErrorActionPreference="SilentlyContinue"',
            '$rows=@()',
            'foreach($k in @("HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts","HKCU:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts")){',
            '  if(Test-Path $k){',
            '    $p=Get-ItemProperty $k',
            '    foreach($prop in $p.PSObject.Properties){',
            '      if($prop.Name -notmatch "^PS" -and $prop.Value -is [string]){',
            '        $rows += ($prop.Name + "|" + $prop.Value)',
            '      }',
            '    }',
            '  }',
            '}',
            '$rows -join "`n"'
        ].join('; ');
        var raw = childProcess.execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', psScript], {
            encoding: 'utf8',
            windowsHide: true,
            timeout: 7000
        });

        var familySet = new Set();
        (raw || '').split(/\r?\n/).forEach(function (line) {
            var idx = line.indexOf('|');
            if (idx === -1) return;
            var regName = line.slice(0, idx).trim();
            var val = line.slice(idx + 1).trim();
            if (!regName || !val) return;
            var fullPath = path.isAbsolute(val) ? val : (fs.existsSync(path.join(localFontsDir, val)) ? path.join(localFontsDir, val) : path.join(sysFontsDir, val));
            if (!/\.(ttf|otf)$/i.test(fullPath) || !fs.existsSync(fullPath)) return;

            var cleanName = regName.replace(/\s*\((TrueType|OpenType|All Res)\)\s*$/i, '').trim();
            knownFamilies.forEach(function (fam) {
                if (cleanName.toLowerCase().indexOf(fam.toLowerCase()) === 0) {
                    familySet.add(fam);
                    if (!fontFiles[fam]) fontFiles[fam] = {};
                    var weight = 400;
                    if (/thin/i.test(cleanName)) weight = 100;
                    else if (/extralight/i.test(cleanName)) weight = 200;
                    else if (/light/i.test(cleanName)) weight = 300;
                    else if (/medium/i.test(cleanName)) weight = 500;
                    else if (/semibold/i.test(cleanName)) weight = 600;
                    else if (/extrabold/i.test(cleanName)) weight = 800;
                    else if (/black/i.test(cleanName)) weight = 900;
                    else if (/bold/i.test(cleanName)) weight = 700;
                    if (!fontFiles[fam][weight]) fontFiles[fam][weight] = fullPath;
                    if (!fontFiles[fam].any) fontFiles[fam].any = fullPath;
                }
            });
        });

        installedFamilies = Array.from(familySet);
    } catch (_) {}

    var ordered = [];
    cfgApi.DEFAULT_FONT_CHOICES.forEach(function (f) {
        if (installedFamilies.indexOf(f) !== -1) {
            ordered.push({ family: f, installed: true });
        }
    });
    return { fonts: ordered, fontFiles: fontFiles };
}

function loadSavedProfile(dataDir, runtimeDir) {
    var rt = runtimeDir || getDefaultRuntimeDir();
    var rtCfg = readJsonSafe(path.join(rt, 'config.json'), null);
    var extCfg = dataDir
        ? readJsonSafe(path.join(dataDir, 'extensions', '@atomic-rtl', 'persian-rtl-extension', 'config.json'), null)
        : null;
    if (rtCfg && extCfg) {
        return (extCfg.updatedAt || 0) > (rtCfg.updatedAt || 0) ? extCfg : rtCfg;
    }
    return rtCfg || extCfg || null;
}

function inspectSystem(options) {
    var opts = options || {};
    var exePath = (opts.customExePath && opts.customExePath.trim()) || getDefaultExePath();
    var dataDir = (opts.customDataDir && opts.customDataDir.trim()) || getDefaultDataDir();
    var runtimeDir = (opts.runtimeDir && opts.runtimeDir.trim()) || getDefaultRuntimeDir();

    var exeExists = !!(exePath && fs.existsSync(exePath));
    var dataExists = !!(dataDir && fs.existsSync(dataDir));
    var store = dataExists ? readJsonSafe(path.join(dataDir, 'store.json'), {}) : {};
    var appVersion = (store && typeof store.version === 'string') ? store.version : '';

    var extDir = dataDir ? path.join(dataDir, 'extensions') : '';
    var extJsonPath = extDir ? path.join(extDir, 'extensions.json') : '';
    var extFolder = extDir ? path.join(extDir, '@atomic-rtl', 'persian-rtl-extension') : '';
    var extEntryPath = extFolder ? path.join(extFolder, 'dist', 'index.js') : '';
    var extConfigPath = extFolder ? path.join(extFolder, 'config.json') : '';

    var extList = readJsonSafe(extJsonPath, []);
    var manifestEntry = Array.isArray(extList)
        ? extList.find(function (item) { return item && item.name === EXT_NAME; })
        : null;

    var extensionInstalled = !!(
        manifestEntry &&
        manifestEntry.active !== false &&
        manifestEntry._active !== false &&
        fs.existsSync(extEntryPath) &&
        fs.existsSync(extConfigPath)
    );

    var backupExists = !!(extJsonPath && fs.existsSync(extJsonPath + '.artl-orig'));
    var running = opts.skipProcessCheck ? false : detectRunningProcess();
    var autoGuard = opts.skipGuardCheck ? { installed: false, method: 'skipped' } : detectAutoGuard();
    var fontScan = opts.skipFontScan ? { fonts: [], fontFiles: {} } : scanInstalledFonts();
    var savedProfile = loadSavedProfile(dataDir, runtimeDir);

    return {
        exePath: exePath,
        exeExists: exeExists,
        dataDir: dataDir,
        dataExists: dataExists,
        runtimeDir: runtimeDir,
        appVersion: appVersion,
        running: running,
        extJsonPath: extJsonPath,
        extFolder: extFolder,
        extEntryPath: extEntryPath,
        extConfigPath: extConfigPath,
        extensionCount: Array.isArray(extList) ? extList.length : 0,
        extensionInstalled: extensionInstalled,
        manifestActive: !!(manifestEntry && manifestEntry.active && manifestEntry._active),
        backupExists: backupExists,
        autoGuard: autoGuard,
        fonts: fontScan.fonts,
        fontFiles: fontScan.fontFiles,
        savedProfile: savedProfile
    };
}

module.exports = {
    EXT_NAME: EXT_NAME,
    getDefaultRuntimeDir: getDefaultRuntimeDir,
    getDefaultExePath: getDefaultExePath,
    getDefaultDataDir: getDefaultDataDir,
    readJsonSafe: readJsonSafe,
    detectRunningProcess: detectRunningProcess,
    detectAutoGuard: detectAutoGuard,
    scanInstalledFonts: scanInstalledFonts,
    loadSavedProfile: loadSavedProfile,
    inspectSystem: inspectSystem
};
