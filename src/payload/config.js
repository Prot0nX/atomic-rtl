'use strict';

var KEY = 'atomic-rtl-settings';
var FONT_NAME = /^[A-Za-z0-9 -]{1,64}$/;

var DEFAULT_FONT_CHOICES = [
    'Vazirmatn', 'Estedad', 'Shabnam', 'Sahel', 'Mikhak', 'Samim', 'Parastoo', 'Tanha',
    'Vazirmatn FD', 'Vazir', 'Dana', 'Yekan Bakh', 'YekanBakh', 'B Yekan', 'IRANSansX'
];

var LIMITS = {
    lineHeight: [1.2, 2.6],
    textScale: [80, 140]
};

var ENUMS = {
    mode: ['smart', 'auto', 'force'],
    inputDir: ['auto', 'rtl', 'ltr'],
    fontVariable: ['auto', 'variable', 'static'],
    panelLang: ['fa', 'en'],
    accentMode: ['atomic', 'cobalt', 'neutral']
};

var BASE_DEFAULTS = {
    rtl: true,
    mode: 'smart',
    lists: true,
    tables: true,
    reasoningRtl: true,
    inputDir: 'auto',
    mirror: false,
    font: true,
    fontName: 'Vazirmatn',
    fontVariable: 'auto',
    codeFont: true,
    monoFont: '',
    lineHeight: 1.75,
    textScale: 100,
    persianDigits: false,
    fixLetterSpacing: true,
    localizeUi: false,
    panelLang: 'fa',
    accentMode: 'atomic',
    showFab: true,
    collapsed: false,
    updatedAt: 0
};

var PRESETS = {
    standard: {
        rtl: true, mode: 'smart', lists: true, tables: true, reasoningRtl: true,
        inputDir: 'auto', mirror: false, font: true, lineHeight: 1.75, textScale: 100,
        codeFont: true, persianDigits: false, fixLetterSpacing: true, localizeUi: false
    },
    'full-fa': {
        rtl: true, mode: 'smart', lists: true, tables: true, reasoningRtl: true,
        inputDir: 'rtl', mirror: false, font: true, lineHeight: 1.85, textScale: 104,
        codeFont: true, persianDigits: true, fixLetterSpacing: true, localizeUi: true
    },
    reading: {
        rtl: true, mode: 'smart', lists: true, tables: true, reasoningRtl: true,
        inputDir: 'auto', mirror: false, font: true, lineHeight: 2.0, textScale: 108,
        codeFont: true, persianDigits: true, fixLetterSpacing: true, localizeUi: false
    },
    dev: {
        rtl: true, mode: 'auto', lists: true, tables: true, reasoningRtl: false,
        inputDir: 'auto', mirror: false, font: true, lineHeight: 1.65, textScale: 96,
        codeFont: false, persianDigits: false, fixLetterSpacing: true, localizeUi: false
    }
};

function sanitize(raw, fallback) {
    var base = Object.assign({}, BASE_DEFAULTS, fallback || {});
    if (!raw || typeof raw !== 'object') return base;
    var out = Object.assign({}, base);

    Object.keys(BASE_DEFAULTS).forEach(function (k) {
        if (typeof BASE_DEFAULTS[k] === 'boolean' && typeof raw[k] === 'boolean') {
            out[k] = raw[k];
        }
    });

    Object.keys(ENUMS).forEach(function (k) {
        if (ENUMS[k].indexOf(raw[k]) !== -1) out[k] = raw[k];
    });

    Object.keys(LIMITS).forEach(function (k) {
        if (typeof raw[k] === 'number' && !isNaN(raw[k])) {
            out[k] = Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], raw[k]));
        }
    });

    if (typeof raw.fontName === 'string' && FONT_NAME.test(raw.fontName.trim())) {
        out.fontName = raw.fontName.trim();
    }
    if (typeof raw.monoFont === 'string') {
        var mf = raw.monoFont.trim();
        out.monoFont = (!mf || FONT_NAME.test(mf)) ? mf : '';
    }
    if (typeof raw.updatedAt === 'number' && !isNaN(raw.updatedAt) && raw.updatedAt >= 0) {
        out.updatedAt = raw.updatedAt;
    }
    if (Array.isArray(raw.fontChoices) && raw.fontChoices.length) {
        out.fontChoices = raw.fontChoices.filter(function (f) {
            return typeof f === 'string' && FONT_NAME.test(f.trim());
        }).slice(0, 32);
    }
    return out;
}

function buildDefaults(injected) {
    return sanitize(injected, BASE_DEFAULTS);
}

function load(injected, storage) {
    var def = buildDefaults(injected);
    try {
        var st = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
        if (!st) return def;
        var raw = st.getItem(KEY);
        if (!raw) return def;
        var parsed = JSON.parse(raw);
        if (injected && typeof injected.updatedAt === 'number' &&
            (!parsed || typeof parsed.updatedAt !== 'number' || injected.updatedAt > parsed.updatedAt)) {
            return def;
        }
        return sanitize(parsed, def);
    } catch (_) {
        return def;
    }
}

function save(cfg, storage) {
    try {
        var st = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
        if (st) st.setItem(KEY, JSON.stringify(cfg));
        return true;
    } catch (_) {
        return false;
    }
}

function applyPreset(cfg, name) {
    var p = PRESETS[name];
    if (!p) return cfg;
    return sanitize(Object.assign({}, cfg, p, { updatedAt: Date.now() }), cfg);
}

module.exports = {
    KEY: KEY,
    DEFAULT_FONT_CHOICES: DEFAULT_FONT_CHOICES,
    LIMITS: LIMITS,
    ENUMS: ENUMS,
    BASE_DEFAULTS: BASE_DEFAULTS,
    PRESETS: PRESETS,
    sanitize: sanitize,
    buildDefaults: buildDefaults,
    load: load,
    save: save,
    applyPreset: applyPreset
};
