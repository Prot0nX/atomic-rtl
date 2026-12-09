// Atomic Chat Native Extension Entry (@atomic-rtl/persian-rtl-extension)
function bootPayload(defaults, configUrl) {
  if (typeof window !== "undefined") {
    if (defaults) window.__ATOMIC_RTL_DEFAULTS__ = defaults;
    if (configUrl) window.__ATOMIC_RTL_CONFIG_URL__ = configUrl;
  }
(function (global) {
"use strict";
var __modules = Object.create(null);
var __cache = Object.create(null);
function __require(id) {
  var key = id.replace(/^\.\//, "").replace(/\.js$/, "");
  if (__cache[key]) return __cache[key].exports;
  if (!__modules[key]) throw new Error("Unknown module: " + id);
  var m = { exports: {} };
  __cache[key] = m;
  __modules[key](__require, m, m.exports);
  return m.exports;
}
__modules["bidi"] = function (require, module, exports) {
'use strict';

function isRtlChar(c) {
    return (c >= 0x0590 && c <= 0x08FF) || (c >= 0xFB1D && c <= 0xFDFF) || (c >= 0xFE70 && c <= 0xFEFF);
}

function isLatin(c) {
    return (c >= 0x41 && c <= 0x5A) || (c >= 0x61 && c <= 0x7A);
}

function hasRtl(text) {
    if (!text) return false;
    for (var i = 0; i < text.length; i++) {
        if (isRtlChar(text.charCodeAt(i))) return true;
    }
    return false;
}

function firstStrong(text) {
    if (!text) return null;
    for (var i = 0; i < text.length; i++) {
        var c = text.charCodeAt(i);
        if (isRtlChar(c)) return 'rtl';
        if (isLatin(c)) return 'ltr';
    }
    return null;
}

// Strip leading filenames, URLs, list indices, checkboxes, and short JSON/YAML keys before direction check.
var LEADING_NOISE = /^(?:[\s\u200c\u200e\u200f]+|[\uD83C-\uDBFF][\uDC00-\uDFFF][\uFE0E\uFE0F]?|[\u2600-\u27BF][\uFE0E\uFE0F]?|\[[ xX]?\]|\d+[.)]|https?:\/\/\S+|[\w.~-]*[\/\\][\w.\/\\~-]*|"[A-Za-z0-9_.-]{1,32}"\s*:|[A-Za-z0-9_.-]{1,24}\s*:\s|[\w-]+(?:\.[\w-]+)*\.[A-Za-z][\w]{0,5}|[`'"()\[\]{}:;,.\-\u2013\u2014\u2022*#>|+]+)/;

function stripLeadingNoise(text) {
    for (var i = 0; i < 10; i++) {
        var next = text.replace(LEADING_NOISE, '');
        if (next === text) break;
        text = next;
    }
    return text;
}

function smartDir(text, mode) {
    if (!text) return null;
    if (mode === 'force') {
        return hasRtl(text) ? 'rtl' : (firstStrong(text) ? 'ltr' : null);
    }
    if (mode === 'auto') {
        return firstStrong(text);
    }
    if (!hasRtl(text)) return firstStrong(text) ? 'ltr' : null;
    if (firstStrong(text) === 'rtl' || firstStrong(stripLeadingNoise(text)) === 'rtl') return 'rtl';
    var r = 0;
    var l = 0;
    for (var i = 0; i < text.length; i++) {
        var c = text.charCodeAt(i);
        if (isRtlChar(c)) r++;
        else if (isLatin(c)) l++;
    }
    return r >= l ? 'rtl' : 'ltr';
}

function proseText(el) {
    if (!el) return '';
    var out = '';
    var isLi = el.tagName === 'LI';
    for (var n = el.firstChild; n && out.length < 450; n = n.nextSibling) {
        if (n.nodeType === 3) {
            out += n.nodeValue || '';
        } else if (n.nodeType === 1) {
            var tag = n.tagName;
            if (tag === 'CODE' || tag === 'PRE' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'SVG' || tag === 'MATH') continue;
            if (n.classList && (n.classList.contains('katex') || n.classList.contains('katex-display'))) continue;
            if (n.getAttribute && (n.getAttribute('data-streamdown') === 'inline-code' || n.getAttribute('data-streamdown') === 'code-block')) continue;
            if (isLi && (tag === 'UL' || tag === 'OL')) continue;
            out += proseText(n);
        }
    }
    return out;
}

function tableDir(table, mode) {
    if (!table || !table.querySelectorAll) return null;
    var cells = table.querySelectorAll('thead th, tr th, tr td');
    var r = 0;
    var l = 0;
    for (var i = 0; i < cells.length && i < 12; i++) {
        var d = smartDir(proseText(cells[i]), mode);
        if (d === 'rtl') r++;
        else if (d === 'ltr') l++;
    }
    if (r > l) return 'rtl';
    if (l > r) return 'ltr';
    return null;
}

module.exports = {
    isRtlChar: isRtlChar,
    isLatin: isLatin,
    hasRtl: hasRtl,
    firstStrong: firstStrong,
    stripLeadingNoise: stripLeadingNoise,
    smartDir: smartDir,
    proseText: proseText,
    tableDir: tableDir
};

};
__modules["config"] = function (require, module, exports) {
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

};
__modules["styles"] = function (require, module, exports) {
'use strict';

var FAM = 'atomic-rtl-font';
var EDITOR = '[contenteditable="true"], [contenteditable=""], .ProseMirror, [data-testid="chat-input"], textarea, input';
var FONT_EXCLUDE = ':not(' + [
    'pre', 'pre *', 'code', 'code *', 'kbd', 'samp', '.font-mono', '.font-mono *',
    '[data-streamdown="code-block"]', '[data-streamdown="code-block"] *',
    '[data-streamdown="inline-code"]', '[data-streamdown="inline-code"] *',
    '[class*="katex"]', '[class*="katex"] *', 'mjx-container', 'mjx-container *',
    '.cm-editor *', '.monaco-editor *', 'svg', 'svg *', 'i',
    '[data-icon]', '.lucide', '[class*="tabler-icon"]', '[class*="codicon"]'
].join(',') + ')';
var PROSE = 'p,li,dt,dd,td,th,blockquote,[data-streamdown="paragraph"],[data-streamdown="list-item"],[data-streaming-reasoning],.bg-secondary .select-text.whitespace-pre-wrap';

var STATIC_WEIGHTS = [
    ['Thin', 100], ['ExtraLight', 200], ['Light', 300], ['Regular', 400],
    ['Medium', 500], ['SemiBold', 600], ['Bold', 700], ['ExtraBold', 800], ['Black', 900]
];

// Exclude Atomic Chat's emoji range and Private Use Area so AtomicEmoji and icon glyphs stay intact.
var UNICODE_RANGE =
    'U+0-200C,U+200E-20E2,U+20E4-261C,U+261E-261F,U+2621-2639,U+263B-263F,' +
    'U+2641,U+2643-2693,U+2698-26A6,U+26A8-26D2,U+26D4-2707,U+2709-2743,' +
    'U+2745-2763,U+2765-27A0,U+27A2-DFFF,U+F900-FE0E,U+FE10-1EFFF,U+1FB00-E001F';

function fontCss(S) {
    var font = S.fontName;
    var mode = S.fontVariable || 'auto';
    var faces = [];

    if (mode === 'variable' || mode === 'auto') {
        faces.push(
            '@font-face{font-family:"' + FAM + '";font-weight:100 900;font-display:swap;' +
            'src:local("' + font + ' Variable"),local("' + font + '-Variable"),local("' + font + '");' +
            'unicode-range:' + UNICODE_RANGE + '}'
        );
    }
    if (mode === 'static' || mode === 'auto') {
        STATIC_WEIGHTS.forEach(function (w) {
            var full = w[0] === 'Regular' ? font : font + ' ' + w[0];
            var srcs = w[0] === 'Regular'
                ? 'local("' + font + ' Regular"),local("' + font + '"),local("' + font + '-Regular")'
                : 'local("' + full + '"),local("' + font + '-' + w[0] + '")';
            faces.push(
                '@font-face{font-family:"' + FAM + '";font-weight:' + w[1] + ';font-display:swap;' +
                'src:' + srcs + ';unicode-range:' + UNICODE_RANGE + '}'
            );
        });
    }

    var monoPrefix = S.monoFont ? '"' + S.monoFont + '",' : '';
    var sansStack = '"' + FAM + '","' + font + '","Inter","AtomicEmoji",ui-sans-serif,system-ui,sans-serif';
    var studioStack = '"' + FAM + '","' + font + '","StudioFeixenSans","AtomicEmoji",sans-serif';
    return faces.concat([
        ':root,html,body{--font-sans:' + sansStack + ';--font-studio:' + studioStack + ';--default-font-family:' + sansStack + ';--font-heading:' + sansStack + '}',
        'html body,html body *' + FONT_EXCLUDE + '{font-family:' + sansStack + '!important}',
        '.markdown,.markdown :not(pre):not(code):not(kbd):not(samp):not(.katex):not([data-streamdown="code-block"]):not([data-streamdown="inline-code"]),' +
        '[data-testid="chat-input"],.bg-secondary .select-text.whitespace-pre-wrap{font-family:' + sansStack + '!important}',
        'pre,pre *,code,code *,kbd,samp,.font-mono,.font-mono *,[data-streamdown="code-block"],[data-streamdown="code-block"] *,[data-streamdown="inline-code"],[data-streamdown="inline-code"] *{font-family:' +
            monoPrefix + '"JetBrains Mono","Cascadia Code",Consolas,"AtomicEmoji",' +
            (S.codeFont ? '"' + FAM + '","' + font + '",' : '') + 'monospace!important}'
    ]);
}

function rtlCss(S) {
    var inputSel = '[data-testid="chat-input"],textarea,input[type="text"],input[type="search"],input:not([type]),[contenteditable="true"] p,.ProseMirror p';
    var inputRule;
    if (S.inputDir === 'rtl') {
        inputRule = inputSel + '{direction:rtl!important;text-align:right!important;unicode-bidi:plaintext}';
    } else if (S.inputDir === 'ltr') {
        inputRule = inputSel + '{direction:ltr!important;text-align:left!important;unicode-bidi:plaintext}';
    } else {
        inputRule = inputSel + '{unicode-bidi:plaintext;text-align:start}';
    }

    var rules = [
        '.markdown p,.markdown h1,.markdown h2,.markdown h3,.markdown h4,.markdown h5,.markdown h6,.markdown blockquote,.markdown td,.markdown th,[data-streaming-reasoning],.bg-secondary .select-text.whitespace-pre-wrap{unicode-bidi:plaintext;text-align:start}',
        inputRule,
        'pre,pre *,[data-streamdown="code-block"],[data-streamdown="code-block"] *{direction:ltr!important;text-align:left!important;unicode-bidi:isolate!important}',
        'code,code:not(pre code),[data-streamdown="inline-code"]{direction:ltr;unicode-bidi:isolate}',
        '.katex,.katex-display,mjx-container{direction:ltr!important;unicode-bidi:isolate!important}',
        '[data-artl-dir="1"]{unicode-bidi:isolate!important;text-align:start!important}',
        '[data-artl-dir="1"][dir="rtl"]{direction:rtl!important;text-align:right!important}',
        '[data-artl-dir="1"][dir="ltr"]{direction:ltr!important;text-align:left!important}',
        '.markdown ul[dir="rtl"],.markdown ol[dir="rtl"],[data-streamdown="unordered-list"][dir="rtl"],[data-streamdown="ordered-list"][dir="rtl"]{direction:rtl!important;text-align:right!important;padding-left:0!important;padding-right:1.5em!important}',
        '.markdown li[dir="rtl"],[data-streamdown="list-item"][dir="rtl"]{direction:rtl!important;text-align:right!important}',
        '.markdown li[dir="rtl"]>p,.markdown li[dir="rtl"]>div{text-align:right!important}',
        '.markdown blockquote[dir="rtl"],[data-streamdown="blockquote"][dir="rtl"]{direction:rtl!important;text-align:right!important;border-left:none!important;border-right:4px solid var(--color-accent,var(--border))!important;padding-left:0!important;padding-right:1em!important}',
        '.markdown[data-artl-reasoning="rtl"]{border-left-width:0!important;border-right-width:1px!important;border-right-style:solid!important;border-right-color:var(--border)!important;margin-left:0!important;margin-right:.5rem!important;padding-left:0!important;padding-right:1rem!important}',
        'table[dir="rtl"]{direction:rtl!important}',
        'table[dir="rtl"] th,table[dir="rtl"] td{text-align:right!important}',
        'table[dir="rtl"] code,table[dir="rtl"] pre{direction:ltr!important}'
    ];

    if (S.lineHeight && S.lineHeight !== 1.6) {
        rules.push(
            '.markdown[data-artl-has-rtl="1"],.markdown [dir="rtl"],[data-streaming-reasoning][dir="rtl"],.bg-secondary .select-text.whitespace-pre-wrap[dir="rtl"]{--markdown-leading:' + S.lineHeight + ';line-height:' + S.lineHeight + '!important}',
            '.markdown [dir="rtl"] h1,.markdown [dir="rtl"] h2,.markdown [dir="rtl"] h3,.markdown h1[dir="rtl"],.markdown h2[dir="rtl"],.markdown h3[dir="rtl"]{line-height:' + Math.max(1.3, +(S.lineHeight - 0.35).toFixed(2)) + '!important}'
        );
    }

    if (S.textScale && S.textScale !== 100) {
        var factor = (S.textScale / 100).toFixed(3);
        rules.push(
            '.markdown :is(p,li,blockquote,td,th)[dir="rtl"],[data-streaming-reasoning][dir="rtl"],.bg-secondary .select-text.whitespace-pre-wrap[dir="rtl"]{font-size:calc(1em * ' + factor + ')!important}',
            '[data-testid="chat-input"]{font-size:calc(var(--text-sm,14px) * ' + factor + ')!important}'
        );
    }

    if (S.fixLetterSpacing) {
        rules.push('.markdown :is(h1,h2,h3,h4,h5,h6,p,li,blockquote,td,th)[dir="rtl"],[data-artl-dir="1"][dir="rtl"]{letter-spacing:0!important}');
    }

    if (S.persianDigits) {
        rules.push(
            '.markdown :is(p,li,blockquote,td,th,h1,h2,h3,h4,h5,h6)[dir="rtl"],[data-artl-dir="1"][dir="rtl"]{font-feature-settings:"ss01" 1!important;font-variant-numeric:tabular-nums!important}',
            'pre,pre *,code,code *,kbd,samp,.font-mono,[class*="katex"],mjx-container{font-feature-settings:"ss01" 0!important}'
        );
    }

    if (S.mirror) {
        rules.push(
            'body{direction:rtl}',
            'pre,code,.katex,mjx-container,[data-streamdown="code-block"],[data-streamdown="inline-code"],iframe{direction:ltr}'
        );
    }

    return rules;
}

function panelCss(S) {
    var accent = S.accentMode === 'cobalt' ? '#1d4ed8' : (S.accentMode === 'neutral' ? 'var(--primary,#e5e7eb)' : 'var(--app-primary,#4f8ff7)');
    var accentFg = S.accentMode === 'cobalt' ? '#ffffff' : (S.accentMode === 'neutral' ? 'var(--primary-foreground,#11141a)' : '#ffffff');

    return [
        '[data-artl]{--artl-bg:var(--popover,#1a1c1f);--artl-fg:var(--popover-foreground,#f2f4f8);--artl-muted:var(--muted-foreground,#949ca8);--artl-border:var(--border,rgba(242,244,248,.12));--artl-sub:var(--secondary,#23262b);--artl-acc:' + accent + ';--artl-acc-fg:' + accentFg + ';font-family:"' + FAM + '","' + S.fontName + '","Tahoma","Segoe UI",system-ui,sans-serif;box-sizing:border-box;letter-spacing:0}',
        '[data-artl] *,[data-artl] *::before,[data-artl] *::after{box-sizing:border-box}',
        '#artl-rail-btn{width:40px;height:40px;border-radius:12px;border:1px solid transparent;background:transparent;color:var(--sidebar-foreground,var(--foreground,#949ca8));display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;cursor:pointer;padding:0;transition:background-color .14s ease,color .14s ease,border-color .14s ease}',
        '#artl-rail-btn:hover{background:color-mix(in srgb,var(--sidebar-foreground,#f2f4f8) 8%,transparent);color:var(--sidebar-foreground,var(--foreground,#f2f4f8))}',
        '#artl-rail-btn[data-active="1"]{background:color-mix(in srgb,var(--sidebar-foreground,#f2f4f8) 14%,transparent);color:var(--sidebar-foreground,var(--foreground,#f2f4f8));border-color:var(--border,rgba(242,244,248,.14))}',
        '#artl-rail-btn:focus-visible{outline:2px solid var(--ring,#4f8ff7);outline-offset:2px}',
        '#artl-rail-btn svg{width:17px;height:17px;flex-shrink:0}',
        '#artl-rail-btn .artl-badge{font-size:9px;font-weight:600;line-height:1;letter-spacing:.02em}',
        '#artl-fab{position:fixed;left:16px;bottom:16px;z-index:2147483000;height:36px;padding:0 12px;border-radius:10px;border:1px solid var(--artl-border);background:var(--artl-bg);color:var(--artl-fg);display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:500;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.28);transition:background-color .14s ease,border-color .14s ease}',
        '#artl-fab:hover{background:var(--artl-sub)}',
        '#artl-fab:focus-visible{outline:2px solid var(--artl-acc);outline-offset:2px}',
        '#artl-panel{position:fixed;left:64px;bottom:16px;z-index:2147483001;width:336px;max-width:calc(100vw - 80px);max-height:calc(100vh - 32px);overflow-y:auto;border-radius:14px;border:1px solid var(--artl-border);background:var(--artl-bg);color:var(--artl-fg);box-shadow:0 18px 48px rgba(0,0,0,.42);padding:12px;font-size:12px;line-height:1.5}',
        '#artl-panel[hidden]{display:none}',
        '#artl-panel .ap-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:10px;border-bottom:1px solid var(--artl-border);margin-bottom:10px}',
        '#artl-panel .ap-title{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600}',
        '#artl-panel .ap-dot{width:8px;height:8px;border-radius:999px;background:var(--artl-muted);flex-shrink:0}',
        '#artl-panel .ap-dot[data-on="1"]{background:#22c55e}',
        '#artl-panel .ap-hbtns{display:flex;align-items:center;gap:4px}',
        '#artl-panel .ap-ibtn{height:26px;min-width:26px;padding:0 7px;border-radius:6px;border:1px solid var(--artl-border);background:var(--artl-sub);color:var(--artl-fg);font-size:11px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:background-color .14s ease,border-color .14s ease}',
        '#artl-panel .ap-ibtn:hover{border-color:var(--artl-acc)}',
        '#artl-panel .ap-ibtn:focus-visible,#artl-panel select:focus-visible,#artl-panel input:focus-visible,#artl-panel button:focus-visible{outline:2px solid var(--artl-acc);outline-offset:1px}',
        '#artl-panel .ap-sec{padding:8px 0;border-bottom:1px solid var(--artl-border)}',
        '#artl-panel .ap-sec:last-child{border-bottom:none;padding-bottom:0}',
        '#artl-panel .ap-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 0}',
        '#artl-panel .ap-lbl{color:var(--artl-fg);font-weight:500}',
        '#artl-panel .ap-sub{color:var(--artl-muted);font-size:11px}',
        '#artl-panel .ap-presets{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:6px}',
        '#artl-panel .ap-pbtn{padding:6px 8px;border-radius:8px;border:1px solid var(--artl-border);background:var(--artl-sub);color:var(--artl-fg);font-size:11.5px;font-weight:500;cursor:pointer;text-align:center;transition:background-color .14s ease,border-color .14s ease}',
        '#artl-panel .ap-pbtn:hover{border-color:var(--artl-acc)}',
        '#artl-panel .ap-seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding:3px;border-radius:8px;background:var(--artl-sub);border:1px solid var(--artl-border);margin-top:6px}',
        '#artl-panel .ap-sbtn{padding:5px 4px;border-radius:6px;border:none;background:transparent;color:var(--artl-muted);font-size:11px;font-weight:500;cursor:pointer;transition:background-color .14s ease,color .14s ease}',
        '#artl-panel .ap-sbtn[data-on="1"]{background:var(--artl-acc);color:var(--artl-acc-fg)}',
        '#artl-panel select{width:100%;height:30px;padding:0 8px;border-radius:8px;border:1px solid var(--artl-border);background:var(--artl-sub);color:var(--artl-fg);font-size:12px;margin-top:4px}',
        '#artl-panel input[type="range"]{width:100%;accent-color:var(--artl-acc);margin-top:4px}',
        '#artl-panel .ap-sw{position:relative;width:34px;height:19px;border-radius:999px;border:1px solid var(--artl-border);background:var(--artl-sub);cursor:pointer;flex-shrink:0;padding:0;transition:background-color .14s ease,border-color .14s ease}',
        '#artl-panel .ap-sw::after{content:"";position:absolute;top:2px;left:2px;width:13px;height:13px;border-radius:999px;background:var(--artl-fg);transition:transform .14s ease}',
        '#artl-panel .ap-sw[aria-checked="true"]{background:var(--artl-acc);border-color:var(--artl-acc)}',
        '#artl-panel .ap-sw[aria-checked="true"]::after{transform:translateX(15px);background:var(--artl-acc-fg)}',
        '#artl-panel .ap-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:10px}',
        '#artl-panel .ap-btn{flex:1;height:30px;border-radius:8px;border:1px solid var(--artl-border);background:var(--artl-sub);color:var(--artl-fg);font-size:11.5px;font-weight:500;cursor:pointer;transition:background-color .14s ease,border-color .14s ease}',
        '#artl-panel .ap-btn:hover{border-color:var(--artl-acc)}',
        '#artl-panel .ap-val{font-family:"JetBrains Mono",Consolas,monospace;font-variant-numeric:tabular-nums;font-size:11px;color:var(--artl-muted)}'
    ];
}

function buildCss(S) {
    var parts = [];
    if (S.font) parts = parts.concat(fontCss(S));
    if (S.rtl) parts = parts.concat(rtlCss(S));
    parts = parts.concat(panelCss(S));
    return parts.join('\n');
}

module.exports = {
    FAM: FAM,
    EDITOR: EDITOR,
    FONT_EXCLUDE: FONT_EXCLUDE,
    PROSE: PROSE,
    UNICODE_RANGE: UNICODE_RANGE,
    fontCss: fontCss,
    rtlCss: rtlCss,
    panelCss: panelCss,
    buildCss: buildCss
};

};
__modules["dom"] = function (require, module, exports) {
'use strict';

var bidi = require('./bidi');
var styles = require('./styles');

var BLOCKS = [
    '.markdown p', '.markdown h1', '.markdown h2', '.markdown h3', '.markdown h4', '.markdown h5', '.markdown h6',
    '.markdown blockquote',
    '[data-streamdown="paragraph"]', '[data-streamdown="heading"]', '[data-streamdown="blockquote"]',
    '[data-streaming-reasoning]',
    '.bg-secondary .select-text.whitespace-pre-wrap'
].join(',');

var UI_LEAVES = [
    'nav a', 'nav button', 'aside a', 'aside button', 'aside span',
    '[data-sidebar="menu-button"] span', '[data-sidebar="group-label"]',
    'button', 'label', 'summary', 'h1', 'h2', 'h3', 'h4', 'p', 'span'
].join(',');

var ROWS = '.markdown li,[data-streamdown="list-item"],[data-streamdown="unordered-list"],[data-streamdown="ordered-list"],table,.markdown,[data-testid="chat-input"]';
var SKIP = 'pre,code,kbd,samp,.font-mono,[data-streamdown="code-block"],[data-streamdown="inline-code"],.katex,mjx-container,.cm-editor,.monaco-editor,[data-artl]';

var uiCache = new WeakMap();

function qsa(root, sel) {
    try { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
    catch (_) { return []; }
}

function isOwnedDynamicDirElement(el) {
    if (!el || !el.matches) return false;
    return el.matches('[data-streaming-reasoning], .bg-secondary .select-text.whitespace-pre-wrap');
}

function nativeDirNear(el) {
    if (el.hasAttribute('dir') && !el.hasAttribute('data-artl-dir') && !isOwnedDynamicDirElement(el)) return true;
    var p = el.parentElement;
    if (p && p.hasAttribute('dir') && !p.hasAttribute('data-artl-dir') && !isOwnedDynamicDirElement(p)) return true;
    return false;
}

function setDir(el, dir) {
    if (!el.hasAttribute('data-artl-dir') && el.hasAttribute('dir')) {
        el.setAttribute('data-artl-orig-dir', el.getAttribute('dir'));
    }
    el.setAttribute('dir', dir);
    el.setAttribute('data-artl-dir', '1');
}

function clearDir(el) {
    if (!el || !el.hasAttribute('data-artl-dir')) return;
    if (el.hasAttribute('data-artl-orig-dir')) {
        el.setAttribute('dir', el.getAttribute('data-artl-orig-dir'));
        el.removeAttribute('data-artl-orig-dir');
    } else {
        el.removeAttribute('dir');
    }
    el.removeAttribute('data-artl-dir');
}

function applyDir(el, dir) {
    if (dir === 'rtl' || dir === 'ltr') {
        if (el.getAttribute('dir') !== dir || !el.hasAttribute('data-artl-dir')) setDir(el, dir);
    } else if (el.hasAttribute('data-artl-dir')) {
        clearDir(el);
    }
}

function isTextLeaf(el) {
    if (!el || !el.childNodes || !el.childNodes.length) return false;
    for (var i = 0; i < el.childNodes.length; i++) {
        var n = el.childNodes[i];
        if (n.nodeType === 1) {
            var t = n.tagName;
            if (t !== 'BR' && t !== 'STRONG' && t !== 'EM' && t !== 'B' && t !== 'I' && t !== 'CODE' && t !== 'SPAN') return false;
        }
    }
    return true;
}

function isInReasoning(el) {
    if (!el || !el.closest) return false;
    if (el.matches && el.matches('[data-streaming-reasoning]')) return true;
    return !!el.closest('.markdown.border-l');
}

function fixBlocks(root, S) {
    var mode = (S && S.mode) || 'smart';
    var markdownHasRtl = new WeakMap();
    var reasoningHasRtl = new WeakMap();

    qsa(root, BLOCKS).forEach(function (el) {
        if (el.closest(SKIP) || el.closest(styles.EDITOR)) return;
        if (!S.reasoningRtl && isInReasoning(el)) {
            if (el.hasAttribute('data-artl-dir')) clearDir(el);
            return;
        }
        if (nativeDirNear(el)) return;
        var text = bidi.proseText(el).trim();
        if (!text) return;
        var d = bidi.smartDir(text, mode);
        if (d === 'rtl') {
            applyDir(el, 'rtl');
            var md = el.closest('.markdown');
            if (md) {
                markdownHasRtl.set(md, true);
                if (md.classList && md.classList.contains('border-l')) {
                    reasoningHasRtl.set(md, true);
                }
            }
        } else if (d === 'ltr' && el.hasAttribute('data-artl-dir')) {
            applyDir(el, 'ltr');
        } else if (d === 'ltr' && isOwnedDynamicDirElement(el)) {
            applyDir(el, 'ltr');
        }
    });

    qsa(root, '.markdown').forEach(function (md) {
        if (markdownHasRtl.get(md)) {
            md.setAttribute('data-artl-has-rtl', '1');
        } else {
            md.removeAttribute('data-artl-has-rtl');
        }
        if (S.reasoningRtl && reasoningHasRtl.get(md)) {
            md.setAttribute('data-artl-reasoning', 'rtl');
        } else {
            md.removeAttribute('data-artl-reasoning');
        }
    });
}

function fixLists(root, S) {
    var mode = (S && S.mode) || 'smart';
    if (S.lists) {
        qsa(root, '.markdown ul,.markdown ol,[data-streamdown="unordered-list"],[data-streamdown="ordered-list"]').forEach(function (list) {
            if (list.closest(SKIP)) return;
            if (!S.reasoningRtl && isInReasoning(list)) {
                if (list.hasAttribute('data-artl-dir')) clearDir(list);
                return;
            }
            var items = [];
            for (var i = 0; i < list.children.length; i++) {
                if (list.children[i].tagName === 'LI') items.push(list.children[i]);
            }
            if (!items.length) return;
            var rtlCount = 0;
            var ltrCount = 0;
            items.forEach(function (li) {
                var d = bidi.smartDir(bidi.proseText(li).trim(), mode);
                if (d === 'rtl') { rtlCount++; applyDir(li, 'rtl'); }
                else if (d === 'ltr') { ltrCount++; if (li.hasAttribute('data-artl-dir')) applyDir(li, 'ltr'); }
            });
            if (rtlCount > 0 && rtlCount >= ltrCount) {
                applyDir(list, 'rtl');
                for (var j = 0; j < items.length; j++) {
                    var li = items[j];
                    if (li.getAttribute('dir') !== 'rtl' && bidi.hasRtl(bidi.proseText(li))) applyDir(li, 'rtl');
                    for (var k = 0; k < li.children.length; k++) {
                        if (li.children[k].tagName === 'P' && bidi.hasRtl(bidi.proseText(li.children[k]))) {
                            setDir(li.children[k], 'rtl');
                        }
                    }
                }
            }
        });
    } else {
        qsa(root, 'ul[data-artl-dir],ol[data-artl-dir],[data-streamdown="unordered-list"][data-artl-dir],[data-streamdown="ordered-list"][data-artl-dir]').forEach(clearDir);
    }

    if (S.tables) {
        qsa(root, 'table').forEach(function (t) {
            if (t.closest(SKIP)) return;
            var d = bidi.tableDir(t, mode);
            applyDir(t, d === 'rtl' ? 'rtl' : (d === 'ltr' && t.hasAttribute('data-artl-dir') ? 'ltr' : null));
        });
    } else {
        qsa(root, 'table[data-artl-dir]').forEach(clearDir);
    }
}

function fixUi(root, S) {
    var mode = (S && S.mode) || 'smart';
    var writes = [];
    qsa(root, UI_LEAVES).forEach(function (el) {
        if (el.closest(SKIP) || el.closest(BLOCKS)) return;
        var text = (el.textContent || '').trim();
        var cached = uiCache.get(el);
        if (cached === text) return;

        if (text.length < 2 || !bidi.hasRtl(text) || !isTextLeaf(el) || nativeDirNear(el)) {
            writes.push({ el: el, dir: null, text: text });
            return;
        }
        var disp = typeof getComputedStyle === 'function' ? getComputedStyle(el).display : 'block';
        if (/flex|grid/.test(disp)) {
            writes.push({ el: el, dir: null, text: text });
            return;
        }
        writes.push({ el: el, dir: bidi.smartDir(text, mode), text: text });
    });

    for (var i = 0; i < writes.length; i++) {
        var w = writes[i];
        applyDir(w.el, w.dir);
        uiCache.set(w.el, w.text);
    }
}

function fix(root, S) {
    if (!S.rtl || !root || !root.querySelectorAll) return;
    fixBlocks(root, S);
    fixLists(root, S);
    fixUi(root, S);
}

function clearAll(root) {
    if (!root || !root.querySelectorAll) return;
    qsa(root, '[data-artl-dir]').forEach(clearDir);
    qsa(root, '[data-artl-has-rtl]').forEach(function (el) { el.removeAttribute('data-artl-has-rtl'); });
    qsa(root, '[data-artl-reasoning]').forEach(function (el) { el.removeAttribute('data-artl-reasoning'); });
    uiCache = new WeakMap();
}

function observe(rootNode, onBatch) {
    var roots = new Set();
    var timer = null;
    var rafId = null;

    function flush() {
        timer = null;
        rafId = null;
        var snapshot = Array.prototype.slice.call(roots);
        roots.clear();
        onBatch(snapshot);
    }

    function schedule() {
        if (timer) return;
        timer = setTimeout(function () {
            if (typeof requestAnimationFrame === 'function') {
                rafId = requestAnimationFrame(flush);
            } else {
                flush();
            }
        }, 80);
    }

    function add(el) {
        if (!el || el.nodeType !== 1 || (el.closest && el.closest(styles.EDITOR + ',[data-artl]'))) return;
        roots.add(el);
        if (el.closest) {
            var c = el.closest(BLOCKS + ',ul,ol,table,' + ROWS);
            if (c) roots.add(c);
            var li = el.closest('li,[data-streamdown="list-item"]');
            if (li) roots.add(li);
            var list = el.closest('ul,ol,[data-streamdown="unordered-list"],[data-streamdown="ordered-list"]');
            if (list) roots.add(list);
            var md = el.closest('.markdown');
            if (md) roots.add(md);
        }
    }

    var obs = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
            var m = muts[i];
            if (m.type === 'characterData') {
                add(m.target.parentElement);
            } else {
                var target = m.target;
                var hasElementAdded = false;
                for (var j = 0; j < m.addedNodes.length; j++) {
                    var node = m.addedNodes[j];
                    if (node.nodeType === 1) {
                        add(node);
                        hasElementAdded = true;
                    } else if (node.nodeType === 3) {
                        add(target);
                    }
                }
                if (!hasElementAdded && target && target.closest && target.closest(BLOCKS + ',' + ROWS)) {
                    add(target);
                }
            }
        }
        if (roots.size) schedule();
    });

    obs.observe(rootNode, { childList: true, subtree: true, characterData: true });
    return {
        disconnect: function () {
            if (timer) clearTimeout(timer);
            if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
            obs.disconnect();
        }
    };
}

module.exports = {
    BLOCKS: BLOCKS,
    UI_LEAVES: UI_LEAVES,
    ROWS: ROWS,
    SKIP: SKIP,
    setDir: setDir,
    clearDir: clearDir,
    applyDir: applyDir,
    qsa: qsa,
    fixBlocks: fixBlocks,
    fixLists: fixLists,
    fixUi: fixUi,
    fix: fix,
    clearAll: clearAll,
    observe: observe
};

};
__modules["localize"] = function (require, module, exports) {
'use strict';

var STRINGS = {
    'New Chat': '\u06af\u0641\u062a\u06af\u0648\u06cc \u062c\u062f\u06cc\u062f',
    'New chat': '\u06af\u0641\u062a\u06af\u0648\u06cc \u062c\u062f\u06cc\u062f',
    'New Agent': '\u0627\u06cc\u062c\u0646\u062a \u062c\u062f\u06cc\u062f',
    'Chat': '\u06af\u0641\u062a\u06af\u0648',
    'Chats': '\u06af\u0641\u062a\u06af\u0648\u0647\u0627',
    'Threads': '\u06af\u0641\u062a\u06af\u0648\u0647\u0627',
    'Pinned': '\u0633\u0646\u062c\u0627\u0642\u200c\u0634\u062f\u0647\u200c\u0647\u0627',
    'Projects': '\u067e\u0631\u0648\u0698\u0647\u200c\u0647\u0627',
    'Models': '\u0645\u062f\u0644\u200c\u0647\u0627',
    'Models Hub': '\u0645\u0631\u06a9\u0632 \u0645\u062f\u0644\u200c\u0647\u0627',
    'Local API Server': '\u0633\u0631\u0648\u0631 API \u0645\u062d\u0644\u06cc',
    'Extensions': '\u0627\u0641\u0632\u0648\u0646\u0647\u200c\u0647\u0627',
    'Settings': '\u062a\u0646\u0638\u06cc\u0645\u0627\u062a',
    'General': '\u0639\u0645\u0648\u0645\u06cc',
    'Appearance': '\u0638\u0627\u0647\u0631',
    'Shortcuts': '\u0645\u06cc\u0627\u0646\u0628\u0631\u0647\u0627',
    'Hardware': '\u0633\u062e\u062a\u200c\u0627\u0641\u0632\u0627\u0631',
    'Privacy': '\u062d\u0631\u06cc\u0645 \u062e\u0635\u0648\u0635\u06cc',
    'MCP Servers': '\u0633\u0631\u0648\u0631\u0647\u0627\u06cc MCP',
    'System': '\u0633\u06cc\u0633\u062a\u0645',
    'Dark': '\u062a\u0627\u0631\u06cc\u06a9',
    'Light': '\u0631\u0648\u0634\u0646',
    'Search': '\u062c\u0633\u062a\u062c\u0648',
    'Search chats': '\u062c\u0633\u062a\u062c\u0648 \u062f\u0631 \u06af\u0641\u062a\u06af\u0648\u0647\u0627',
    'Send': '\u0627\u0631\u0633\u0627\u0644',
    'Stop': '\u062a\u0648\u0642\u0641',
    'Cancel': '\u0644\u063a\u0648',
    'Save': '\u0630\u062e\u06cc\u0631\u0647',
    'Close': '\u0628\u0633\u062a\u0646',
    'Copy': '\u06a9\u067e\u06cc',
    'Copied': '\u06a9\u067e\u06cc \u0634\u062f',
    'Edit': '\u0648\u06cc\u0631\u0627\u06cc\u0634',
    'Delete': '\u062d\u0630\u0641',
    'Rename': '\u062a\u063a\u06cc\u06cc\u0631 \u0646\u0627\u0645',
    'Pin': '\u0633\u0646\u062c\u0627\u0642',
    'Unpin': '\u0628\u0631\u062f\u0627\u0634\u062a\u0646 \u0633\u0646\u062c\u0627\u0642',
    'Regenerate': '\u062a\u0648\u0644\u06cc\u062f \u0645\u062c\u062f\u062f',
    'Thinking': '\u062f\u0631 \u062d\u0627\u0644 \u062a\u0641\u06a9\u0631',
    'Reasoning': '\u0627\u0633\u062a\u062f\u0644\u0627\u0644',
    'Tools': '\u0627\u0628\u0632\u0627\u0631\u0647\u0627',
    'System prompt': '\u067e\u06cc\u0627\u0645 \u0633\u06cc\u0633\u062a\u0645',
    'Parameters': '\u067e\u0627\u0631\u0627\u0645\u062a\u0631\u0647\u0627',
    'Temperature': '\u062f\u0645\u0627',
    'Load model': '\u0628\u0627\u0631\u06af\u0630\u0627\u0631\u06cc \u0645\u062f\u0644',
    'Unload': '\u062a\u062e\u0644\u06cc\u0647',
    'Download': '\u062f\u0627\u0646\u0644\u0648\u062f',
    'Today': '\u0627\u0645\u0631\u0648\u0632',
    'Yesterday': '\u062f\u06cc\u0631\u0648\u0632'
};

var ATTR_KEYS = ['placeholder', 'aria-label', 'title'];
var originalTexts = new WeakMap();
var originalAttrs = new WeakMap();
var trackedNodes = new Set();
var trackedAttrs = new Set();

function translateExact(str) {
    if (typeof str !== 'string') return null;
    var trimmed = str.trim();
    if (!trimmed) return null;
    if (Object.prototype.hasOwnProperty.call(STRINGS, trimmed)) {
        return str.replace(trimmed, STRINGS[trimmed]);
    }
    return null;
}

function shouldSkipElement(el) {
    if (!el || !el.closest) return true;
    return !!el.closest('pre,code,kbd,samp,[data-artl],.markdown,.bg-secondary .select-text');
}

function localizeTextNode(node) {
    var parent = node.parentElement;
    if (!parent || shouldSkipElement(parent)) return;
    var current = node.nodeValue || '';
    var translated = translateExact(current);
    if (!translated || translated === current) return;
    if (!originalTexts.has(node)) {
        originalTexts.set(node, current);
        trackedNodes.add(node);
    }
    node.nodeValue = translated;
}

function localizeElementAttrs(el) {
    if (!el || el.nodeType !== 1 || shouldSkipElement(el)) return;
    ATTR_KEYS.forEach(function (attr) {
        if (!el.hasAttribute(attr)) return;
        var current = el.getAttribute(attr);
        var translated = translateExact(current);
        if (!translated || translated === current) return;
        var map = originalAttrs.get(el);
        if (!map) {
            map = {};
            originalAttrs.set(el, map);
            trackedAttrs.add(el);
        }
        if (!(attr in map)) map[attr] = current;
        el.setAttribute(attr, translated);
    });
}

function apply(root) {
    if (!root || typeof document === 'undefined') return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    var cur = walker.currentNode;
    while (cur) {
        if (cur.nodeType === 1) localizeElementAttrs(cur);
        else if (cur.nodeType === 3) localizeTextNode(cur);
        cur = walker.nextNode();
    }
}

function restore() {
    trackedNodes.forEach(function (node) {
        var orig = originalTexts.get(node);
        if (typeof orig === 'string') node.nodeValue = orig;
        originalTexts.delete(node);
    });
    trackedNodes.clear();

    trackedAttrs.forEach(function (el) {
        var map = originalAttrs.get(el);
        if (map) {
            Object.keys(map).forEach(function (attr) {
                el.setAttribute(attr, map[attr]);
            });
            originalAttrs.delete(el);
        }
    });
    trackedAttrs.clear();
}

module.exports = {
    STRINGS: STRINGS,
    ATTR_KEYS: ATTR_KEYS,
    translateExact: translateExact,
    apply: apply,
    restore: restore
};

};
__modules["diagnostics"] = function (require, module, exports) {
'use strict';

function collect(S, dom) {
    if (typeof document === 'undefined') return { ok: false, reason: 'no-document' };
    var root = document.body || document.documentElement;
    return {
        app: 'Atomic Chat',
        url: typeof location !== 'undefined' ? location.href : '',
        theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
        rtlActive: !!S.rtl,
        mode: S.mode,
        fontName: S.fontName,
        textScale: S.textScale,
        lineHeight: S.lineHeight,
        localizeUi: !!S.localizeUi,
        persianDigits: !!S.persianDigits,
        styleMounted: !!document.getElementById('atomic-rtl-style'),
        railMounted: !!document.getElementById('artl-rail-btn'),
        fabMounted: !!document.getElementById('artl-fab'),
        rtlNodes: root ? dom.qsa(root, '[data-artl-dir="1"][dir="rtl"]').length : 0,
        ltrNodes: root ? dom.qsa(root, '[data-artl-dir="1"][dir="ltr"]').length : 0,
        reasoningRtl: root ? dom.qsa(root, '[data-artl-reasoning="rtl"]').length : 0,
        updatedAt: S.updatedAt || 0
    };
}

module.exports = {
    collect: collect
};

};
__modules["panel"] = function (require, module, exports) {
'use strict';

var configApi = require('./config');

var LABELS = {
    fa: {
        title: '\u0641\u0627\u0631\u0633\u06cc\u200c\u0633\u0627\u0632 Atomic Chat',
        railBadge: 'RTL',
        railTitle: '\u062a\u0646\u0638\u06cc\u0645\u0627\u062a \u0641\u0627\u0631\u0633\u06cc\u200c\u0633\u0627\u0632 (Ctrl+Alt+Shift+S)',
        fab: '\u0641\u0627\u0631\u0633\u06cc',
        master: '\u0641\u0639\u0627\u0644\u200c\u0633\u0627\u0632\u06cc RTL',
        presets: '\u067e\u0631\u0648\u0641\u0627\u06cc\u0644 \u0622\u0645\u0627\u062f\u0647',
        presetNames: {
            standard: '\u0627\u0633\u062a\u0627\u0646\u062f\u0627\u0631\u062f',
            'full-fa': '\u0641\u0627\u0631\u0633\u06cc \u06a9\u0627\u0645\u0644',
            reading: '\u0645\u0637\u0627\u0644\u0639\u0647',
            dev: '\u062a\u0648\u0633\u0639\u0647\u200c\u062f\u0647\u0646\u062f\u0647'
        },
        mode: '\u062d\u0627\u0644\u062a \u062a\u0634\u062e\u06cc\u0635 \u062c\u0647\u062a',
        modes: { smart: '\u0647\u0648\u0634\u0645\u0646\u062f', auto: '\u062e\u0648\u062f\u06a9\u0627\u0631', force: '\u0627\u062c\u0628\u0627\u0631\u06cc' },
        inputDir: '\u062c\u0647\u062a \u06a9\u0627\u062f\u0631 \u062a\u0627\u06cc\u067e',
        inputDirs: { auto: '\u062e\u0648\u062f\u06a9\u0627\u0631', rtl: '\u0631\u0627\u0633\u062a', ltr: '\u0686\u067e' },
        font: '\u0641\u0648\u0646\u062a \u0641\u0627\u0631\u0633\u06cc',
        textScale: '\u0627\u0646\u062f\u0627\u0632\u0647 \u0645\u062a\u0646',
        lineHeight: '\u0641\u0627\u0635\u0644\u0647 \u062e\u0637\u0648\u0637',
        lists: '\u0631\u0627\u0633\u062a\u200c\u0686\u06cc\u0646 \u0644\u06cc\u0633\u062a\u200c\u0647\u0627',
        tables: '\u0631\u0627\u0633\u062a\u200c\u0686\u06cc\u0646 \u062c\u062f\u0648\u0644\u200c\u0647\u0627',
        reasoningRtl: '\u0631\u0627\u0633\u062a\u200c\u0686\u06cc\u0646 \u0628\u062e\u0634 \u062a\u0641\u06a9\u0631',
        persianDigits: '\u0627\u0639\u062f\u0627\u062f \u0641\u0627\u0631\u0633\u06cc (ss01)',
        fixLetterSpacing: '\u0627\u0635\u0644\u0627\u062d \u0641\u0627\u0635\u0644\u0647 \u062d\u0631\u0648\u0641',
        localizeUi: '\u062a\u0631\u062c\u0645\u0647 \u0631\u0627\u0628\u0637 \u06a9\u0627\u0631\u0628\u0631\u06cc',
        codeFont: '\u0641\u0648\u0646\u062a \u0641\u0627\u0631\u0633\u06cc \u062f\u0631 \u06a9\u062f',
        diag: '\u06a9\u067e\u06cc \u06af\u0632\u0627\u0631\u0634',
        diagCopied: '\u06a9\u067e\u06cc \u0634\u062f',
        reset: '\u0628\u0627\u0632\u0646\u0634\u0627\u0646\u06cc',
        langBtn: 'EN',
        close: '\u0628\u0633\u062a\u0646'
    },
    en: {
        title: 'Atomic Chat Persian RTL',
        railBadge: 'RTL',
        railTitle: 'Persian RTL Settings (Ctrl+Alt+Shift+S)',
        fab: 'RTL',
        master: 'Enable RTL',
        presets: 'Presets',
        presetNames: {
            standard: 'Standard',
            'full-fa': 'Full Persian',
            reading: 'Reading',
            dev: 'Developer'
        },
        mode: 'Direction Mode',
        modes: { smart: 'Smart', auto: 'Auto', force: 'Force' },
        inputDir: 'Composer Direction',
        inputDirs: { auto: 'Auto', rtl: 'RTL', ltr: 'LTR' },
        font: 'Persian Font',
        textScale: 'Text Scale',
        lineHeight: 'Line Height',
        lists: 'RTL Lists',
        tables: 'RTL Tables',
        reasoningRtl: 'RTL Reasoning',
        persianDigits: 'Persian Digits (ss01)',
        fixLetterSpacing: 'Zero Letter-Spacing',
        localizeUi: 'Translate UI Labels',
        codeFont: 'Persian Fallback in Code',
        diag: 'Copy Report',
        diagCopied: 'Copied',
        reset: 'Reset',
        langBtn: 'FA',
        close: 'Close'
    }
};

function createSvgIcon(pathD) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.8');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    pathD.forEach(function (d) {
        var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('d', d);
        svg.appendChild(p);
    });
    return svg;
}

function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
        Object.keys(attrs).forEach(function (k) {
            if (k === 'text') node.textContent = attrs[k];
            else if (k === 'className') node.className = attrs[k];
            else node.setAttribute(k, attrs[k]);
        });
    }
    if (Array.isArray(children)) {
        children.forEach(function (c) {
            if (c) node.appendChild(c);
        });
    }
    return node;
}

function createController(opts) {
    var getConfig = opts.getConfig;
    var updateConfig = opts.updateConfig;
    var applyPreset = opts.applyPreset;
    var resetConfig = opts.resetConfig;
    var copyDiagnostics = opts.copyDiagnostics;

    var panel = null;
    var fab = null;
    var railBtn = null;
    var isOpen = false;
    var outsideBound = false;

    function toggle(force) {
        isOpen = typeof force === 'boolean' ? force : !isOpen;
        render();
    }

    function onDocumentPointerDown(e) {
        if (!isOpen || !panel) return;
        var t = e.target;
        if (panel.contains(t)) return;
        if (railBtn && railBtn.contains(t)) return;
        if (fab && fab.contains(t)) return;
        toggle(false);
    }

    function ensureTrigger(S, L) {
        if (!S.showFab) {
            if (railBtn && railBtn.parentNode) railBtn.parentNode.removeChild(railBtn);
            if (fab && fab.parentNode) fab.parentNode.removeChild(fab);
            railBtn = null;
            fab = null;
            return;
        }

        var railStack = document.querySelector('nav[aria-label] .mt-auto');
        if (railStack) {
            if (fab && fab.parentNode) {
                fab.parentNode.removeChild(fab);
                fab = null;
            }
            if (!railBtn) {
                railBtn = el('button', {
                    id: 'artl-rail-btn',
                    type: 'button',
                    'data-artl': '1'
                });
                railBtn.appendChild(createSvgIcon(['M4 7h12', 'M4 12h8', 'M4 17h10', 'M19 6l-3 3 3 3', 'M19 18v-9']));
                railBtn.appendChild(el('span', { className: 'artl-badge', text: L.railBadge }));
                railBtn.addEventListener('click', function () { toggle(); });
            }
            railBtn.setAttribute('aria-label', L.railTitle);
            railBtn.setAttribute('title', L.railTitle);
            railBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
            railBtn.setAttribute('data-active', S.rtl ? '1' : '0');
            if (railBtn.parentNode !== railStack) {
                railStack.insertBefore(railBtn, railStack.firstChild);
            }
            return;
        }

        if (railBtn && railBtn.parentNode) {
            railBtn.parentNode.removeChild(railBtn);
            railBtn = null;
        }
        if (!fab) {
            fab = el('button', {
                id: 'artl-fab',
                type: 'button',
                'data-artl': '1'
            });
            fab.appendChild(createSvgIcon(['M4 7h12', 'M4 12h8', 'M4 17h10', 'M19 6l-3 3 3 3']));
            fab.appendChild(el('span', { text: L.fab }));
            fab.addEventListener('click', function () { toggle(); });
        }
        fab.setAttribute('aria-label', L.railTitle);
        fab.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        if (!fab.parentNode && document.body) {
            document.body.appendChild(fab);
        }
    }

    function makeSwitch(label, key, value) {
        var sw = el('button', {
            type: 'button',
            role: 'switch',
            className: 'ap-sw',
            'aria-checked': value ? 'true' : 'false',
            'aria-label': label
        });
        sw.addEventListener('click', function () {
            var patch = {};
            patch[key] = !getConfig()[key];
            updateConfig(patch);
        });
        return el('div', { className: 'ap-row' }, [
            el('span', { className: 'ap-lbl', text: label }),
            sw
        ]);
    }

    function makeSeg(title, key, options, current) {
        var seg = el('div', { className: 'ap-seg', role: 'group', 'aria-label': title });
        Object.keys(options).forEach(function (val) {
            var btn = el('button', {
                type: 'button',
                className: 'ap-sbtn',
                'data-on': current === val ? '1' : '0',
                'aria-pressed': current === val ? 'true' : 'false',
                text: options[val]
            });
            btn.addEventListener('click', function () {
                var patch = {};
                patch[key] = val;
                updateConfig(patch);
            });
            seg.appendChild(btn);
        });
        return el('div', { className: 'ap-sec' }, [
            el('div', { className: 'ap-lbl', text: title }),
            seg
        ]);
    }

    function render() {
        if (typeof document === 'undefined' || !document.body) return;
        var S = getConfig();
        var lang = S.panelLang === 'en' ? 'en' : 'fa';
        var L = LABELS[lang];

        ensureTrigger(S, L);

        if (!panel) {
            panel = el('div', {
                id: 'artl-panel',
                role: 'dialog',
                'aria-modal': 'false',
                'data-artl': '1'
            });
            document.body.appendChild(panel);
        }

        if (!outsideBound) {
            document.addEventListener('pointerdown', onDocumentPointerDown, true);
            outsideBound = true;
        }

        panel.setAttribute('dir', lang === 'fa' ? 'rtl' : 'ltr');
        panel.setAttribute('lang', lang);
        panel.setAttribute('aria-label', L.title);
        panel.hidden = !isOpen;
        if (!isOpen) return;

        while (panel.firstChild) panel.removeChild(panel.firstChild);

        var langBtn = el('button', { type: 'button', className: 'ap-ibtn', text: L.langBtn });
        langBtn.addEventListener('click', function () {
            updateConfig({ panelLang: lang === 'fa' ? 'en' : 'fa' });
        });

        var closeBtn = el('button', { type: 'button', className: 'ap-ibtn', 'aria-label': L.close });
        closeBtn.appendChild(createSvgIcon(['M18 6L6 18', 'M6 6l12 12']));
        closeBtn.addEventListener('click', function () { toggle(false); });

        panel.appendChild(el('div', { className: 'ap-hd' }, [
            el('div', { className: 'ap-title' }, [
                el('span', { className: 'ap-dot', 'data-on': S.rtl ? '1' : '0' }),
                el('span', { text: L.title })
            ]),
            el('div', { className: 'ap-hbtns' }, [langBtn, closeBtn])
        ]));

        var masterSec = el('div', { className: 'ap-sec' }, [
            makeSwitch(L.master, 'rtl', S.rtl)
        ]);
        var presetGrid = el('div', { className: 'ap-presets' });
        Object.keys(L.presetNames).forEach(function (pk) {
            var pb = el('button', {
                type: 'button',
                className: 'ap-pbtn',
                text: L.presetNames[pk]
            });
            pb.addEventListener('click', function () { applyPreset(pk); });
            presetGrid.appendChild(pb);
        });
        masterSec.appendChild(el('div', { className: 'ap-sub', text: L.presets }));
        masterSec.appendChild(presetGrid);
        panel.appendChild(masterSec);

        panel.appendChild(makeSeg(L.mode, 'mode', L.modes, S.mode));
        panel.appendChild(makeSeg(L.inputDir, 'inputDir', L.inputDirs, S.inputDir));

        var choices = Array.isArray(S.fontChoices) && S.fontChoices.length
            ? S.fontChoices
            : configApi.DEFAULT_FONT_CHOICES;
        var fontList = choices.indexOf(S.fontName) === -1 ? [S.fontName].concat(choices) : choices;
        var sel = el('select', { 'aria-label': L.font });
        fontList.forEach(function (f) {
            var opt = el('option', { value: f, text: f });
            if (f === S.fontName) opt.selected = true;
            sel.appendChild(opt);
        });
        sel.addEventListener('change', function () {
            updateConfig({ fontName: sel.value, font: true });
        });

        var scaleVal = el('span', { className: 'ap-val', text: S.textScale + '%' });
        var scaleInput = el('input', {
            type: 'range',
            min: '85',
            max: '130',
            step: '1',
            value: String(S.textScale),
            'aria-label': L.textScale
        });
        scaleInput.addEventListener('input', function () {
            scaleVal.textContent = scaleInput.value + '%';
        });
        scaleInput.addEventListener('change', function () {
            updateConfig({ textScale: Number(scaleInput.value) });
        });

        var lhVal = el('span', { className: 'ap-val', text: Number(S.lineHeight).toFixed(2) });
        var lhInput = el('input', {
            type: 'range',
            min: '1.35',
            max: '2.40',
            step: '0.05',
            value: String(S.lineHeight),
            'aria-label': L.lineHeight
        });
        lhInput.addEventListener('input', function () {
            lhVal.textContent = Number(lhInput.value).toFixed(2);
        });
        lhInput.addEventListener('change', function () {
            updateConfig({ lineHeight: Number(lhInput.value) });
        });

        panel.appendChild(el('div', { className: 'ap-sec' }, [
            el('div', { className: 'ap-lbl', text: L.font }),
            sel,
            el('div', { className: 'ap-row' }, [
                el('span', { className: 'ap-lbl', text: L.textScale }),
                scaleVal
            ]),
            scaleInput,
            el('div', { className: 'ap-row' }, [
                el('span', { className: 'ap-lbl', text: L.lineHeight }),
                lhVal
            ]),
            lhInput
        ]));

        panel.appendChild(el('div', { className: 'ap-sec' }, [
            makeSwitch(L.lists, 'lists', S.lists),
            makeSwitch(L.tables, 'tables', S.tables),
            makeSwitch(L.reasoningRtl, 'reasoningRtl', S.reasoningRtl),
            makeSwitch(L.persianDigits, 'persianDigits', S.persianDigits),
            makeSwitch(L.fixLetterSpacing, 'fixLetterSpacing', S.fixLetterSpacing),
            makeSwitch(L.localizeUi, 'localizeUi', S.localizeUi),
            makeSwitch(L.codeFont, 'codeFont', S.codeFont)
        ]));

        var diagBtn = el('button', { type: 'button', className: 'ap-btn', text: L.diag });
        diagBtn.addEventListener('click', function () {
            copyDiagnostics();
            diagBtn.textContent = L.diagCopied;
            setTimeout(function () { diagBtn.textContent = L.diag; }, 1400);
        });

        var resetBtn = el('button', { type: 'button', className: 'ap-btn', text: L.reset });
        resetBtn.addEventListener('click', function () { resetConfig(); });

        panel.appendChild(el('div', { className: 'ap-foot' }, [diagBtn, resetBtn]));
    }

    function destroy() {
        if (outsideBound && typeof document !== 'undefined') {
            document.removeEventListener('pointerdown', onDocumentPointerDown, true);
            outsideBound = false;
        }
        if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
        if (fab && fab.parentNode) fab.parentNode.removeChild(fab);
        if (railBtn && railBtn.parentNode) railBtn.parentNode.removeChild(railBtn);
        panel = null;
        fab = null;
        railBtn = null;
        isOpen = false;
    }

    return {
        render: render,
        toggle: toggle,
        ensureTrigger: ensureTrigger,
        isOpen: function () { return isOpen; },
        destroy: destroy
    };
}

module.exports = {
    LABELS: LABELS,
    createController: createController
};

};
__modules["main"] = function (require, module, exports) {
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

};
if (typeof window !== "undefined" && typeof document !== "undefined") {
  __require("main").boot();
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { require: __require };
}
})(typeof globalThis !== "undefined" ? globalThis : this);

}

export default class AtomicRtlExtension {
  constructor(url, name, productName, active, description, version) {
    this.url = url;
    this.name = name || "@atomic-rtl/persian-rtl-extension";
    this.productName = productName || "Atomic Persian RTL";
    this.active = active !== false;
    this.description = description || "";
    this.version = version || "1.0.0";
  }

  type() {
    return "persian-rtl";
  }

  async onLoad() {
    let defaults = null;
    let configUrl = "";
    try {
      configUrl = new URL("../config.json", import.meta.url).href;
      const res = await fetch(configUrl + "?t=" + Date.now(), { cache: "no-store" });
      if (res.ok) defaults = await res.json();
    } catch (_) {}
    const start = () => bootPayload(defaults, configUrl);
    if (typeof document !== "undefined" && document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", start, { once: true });
    } else {
      start();
    }
  }

  onUnload() {
    try {
      if (typeof window !== "undefined" && window.__ATOMIC_RTL__) {
        window.__ATOMIC_RTL__.destroy();
      }
    } catch (_) {}
  }
}
