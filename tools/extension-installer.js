'use strict';

var fs = require('node:fs');
var path = require('node:path');
var os = require('node:os');
var childProcess = require('node:child_process');
var detect = require('./atomic-detect');
var cfgApi = require('../src/payload/config');

var ROOT = path.resolve(__dirname, '..');
var EXT_NAME = detect.EXT_NAME;

function assertSafeDataDir(dataDir) {
    if (!dataDir || typeof dataDir !== 'string' || dataDir.indexOf('\0') !== -1) {
        throw new Error('Invalid Atomic Chat data folder.');
    }
    var resolved = path.resolve(dataDir);
    var parsed = path.parse(resolved);
    if (resolved === parsed.root) {
        throw new Error('Unsafe data folder path: cannot target drive root.');
    }
    var lower = resolved.toLowerCase();
    var winDir = (process.env.WINDIR || 'C:\\Windows').toLowerCase();
    if (lower === winDir || lower.indexOf(winDir + path.sep) === 0) {
        throw new Error('Unsafe data folder path: cannot target Windows directory.');
    }
    return resolved;
}

function assertSafeRuntimeDir(runtimeDir) {
    if (!runtimeDir || typeof runtimeDir !== 'string' || runtimeDir.indexOf('\0') !== -1) {
        throw new Error('Invalid runtime directory.');
    }
    var resolved = path.resolve(runtimeDir);
    var parsed = path.parse(resolved);
    if (resolved === parsed.root) {
        throw new Error('Unsafe runtime directory: cannot target drive root.');
    }
    var base = path.basename(resolved).toLowerCase();
    var inTmp = resolved.toLowerCase().indexOf(path.resolve(os.tmpdir()).toLowerCase() + path.sep) === 0;
    if (base !== 'atomic-rtl' && !inTmp) {
        throw new Error('Unsafe runtime directory: ' + resolved);
    }
    return resolved;
}

function makeManifestEntry(extDir) {
    var folder = path.join(extDir, '@atomic-rtl', 'persian-rtl-extension');
    return {
        active: true,
        _active: true,
        description: 'Smart Persian/Arabic RTL, Vazirmatn typography, and live settings panel for Atomic Chat',
        name: EXT_NAME,
        origin: folder,
        productName: 'Atomic Persian RTL',
        url: path.join(folder, 'dist', 'index.js'),
        version: '1.0.0'
    };
}

function mergeExtensionEntry(list, entry) {
    var base = Array.isArray(list) ? list.filter(function (item) {
        return item && item.name !== entry.name;
    }) : [];
    base.push(entry);
    return base;
}

function removeExtensionEntry(list, name) {
    var target = name || EXT_NAME;
    if (!Array.isArray(list)) return [];
    return list.filter(function (item) {
        return item && item.name !== target;
    });
}

function writeFileAtomic(filePath, content) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    var tmp = filePath + '.tmp-' + process.pid;
    fs.writeFileSync(tmp, content, 'utf8');
    fs.renameSync(tmp, filePath);
}

function buildGuardVbs(nodeExe, installerPath) {
    return [
        'Set sh = CreateObject("WScript.Shell")',
        'cmd = """' + nodeExe.replace(/"/g, '""') + '"" ""' + installerPath.replace(/"/g, '""') + '"" --guard"',
        'sh.Run cmd, 0, False'
    ].join('\r\n') + '\r\n';
}

function installAutoGuard(runtimeDir, log) {
    var vbsPath = path.join(runtimeDir, 'guard-atomic-rtl.vbs');
    var installerPath = path.join(runtimeDir, 'tools', 'extension-installer.js');
    var nodeExe = process.execPath;
    writeFileAtomic(vbsPath, buildGuardVbs(nodeExe, installerPath));

    var targetCmd = 'wscript.exe "' + vbsPath + '"';
    var installed = false;
    try {
        childProcess.execFileSync('schtasks', [
            '/Create', '/TN', 'AtomicRTL-AutoGuard', '/TR', targetCmd,
            '/SC', 'ONLOGON', '/RL', 'LIMITED', '/F'
        ], { stdio: 'ignore', windowsHide: true, timeout: 6000 });
        installed = true;
        log('info', 'نگهبان آپدیت (AtomicRTL-AutoGuard) در Task Scheduler ثبت شد.');
    } catch (_) {}

    if (!installed) {
        try {
            childProcess.execFileSync('reg', [
                'add', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run',
                '/v', 'AtomicRTL-AutoGuard', '/t', 'REG_SZ', '/d', targetCmd, '/f'
            ], { stdio: 'ignore', windowsHide: true, timeout: 5000 });
            installed = true;
            log('info', 'نگهبان آپدیت در مسیر Run کاربر ثبت شد.');
        } catch (err) {
            log('warn', 'ثبت نگهبان خودکار انجام نشد: ' + (err && err.message ? err.message : String(err)));
        }
    }
    return installed;
}

function removeAutoGuard(log) {
    try {
        childProcess.execFileSync('schtasks', ['/Delete', '/TN', 'AtomicRTL-AutoGuard', '/F'], {
            stdio: 'ignore',
            windowsHide: true,
            timeout: 5000
        });
        log('info', 'تسک نگهبان آپدیت (AtomicRTL-AutoGuard) حذف شد.');
    } catch (_) {}

    try {
        childProcess.execFileSync('reg', [
            'delete', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run',
            '/v', 'AtomicRTL-AutoGuard', '/f'
        ], { stdio: 'ignore', windowsHide: true, timeout: 5000 });
    } catch (_) {}
}

function resolvePayloadSource(runtimeDir) {
    var candidates = [
        path.join(ROOT, 'payload', 'atomic-rtl-extension.mjs'),
        path.join(runtimeDir, 'payload', 'atomic-rtl-extension.mjs')
    ];
    for (var i = 0; i < candidates.length; i++) {
        if (fs.existsSync(candidates[i])) return candidates[i];
    }
    throw new Error('Built extension payload not found. Run "npm run build" first.');
}

function createExtPackageJson() {
    return JSON.stringify({
        name: EXT_NAME,
        productName: 'Atomic Persian RTL',
        version: '1.0.0',
        description: 'Smart Persian/Arabic RTL, Vazirmatn typography, and live settings panel for Atomic Chat',
        main: 'dist/index.js',
        license: 'MIT'
    }, null, 2) + '\n';
}

function installExtension(options) {
    var opts = options || {};
    var logs = [];
    function log(level, text) {
        logs.push({ level: level, text: text });
        if (typeof opts.logger === 'function') opts.logger(level, text);
    }

    var dataDir = assertSafeDataDir((opts.dataDir && opts.dataDir.trim()) || detect.getDefaultDataDir());
    var runtimeDir = assertSafeRuntimeDir((opts.runtimeDir && opts.runtimeDir.trim()) || detect.getDefaultRuntimeDir());
    var dryRun = !!opts.dryRun;
    var installGuard = opts.installGuard !== false;
    var cleanConfig = cfgApi.sanitize(Object.assign({}, opts.config || {}, { updatedAt: Date.now() }), cfgApi.BASE_DEFAULTS);

    var extDir = path.join(dataDir, 'extensions');
    var extJsonPath = path.join(extDir, 'extensions.json');
    var extFolder = path.join(extDir, '@atomic-rtl', 'persian-rtl-extension');
    var entryPath = path.join(extFolder, 'dist', 'index.js');
    var configPath = path.join(extFolder, 'config.json');
    var payloadSrc = resolvePayloadSource(runtimeDir);

    log('info', 'مسیر داده Atomic Chat: ' + dataDir);
    log('info', 'مسیر فایل‌های پشتیبان فارسی‌ساز: ' + runtimeDir);

    if (dryRun) {
        log('warn', '[Dry-Run] بدون تغییر در فایل‌ها: اکستنشن در ' + extFolder + ' نصب و در extensions.json ثبت می‌شود.');
        return { ok: true, dryRun: true, logs: logs, config: cleanConfig, extFolder: extFolder };
    }

    fs.mkdirSync(path.join(runtimeDir, 'payload'), { recursive: true });
    fs.mkdirSync(path.join(runtimeDir, 'tools'), { recursive: true });
    fs.mkdirSync(path.join(runtimeDir, 'src', 'payload'), { recursive: true });

    fs.copyFileSync(payloadSrc, path.join(runtimeDir, 'payload', 'atomic-rtl-extension.mjs'));
    var copyPairs = [
        [path.join(ROOT, 'tools', 'atomic-detect.js'), path.join(runtimeDir, 'tools', 'atomic-detect.js')],
        [path.join(ROOT, 'tools', 'extension-installer.js'), path.join(runtimeDir, 'tools', 'extension-installer.js')],
        [path.join(ROOT, 'src', 'payload', 'config.js'), path.join(runtimeDir, 'src', 'payload', 'config.js')]
    ];
    copyPairs.forEach(function (pair) {
        if (fs.existsSync(pair[0]) && path.resolve(pair[0]) !== path.resolve(pair[1])) {
            fs.copyFileSync(pair[0], pair[1]);
        }
    });

    var configJsonText = JSON.stringify(cleanConfig, null, 2) + '\n';
    writeFileAtomic(path.join(runtimeDir, 'config.json'), configJsonText);
    log('ok', 'فایل‌های هسته در مسیر امن کاربری ذخیره شدند.');

    fs.mkdirSync(path.join(extFolder, 'dist'), { recursive: true });
    writeFileAtomic(path.join(extFolder, 'package.json'), createExtPackageJson());
    fs.copyFileSync(payloadSrc, entryPath);
    writeFileAtomic(configPath, configJsonText);
    log('ok', 'اکستنشن بومی @atomic-rtl/persian-rtl-extension در مسیر اکستنشن‌ها ایجاد شد.');

    var existingList = detect.readJsonSafe(extJsonPath, []);
    if (fs.existsSync(extJsonPath) && !fs.existsSync(extJsonPath + '.artl-orig')) {
        fs.copyFileSync(extJsonPath, extJsonPath + '.artl-orig');
        log('info', 'نسخه پشتیبان extensions.json.artl-orig ایجاد شد.');
    }

    var normalizedList = Array.isArray(existingList) ? existingList.map(function (item) {
        if (item && typeof item === 'object' && typeof item._active !== 'boolean' && typeof item.active === 'boolean') {
            return Object.assign({}, item, { _active: item.active });
        }
        return item;
    }) : [];
    var updatedList = mergeExtensionEntry(normalizedList, makeManifestEntry(extDir));
    writeFileAtomic(extJsonPath, JSON.stringify(updatedList, null, 2) + '\n');
    log('ok', 'فایل extensions.json با حفظ سایر اکستنشن‌های Atomic Chat به‌روزرسانی شد.');

    if (installGuard && process.platform === 'win32' && !opts.skipSystemHooks) {
        installAutoGuard(runtimeDir, log);
    }

    return { ok: true, dryRun: false, logs: logs, config: cleanConfig, extFolder: extFolder };
}

function syncConfig(options) {
    var opts = options || {};
    var logs = [];
    function log(level, text) {
        logs.push({ level: level, text: text });
        if (typeof opts.logger === 'function') opts.logger(level, text);
    }

    var dataDir = (opts.dataDir && opts.dataDir.trim()) || detect.getDefaultDataDir();
    var runtimeDir = (opts.runtimeDir && opts.runtimeDir.trim()) || detect.getDefaultRuntimeDir();
    var dryRun = !!opts.dryRun;
    var cleanConfig = cfgApi.sanitize(Object.assign({}, opts.config || {}, { updatedAt: Date.now() }), cfgApi.BASE_DEFAULTS);

    if (dryRun) {
        log('warn', '[Dry-Run] تنظیمات جدید شبیه‌سازی شد و روی دیسک نوشته نشد.');
        return { ok: true, dryRun: true, logs: logs, config: cleanConfig };
    }

    var configJsonText = JSON.stringify(cleanConfig, null, 2) + '\n';
    writeFileAtomic(path.join(runtimeDir, 'config.json'), configJsonText);

    if (dataDir) {
        var extConfigPath = path.join(dataDir, 'extensions', '@atomic-rtl', 'persian-rtl-extension', 'config.json');
        if (fs.existsSync(path.dirname(extConfigPath))) {
            writeFileAtomic(extConfigPath, configJsonText);
            log('ok', 'تنظیمات جدید ذخیره و به‌صورت زنده با Atomic Chat همگام‌سازی شد.');
        } else {
            log('warn', 'اکستنشن هنوز نصب نیست؛ ابتدا «نصب و فعال‌سازی فارسی‌ساز» را بزنید.');
        }
    }

    return { ok: true, dryRun: false, logs: logs, config: cleanConfig };
}

function uninstallExtension(options) {
    var opts = options || {};
    var logs = [];
    function log(level, text) {
        logs.push({ level: level, text: text });
        if (typeof opts.logger === 'function') opts.logger(level, text);
    }

    var rawDataDir = (opts.dataDir && opts.dataDir.trim()) || detect.getDefaultDataDir();
    var dataDir = rawDataDir ? assertSafeDataDir(rawDataDir) : '';
    var runtimeDir = assertSafeRuntimeDir((opts.runtimeDir && opts.runtimeDir.trim()) || detect.getDefaultRuntimeDir());
    var dryRun = !!opts.dryRun;

    if (dryRun) {
        log('warn', '[Dry-Run] شبیه‌سازی حذف کامل اکستنشن و بازگردانی extensions.json.');
        return { ok: true, dryRun: true, logs: logs };
    }

    if (dataDir) {
        var extDir = path.join(dataDir, 'extensions');
        var extJsonPath = path.join(extDir, 'extensions.json');
        var extFolder = path.join(extDir, '@atomic-rtl');
        if (fs.existsSync(extJsonPath)) {
            var current = detect.readJsonSafe(extJsonPath, []);
            var cleaned = removeExtensionEntry(current, EXT_NAME);
            writeFileAtomic(extJsonPath, JSON.stringify(cleaned, null, 2) + '\n');
            log('ok', 'ورودی فارسی‌ساز از extensions.json حذف شد.');
        }
        if (fs.existsSync(extFolder)) {
            fs.rmSync(extFolder, { recursive: true, force: true });
            log('ok', 'پوشه اکستنشن فارسی‌ساز پاک شد.');
        }
    }

    if (process.platform === 'win32' && !opts.skipSystemHooks) {
        removeAutoGuard(log);
    }

    if (runtimeDir && fs.existsSync(runtimeDir)) {
        fs.rmSync(runtimeDir, { recursive: true, force: true });
        log('ok', 'پوشه پشتیبان کاربری (' + runtimeDir + ') پاک شد.');
    }

    return { ok: true, dryRun: false, logs: logs };
}

function runGuard(options) {
    var opts = options || {};
    var sys = detect.inspectSystem({
        customDataDir: opts.dataDir,
        runtimeDir: opts.runtimeDir,
        skipProcessCheck: true,
        skipGuardCheck: true,
        skipFontScan: true
    });
    if (!sys.dataExists) return { ok: true, action: 'no-data-dir' };
    if (sys.extensionInstalled) return { ok: true, action: 'already-present' };
    var saved = sys.savedProfile || cfgApi.BASE_DEFAULTS;
    return Object.assign({ action: 'restored' }, installExtension({
        dataDir: sys.dataDir,
        runtimeDir: sys.runtimeDir,
        config: saved,
        installGuard: false,
        skipSystemHooks: true
    }));
}

function launchAtomicChat(options) {
    var opts = options || {};
    var exePath = (opts.exePath && opts.exePath.trim()) || detect.getDefaultExePath();
    if (!exePath || path.basename(exePath).toLowerCase() !== 'atomic-chat.exe') {
        throw new Error('Blocked unsafe executable path: only Atomic-Chat.exe is allowed.');
    }
    if (!fs.existsSync(exePath)) {
        throw new Error('Atomic-Chat.exe not found at: ' + exePath);
    }
    var child = childProcess.spawn(exePath, [], {
        detached: true,
        stdio: 'ignore',
        windowsHide: false
    });
    child.unref();
    return { ok: true, exePath: exePath };
}

function restartAtomicChat(options) {
    var opts = options || {};
    if (process.platform === 'win32') {
        try {
            childProcess.execFileSync('taskkill', ['/IM', 'Atomic-Chat.exe', '/F'], {
                stdio: 'ignore',
                windowsHide: true,
                timeout: 5000
            });
        } catch (_) {}
    }
    return launchAtomicChat(opts);
}

if (require.main === module) {
    var args = process.argv.slice(2);
    if (args.indexOf('--guard') !== -1) {
        runGuard();
    } else if (args.indexOf('--install') !== -1) {
        console.log(JSON.stringify(installExtension({}), null, 2));
    } else if (args.indexOf('--uninstall') !== -1) {
        console.log(JSON.stringify(uninstallExtension({}), null, 2));
    } else if (args.indexOf('--status') !== -1) {
        console.log(JSON.stringify(detect.inspectSystem({ skipFontScan: true }), null, 2));
    }
}

module.exports = {
    EXT_NAME: EXT_NAME,
    makeManifestEntry: makeManifestEntry,
    mergeExtensionEntry: mergeExtensionEntry,
    removeExtensionEntry: removeExtensionEntry,
    installExtension: installExtension,
    syncConfig: syncConfig,
    uninstallExtension: uninstallExtension,
    runGuard: runGuard,
    launchAtomicChat: launchAtomicChat,
    restartAtomicChat: restartAtomicChat
};
