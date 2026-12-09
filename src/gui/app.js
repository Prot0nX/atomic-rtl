(function () {
    'use strict';

    var PRESETS = {
        standard: {
            rtl: true, mode: 'smart', lists: true, tables: true, reasoningRtl: true,
            inputDir: 'auto', font: true, lineHeight: 1.75, textScale: 100,
            persianDigits: false, fixLetterSpacing: true, localizeUi: false
        },
        'full-fa': {
            rtl: true, mode: 'smart', lists: true, tables: true, reasoningRtl: true,
            inputDir: 'rtl', font: true, lineHeight: 1.85, textScale: 104,
            persianDigits: true, fixLetterSpacing: true, localizeUi: true
        },
        reading: {
            rtl: true, mode: 'smart', lists: true, tables: true, reasoningRtl: true,
            inputDir: 'auto', font: true, lineHeight: 2.0, textScale: 108,
            persianDigits: true, fixLetterSpacing: true, localizeUi: false
        },
        dev: {
            rtl: true, mode: 'auto', lists: true, tables: true, reasoningRtl: false,
            inputDir: 'auto', font: true, lineHeight: 1.65, textScale: 96,
            persianDigits: false, fixLetterSpacing: true, localizeUi: false
        }
    };

    var activePreset = 'standard';
    var installGuard = true;
    var stateData = null;
    var config = {
        rtl: true,
        mode: 'smart',
        lists: true,
        tables: true,
        reasoningRtl: true,
        inputDir: 'auto',
        font: true,
        fontName: 'Vazirmatn',
        lineHeight: 1.75,
        textScale: 100,
        persianDigits: false,
        fixLetterSpacing: true,
        localizeUi: false,
        showFab: true
    };

    function $(id) {
        return document.getElementById(id);
    }

    function getSessionToken() {
        var meta = document.querySelector('meta[name="artl-token"]');
        return meta ? (meta.getAttribute('content') || '') : '';
    }

    function apiFetch(url, options) {
        var opts = Object.assign({}, options || {});
        var headers = Object.assign({}, opts.headers || {});
        var token = getSessionToken();
        if (token) headers['X-ARTL-Token'] = token;
        opts.headers = headers;
        return fetch(url, opts);
    }

    function installNativeShellGuards() {
        document.addEventListener('contextmenu', function (e) {
            var t = e.target;
            if (t && t.closest && t.closest('input, textarea, .log-box, .path-meta, pre, code')) {
                return;
            }
            e.preventDefault();
        });

        document.addEventListener('keydown', function (e) {
            var k = String(e.key || '').toLowerCase();
            var mod = e.ctrlKey || e.metaKey;
            if (
                k === 'f5' ||
                k === 'f12' ||
                (mod && (k === 'r' || k === 'p' || k === 's' || k === 'u' || k === 'l')) ||
                (mod && e.shiftKey && (k === 'i' || k === 'j' || k === 'c' || k === 'r')) ||
                (e.altKey && (k === 'arrowleft' || k === 'arrowright'))
            ) {
                e.preventDefault();
            }
        });

        window.addEventListener('dragover', function (e) { e.preventDefault(); });
        window.addEventListener('drop', function (e) { e.preventDefault(); });
    }

    function addLog(level, text) {
        var box = $('log-box');
        if (!box) return;
        var row = document.createElement('div');
        row.className = 'log-row';
        var tag = document.createElement('span');
        tag.className = 'log-tag ' + (level || 'info');
        tag.textContent = '[' + String(level || 'info').toUpperCase() + ']';
        var msg = document.createElement('span');
        msg.textContent = text;
        row.appendChild(tag);
        row.appendChild(msg);
        box.appendChild(row);
        box.scrollTop = box.scrollHeight;
    }

    function toPersianDigits(str) {
        var map = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
        return String(str).replace(/\d/g, function (d) { return map[Number(d)]; });
    }

    function updatePreviewFont(family) {
        var tag = $('preview-font-face');
        if (!tag || !family) return;
        var url = '/api/font?family=' + encodeURIComponent(family) + '&weight=400';
        tag.textContent = '@font-face{font-family:"PreviewPersian";src:url("' + url + '");font-weight:100 900;font-display:swap;}';
    }

    function renderPreview() {
        var thread = $('preview-thread');
        var userMsg = $('preview-user-msg');
        var reasoning = $('preview-reasoning');
        var reasoningTitle = $('preview-reasoning-title');
        var reasoningBody = $('preview-reasoning-body');
        var h3 = $('preview-h3');
        var p = $('preview-p');
        var ul = $('preview-ul');
        var tbl = $('preview-table');
        var composer = $('preview-composer-input');
        var railBadge = $('preview-rail-badge');
        var uiLabel = $('preview-ui-label');

        if (!thread) return;

        var fontStack = config.font
            ? '"PreviewPersian","' + config.fontName + '","Tahoma","Segoe UI",sans-serif'
            : '"Inter","Segoe UI",sans-serif';

        thread.style.fontFamily = fontStack;
        composer.style.fontFamily = fontStack;
        thread.style.fontSize = (13.5 * (config.textScale / 100)).toFixed(1) + 'px';
        thread.style.lineHeight = String(config.lineHeight);
        thread.style.letterSpacing = config.fixLetterSpacing ? '0' : '0.02em';

        var userDir = config.mode === 'auto' ? 'ltr' : 'rtl';
        userMsg.setAttribute('dir', userDir);
        userMsg.style.textAlign = userDir === 'rtl' ? 'right' : 'left';

        var rDir = config.reasoningRtl ? 'rtl' : 'ltr';
        reasoning.setAttribute('dir', rDir);
        reasoning.style.textAlign = rDir === 'rtl' ? 'right' : 'left';
        reasoningTitle.textContent = config.localizeUi ? '۳ ثانیه استدلال' : 'Thought for 3s';
        reasoningBody.setAttribute('dir', rDir);

        h3.setAttribute('dir', 'rtl');
        h3.style.textAlign = 'right';
        p.setAttribute('dir', 'rtl');
        p.style.textAlign = 'right';

        var listDir = config.lists ? 'rtl' : 'ltr';
        ul.setAttribute('dir', listDir);
        ul.style.textAlign = listDir === 'rtl' ? 'right' : 'left';

        var tblDir = config.tables ? 'rtl' : 'ltr';
        tbl.setAttribute('dir', tblDir);
        tbl.querySelectorAll('th,td').forEach(function (cell) {
            cell.style.textAlign = tblDir === 'rtl' ? 'right' : 'left';
        });

        var numCells = tbl.querySelectorAll('.num-cell');
        var rawNums = ['0.4ms', '0.1ms'];
        numCells.forEach(function (cell, idx) {
            var val = rawNums[idx] || '';
            cell.textContent = config.persianDigits ? toPersianDigits(val) : val;
        });

        composer.setAttribute('dir', config.inputDir === 'auto' ? 'auto' : config.inputDir);
        composer.style.textAlign = config.inputDir === 'rtl' ? 'right' : (config.inputDir === 'ltr' ? 'left' : 'start');

        railBadge.hidden = !config.showFab;
        uiLabel.textContent = config.localizeUi ? 'گفتگوی جدید' : 'New Chat';
        uiLabel.setAttribute('dir', config.localizeUi ? 'rtl' : 'ltr');
    }

    function syncControlsFromConfig() {
        document.querySelectorAll('.preset-btn').forEach(function (btn) {
            btn.setAttribute('aria-pressed', btn.getAttribute('data-preset') === activePreset ? 'true' : 'false');
        });
        document.querySelectorAll('.seg-btn').forEach(function (btn) {
            var f = btn.getAttribute('data-field');
            var v = btn.getAttribute('data-val');
            btn.setAttribute('aria-pressed', config[f] === v ? 'true' : 'false');
        });
        document.querySelectorAll('.switch-btn[data-bool]').forEach(function (btn) {
            var k = btn.getAttribute('data-bool');
            btn.setAttribute('aria-checked', config[k] ? 'true' : 'false');
        });
        $('sw-guard').setAttribute('aria-checked', installGuard ? 'true' : 'false');
        $('rng-scale').value = String(config.textScale);
        $('val-scale').textContent = config.textScale + '%';
        $('rng-lh').value = String(config.lineHeight);
        $('val-lh').textContent = Number(config.lineHeight).toFixed(2);
        if ($('sel-font').value !== config.fontName) {
            $('sel-font').value = config.fontName;
        }
        updateFontBadge();
        updatePreviewFont(config.fontName);
        renderPreview();
    }

    function updateFontBadge() {
        if (!stateData) return;
        var fam = $('sel-font').value;
        var installed = (stateData.fonts || []).some(function (f) { return f.family === fam; });
        var inCatalog = stateData.freeCatalog && Object.prototype.hasOwnProperty.call(stateData.freeCatalog, fam);
        var badge = $('font-status-badge');
        var installBtn = $('btn-install-font');
        if (installed) {
            badge.textContent = 'نصب‌شده روی ویندوز';
            installBtn.hidden = true;
        } else if (inCatalog) {
            badge.textContent = 'قابل نصب با یک کلیک';
            installBtn.hidden = false;
        } else {
            badge.textContent = 'نصب‌نشده';
            installBtn.hidden = true;
        }
    }

    function populateFonts(state) {
        var sel = $('sel-font');
        var installedSet = new Set((state.fonts || []).map(function (f) { return f.family; }));
        var catalogKeys = Object.keys(state.freeCatalog || {});
        var extra = (state.fonts || []).map(function (f) { return f.family; }).filter(function (f) {
            return catalogKeys.indexOf(f) === -1;
        });
        var all = catalogKeys.concat(extra);
        if (all.indexOf(config.fontName) === -1) all.unshift(config.fontName);

        while (sel.firstChild) sel.removeChild(sel.firstChild);
        all.forEach(function (fam) {
            var opt = document.createElement('option');
            opt.value = fam;
            var meta = state.freeCatalog && state.freeCatalog[fam];
            var suffix = installedSet.has(fam) ? ' — نصب‌شده' : '';
            opt.textContent = meta ? (fam + ' (' + meta.labelFa + ')' + suffix) : (fam + suffix);
            if (fam === config.fontName) opt.selected = true;
            sel.appendChild(opt);
        });
        updateFontBadge();
    }

    function applyState(state, preserveLocalConfig) {
        stateData = state;
        $('app-version').textContent = 'v' + (state.version || '1.0.0');
        var sys = state.system || {};

        $('dot-atomic').className = 'dot ' + (sys.exeExists ? 'ok' : 'err');
        $('txt-atomic').textContent = sys.exeExists
            ? ('Atomic Chat ' + (sys.appVersion ? 'v' + sys.appVersion : '') + (sys.running ? ' (در حال اجرا)' : ''))
            : 'Atomic Chat یافت نشد';

        $('dot-ext').className = 'dot ' + (sys.extensionInstalled ? 'ok' : 'warn');
        $('txt-ext').textContent = sys.extensionInstalled ? 'فارسی‌ساز نصب و فعال' : 'فارسی‌ساز نصب نشده';

        $('dot-guard').className = 'dot ' + (sys.autoGuard && sys.autoGuard.installed ? 'ok' : 'warn');
        $('txt-guard').textContent = sys.autoGuard && sys.autoGuard.installed ? 'نگهبان آپدیت فعال' : 'نگهبان آپدیت غیرفعال';

        $('txt-install-cta').textContent = sys.extensionInstalled ? 'ذخیره و اعمال زنده' : 'نصب و فعال‌سازی فارسی‌ساز';
        $('txt-launch-cta').textContent = sys.running ? 'راه‌اندازی مجدد Atomic Chat' : 'اجرای Atomic Chat';

        var pathsEl = $('detected-paths');
        if (pathsEl) {
            pathsEl.textContent = 'Exe: ' + (sys.exePath || '-') + ' | Data: ' + (sys.dataDir || '-');
        }

        if (!preserveLocalConfig && state.defaults) {
            config = Object.assign({}, config, state.defaults);
        }
        populateFonts(state);
        syncControlsFromConfig();
    }

    async function loadInitialState() {
        try {
            var res = await apiFetch('/api/state', { cache: 'no-store' });
            var data = await res.json();
            applyState(data);
            addLog('info', 'وضعیت سیستم بررسی شد.');
        } catch (err) {
            addLog('err', 'خطا در دریافت وضعیت: ' + err.message);
        }
    }

    async function runServerAction(action) {
        var dataDir = $('inp-data-dir').value.trim();
        addLog('info', 'شروع عملیات: ' + action);
        try {
            var res = await apiFetch('/api/action', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: action,
                    config: config,
                    dataDir: dataDir,
                    installGuard: installGuard
                })
            });
            var payload = await res.json();
            (payload.logs || []).forEach(function (entry) {
                addLog(entry.level, entry.text);
            });
            if (payload.state) {
                var preserve = action === 'dry-run' || action === 'status' || action === 'launch' || action === 'restart';
                applyState(payload.state, preserve);
            }
        } catch (err) {
            addLog('err', 'خطا در اجرا: ' + err.message);
        }
    }

    function switchTab(targetId) {
        var isPreview = targetId === 'tab-preview';
        $('tab-preview').setAttribute('aria-selected', isPreview ? 'true' : 'false');
        $('tab-logs').setAttribute('aria-selected', isPreview ? 'false' : 'true');
        $('panel-preview').hidden = !isPreview;
        $('panel-logs').hidden = isPreview;
    }

    function bindEvents() {
        $('btn-theme').addEventListener('click', function () {
            var root = document.documentElement;
            var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
            root.setAttribute('data-theme', next);
        });

        document.querySelectorAll('.preset-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var p = btn.getAttribute('data-preset');
                if (!PRESETS[p]) return;
                activePreset = p;
                config = Object.assign({}, config, PRESETS[p]);
                syncControlsFromConfig();
            });
        });

        document.querySelectorAll('.seg-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var f = btn.getAttribute('data-field');
                var v = btn.getAttribute('data-val');
                config[f] = v;
                syncControlsFromConfig();
            });
        });

        document.querySelectorAll('.switch-btn[data-bool]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var k = btn.getAttribute('data-bool');
                config[k] = !config[k];
                syncControlsFromConfig();
            });
        });

        $('sw-guard').addEventListener('click', function () {
            installGuard = !installGuard;
            syncControlsFromConfig();
        });

        $('sel-font').addEventListener('change', function () {
            config.fontName = $('sel-font').value;
            config.font = true;
            syncControlsFromConfig();
        });

        $('rng-scale').addEventListener('input', function () {
            config.textScale = Number($('rng-scale').value);
            $('val-scale').textContent = config.textScale + '%';
            renderPreview();
        });

        $('rng-lh').addEventListener('input', function () {
            config.lineHeight = Number($('rng-lh').value);
            $('val-lh').textContent = config.lineHeight.toFixed(2);
            renderPreview();
        });

        $('btn-install-font').addEventListener('click', async function () {
            var fam = $('sel-font').value;
            var btn = $('btn-install-font');
            btn.disabled = true;
            btn.textContent = 'در حال دانلود و نصب...';
            addLog('info', 'در حال دانلود فونت ' + fam + ' از مخزن رسمی گیتهاب...');
            try {
                var res = await apiFetch('/api/install-font', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ family: fam, dataDir: $('inp-data-dir').value.trim() })
                });
                var payload = await res.json();
                if (payload.ok) {
                    addLog('ok', 'فونت ' + fam + ' روی ویندوز نصب شد (' + (payload.installed || []).length + ' فایل).');
                    if (payload.state) applyState(payload.state, true);
                } else {
                    addLog('err', 'نصب فونت ناموفق بود: ' + (payload.error || 'خطای نامشخص'));
                }
            } catch (err) {
                addLog('err', 'خطای شبکه هنگام نصب فونت: ' + err.message);
            } finally {
                btn.disabled = false;
                btn.textContent = 'نصب فونت برای ویندوز';
                updateFontBadge();
            }
        });

        $('btn-install').addEventListener('click', function () {
            var isInstalled = stateData && stateData.system && stateData.system.extensionInstalled;
            runServerAction(isInstalled ? 'sync' : 'install');
            switchTab('tab-logs');
        });

        $('btn-launch').addEventListener('click', function () {
            var isRunning = stateData && stateData.system && stateData.system.running;
            runServerAction(isRunning ? 'restart' : 'launch');
        });

        $('btn-dryrun').addEventListener('click', function () {
            runServerAction('dry-run');
            switchTab('tab-logs');
        });

        $('btn-uninstall').addEventListener('click', function () {
            runServerAction('uninstall');
            switchTab('tab-logs');
        });

        $('tab-preview').addEventListener('click', function () { switchTab('tab-preview'); });
        $('tab-logs').addEventListener('click', function () { switchTab('tab-logs'); });

        $('btn-copy-logs').addEventListener('click', function () {
            var txt = Array.prototype.map.call($('log-box').children, function (r) { return r.textContent; }).join('\n');
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(txt).catch(function () {});
            }
        });
    }

    installNativeShellGuards();
    bindEvents();
    loadInitialState();
})();
