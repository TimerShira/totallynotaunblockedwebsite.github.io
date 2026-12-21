/* Pretend "root your Chromebook" intro. It is purely a show: nothing here touches the device.
   Shown once per browser session, before the normal boot. Add ?noroot to the address to skip it. */
(function () {
    'use strict';
    var seen = false;
    try { seen = sessionStorage.getItem('rootIntroDone') === '1'; } catch (e) {}
    if (seen || /[?&]noroot\b/.test(location.search)) {
        return;
    }

    var css = document.createElement('style');
    css.textContent =
        '#root-screen{position:fixed;inset:0;z-index:2147483000;background:#0c0c0c;color:#cfcfcf;font:14px/1.5 "JetBrains Mono",ui-monospace,Consolas,monospace;display:flex;flex-direction:column;overflow:hidden;transition:opacity .5s ease}' +
        '#root-screen.out{opacity:0;pointer-events:none}' +
        '#rs-wrap{flex:1;overflow-y:auto;padding:18px 22px 4px}#rs-wrap::-webkit-scrollbar{width:0}' +
        '.rs-l{white-space:pre-wrap;word-break:break-word;min-height:1.5em}.rs-dim{color:#777}.rs-err{color:#e06c6c}.rs-hi{color:#fff}.rs-ok{color:#7fc97f}' +
        '#rs-prompt{display:flex;gap:8px;align-items:center;padding:0 22px 22px}#rs-prompt b{color:#7fc97f;font-weight:500}' +
        '#rs-in{flex:1;background:none;border:0;outline:0;color:#fff;font:inherit;caret-color:#fff;padding:0}';
    document.head.appendChild(css);

    var root = document.createElement('div'); root.id = 'root-screen';
    root.innerHTML = '<div id="rs-wrap"></div><div id="rs-prompt"><b id="rs-ps">chronos@localhost $</b><input id="rs-in" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="terminal"></div>';
    (document.body || document.documentElement).appendChild(root);
    var wrap = root.querySelector('#rs-wrap'), inp = root.querySelector('#rs-in');

    function line(t, k) { var d = document.createElement('div'); d.className = 'rs-l ' + (k || ''); d.textContent = t; wrap.appendChild(d); wrap.scrollTop = wrap.scrollHeight; return d; }
    function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function hex() { return '0x' + ((Math.random() * 0xffffffff) >>> 0).toString(16).padStart(8, '0'); }
    var busy = false, started = false;
    function lockInput(v) { inp.disabled = v; root.querySelector('#rs-prompt').style.visibility = v ? 'hidden' : ''; if (!v) inp.focus(); }

    async function typeLines(arr, d) { for (var i = 0; i < arr.length; i++) { line(arr[i][0], arr[i][1]); await sleep(d || 90); } }

    async function banner() {
        await typeLines([
            ['Chromebook root helper 0.9', 'rs-hi'],
            ['device: Chromebook, ' + (navigator.userAgent.match(/Chrom(e|ium)\/[\d.]+/) || ['Chrome'])[0], 'rs-dim'],
            ['', ''],
            ['Type "root" to get temporary root, or "don\'t root" to continue without it.'],
            ['Type "help" for other commands.', 'rs-dim'],
            ['', '']
        ], 120);
        lockInput(false);
    }

    async function doRoot() {
        busy = true; lockInput(true);
        line('$ root', 'rs-dim');
        var steps = ['checking device', 'enabling developer mode', 'disabling rootfs verification', 'remounting / read-write', 'starting root shell'];
        for (var i = 0; i < steps.length; i++) {
            var l = line('[    ] ' + steps[i] + '...');
            await sleep(500 + Math.random() * 700);
            l.textContent = '[ ok ] ' + steps[i]; l.className = 'rs-l rs-ok';
        }
        await sleep(500);
        line('');
        line('Temporary root enabled.', 'rs-hi');
        line('Lasts until you close this tab. Nothing is written to the device.', 'rs-dim');
        await sleep(1800);
        line('Starting...', 'rs-dim'); await sleep(700);
        window.__tempRoot = true; try { sessionStorage.setItem('tempRoot', '1'); } catch (e) {}
        finish(true);
    }

    async function doNoRoot() {
        busy = true; lockInput(true);
        line('$ don\'t root', 'rs-dim');
        await typeLines([['Continuing without root.'], ['Starting...', 'rs-dim']], 450);
        await sleep(500); finish(false);
    }

    function finish(rooted) {
        if (started) return; started = true;
        try { sessionStorage.setItem('rootIntroDone', '1'); } catch (e) {}
        root.classList.add('out');
        setTimeout(function () { root.remove(); }, 900);
    }


    var history = [], hp = 0;
    var fake = {
        help: function () { return ['Commands:', '  root          root this Chromebook (temporary)', "  don't root    skip and start normally", '  status        show root state', '  whoami        who you are right now', '  ls            list files', '  neofetch      system summary', '  clear         clear the screen']; },
        status: function () { return ['root: not enabled', 'mode: temporary (nothing is written to the device)']; },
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
        line('$ ' + raw, 'rs-dim');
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
    root.addEventListener('mousedown', function (e) { setTimeout(function () { inp.focus(); }, 0); });
    lockInput(true); banner();
})();
