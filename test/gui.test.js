'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var fs = require('node:fs');
var http = require('node:http');
var os = require('node:os');
var path = require('node:path');

var gui = require('../tools/gui-installer');

test('isAllowedFontPath permits only Windows font directories and font extensions', function () {
    var localFont = path.join(process.env.LOCALAPPDATA || 'C:\\Users\\Test\\AppData\\Local', 'Microsoft', 'Windows', 'Fonts', 'Vazirmatn-Regular.ttf');
    var sysFont = path.join(process.env.WINDIR || 'C:\\Windows', 'Fonts', 'tahoma.ttf');
    assert.equal(gui.isAllowedFontPath(localFont), true);
    assert.equal(gui.isAllowedFontPath(sysFont), true);
    assert.equal(gui.isAllowedFontPath('C:\\Windows\\System32\\cmd.exe'), false);
    assert.equal(gui.isAllowedFontPath('..\\..\\secret.ttf'), false);
    assert.equal(gui.isAllowedFontPath(localFont + '.exe'), false);
});

test('buildBrowserLaunchArgs and seedNativeProfile disable translate and browser chrome tells', function () {
    var tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'artl-prof-'));
    try {
        var prefsPath = gui.seedNativeProfile(tmp);
        var prefs = JSON.parse(fs.readFileSync(prefsPath, 'utf8'));
        assert.equal(prefs.translate.enabled, false);
        assert.equal(prefs.edge.sidebar.enabled, false);
        assert.deepEqual(prefs.translate_blocked_languages, ['fa', 'en', 'ar']);

        var args = gui.buildBrowserLaunchArgs('http://127.0.0.1:12345/', tmp, { width: 1280, height: 840, x: 320, y: 75 });
        assert.ok(args.indexOf('--disable-translate') !== -1);
        assert.ok(args.indexOf('--disable-extensions') !== -1);
        assert.ok(args.indexOf('--force-dark-mode') !== -1);
        assert.ok(args.indexOf('--window-size=1280,840') !== -1);
        assert.ok(args.indexOf('--window-position=320,75') !== -1);
        assert.ok(args.some(function (a) { return a.indexOf('--disable-features=Translate,TranslateUI') === 0; }));
    } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
    }
});

test('computeWindowGeometry adapts window dimensions and centers across display resolutions', function () {
    var fhd = gui.computeWindowGeometry({ x: 0, y: 0, width: 1920, height: 990 });
    assert.equal(fhd.width, 1280);
    assert.equal(fhd.height, 860);
    assert.ok(fhd.x > 0 && fhd.y > 0);

    var laptop = gui.computeWindowGeometry({ x: 0, y: 0, width: 1366, height: 728 });
    assert.ok(laptop.width >= 960 && laptop.width <= 1342);
    assert.ok(laptop.height >= 640 && laptop.height <= 704);

    var hd720 = gui.computeWindowGeometry({ x: 0, y: 0, width: 1280, height: 680 });
    assert.ok(hd720.width >= 960 && hd720.width <= 1256);
    assert.ok(hd720.height <= 656);

    var qhd = gui.computeWindowGeometry({ x: 100, y: 50, width: 2560, height: 1400 });
    assert.equal(qhd.width, 1280);
    assert.equal(qhd.height, 860);
    assert.equal(qhd.x, 100 + Math.round((2560 - 1280) / 2));
});

test('GUI HTTP server enforces session token, host/origin checks, security headers, and serves UI', async function () {
    var srv = gui.createGuiServer({ allowShutdown: false });
    var info = await srv.start(0);
    try {
        var rHtml = await fetch(info.url);
        assert.equal(rHtml.status, 200);
        assert.equal(rHtml.headers.get('x-frame-options'), 'DENY');
        assert.equal(rHtml.headers.get('x-content-type-options'), 'nosniff');
        assert.equal(rHtml.headers.get('referrer-policy'), 'no-referrer');
        assert.match(rHtml.headers.get('content-security-policy') || '', /frame-ancestors 'none'/);

        var html = await rHtml.text();
        assert.match(html, /lang="fa" dir="rtl"/);
        assert.match(html, /translate="no"/);
        assert.match(html, /name="google" content="notranslate"/);
        var m = html.match(/<meta name="artl-token" content="([a-f0-9]+)">/);
        assert.ok(m && m[1], 'session token meta tag must be injected');
        var token = m[1];

        var rCss = await fetch(info.url + 'app.css');
        assert.equal(rCss.status, 200);

        var rJs = await fetch(info.url + 'app.js');
        assert.equal(rJs.status, 200);

        // Unauthorized without token
        var rNoToken = await fetch(info.url + 'api/state');
        assert.equal(rNoToken.status, 403);

        var rNoTokenPost = await fetch(info.url + 'api/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'status' })
        });
        assert.equal(rNoTokenPost.status, 403);

        // Cross-origin blocked even with token
        var rCrossOrigin = await fetch(info.url + 'api/state', {
            headers: {
                'X-ARTL-Token': token,
                Origin: 'https://evil.example'
            }
        });
        assert.equal(rCrossOrigin.status, 403);

        // Forged Host header (DNS rebinding) blocked
        var forgedStatus = await new Promise(function (resolve, reject) {
            var req = http.request({
                host: '127.0.0.1',
                port: info.port,
                path: '/api/state',
                method: 'GET',
                headers: {
                    Host: 'evil.example',
                    'X-ARTL-Token': token
                }
            }, function (res) {
                res.resume();
                resolve(res.statusCode);
            });
            req.on('error', reject);
            req.end();
        });
        assert.equal(forgedStatus, 403);

        // Authorized with valid token
        var rState = await fetch(info.url + 'api/state', {
            headers: { 'X-ARTL-Token': token }
        });
        assert.equal(rState.status, 200);
        var state = await rState.json();
        assert.ok(state.freeCatalog && state.freeCatalog.Vazirmatn);
        assert.ok(state.defaults && state.defaults.fontName);

        var rAction = await fetch(info.url + 'api/action', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-ARTL-Token': token
            },
            body: JSON.stringify({ action: 'status' })
        });
        assert.equal(rAction.status, 200);
        var actJson = await rAction.json();
        assert.equal(actJson.ok, true);

        var rBadFont = await fetch(info.url + 'api/install-font', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-ARTL-Token': token
            },
            body: JSON.stringify({ family: 'NotInCatalogFont' })
        });
        assert.equal(rBadFont.status, 400);
    } finally {
        await srv.close();
    }
});
