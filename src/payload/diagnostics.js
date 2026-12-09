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
