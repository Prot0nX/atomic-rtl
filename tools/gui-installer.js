'use strict';

var http = require('node:http');
var crypto = require('node:crypto');
var fs = require('node:fs');
var path = require('node:path');
var os = require('node:os');
var childProcess = require('node:child_process');
var detect = require('./atomic-detect');
var installer = require('./extension-installer');
var cfgApi = require('../src/payload/config');

var ROOT = path.resolve(__dirname, '..');
var GUI_DIR = path.join(ROOT, 'src', 'gui');

var FREE_FONT_CATALOG = {
    Vazirmatn: { repo: 'rastikerdar/vazirmatn', labelFa: 'وزیرمتن · پیشنهادی' },
    Estedad: { repo: 'aminabedi68/Estedad', labelFa: 'استعداد' },
    Shabnam: { repo: 'rastikerdar/shabnam-font', labelFa: 'شبنم' },
    Sahel: { repo: 'rastikerdar/sahel-font', labelFa: 'ساحل' },
    Mikhak: { repo: 'aminabedi68/Mikhak', labelFa: 'میخک' },
    Samim: { repo: 'rastikerdar/samim-font', labelFa: 'صمیم' },
    Parastoo: { repo: 'rastikerdar/parastoo-font', labelFa: 'پرستو' },
    Tanha: { repo: 'rastikerdar/tanha-font', labelFa: 'تنها' }
};

var MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.json': 'application/json; charset=utf-8',
    '.ttf': 'font/ttf',
    '.otf': 'font/otf'
};

var cachedFontFiles = {};

function getPkgVersion() {
    try {
        var pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
        return pkg.version || '1.0.0';
    } catch (_) {
        return '1.0.0';
    }
}

function isAllowedFontPath(filePath) {
    if (!filePath || typeof filePath !== 'string') return false;
    if (!/\.(ttf|otf)$/i.test(filePath)) return false;
    var resolved = path.resolve(filePath);
    var localFonts = path.resolve(path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Windows', 'Fonts'));
    var sysFonts = path.resolve(path.join(process.env.WINDIR || 'C:\\Windows', 'Fonts'));
    var lower = resolved.toLowerCase();
    return (
        (localFonts && lower.startsWith(localFonts.toLowerCase() + path.sep)) ||
        (sysFonts && lower.startsWith(sysFonts.toLowerCase() + path.sep))
    );
}

function getFontFile(family, weight) {
    if (!family || !cachedFontFiles[family]) return '';
    var map = cachedFontFiles[family];
    var w = Number(weight) || 400;
    var candidate = map[w] || map[400] || map.any || '';
    if (candidate && isAllowedFontPath(candidate) && fs.existsSync(candidate)) {
        return candidate;
    }
    return '';
}

function getFontInstallPsScript() {
    return [
        '$ErrorActionPreference = "Stop"',
        '$repo = $env:ARTL_FONT_REPO',
        '$family = $env:ARTL_FONT_FAMILY',
        '[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12',
        '$headers = @{ "User-Agent" = "atomic-rtl-installer" }',
        '$rel = Invoke-RestMethod -Uri ("https://api.github.com/repos/" + $repo + "/releases/latest") -Headers $headers -TimeoutSec 25',
        '$asset = $rel.assets | Where-Object { $_.name -match "\\.zip$" -and $_.name -notmatch "(webfont|woff|src|source)" } | Select-Object -First 1',
        'if (-not $asset) { $asset = $rel.assets | Where-Object { $_.name -match "\\.zip$" } | Select-Object -First 1 }',
        'if (-not $asset) { throw "No ZIP release asset found for $family." }',
        'if ($asset.browser_download_url -notmatch "^https://(github\\.com|objects\\.githubusercontent\\.com|release-assets\\.githubusercontent\\.com)/") { throw "Blocked untrusted font download URL." }',
        '$tmp = Join-Path $env:TEMP ("artl-font-" + [guid]::NewGuid().ToString("N"))',
        'New-Item -ItemType Directory -Path $tmp -Force | Out-Null',
        'try {',
        '  $zipPath = Join-Path $tmp "font.zip"',
        '  $extDir = Join-Path $tmp "extract"',
        '  Invoke-WebRequest -Uri $asset.browser_download_url -OutFile $zipPath -Headers $headers -TimeoutSec 60',
        '  Expand-Archive -Path $zipPath -DestinationPath $extDir -Force',
        '  $all = @(Get-ChildItem -Path $extDir -Recurse -File -Include *.ttf,*.otf | Where-Object { $_.FullName -notmatch "\\\\(web|woff|variable|hinted-?off)\\\\" })',
        '  $picks = @($all | Where-Object { $_.Name -match "^" + [regex]::Escape($family) + "[-_ ]?(Regular|Medium|SemiBold|Bold|Light|Variable|\\[wght\\])?\\.(ttf|otf)$" })',
        '  if ($picks.Count -eq 0) { $picks = @($all | Where-Object { $_.Name -notmatch "(FD|NL|Digits|UI)" } | Select-Object -First 6) }',
        '  if ($picks.Count -eq 0) { $picks = @($all | Select-Object -First 6) }',
        '  if ($picks.Count -eq 0) { throw "No TTF/OTF files found in release archive." }',
        '  $destDir = Join-Path $env:LOCALAPPDATA "Microsoft\\Windows\\Fonts"',
        '  New-Item -ItemType Directory -Path $destDir -Force | Out-Null',
        '  $regKey = "HKCU:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts"',
        '  if (-not (Test-Path $regKey)) { New-Item -Path $regKey -Force | Out-Null }',
        '  $installed = @()',
        '  foreach ($f in $picks) {',
        '    $dst = Join-Path $destDir $f.Name',
        '    Copy-Item -LiteralPath $f.FullName -Destination $dst -Force',
        '    $tag = [IO.Path]::GetFileNameWithoutExtension($f.Name) + " (TrueType)"',
        '    Set-ItemProperty -Path $regKey -Name $tag -Value $dst -Force',
        '    $installed += $f.Name',
        '  }',
        '  Add-Type -TypeDefinition "using System; using System.Runtime.InteropServices; public class AtomicFontNotify { [DllImport(\\"gdi32.dll\\")] public static extern int AddFontResource(string lpFilename); [DllImport(\\"user32.dll\\")] public static extern IntPtr SendMessageTimeout(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam, uint fuFlags, uint uTimeout, out IntPtr lpdwResult); }"',
        '  foreach ($fn in $installed) { [void][AtomicFontNotify]::AddFontResource((Join-Path $destDir $fn)) }',
        '  $out = [IntPtr]::Zero',
        '  [void][AtomicFontNotify]::SendMessageTimeout([IntPtr]0xffff, 0x001D, [IntPtr]0, [IntPtr]0, 2, 1000, [ref]$out)',
        '  Write-Output (@{ installed = $installed; tag = $rel.tag_name } | ConvertTo-Json -Compress)',
        '} finally {',
        '  Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue',
        '}'
    ].join('\n');
}

async function installFreeFont(family) {
    if (!family || !Object.prototype.hasOwnProperty.call(FREE_FONT_CATALOG, family)) {
        return { status: 400, payload: { ok: false, error: 'Unsupported font family: ' + family } };
    }
    var entry = FREE_FONT_CATALOG[family];
    try {
        var out = childProcess.execFileSync('powershell.exe', [
            '-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', getFontInstallPsScript()
        ], {
            encoding: 'utf8',
            env: Object.assign({}, process.env, { ARTL_FONT_REPO: entry.repo, ARTL_FONT_FAMILY: family }),
            timeout: 90000,
            windowsHide: true
        }).trim();
        cachedFontFiles = {};
        var parsed = out ? JSON.parse(out) : { installed: [] };
        return { status: 200, payload: { ok: true, family: family, installed: parsed.installed || [], tag: parsed.tag || '' } };
    } catch (e) {
        return { status: 500, payload: { ok: false, error: e && e.message ? e.message : String(e) } };
    }
}

function collectState(customExePath, customDataDir) {
    var sys = detect.inspectSystem({
        customExePath: customExePath,
        customDataDir: customDataDir
    });
    if (sys.fontFiles) cachedFontFiles = sys.fontFiles;
    var defaults = cfgApi.buildDefaults(sys.savedProfile || {});
    return {
        version: getPkgVersion(),
        system: {
            exePath: sys.exePath,
            exeExists: sys.exeExists,
            dataDir: sys.dataDir,
            dataExists: sys.dataExists,
            runtimeDir: sys.runtimeDir,
            appVersion: sys.appVersion,
            running: sys.running,
            extensionInstalled: sys.extensionInstalled,
            manifestActive: sys.manifestActive,
            backupExists: sys.backupExists,
            autoGuard: sys.autoGuard,
            extensionCount: sys.extensionCount
        },
        fonts: sys.fonts,
        freeCatalog: FREE_FONT_CATALOG,
        defaults: defaults
    };
}

function buildConfigFromBody(body) {
    var raw = (body && body.config && typeof body.config === 'object') ? body.config : {};
    return cfgApi.sanitize(raw, cfgApi.BASE_DEFAULTS);
}

function runAction(body) {
    var action = body && body.action;
    var customDataDir = (body && typeof body.dataDir === 'string') ? body.dataDir.trim() : '';
    var customExePath = (body && typeof body.exePath === 'string') ? body.exePath.trim() : '';
    var installGuard = !(body && body.installGuard === false);
    var cfg = buildConfigFromBody(body);

    if (action === 'status') {
        var st = collectState(customExePath, customDataDir);
        return {
            ok: true,
            action: action,
            logs: [
                { level: 'info', text: 'نسخه Atomic Chat: ' + (st.system.appVersion || 'نامشخص') },
                { level: st.system.extensionInstalled ? 'ok' : 'warn', text: st.system.extensionInstalled ? 'اکستنشن فارسی‌ساز فعال و متصل است.' : 'اکستنشن فارسی‌ساز هنوز نصب نشده است.' },
                { level: st.system.autoGuard.installed ? 'ok' : 'warn', text: st.system.autoGuard.installed ? ('نگهبان آپدیت فعال (' + st.system.autoGuard.method + ')') : 'نگهبان آپدیت غیرفعال است.' }
            ],
            state: st
        };
    }

    if (action === 'install' || action === 'dry-run') {
        var res = installer.installExtension({
            dataDir: customDataDir,
            config: cfg,
            dryRun: action === 'dry-run',
            installGuard: installGuard
        });
        return { ok: res.ok, action: action, logs: res.logs, state: collectState(customExePath, customDataDir) };
    }

    if (action === 'sync') {
        var syncRes = installer.syncConfig({
            dataDir: customDataDir,
            config: cfg,
            dryRun: false
        });
        return { ok: syncRes.ok, action: action, logs: syncRes.logs, state: collectState(customExePath, customDataDir) };
    }

    if (action === 'uninstall') {
        var unRes = installer.uninstallExtension({
            dataDir: customDataDir,
            dryRun: false
        });
        return { ok: unRes.ok, action: action, logs: unRes.logs, state: collectState(customExePath, customDataDir) };
    }

    if (action === 'launch') {
        var lRes = installer.launchAtomicChat({ exePath: customExePath });
        return {
            ok: lRes.ok,
            action: action,
            logs: [{ level: 'ok', text: 'برنامه Atomic Chat اجرا شد: ' + lRes.exePath }],
            state: collectState(customExePath, customDataDir)
        };
    }

    if (action === 'restart') {
        var rRes = installer.restartAtomicChat({ exePath: customExePath });
        return {
            ok: rRes.ok,
            action: action,
            logs: [{ level: 'ok', text: 'برنامه Atomic Chat مجدداً راه‌اندازی شد: ' + rRes.exePath }],
            state: collectState(customExePath, customDataDir)
        };
    }

    return {
        ok: false,
        action: action || 'unknown',
        logs: [{ level: 'err', text: 'عملیات ناشناخته: ' + String(action || '') }],
        state: collectState(customExePath, customDataDir)
    };
}

var CSP_HEADER = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "form-action 'none'"
].join('; ');

function securityHeaders(extra) {
    return Object.assign({
        'Content-Security-Policy': CSP_HEADER,
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'Cross-Origin-Opener-Policy': 'same-origin'
    }, extra || {});
}

function isValidHost(hostHeader, boundPort) {
    if (!hostHeader || typeof hostHeader !== 'string') return false;
    var h = hostHeader.trim().toLowerCase();
    if (h === '127.0.0.1' || h === 'localhost') return true;
    if (boundPort) {
        return h === '127.0.0.1:' + boundPort || h === 'localhost:' + boundPort;
    }
    return /^(127\.0\.0\.1|localhost):\d{1,5}$/.test(h);
}

function isSameOriginRequest(req, boundPort) {
    var secSite = req.headers['sec-fetch-site'];
    if (typeof secSite === 'string' && secSite.toLowerCase() === 'cross-site') {
        return false;
    }
    var origin = req.headers.origin;
    if (!origin) return true;
    var lower = String(origin).trim().toLowerCase();
    if (boundPort) {
        return lower === 'http://127.0.0.1:' + boundPort || lower === 'http://localhost:' + boundPort;
    }
    return /^http:\/\/(127\.0\.0\.1|localhost):\d{1,5}$/.test(lower);
}

function hasValidToken(req, expectedToken, queryToken) {
    var provided = req.headers['x-artl-token'] || queryToken || '';
    if (typeof provided !== 'string' || !provided || !expectedToken) return false;
    var a = Buffer.from(provided, 'utf8');
    var b = Buffer.from(expectedToken, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
}

function sendJson(res, statusCode, data) {
    var body = JSON.stringify(data);
    res.writeHead(statusCode, securityHeaders({
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
    }));
    res.end(body);
}

function readJsonBody(req, maxBytes) {
    return new Promise(function (resolve, reject) {
        var chunks = [];
        var total = 0;
        var limit = maxBytes || 65536;
        req.on('data', function (chunk) {
            total += chunk.length;
            if (total > limit) {
                reject(new Error('Request body too large'));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', function () {
            try {
                var text = Buffer.concat(chunks).toString('utf8').trim();
                resolve(text ? JSON.parse(text) : {});
            } catch (e) {
                reject(e);
            }
        });
        req.on('error', reject);
    });
}

function createGuiServer(options) {
    var opts = options || {};
    var sessionToken = crypto.randomBytes(24).toString('hex');
    var boundPort = 0;
    var server = http.createServer(async function (req, res) {
        try {
            if (!isValidHost(req.headers.host, boundPort)) {
                sendJson(res, 403, { ok: false, error: 'Forbidden host' });
                return;
            }
            if (!isSameOriginRequest(req, boundPort)) {
                sendJson(res, 403, { ok: false, error: 'Forbidden origin' });
                return;
            }

            var u = new URL(req.url || '/', 'http://127.0.0.1');
            var pathname = u.pathname;

            if (req.method === 'GET' && pathname === '/') {
                var htmlPath = path.join(GUI_DIR, 'index.html');
                var html = fs.readFileSync(htmlPath, 'utf8').replace(
                    '<!--ARTL_TOKEN_META-->',
                    '<meta name="artl-token" content="' + sessionToken + '">'
                );
                res.writeHead(200, securityHeaders({
                    'Content-Type': MIME_TYPES['.html'],
                    'Cache-Control': 'no-store'
                }));
                res.end(html);
                return;
            }

            if (req.method === 'GET' && (pathname === '/app.css' || pathname === '/app.js' || pathname === '/favicon.svg')) {
                var fileMap = {
                    '/app.css': 'app.css',
                    '/app.js': 'app.js',
                    '/favicon.svg': 'favicon.svg'
                };
                var filePath = path.join(GUI_DIR, fileMap[pathname]);
                var ext = path.extname(filePath);
                res.writeHead(200, securityHeaders({
                    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
                    'Cache-Control': 'no-store'
                }));
                fs.createReadStream(filePath).pipe(res);
                return;
            }

            if (req.method === 'GET' && pathname === '/api/font') {
                var fam = u.searchParams.get('family') || '';
                var weight = u.searchParams.get('weight') || '400';
                if (!Object.keys(cachedFontFiles).length) collectState('', '');
                var fontPath = getFontFile(fam, weight);
                if (!fontPath) {
                    res.writeHead(404, securityHeaders());
                    res.end('Font not found');
                    return;
                }
                var fext = path.extname(fontPath).toLowerCase();
                res.writeHead(200, securityHeaders({
                    'Content-Type': MIME_TYPES[fext] || 'application/octet-stream',
                    'Cache-Control': 'public, max-age=300'
                }));
                fs.createReadStream(fontPath).pipe(res);
                return;
            }

            if (pathname.indexOf('/api/') === 0 && !hasValidToken(req, sessionToken, u.searchParams.get('token'))) {
                sendJson(res, 403, { ok: false, error: 'Unauthorized session token' });
                return;
            }

            if (req.method === 'GET' && pathname === '/api/state') {
                var customExe = u.searchParams.get('exePath') || '';
                var customData = u.searchParams.get('dataDir') || '';
                sendJson(res, 200, collectState(customExe, customData));
                return;
            }

            if (req.method === 'POST' && pathname === '/api/install-font') {
                var fBody = await readJsonBody(req);
                var fRes = await installFreeFont(fBody && fBody.family);
                if (fRes.status === 200) {
                    fRes.payload.state = collectState(fBody.exePath || '', fBody.dataDir || '');
                }
                sendJson(res, fRes.status, fRes.payload);
                return;
            }

            if (req.method === 'POST' && pathname === '/api/action') {
                var aBody = await readJsonBody(req);
                var aRes = runAction(aBody);
                sendJson(res, aRes.ok ? 200 : 400, aRes);
                return;
            }

            if (req.method === 'POST' && pathname === '/api/shutdown') {
                sendJson(res, 200, { ok: true });
                if (opts.allowShutdown !== false) {
                    setTimeout(function () { server.close(); }, 150);
                }
                return;
            }

            res.writeHead(404, securityHeaders());
            res.end('Not found');
        } catch (err) {
            sendJson(res, 500, { ok: false, error: err && err.message ? err.message : String(err) });
        }
    });

    return {
        server: server,
        token: sessionToken,
        start: function (port) {
            return new Promise(function (resolve, reject) {
                server.once('error', reject);
                server.listen(port == null ? 0 : port, '127.0.0.1', function () {
                    var addr = server.address();
                    boundPort = addr.port;
                    resolve({
                        host: '127.0.0.1',
                        port: addr.port,
                        url: 'http://127.0.0.1:' + addr.port + '/',
                        token: sessionToken
                    });
                });
            });
        },
        close: function () {
            return new Promise(function (resolve) { server.close(function () { resolve(); }); });
        }
    };
}

function findBrowserExe() {
    var candidates = [
        path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
        path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
        path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(process.env.ProgramFiles || 'C:\\Program Files', 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe')
    ];
    for (var i = 0; i < candidates.length; i++) {
        if (candidates[i] && fs.existsSync(candidates[i])) return candidates[i];
    }
    return '';
}

function seedNativeProfile(profileDir) {
    var defDir = path.join(profileDir, 'Default');
    fs.mkdirSync(defDir, { recursive: true });
    var prefs = {
        translate: { enabled: false },
        translate_blocked_languages: ['fa', 'en', 'ar'],
        browser: { has_seen_welcome_page: true, check_default_browser: false },
        edge: { sidebar: { enabled: false }, hub_apps_sidebar_enabled: false },
        autofill: { enabled: false, profile_enabled: false, credit_card_enabled: false },
        credentials_enable_service: false,
        profile: { password_manager_enabled: false, exit_type: 'Normal' },
        spellcheck: { use_spelling_service: false }
    };
    var prefsPath = path.join(defDir, 'Preferences');
    fs.writeFileSync(prefsPath, JSON.stringify(prefs, null, 2), 'utf8');
    return prefsPath;
}

function cleanupStaleGuiProfiles() {
    try {
        var tmp = os.tmpdir();
        fs.readdirSync(tmp).forEach(function (name) {
            if (name.indexOf('artl-gui-') === 0) {
                try { fs.rmSync(path.join(tmp, name), { recursive: true, force: true }); } catch (_) {}
            }
        });
    } catch (_) {}
}

function detectScreenWorkArea() {
    var fallback = { x: 0, y: 0, width: 1366, height: 728 };
    if (process.platform !== 'win32') return fallback;
    try {
        var ps = 'Add-Type -AssemblyName System.Windows.Forms; $w=[System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea; Write-Output "$($w.X),$($w.Y),$($w.Width),$($w.Height)"';
        var out = childProcess.execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', ps], {
            encoding: 'utf8',
            windowsHide: true,
            timeout: 2500
        }).trim();
        var parts = out.split(',').map(function (n) { return parseInt(n, 10); });
        if (parts.length === 4 && parts.every(function (n) { return !isNaN(n); }) && parts[2] >= 320 && parts[3] >= 320) {
            return { x: parts[0], y: parts[1], width: parts[2], height: parts[3] };
        }
    } catch (_) {}
    return fallback;
}

function computeWindowGeometry(workArea) {
    var wa = workArea || { x: 0, y: 0, width: 1366, height: 728 };
    var maxW = Math.max(360, wa.width - 24);
    var width = wa.width - 24 < 960
        ? maxW
        : Math.min(maxW, Math.max(960, Math.min(1280, Math.round(wa.width * 0.78))));

    var maxH = Math.max(540, wa.height - 24);
    var height = wa.height - 24 < 660
        ? Math.min(wa.height - 16, maxH)
        : Math.min(maxH, Math.max(660, Math.min(860, Math.round(wa.height * 0.88))));

    var x = (wa.x || 0) + Math.max(0, Math.round((wa.width - width) / 2));
    var y = (wa.y || 0) + Math.max(0, Math.round((wa.height - height) / 2));
    return { width: width, height: height, x: x, y: y };
}

function buildBrowserLaunchArgs(url, profileDir, geometry) {
    var g = geometry || { width: 1180, height: 780 };
    var args = [
        '--app=' + url,
        '--user-data-dir=' + profileDir,
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-translate',
        '--disable-features=Translate,TranslateUI,msEdgeSidebarV2,msEdgeSidebar,msUndersideButton,msEdgeMiniMenu,msEdgeDiscover,AutofillServerCommunication,MediaRouter,OptimizationHints',
        '--disable-extensions',
        '--disable-sync',
        '--disable-default-apps',
        '--disable-background-networking',
        '--disable-notifications',
        '--disable-infobars',
        '--no-pings',
        '--force-dark-mode',
        '--window-size=' + g.width + ',' + g.height
    ];
    if (typeof g.x === 'number' && typeof g.y === 'number') {
        args.push('--window-position=' + g.x + ',' + g.y);
    }
    return args;
}

function openDesktopWindow(url, onClosed) {
    var exe = findBrowserExe();
    if (!exe) {
        if (process.platform === 'win32') {
            childProcess.spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
        }
        return null;
    }
    cleanupStaleGuiProfiles();
    var profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'artl-gui-'));
    seedNativeProfile(profileDir);
    var geometry = computeWindowGeometry(detectScreenWorkArea());
    var child = childProcess.spawn(exe, buildBrowserLaunchArgs(url, profileDir, geometry), {
        detached: false,
        stdio: 'ignore',
        windowsHide: false
    });
    child.once('exit', function () {
        try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch (_) {}
        if (typeof onClosed === 'function') onClosed();
    });
    return child;
}

function parseCli(argv) {
    var out = { port: 0, noOpen: false };
    for (var i = 0; i < argv.length; i++) {
        if (argv[i] === '--no-open') out.noOpen = true;
        else if (argv[i] === '--port' && argv[i + 1]) {
            out.port = Number(argv[i + 1]) || 0;
            i++;
        }
    }
    return out;
}

if (require.main === module) {
    var cli = parseCli(process.argv.slice(2));
    var gui = createGuiServer();
    gui.start(cli.port).then(function (info) {
        console.log('Atomic RTL GUI running at ' + info.url);
        if (!cli.noOpen) {
            openDesktopWindow(info.url, function () {
                gui.close().then(function () { process.exit(0); });
            });
        }
    }).catch(function (err) {
        console.error(err);
        process.exit(1);
    });
}

module.exports = {
    FREE_FONT_CATALOG: FREE_FONT_CATALOG,
    isAllowedFontPath: isAllowedFontPath,
    isValidHost: isValidHost,
    isSameOriginRequest: isSameOriginRequest,
    hasValidToken: hasValidToken,
    seedNativeProfile: seedNativeProfile,
    collectState: collectState,
    buildConfigFromBody: buildConfigFromBody,
    runAction: runAction,
    createGuiServer: createGuiServer,
    findBrowserExe: findBrowserExe,
    detectScreenWorkArea: detectScreenWorkArea,
    computeWindowGeometry: computeWindowGeometry,
    buildBrowserLaunchArgs: buildBrowserLaunchArgs,
    parseCli: parseCli
};
