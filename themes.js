/* Themes (one-click looks), accent color, and typed commands for the All Apps search box.
   Commands are typed in the Terminal window (press Tab on the desktop). They only do OS things: wallpapers, apps, themes and settings. */
(function () {
    var root = document.documentElement;
    function cfg() { return window.sysConfig || {}; }
    function norm(s) { return String(s || '').toLowerCase().trim().replace(/\s+/g, ' '); }
    function toast(t, m) { if (typeof showNotification === 'function') showNotification(t, m); }

    /* ---------------- accent color ---------------- */
    function applyAccent() {
        var a = cfg().accent || '';
        if (a) root.style.setProperty('--accent', a); else root.style.removeProperty('--accent');
        var fr = document.querySelectorAll('iframe[srcdoc]');
        for (var i = 0; i < fr.length; i++) {
            try { var d = fr[i].contentDocument.documentElement; if (a) d.style.setProperty('--accent', a); else d.style.removeProperty('--accent'); } catch (e) {}
        }
    }
    var origUpdate = window.updateSysSetting;
    window.updateSysSetting = function (k, v) {
        var r = origUpdate.apply(this, arguments);
        if (k === 'accent') applyAccent();
        return r;
    };

    /* ---------------- themes ---------------- */
    var THEMES = [
        { id: 'midnight', label: 'Midnight', accent: '#8ab4ff', bg: '#05060d', mode: 'dark', font: 'default', fx: 'snow', wp: 'BlackHole' },
        { id: 'terminal', label: 'Terminal', accent: '#39ff88', bg: '#020a05', mode: 'dark', font: 'mono', fx: 'off', wp: 'Desktop' },
        { id: 'sunset', label: 'Sunset', accent: '#ff8a5c', bg: '#1a0d12', mode: 'dark', font: 'space', fx: 'dust', wp: 'city' },
        { id: 'rainy', label: 'Rainy Day', accent: '#9ec5ff', bg: '#0b1018', mode: 'dark', font: 'clean', fx: 'rain', wp: 'RainyCity' },
        { id: 'cozy', label: 'Cozy', accent: '#ffcf7a', bg: '#150f08', mode: 'dark', font: 'round', fx: 'fireflies', wp: 'CozyFox' },
        { id: 'frost', label: 'Frost', accent: '#7fd8ff', bg: '#0a1218', mode: 'dark', font: 'clean', fx: 'snow', wp: 'snowfall' },
        { id: 'paper', label: 'Paper', accent: '#2b2b2b', bg: '#f1efe9', mode: 'light', font: 'serif', fx: 'off', wp: 'whitespace' }
    ];
    function findTheme(q) {
        q = norm(q); if (!q) return null;
        var i, t;
        for (i = 0; i < THEMES.length; i++) { t = THEMES[i]; if (t.id === q || norm(t.label) === q) return t; }
        for (i = 0; i < THEMES.length; i++) { t = THEMES[i]; if (t.id.indexOf(q) === 0 || norm(t.label).indexOf(q) === 0) return t; }
        return null;
    }
    function refreshSettings() {
        var f = document.querySelector('#win-settings iframe[srcdoc]');
        if (f) { try { f.srcdoc = f.srcdoc; } catch (e) {} }
    }
    function applyThemePreset(id) {
        var t = findTheme(id); if (!t) return false;
        var u = window.updateSysSetting;
        u('theme', t.mode); u('accent', t.accent); u('fontStyle', t.font); u('vibeFx', t.fx); u('themeName', t.id);
        if (t.wp && window.wallpaperRegistry && wallpaperRegistry[t.wp] && typeof setWallpaper === 'function') {
            try { setWallpaper(t.wp, false, true); } catch (e) {}
        }
        if (typeof applyTheme === 'function') applyTheme();
        refreshSettings();
        return true;
    }

    /* ---------------- custom apps (the "add app" command) ---------------- */
    function loadCustom() { try { return JSON.parse(localStorage.getItem('c_custom_apps') || '[]') || []; } catch (e) { return []; } }
    function saveCustom(l) { localStorage.setItem('c_custom_apps', JSON.stringify(l)); }
    function letterIcon(name) {
        var ch = (name.trim().charAt(0) || '?').toUpperCase().replace(/[<>&"']/g, '?');
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="#1b1b22"/><text x="50" y="66" font-size="52" font-family="Arial,sans-serif" font-weight="700" text-anchor="middle" fill="#fff">' + ch + '</text></svg>';
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }
    function registerCustom(c) {
        if (APPS[c.id]) return;
        APPS[c.id] = { title: c.title, path: c.url, icon: letterIcon(c.title), pinned: !!c.pinned, custom: true };
    }
    function initCustom() {
        var pins = {}; try { pins = JSON.parse(localStorage.getItem('c_pins_v2') || '{}') || {}; } catch (e) {}
        loadCustom().forEach(function (c) { if (pins[c.id] !== undefined) c.pinned = pins[c.id]; registerCustom(c); });
        if (typeof populateDrawer === 'function') populateDrawer();
        if (typeof renderUI === 'function') renderUI();
    }
    function safeUrl(s) {
        s = String(s || '').trim();
        if (!s || /\s/.test(s)) return null;
        if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s;
        try { var u = new URL(s); return (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.indexOf('.') > 0 ? u.href : null; } catch (e) { return null; }
    }

    /* ---------------- commands ---------------- */
    var FONT_KEYS = { default: 'default', rajdhani: 'default', clean: 'clean', inter: 'clean', space: 'space', grotesk: 'space', mono: 'mono', monospace: 'mono', round: 'round', rounded: 'round', nunito: 'round', robot: 'robot', orbitron: 'robot', serif: 'serif' };
    var FX = ['off', 'snow', 'rain', 'fireflies', 'dust'];
    var WIDGET_KEYS = ['clock', 'calendar', 'text', 'image', 'timer', 'weather', 'calc', 'sysinfo', 'ticker', 'quote', 'countdown', 'habit', 'dice', 'nowplaying'];
    var WIDGET_ALIAS = { calculator: 'calc', stats: 'sysinfo', system: 'sysinfo', stocks: 'ticker', crypto: 'ticker', now: 'nowplaying', music: 'nowplaying', todo: 'text', notes: 'text', streak: 'habit', coin: 'dice' };

    function pick(list, q, get) {
        q = norm(q); if (!q) return null; var i, n;
        for (i = 0; i < list.length; i++) { if (norm(get(list[i])) === q) return list[i]; }
        for (i = 0; i < list.length; i++) { if (norm(get(list[i])).indexOf(q) === 0) return list[i]; }
        for (i = 0; i < list.length; i++) { if (norm(get(list[i])).indexOf(q) >= 0) return list[i]; }
        return null;
    }
    function appIds() { return Object.keys(APPS); }
    function findApp(q) { return pick(appIds(), q, function (id) { return APPS[id].title; }) || pick(appIds(), q, function (id) { return id; }); }
    function wpKeys() {
        var un = []; try { un = JSON.parse(localStorage.getItem('cine_unlocked_wp') || '[]'); } catch (e) {}
        return Object.keys(window.wallpaperRegistry || {}).filter(function (k) { var d = wallpaperRegistry[k]; return !d.locked || un.indexOf(d.id) >= 0; });
    }
    function findWp(q) { var k = wpKeys(); return pick(k, q, function (x) { return wallpaperRegistry[x].name; }) || pick(k, q, function (x) { return x; }); }
    function openApp(id) {
        var w = document.getElementById('win-' + id);
        if (!w) openWindow(id);
        else if (w.classList.contains('minimized')) toggleApp(id);
        else focusWindow(id);
    }
    function lockNow() {
        var scr = document.getElementById('lock-screen'); if (!scr) return;
        window.isDesktopActive = false; scr.classList.remove('slide-up'); scr.classList.add('active');
        var bv = document.getElementById('bg-video'); if (bv && bv.pause) bv.pause();
        var lv = document.getElementById('lock-video'); if (lv && lv.style.display !== 'none' && lv.play) lv.play().catch(function () {});
    }

    // each command: parse(arg) returns { label, run } (run returns [title, message]) or { usage } while incomplete
    var COMMANDS = [
        { names: ['wallpaper', 'wp', 'bg'], usage: 'wallpaper <name>  or  wallpaper random', parse: function (a) {
            if (!a) return { usage: 'wallpaper <name>  (try: ' + wpKeys().slice(0, 4).map(function (k) { return wallpaperRegistry[k].name.toLowerCase(); }).join(', ') + ')' };
            if (a === 'random') return { label: 'Set a random wallpaper', run: function () { var k = wpKeys(); var p = k[Math.floor(Math.random() * k.length)]; setWallpaper(p, false, true); return ['Wallpaper set', wallpaperRegistry[p].name]; } };
            var k = findWp(a); if (!k) return { usage: 'No wallpaper called "' + a + '"' };
            return { label: 'Set wallpaper: ' + wallpaperRegistry[k].name, run: function () { setWallpaper(k, false, true); return ['Wallpaper set', wallpaperRegistry[k].name]; } };
        } },
        { names: ['accent'], usage: 'accent <color>  or  accent reset', parse: function (a) {
            if (!a) return { usage: 'accent <color name or #hex>  or  accent reset' };
            if (a === 'reset') return { label: 'Reset the accent color', run: function () { updateSysSetting('accent', ''); return ['Accent', 'Back to default']; } };
            var o = new Option().style; o.color = a; if (!o.color) return { usage: '"' + a + '" is not a color' };
            return { label: 'Set accent color: ' + a, run: function () { var c = document.createElement('canvas').getContext('2d'); c.fillStyle = a; updateSysSetting('accent', c.fillStyle); return ['Accent', a]; } };
        } },
        { names: ['font'], usage: 'font <default|clean|space|mono|round|robot|serif>', parse: function (a) {
            var k = FONT_KEYS[a]; if (!k) return { usage: 'font default | clean | space | mono | round | robot | serif' };
            return { label: 'Change font: ' + k, run: function () { updateSysSetting('fontStyle', k); return ['Font', k]; } };
        } },
        { names: ['effect', 'fx', 'ambient'], usage: 'effect <off|snow|rain|fireflies|dust>', parse: function (a) {
            var f = pick(FX, a, function (x) { return x; }); if (!f) return { usage: 'effect off | snow | rain | fireflies | dust' };
            return { label: 'Ambient effect: ' + f, run: function () { updateSysSetting('vibeFx', f); return ['Effect', f]; } };
        } },
        { names: ['mode'], usage: 'mode <dark|light|auto>', parse: function (a) {
            if (['dark', 'light', 'auto'].indexOf(a) < 0) return { usage: 'mode dark | light | auto' };
            return { label: 'Switch to ' + a + ' mode', run: function () { updateSysSetting('theme', a); if (typeof applyTheme === 'function') applyTheme(); return ['Mode', a]; } };
        } },
        { names: ['fps'], usage: 'fps <on|off>', parse: function (a) {
            if (a !== 'on' && a !== 'off') return { usage: 'fps on | off' };
            return { label: 'FPS counter ' + a, run: function () { updateSysSetting('showFps', a === 'on'); return ['FPS counter', a]; } };
        } },
        { names: ['open', 'launch', 'run'], usage: 'open <app>', parse: function (a) {
            var id = findApp(a); if (!id) return { usage: a ? 'No app called "' + a + '"' : 'open <app name>' };
            return { label: 'Open ' + APPS[id].title, run: function () { openApp(id); return ['Opened', APPS[id].title]; } };
        } },
        { names: ['close', 'quit'], usage: 'close <app>  or  close all', parse: function (a) {
            if (a === 'all') return { label: 'Close every window', run: function () { Array.prototype.slice.call(document.querySelectorAll('.window')).forEach(function (w) { closeWindow(w.id.replace(/^win-/, '')); }); return ['Closed', 'All windows']; } };
            var id = findApp(a); if (!id) return { usage: a ? 'No app called "' + a + '"' : 'close <app name>  or  close all' };
            return { label: 'Close ' + APPS[id].title, run: function () { closeWindow(id); return ['Closed', APPS[id].title]; } };
        } },
        { names: ['pin'], usage: 'pin <app>', parse: function (a) {
            var id = findApp(a); if (!id) return { usage: a ? 'No app called "' + a + '"' : 'pin <app name>' };
            return { label: 'Pin ' + APPS[id].title + ' to the taskbar', run: function () { APPS[id].pinned = true; syncPins(); renderUI(); return ['Pinned', APPS[id].title]; } };
        } },
        { names: ['unpin'], usage: 'unpin <app>', parse: function (a) {
            var id = findApp(a); if (!id) return { usage: a ? 'No app called "' + a + '"' : 'unpin <app name>' };
            return { label: 'Unpin ' + APPS[id].title, run: function () { APPS[id].pinned = false; syncPins(); renderUI(); return ['Unpinned', APPS[id].title]; } };
        } },
        { names: ['add'], usage: 'add app <name> <website>  or  add widget <type>', parse: function (a) {
            var m = /^(app|widget)\s*(.*)$/.exec(a);
            if (!m) return { usage: 'add app <name> <website>   |   add widget <type>' };
            if (m[1] === 'widget') {
                var key = WIDGET_KEYS.indexOf(m[2]) >= 0 ? m[2] : (WIDGET_ALIAS[m[2]] || pick(WIDGET_KEYS, m[2], function (x) { return x; }));
                if (!key) return { usage: 'add widget ' + WIDGET_KEYS.join(' | ') };
                return { label: 'Add a ' + key + ' widget', run: function () { Widgets.add(key, 120 + Math.random() * 200, 160 + Math.random() * 120); return ['Widget added', key]; } };
            }
            var parts = m[2].split(' '), url = safeUrl(parts[parts.length - 1]), name = parts.slice(0, -1).join(' ').trim();
            if (!name || !url) return { usage: 'add app <name> <website>   like: add app Notes notes.example.com' };
            var title = name.replace(/\b\w/g, function (c) { return c.toUpperCase(); }).slice(0, 24);
            return { label: 'Add app "' + title + '" (' + url.replace(/^https?:\/\//, '').slice(0, 40) + ')', run: function () {
                var list = loadCustom(), id = 'custom-' + title.toLowerCase().replace(/[^a-z0-9]+/g, '') + '-' + Date.now().toString(36).slice(-4);
                var c = { id: id, title: title, url: url, pinned: false };
                list.push(c); saveCustom(list); registerCustom(c); populateDrawer(); renderUI();
                return ['App added', title + ' is in All Apps. Some sites cannot open inside a window.'];
            } };
        } },
        { names: ['remove', 'delete'], usage: 'remove app <name>', parse: function (a) {
            var m = /^app\s*(.*)$/.exec(a); if (!m) return { usage: 'remove app <name>  (only apps you added)' };
            var ids = appIds().filter(function (i) { return APPS[i].custom; });
            var id = pick(ids, m[1], function (i) { return APPS[i].title; });
            if (!id) return { usage: m[1] ? 'You have no added app called "' + m[1] + '"' : 'remove app <name>  (only apps you added)' };
            return { label: 'Remove ' + APPS[id].title, run: function () {
                var t = APPS[id].title; if (document.getElementById('win-' + id)) closeWindow(id);
                delete APPS[id]; saveCustom(loadCustom().filter(function (c) { return c.id !== id; })); syncPins(); populateDrawer(); renderUI();
                return ['App removed', t];
            } };
        } },
        { names: ['lock'], usage: 'lock', parse: function () { return { label: 'Lock the screen', run: function () { lockNow(); return null; } }; } },
        { names: ['help', '?', 'commands'], usage: '', help: true, parse: function () { return { help: true }; } }
    ];
    function parseCommand(str) {
        var s = norm(str); if (!s) return null;
        var m = /^(\S+)\s*(.*)$/.exec(s), verb = m[1], arg = m[2];
        for (var i = 0; i < COMMANDS.length; i++) {
            if (COMMANDS[i].names.indexOf(verb) >= 0) {
                var r = COMMANDS[i].parse(arg); r.cmd = COMMANDS[i]; r.verb = verb; return r;
            }
        }
        return null;
    }

    /* ---------------- terminal API (used by the Terminal window) ---------------- */
    var HELP = [
        ['wallpaper <name|random>', 'Change the wallpaper'],
        ['accent <color|reset>', 'Set the accent color'],
        ['font <style>', 'default, clean, space, mono, round, robot, serif'],
        ['effect <name>', 'off, snow, rain, fireflies, dust'],
        ['mode <dark|light|auto>', 'Switch light or dark mode'],
        ['open <app>', 'Open an app'],
        ['close <app|all>', 'Close an app or every window'],
        ['pin <app>', 'Pin an app to the taskbar'],
        ['unpin <app>', 'Remove an app from the taskbar'],
        ['add app <name> <website>', 'Add your own app'],
        ['remove app <name>', 'Remove an app you added'],
        ['add widget <type>', 'Put a widget on the home screen'],
        ['apps', 'List every app'],
        ['fps <on|off>', 'Show or hide the FPS counter'],
        ['lock', 'Lock the screen'],
        ['clear', 'Clear this window'],
        ['exit', 'Close the terminal']
    ];
    var VERBS = [];
    COMMANDS.forEach(function (c) { c.names.forEach(function (n) { if (n !== '?') VERBS.push(n); }); });
    VERBS.push('apps', 'clear', 'exit');
    // run one line, return [{t:'text', k:'ok|err|dim|head'}]
    function runLine(str) {
        var s = norm(str); if (!s) return [];
        if (s === 'apps') return appIds().map(function (i) { return { t: APPS[i].title + (APPS[i].custom ? '  (yours)' : ''), k: 'ok' }; });
        var r = parseCommand(s);
        if (!r) return [{ t: 'Unknown command "' + s.split(' ')[0] + '". Type help to see what you can do.', k: 'err' }];
        if (r.help) return [{ t: 'Commands', k: 'head' }].concat(HELP.map(function (h) { return { t: h[0], d: h[1], k: 'row' }; }));
        if (!r.run) return [{ t: r.usage || 'Incomplete command', k: 'err' }];
        var out; try { out = r.run(); } catch (e) { return [{ t: 'Failed: ' + String(e && e.message || e), k: 'err' }]; }
        return out ? [{ t: out[0] + (out[1] ? ': ' + out[1] : ''), k: 'ok' }] : [];
    }
    function complete(str) {
        var m = /^(\S*)$/.exec(str.toLowerCase()); if (!m) return str;
        var hits = VERBS.filter(function (v) { return v.indexOf(m[1]) === 0; });
        return hits.length === 1 ? hits[0] + ' ' : (hits.length ? commonPrefix(hits) : str);
    }
    function commonPrefix(a) { var p = a[0]; a.forEach(function (x) { while (x.indexOf(p) !== 0) p = p.slice(0, -1); }); return p; }

    var TERM_CSS = 'html,body{margin:0;height:100%;background:rgba(8,8,10,.92);color:#d8e0d8;font:14px/1.5 "JetBrains Mono",ui-monospace,Consolas,monospace}' +
        '#t{height:100%;overflow-y:auto;padding:14px 16px;box-sizing:border-box;cursor:text}#t::-webkit-scrollbar{width:6px}#t::-webkit-scrollbar-thumb{background:#333;border-radius:3px}' +
        '.l{white-space:pre-wrap;word-break:break-word;min-height:1.5em}.ok{color:#cfe8cf}.err{color:#ff8a8a}.dim{color:#7d857d}.head{color:var(--a,#fff);font-weight:700;margin-top:4px}' +
        '.row b{display:inline-block;min-width:240px;font-weight:600;color:#fff}.row i{font-style:normal;color:#8a928a}' +
        '.p{display:flex;gap:8px}.p span{color:var(--a,#fff);font-weight:700}.p input{flex:1;background:none;border:0;outline:0;color:#fff;font:inherit;caret-color:var(--a,#fff);padding:0}';
    var TERM_HTML = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>' + TERM_CSS + '</style></head><body><div id="t"><div id="o"></div><div class="p"><span>&gt;</span><input id="i" autocomplete="off" spellcheck="false" autofocus></div></div></body></html>';
    function mountTerminal(frame) {
        if (!frame) return;
        frame.srcdoc = TERM_HTML;
        frame.addEventListener('load', function () {
            var d = frame.contentDocument, o = d.getElementById('o'), i = d.getElementById('i'), t = d.getElementById('t');
            var acc = getComputedStyle(root).getPropertyValue('--accent').trim(); if (acc) d.documentElement.style.setProperty('--a', acc);
            var hist = [], hp = 0;
            function line(txt, k, desc) {
                var e = d.createElement('div'); e.className = 'l ' + (k || '');
                if (k === 'row') { var b = d.createElement('b'); b.textContent = txt; var s = d.createElement('i'); s.textContent = desc; e.appendChild(b); e.appendChild(s); }
                else e.textContent = txt;
                o.appendChild(e);
            }
            line('TRRN terminal. Type help to see the commands, Tab finishes a word.', 'dim');
            i.addEventListener('keydown', function (e) {
                if (e.key === 'Tab') { e.preventDefault(); i.value = complete(i.value); }
                else if (e.key === 'ArrowUp') { e.preventDefault(); if (hist.length) { hp = Math.max(0, hp - 1); i.value = hist[hp]; } }
                else if (e.key === 'ArrowDown') { e.preventDefault(); hp = Math.min(hist.length, hp + 1); i.value = hist[hp] || ''; }
                else if (e.key === 'Enter') {
                    var v = i.value.trim(); i.value = '';
                    if (!v) return;
                    hist.push(v); hp = hist.length;
                    line('> ' + v, 'dim');
                    var w = v.toLowerCase();
                    if (w === 'clear' || w === 'cls') o.textContent = '';
                    else if (w === 'exit' || w === 'quit' || w === 'close') { setTimeout(function () { closeWindow('terminal'); }, 60); }
                    else runLine(v).forEach(function (r) { line(r.t, r.k, r.d); });
                    t.scrollTop = t.scrollHeight;
                }
            });
            t.addEventListener('mousedown', function (e) { if (e.target !== i) setTimeout(function () { i.focus(); }, 0); });
            i.focus();
        });
    }
    function openTerminal() {
        var w = document.getElementById('win-terminal');
        if (!w) openWindow('terminal');
        else { if (w.classList.contains('minimized')) toggleApp('terminal'); else focusWindow('terminal'); }
        setTimeout(function () { var f = document.getElementById('frame-terminal'); try { f.contentDocument.getElementById('i').focus(); f.focus(); } catch (e) {} }, 120);
    }
    // Tab (when you are not typing somewhere) opens the terminal
    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Tab' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
        var a = document.activeElement, tag = a && a.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (a && a.isContentEditable)) return;
        if (document.querySelector('dialog[open]') || !window.isDesktopActive) return;
        e.preventDefault(); openTerminal();
    });

    APPS.terminal = { title: 'TERMINAL', internal: true, pinned: false, icon: 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0b0b0d"/><path d="M16 22l12 10-12 10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M33 44h16" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>') };
    window.TerminalApp = { mount: mountTerminal, open: openTerminal };
    window.Themes = { list: THEMES, apply: applyThemePreset };
    window.runCommand = function (s) { return runLine(s); };
    function boot() { initCustom(); applyAccent(); if (typeof populateDrawer === 'function') populateDrawer(); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
