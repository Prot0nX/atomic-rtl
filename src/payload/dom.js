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
