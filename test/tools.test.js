'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var fs = require('node:fs');
var path = require('node:path');
var os = require('node:os');

var detect = require('../tools/atomic-detect');
var installer = require('../tools/extension-installer');
var builder = require('../tools/build-payload');

test('mergeExtensionEntry preserves existing extensions and sets both active and _active', function () {
    var existing = [
        { name: '@janhq/assistant-extension', active: true, url: 'a.js' }
    ];
    var entry = installer.makeManifestEntry('C:\\data\\extensions');
    var merged = installer.mergeExtensionEntry(existing, entry);
    assert.equal(merged.length, 2);
    assert.equal(merged[0].name, '@janhq/assistant-extension');
    assert.equal(merged[1].name, installer.EXT_NAME);
    assert.equal(merged[1].active, true);
    assert.equal(merged[1]._active, true);

    var removed = installer.removeExtensionEntry(merged, installer.EXT_NAME);
    assert.equal(removed.length, 1);
    assert.equal(removed[0].name, '@janhq/assistant-extension');
});

test('installExtension, syncConfig, runGuard recovery, and uninstallExtension lifecycle', function () {
    builder.run();
    var tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'artl-test-'));
    try {
        var dataDir = path.join(tmp, 'data');
        var runtimeDir = path.join(tmp, 'runtime');
        var extDir = path.join(dataDir, 'extensions');
        fs.mkdirSync(extDir, { recursive: true });
        fs.writeFileSync(path.join(dataDir, 'store.json'), JSON.stringify({ version: '2.6.6' }), 'utf8');
        fs.writeFileSync(
            path.join(extDir, 'extensions.json'),
            JSON.stringify([{ name: '@janhq/assistant-extension', active: true, url: 'x.js' }], null, 2),
            'utf8'
        );

        var res = installer.installExtension({
            dataDir: dataDir,
            runtimeDir: runtimeDir,
            config: { fontName: 'Vazirmatn', textScale: 105 },
            installGuard: false,
            skipSystemHooks: true
        });
        assert.equal(res.ok, true);
        assert.equal(fs.existsSync(path.join(extDir, 'extensions.json.artl-orig')), true);
        assert.equal(fs.existsSync(path.join(extDir, '@atomic-rtl', 'persian-rtl-extension', 'dist', 'index.js')), true);

        var sys = detect.inspectSystem({
            customDataDir: dataDir,
            runtimeDir: runtimeDir,
            skipProcessCheck: true,
            skipGuardCheck: true,
            skipFontScan: true
        });
        assert.equal(sys.appVersion, '2.6.6');
        assert.equal(sys.extensionInstalled, true);
        assert.equal(sys.manifestActive, true);
        assert.equal(sys.extensionCount, 2);

        installer.syncConfig({
            dataDir: dataDir,
            runtimeDir: runtimeDir,
            config: { fontName: 'Estedad', persianDigits: true },
            skipSystemHooks: true
        });
        var extCfg = JSON.parse(fs.readFileSync(sys.extConfigPath, 'utf8'));
        assert.equal(extCfg.fontName, 'Estedad');
        assert.equal(extCfg.persianDigits, true);

        // Simulate Atomic Chat upgrade wiping extensions directory.
        fs.rmSync(extDir, { recursive: true, force: true });
        fs.mkdirSync(extDir, { recursive: true });
        fs.writeFileSync(path.join(extDir, 'extensions.json'), '[]', 'utf8');

        var guardRes = installer.runGuard({ dataDir: dataDir, runtimeDir: runtimeDir });
        assert.equal(guardRes.action, 'restored');
        var restoredCfg = JSON.parse(fs.readFileSync(sys.extConfigPath, 'utf8'));
        assert.equal(restoredCfg.fontName, 'Estedad');

        installer.uninstallExtension({
            dataDir: dataDir,
            runtimeDir: runtimeDir,
            skipSystemHooks: true
        });
        var finalList = JSON.parse(fs.readFileSync(path.join(extDir, 'extensions.json'), 'utf8'));
        assert.equal(finalList.length, 0);
        assert.equal(fs.existsSync(runtimeDir), false);
    } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
    }
});

test('installer blocks unsafe executable and system directory targets', function () {
    assert.throws(function () {
        installer.launchAtomicChat({ exePath: 'C:\\Windows\\System32\\cmd.exe' });
    }, /Blocked unsafe executable/);

    assert.throws(function () {
        installer.uninstallExtension({
            dataDir: 'C:\\Windows\\System32',
            runtimeDir: 'C:\\Windows',
            skipSystemHooks: true
        });
    }, /Unsafe/);
});
