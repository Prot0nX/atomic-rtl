'use strict';

var configApi = require('./config');
var styles = require('./styles');
var dom = require('./dom');
var localize = require('./localize');
var panelMod = require('./panel');
var diagnostics = require('./diagnostics');

function boot(options) {
    if (typeof window === 'undefined' || typeof document === 'undefined') return null;

    if (window.__ATOMIC_RTL__ && typeof window.__ATOMIC_RTL__.destroy === 'function') {
        try { window.__ATOMIC_RTL__.destroy(); } catch (_) {}
    }

    var opts = options || {};
    var injected = opts.injected || window.__ATOMIC_RTL_DEFAULTS__ || null;
    var configUrl = opts.configUrl || window.__ATOMIC_RTL_CONFIG_URL__ || '';
    var S = configApi.load(injected);
    var observer = null;
    var syncTimer = null;
    var lastFetchedUpdatedAt = S.updatedAt || 0;

    function getStyleTag() {
        var el = document.getElementById('atomic-rtl-style');
        if (!el) {
            el = document.createElement('style');
            el.id = 'atomic-rtl-style';
            (document.head || document.documentElement).appendChild(el);
        }
        return el;
    }

    function applyDomAndLocale(roots) {
        var targets = (Array.isArray(roots) && roots.length)
            ? roots
            : [document.body || document.documentElement];

        targets.forEach(function (r) {
            if (!r) return;
            if (S.rtl) dom.fix(r, S);
            if (S.localizeUi && S.rtl) localize.apply(r);
        });
    }

    function applyAll() {
        var styleTag = getStyleTag();
        styleTag.textContent = styles.buildCss(S);

        var root = document.body || document.documentElement;
        if (!S.rtl) {
            dom.clearAll(root);
            localize.restore();
        } else {
            if (!S.localizeUi) localize.restore();
            applyDomAndLocale([root]);
        }

        if (ctrl) ctrl.render();
    }

    function updateConfig(patch, skipSave) {
        var nextPatch = Object.assign({}, patch, {
            updatedAt: typeof patch.updatedAt === 'number' ? patch.updatedAt : Date.now()
        });
        S = configApi.sanitize(Object.assign({}, S, nextPatch), S);
        if (!skipSave) configApi.save(S);
        applyAll();
        return S;
    }

    function applyPreset(name) {
        S = configApi.applyPreset(S, name);
        configApi.save(S);
        applyAll();
        return S;
    }

    function resetConfig() {
        S = configApi.buildDefaults(Object.assign({}, injected || {}, { updatedAt: Date.now() }));
        configApi.save(S);
        applyAll();
        return S;
    }

    function copyDiagnostics() {
        var text = JSON.stringify(diagnostics.collect(S, dom), null, 2);
        if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).catch(function () {});
        }
        return text;
    }

    var ctrl = panelMod.createController({
        getConfig: function () { return S; },
        updateConfig: function (patch) { return updateConfig(patch); },
        applyPreset: applyPreset,
        resetConfig: resetConfig,
        copyDiagnostics: copyDiagnostics
    });

    function onKeyDown(e) {
        if (!e.ctrlKey || !e.altKey || !e.shiftKey) {
            if (e.key === 'Escape' && ctrl.isOpen()) ctrl.toggle(false);
            return;
        }
        var k = String(e.key || '').toUpperCase();
        if (k === 'S') {
            e.preventDefault();
            ctrl.toggle();
        } else if (k === 'R') {
            e.preventDefault();
            updateConfig({ rtl: !S.rtl });
        } else if (k === 'D') {
            e.preventDefault();
            copyDiagnostics();
        }
    }

    async function pollRemoteConfig() {
        if (!configUrl || typeof fetch !== 'function') return;
        try {
            var sep = configUrl.indexOf('?') === -1 ? '?' : '&';
            var res = await fetch(configUrl + sep + 't=' + Date.now(), { cache: 'no-store' });
            if (!res.ok) return;
            var remote = await res.json();
            if (!remote || typeof remote !== 'object') return;
            var rTs = typeof remote.updatedAt === 'number' ? remote.updatedAt : 0;
            if (rTs > lastFetchedUpdatedAt && rTs > (S.updatedAt || 0)) {
                lastFetchedUpdatedAt = rTs;
                updateConfig(remote, false);
            }
        } catch (_) {}
    }

    function onFocusOrVisible() {
        if (ctrl) ctrl.ensureTrigger(S, panelMod.LABELS[S.panelLang === 'en' ? 'en' : 'fa']);
        pollRemoteConfig();
    }

    function startObserver() {
        var target = document.body || document.documentElement;
        if (!target || typeof MutationObserver === 'undefined') return;
        observer = dom.observe(target, function (roots) {
            if (ctrl) ctrl.ensureTrigger(S, panelMod.LABELS[S.panelLang === 'en' ? 'en' : 'fa']);
            applyDomAndLocale(roots);
        });
    }

    applyAll();
    startObserver();
    document.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    if (configUrl) {
        pollRemoteConfig();
        syncTimer = setInterval(function () {
            if (!document.hidden) pollRemoteConfig();
        }, 2500);
    }

    var api = {
        version: '1.0.0',
        getConfig: function () { return Object.assign({}, S); },
        setConfig: function (patch) { return updateConfig(patch || {}); },
        applyConfig: applyAll,
        applyPreset: applyPreset,
        togglePanel: function (force) { ctrl.toggle(force); },
        toggleRtl: function (force) {
            return updateConfig({ rtl: typeof force === 'boolean' ? force : !S.rtl });
        },
        diagnostics: function () { return diagnostics.collect(S, dom); },
        destroy: function () {
            if (observer) { observer.disconnect(); observer = null; }
            if (syncTimer) { clearInterval(syncTimer); syncTimer = null; }
            document.removeEventListener('keydown', onKeyDown, true);
            window.removeEventListener('focus', onFocusOrVisible);
            document.removeEventListener('visibilitychange', onFocusOrVisible);
            ctrl.destroy();
            var st = document.getElementById('atomic-rtl-style');
            if (st && st.parentNode) st.parentNode.removeChild(st);
            dom.clearAll(document.body || document.documentElement);
            localize.restore();
            if (window.__ATOMIC_RTL__ === api) delete window.__ATOMIC_RTL__;
        }
    };

    window.__ATOMIC_RTL__ = api;
    return api;
}

module.exports = {
    boot: boot
};
