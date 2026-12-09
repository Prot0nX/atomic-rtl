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
