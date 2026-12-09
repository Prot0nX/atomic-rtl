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
