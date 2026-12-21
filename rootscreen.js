/* Pretend "root your Chromebook" intro. It is purely a show: nothing here touches the device.
   Shown once per browser session, before the normal boot. Add ?noroot to the address to skip it. */
(function () {
    'use strict';
    function mkBadge() {
        if (document.getElementById('root-badge')) return;
        var b = document.createElement('div'); b.id = 'root-badge'; b.textContent = 'TEMP ROOT';
        b.style.cssText = 'position:fixed;left:14px;bottom:12px;z-index:2147482000;font:700 10px/1 ui-monospace,Consolas,monospace;letter-spacing:.2em;color:#2bff7a;border:1px solid rgba(43,255,122,.5);padding:5px 8px;border-radius:4px;background:rgba(0,12,4,.6);pointer-events:none;text-shadow:0 0 6px rgba(43,255,122,.6)';
        document.body.appendChild(b);
    }
    var seen = false;
    try { seen = sessionStorage.getItem('rootIntroDone') === '1'; } catch (e) {}
    if (seen || /[?&]noroot\b/.test(location.search)) {
        try { if (seen && sessionStorage.getItem('tempRoot') === '1') document.addEventListener('DOMContentLoaded', mkBadge); } catch (e) {}
        return;
    }

    var css = document.createElement('style');
    css.textContent =
        '#root-screen{position:fixed;inset:0;z-index:2147483000;background:#010401;color:#2bff7a;font:15px/1.55 "JetBrains Mono",ui-monospace,Consolas,monospace;display:flex;flex-direction:column;overflow:hidden;transition:opacity .8s ease}' +
        '#root-screen.out{opacity:0;pointer-events:none}' +
        '#root-screen canvas{position:absolute;inset:0;width:100%;height:100%;opacity:.22}' +
        '#root-screen::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.28) 0 1px,transparent 1px 3px);mix-blend-mode:multiply}' +
        '#root-screen::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.75));z-index:2}' +
        '#rs-wrap{position:relative;z-index:1;flex:1;overflow-y:auto;padding:28px 34px 10px;text-shadow:0 0 6px rgba(43,255,122,.55)}' +
        '#rs-wrap::-webkit-scrollbar{width:0}' +
        '.rs-l{white-space:pre-wrap;word-break:break-word;min-height:1.55em}.rs-dim{color:#1f9a4d}.rs-err{color:#ff4d4d;text-shadow:0 0 6px rgba(255,77,77,.5)}.rs-hi{color:#d8ffe6}' +
        '.rs-big{font-size:clamp(22px,4.4vw,46px);font-weight:800;letter-spacing:.18em;color:#fff;text-shadow:0 0 18px #2bff7a,0 0 40px #2bff7a;margin:14px 0 6px;animation:rsflick 1.4s steps(1) 3}' +
        '@keyframes rsflick{0%,100%{opacity:1}45%{opacity:.35}55%{opacity:1}}' +
        '.rs-bar{display:inline-block;width:260px;max-width:60vw;height:12px;border:1px solid #2bff7a;vertical-align:middle;margin:0 10px}.rs-bar i{display:block;height:100%;width:0;background:#2bff7a;box-shadow:0 0 10px #2bff7a}' +
        '#rs-prompt{position:relative;z-index:1;display:flex;gap:10px;align-items:center;padding:6px 34px 8px;text-shadow:0 0 6px rgba(43,255,122,.55)}' +
        '#rs-prompt b{color:#fff}#rs-in{flex:1;background:none;border:0;outline:0;color:#d8ffe6;font:inherit;caret-color:#2bff7a;padding:0;text-shadow:inherit}' +
        '#rs-btns{position:relative;z-index:1;display:flex;gap:12px;padding:4px 34px 24px;flex-wrap:wrap}' +
        '#rs-btns button{background:transparent;border:1px solid #2bff7a;color:#2bff7a;font:inherit;padding:8px 18px;cursor:pointer;letter-spacing:.1em;transition:.2s}' +
        '#rs-btns button:hover{background:#2bff7a;color:#001a08}' +
        '#root-badge{position:fixed;left:14px;bottom:12px;z-index:2147482000;font:700 10px/1 "JetBrains Mono",ui-monospace,monospace;letter-spacing:.2em;color:#2bff7a;border:1px solid rgba(43,255,122,.5);padding:5px 8px;border-radius:4px;background:rgba(0,12,4,.6);pointer-events:none;text-shadow:0 0 6px rgba(43,255,122,.6)}';
    document.head.appendChild(css);

    var root = document.createElement('div'); root.id = 'root-screen';
    root.innerHTML = '<canvas></canvas><div id="rs-wrap"></div><div id="rs-prompt"><b>root@chromebook:~#</b><input id="rs-in" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="terminal"></div><div id="rs-btns"><button type="button" data-c="root">ROOT</button><button type="button" data-c="don\'t root">DON\'T ROOT</button></div>';
    (document.body || document.documentElement).appendChild(root);
    var wrap = root.querySelector('#rs-wrap'), inp = root.querySelector('#rs-in'), cv = root.querySelector('canvas');

    // falling glyphs
    var cx = cv.getContext('2d'), cols = [], fs = 16, raf = 0;
    function size() { cv.width = innerWidth; cv.height = innerHeight; cols = []; for (var i = 0; i < Math.ceil(cv.width / fs); i++) cols.push(Math.random() * -50); }
    size(); window.addEventListener('resize', size);
    function rain() {
        cx.fillStyle = 'rgba(1,4,1,.14)'; cx.fillRect(0, 0, cv.width, cv.height);
        cx.fillStyle = '#2bff7a'; cx.font = fs + 'px monospace';
        for (var i = 0; i < cols.length; i++) {
            cx.fillText(String.fromCharCode(0x30A0 + Math.random() * 90 | 0), i * fs, cols[i] * fs);
            if (cols[i] * fs > cv.height && Math.random() > .975) cols[i] = 0; cols[i]++;
        }
        raf = requestAnimationFrame(rain);
    }
    rain();

    function line(t, k) { var d = document.createElement('div'); d.className = 'rs-l ' + (k || ''); d.textContent = t; wrap.appendChild(d); wrap.scrollTop = wrap.scrollHeight; return d; }
    function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function hex() { return '0x' + ((Math.random() * 0xffffffff) >>> 0).toString(16).padStart(8, '0'); }
    var busy = false, started = false;
    function lockInput(v) { inp.disabled = v; root.querySelector('#rs-btns').style.display = v ? 'none' : ''; root.querySelector('#rs-prompt').style.visibility = v ? 'hidden' : ''; if (!v) inp.focus(); }

    async function typeLines(arr, d) { for (var i = 0; i < arr.length; i++) { line(arr[i][0], arr[i][1]); await sleep(d || 90); } }

    async function banner() {
        await typeLines([
            ['TRRN-OS // ROOT LOADER v0.9 (temporary mode)', 'rs-hi'],
            ['------------------------------------------------', 'rs-dim'],
            ['[ .. ] probing hardware', 'rs-dim'],
            ['[ OK ] device ........ Chromebook (ChromeOS)'],
            ['[ OK ] browser ....... ' + (navigator.userAgent.match(/Chrom(e|ium)\/[\d.]+/) || ['Chrome'])[0]],
            ['[ OK ] network ....... ' + (navigator.onLine ? 'online' : 'offline')],
            ['[ OK ] screen ........ ' + screen.width + 'x' + screen.height],
            ['[ !! ] policy ........ managed device detected', 'rs-err'],
            ['', ''],
            ['This will give this session TEMPORARY ROOT on your Chromebook.'],
            ['Type  root  to root it,  or  don\'t root  to skip.   (help for more)', 'rs-hi'],
            ['', '']
        ], 110);
        lockInput(false);
    }

    async function doRoot() {
        busy = true; lockInput(true);
        line('> root', 'rs-dim');
        var steps = ['unlocking developer mode', 'disabling verified boot', 'mounting rootfs read-write', 'injecting payload ' + hex(), 'patching policy daemon', 'spawning root shell'];
        for (var i = 0; i < steps.length; i++) {
            var l = line('[ .. ] ' + steps[i] + ' '), bar = document.createElement('span'); bar.className = 'rs-bar'; bar.innerHTML = '<i></i>'; l.appendChild(bar);
            var pct = document.createElement('span'); l.appendChild(pct);
            for (var p = 0; p <= 100; p += 4 + (Math.random() * 9 | 0)) { bar.firstChild.style.width = Math.min(p, 100) + '%'; pct.textContent = Math.min(p, 100) + '%'; await sleep(28 + Math.random() * 40); }
            bar.firstChild.style.width = '100%'; pct.textContent = '100%'; l.firstChild.textContent = '[ OK ] ' + steps[i] + ' ';
            for (var h = 0; h < 2; h++) line('       ' + hex() + '  ' + hex() + '  ' + hex(), 'rs-dim');
        }
        await sleep(300);
        line('', '');
        var big = line('TEMPORARY ROOT', 'rs-big'); line('uid=0(root) gid=0(root)  mode: temporary (clears when you close this tab)', 'rs-hi');
        await sleep(1700);
        line('starting TRRN-OS ...', 'rs-dim'); await sleep(900);
        window.__tempRoot = true; try { sessionStorage.setItem('tempRoot', '1'); } catch (e) {}
        finish(true);
    }

    async function doNoRoot() {
        busy = true; lockInput(true);
        line('> don\'t root', 'rs-dim');
        await typeLines([['ok, leaving the device alone.'], ['starting TRRN-OS ...', 'rs-dim']], 500);
        await sleep(500); finish(false);
    }

    function finish(rooted) {
        if (started) return; started = true;
        try { sessionStorage.setItem('rootIntroDone', '1'); } catch (e) {}
        if (rooted) {
            mkBadge();
        }
        root.classList.add('out');
        setTimeout(function () { cancelAnimationFrame(raf); window.removeEventListener('resize', size); root.remove(); }, 900);
    }


    var history = [], hp = 0;
    var fake = {
        help: function () { return ['Commands:', '  root          root this Chromebook (temporary)', "  don't root    skip and start normally", '  status        show root state', '  whoami        who you are right now', '  ls            list files', '  neofetch      system summary', '  clear         clear the screen']; },
        status: function () { return ['root state: not rooted yet', 'mode: temporary (nothing is written to the device)']; },
        whoami: function () { return ['chronos']; },
        ls: function () { return ['bin  boot  dev  etc  home  mnt  opt  proc  root  sys  tmp  usr  var']; },
        pwd: function () { return ['/home/chronos/user']; },
        neofetch: function () { return ['chronos@chromebook', '------------------', 'OS: ChromeOS', 'Browser: ' + (navigator.userAgent.match(/Chrom(e|ium)\/[\d.]+/) || ['Chrome'])[0], 'CPU threads: ' + (navigator.hardwareConcurrency || '?'), 'Screen: ' + screen.width + 'x' + screen.height]; }
    };
    function run(raw) {
        var s = raw.trim().toLowerCase().replace(/[\u2019']/g, "'").replace(/\s+/g, ' ');
        if (!s) return;
        history.push(raw); hp = history.length;
        if (s === 'root' || s === 'sudo root' || s === 'su' || s === 'sudo su') return doRoot();
        if (s === "don't root" || s === 'dont root' || s === 'noroot' || s === 'no root' || s === 'no' || s === 'skip') return doNoRoot();
        line('> ' + raw, 'rs-dim');
        if (s === 'clear' || s === 'cls') { wrap.textContent = ''; return; }
        if (fake[s]) { fake[s]().forEach(function (t) { line(t); }); return; }
        line(s.split(' ')[0] + ': command not found. Type help.', 'rs-err');
    }
    inp.addEventListener('keydown', function (e) {
        e.stopPropagation();
        if (e.key === 'Enter') { var v = inp.value; inp.value = ''; if (!busy) run(v); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); if (history.length) { hp = Math.max(0, hp - 1); inp.value = history[hp]; } }
        else if (e.key === 'ArrowDown') { e.preventDefault(); hp = Math.min(history.length, hp + 1); inp.value = history[hp] || ''; }
        else if (e.key === 'Tab') { e.preventDefault(); var v2 = inp.value.toLowerCase(); var c = ['root', "don't root", 'help', 'status', 'whoami', 'neofetch', 'clear'].filter(function (x) { return v2 && x.indexOf(v2) === 0; }); if (c.length === 1) inp.value = c[0]; }
    });
    ['keyup', 'keypress'].forEach(function (ev) { inp.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    root.addEventListener('mousedown', function (e) { if (!e.target.closest('button')) setTimeout(function () { inp.focus(); }, 0); });
    root.querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { if (!busy) run(b.dataset.c); }); });
    lockInput(true); banner();
})();
