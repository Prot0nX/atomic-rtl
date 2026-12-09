'use strict';

var fs = require('node:fs');
var path = require('node:path');

var ROOT = path.resolve(__dirname, '..');
var MODULES = [
    'bidi',
    'config',
    'styles',
    'dom',
    'localize',
    'diagnostics',
    'panel',
    'main'
];

function buildBundleSource() {
    var chunks = [
        '(function (global) {',
        '"use strict";',
        'var __modules = Object.create(null);',
        'var __cache = Object.create(null);',
        'function __require(id) {',
        '  var key = id.replace(/^\\.\\//, "").replace(/\\.js$/, "");',
        '  if (__cache[key]) return __cache[key].exports;',
        '  if (!__modules[key]) throw new Error("Unknown module: " + id);',
        '  var m = { exports: {} };',
        '  __cache[key] = m;',
        '  __modules[key](__require, m, m.exports);',
        '  return m.exports;',
        '}'
    ];

    MODULES.forEach(function (name) {
        var file = path.join(ROOT, 'src', 'payload', name + '.js');
        var src = fs.readFileSync(file, 'utf8');
        chunks.push('__modules["' + name + '"] = function (require, module, exports) {');
        chunks.push(src);
        chunks.push('};');
    });

    chunks.push('if (typeof window !== "undefined" && typeof document !== "undefined") {');
    chunks.push('  __require("main").boot();');
    chunks.push('}');
    chunks.push('if (typeof module !== "undefined" && module.exports) {');
    chunks.push('  module.exports = { require: __require };');
    chunks.push('}');
    chunks.push('})(typeof globalThis !== "undefined" ? globalThis : this);');
    return chunks.join('\n') + '\n';
}

function buildExtensionModuleSource(bundleSource) {
    return [
        '// Atomic Chat Native Extension Entry (@atomic-rtl/persian-rtl-extension)',
        'function bootPayload(defaults, configUrl) {',
        '  if (typeof window !== "undefined") {',
        '    if (defaults) window.__ATOMIC_RTL_DEFAULTS__ = defaults;',
        '    if (configUrl) window.__ATOMIC_RTL_CONFIG_URL__ = configUrl;',
        '  }',
        bundleSource,
        '}',
        '',
        'export default class AtomicRtlExtension {',
        '  constructor(url, name, productName, active, description, version) {',
        '    this.url = url;',
        '    this.name = name || "@atomic-rtl/persian-rtl-extension";',
        '    this.productName = productName || "Atomic Persian RTL";',
        '    this.active = active !== false;',
        '    this.description = description || "";',
        '    this.version = version || "1.0.0";',
        '  }',
        '',
        '  type() {',
        '    return "persian-rtl";',
        '  }',
        '',
        '  async onLoad() {',
        '    let defaults = null;',
        '    let configUrl = "";',
        '    try {',
        '      configUrl = new URL("../config.json", import.meta.url).href;',
        '      const res = await fetch(configUrl + "?t=" + Date.now(), { cache: "no-store" });',
        '      if (res.ok) defaults = await res.json();',
        '    } catch (_) {}',
        '    const start = () => bootPayload(defaults, configUrl);',
        '    if (typeof document !== "undefined" && document.readyState === "loading") {',
        '      document.addEventListener("DOMContentLoaded", start, { once: true });',
        '    } else {',
        '      start();',
        '    }',
        '  }',
        '',
        '  onUnload() {',
        '    try {',
        '      if (typeof window !== "undefined" && window.__ATOMIC_RTL__) {',
        '        window.__ATOMIC_RTL__.destroy();',
        '      }',
        '    } catch (_) {}',
        '  }',
        '}',
        ''
    ].join('\n');
}

function run() {
    var outDir = path.join(ROOT, 'payload');
    fs.mkdirSync(outDir, { recursive: true });

    var bundle = buildBundleSource();
    var iifePath = path.join(outDir, 'atomic-rtl.js');
    fs.writeFileSync(iifePath, bundle, 'utf8');

    var esm = buildExtensionModuleSource(bundle);
    var esmPath = path.join(outDir, 'atomic-rtl-extension.mjs');
    fs.writeFileSync(esmPath, esm, 'utf8');

    return { iifePath: iifePath, esmPath: esmPath };
}

if (require.main === module) {
    var res = run();
    console.log('Built payload:', path.relative(ROOT, res.iifePath), 'and', path.relative(ROOT, res.esmPath));
}

module.exports = {
    MODULES: MODULES,
    buildBundleSource: buildBundleSource,
    buildExtensionModuleSource: buildExtensionModuleSource,
    run: run
};
