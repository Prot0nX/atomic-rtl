'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var fs = require('node:fs');
var path = require('node:path');

var bidi = require('../src/payload/bidi');
var cfg = require('../src/payload/config');
var styles = require('../src/payload/styles');
var localize = require('../src/payload/localize');
var builder = require('../tools/build-payload');

test('bidi smartDir handles Persian, English, and mixed sentences with leading English tokens', function () {
    assert.equal(bidi.smartDir('سلام دنیای هوش مصنوعی', 'smart'), 'rtl');
    assert.equal(bidi.smartDir('Hello Atomic Chat', 'smart'), 'ltr');
    assert.equal(bidi.smartDir('React چطور state رو مدیریت می‌کنه؟', 'smart'), 'rtl');
    assert.equal(bidi.smartDir('1. مسیر src/App.tsx بررسی شد', 'smart'), 'rtl');
    assert.equal(bidi.smartDir('https://atomic.chat مستندات فارسی', 'smart'), 'rtl');
    assert.equal(bidi.smartDir('React چطور کار می‌کنه؟', 'auto'), 'ltr');
    assert.equal(bidi.smartDir('React چطور کار می‌کنه؟', 'force'), 'rtl');
});

test('bidi tableDir votes across cells rather than letting column 1 dictate direction', function () {
    var fakeTable = {
        querySelectorAll: function () {
            return [
                { firstChild: { nodeType: 3, nodeValue: 'ID', nextSibling: null } },
                { firstChild: { nodeType: 3, nodeValue: 'نام ابزار', nextSibling: null } },
                { firstChild: { nodeType: 3, nodeValue: 'وضعیت اجرا', nextSibling: null } },
                { firstChild: { nodeType: 3, nodeValue: 'فعال', nextSibling: null } }
            ];
        }
    };
    assert.equal(bidi.tableDir(fakeTable, 'smart'), 'rtl');
});

test('config sanitize, presets, and updatedAt precedence work reliably', function () {
    var def = cfg.buildDefaults({ fontName: 'Estedad', textScale: 200 });
    assert.equal(def.fontName, 'Estedad');
    assert.equal(def.textScale, 140);

    var full = cfg.applyPreset(def, 'full-fa');
    assert.equal(full.localizeUi, true);
    assert.equal(full.persianDigits, true);
    assert.equal(full.inputDir, 'rtl');

    var store = {
        data: JSON.stringify({ fontName: 'Shabnam', updatedAt: 100 }),
        getItem: function (k) { return k === cfg.KEY ? this.data : null; },
        setItem: function (k, v) { if (k === cfg.KEY) this.data = v; }
    };
    var newerInjected = cfg.load({ fontName: 'Vazirmatn', updatedAt: 200 }, store);
    assert.equal(newerInjected.fontName, 'Vazirmatn');

    var olderInjected = cfg.load({ fontName: 'Vazirmatn', updatedAt: 50 }, store);
    assert.equal(olderInjected.fontName, 'Shabnam');
});

test('styles buildCss preserves AtomicEmoji, isolates code/math, and flips reasoning border', function () {
    var css = styles.buildCss(cfg.buildDefaults({
        fontName: 'Vazirmatn',
        persianDigits: true,
        fixLetterSpacing: true,
        lineHeight: 1.85,
        textScale: 105
    }));
    assert.match(css, /AtomicEmoji/);
    assert.match(css, /unicode-range:U\+0-200C/);
    assert.match(css, /\[data-streamdown="code-block"\]/);
    assert.match(css, /\[data-artl-reasoning="rtl"\]/);
    assert.match(css, /font-feature-settings:"ss01" 1/);
    assert.match(css, /letter-spacing:0!important/);
});

test('localize translateExact maps Atomic Chat UI labels accurately', function () {
    assert.equal(localize.translateExact('New Chat'), 'گفتگوی جدید');
    assert.equal(localize.translateExact('  Settings  '), '  تنظیمات  ');
    assert.equal(localize.translateExact('Unknown custom string'), null);
});

test('build-payload outputs valid IIFE and ES module extension files', function () {
    var res = builder.run();
    assert.equal(fs.existsSync(res.iifePath), true);
    assert.equal(fs.existsSync(res.esmPath), true);
    var esm = fs.readFileSync(res.esmPath, 'utf8');
    assert.match(esm, /export default class AtomicRtlExtension/);
    assert.match(esm, /async onLoad\(\)/);
    assert.match(esm, /onUnload\(\)/);
});
