/* Pretend "root your Chromebook" intro. It is purely a show: nothing here touches the device.
   Shown on every page load, before the normal boot. Add ?noroot to the address to skip it. */
(function () {
    'use strict';
    if (/[?&]noroot\b/.test(location.search)) {
        return;
    }

    var css = document.createElement('style');
    css.textContent =
        '#root-screen{position:fixed;inset:0;z-index:2147483000;background:#0c0c0c;color:#cfcfcf;font:14px/1.5 "JetBrains Mono",ui-monospace,Consolas,monospace;display:flex;flex-direction:column;overflow:hidden;transition:opacity .5s ease}' +
        '#root-screen.out{opacity:0;pointer-events:none}' +
        '#rs-wrap{flex:1;overflow-y:auto;padding:18px 22px 4px}#rs-wrap::-webkit-scrollbar{width:0}' +
        '.rs-l{white-space:pre;word-break:break-word;min-height:1.5em}.rs-dim{color:#777}.rs-err{color:#e06c6c}.rs-hi{color:#fff}.rs-ok{color:#7fc97f}' +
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
        var ua = (navigator.userAgent.match(/Chrom(e|ium)\/[\d.]+/) || ['Chrome'])[0];
        var t0 = 0;
        var ART = ['  ____ _   _ ____   ___  __  __ _____   __   __', ' / ___| | | |  _ \\ / _ \\|  \\/  | ____|  \\ \\ / /', '| |   | |_| | |_) | | | | |\\/| |  _|     \\ V /', '| |___|  _  |  _ <| |_| | |  | | |___    / . \\', ' \\____|_| |_|_| \\_\\\\___/|_|  |_|_____|  /_/ \\_\\'];
        function ts() { t0 += Math.random() * 0.4 + 0.02; return '[' + t0.toFixed(6).padStart(11, ' ') + ']'; }
        for (var ai = 0; ai < ART.length; ai++) { line(ART[ai], 'rs-hi'); await sleep(60); }
        await typeLines([
            ['', ''],
            ['root helper 0.9', 'rs-dim'],
            ['Copyright (c) CHROME X project. All rights reserved.', 'rs-dim'],
            ['', ''],
            [ts() + ' chromex: starting preflight checks', 'rs-dim'],
            [ts() + ' cpu: ' + (navigator.hardwareConcurrency || 4) + ' logical cores detected', 'rs-dim'],
            [ts() + ' mem: ' + (navigator.deviceMemory ? navigator.deviceMemory + ' GB' : 'unknown') + ' reported by browser', 'rs-dim'],
            [ts() + ' display: ' + screen.width + 'x' + screen.height + ' @ ' + (window.devicePixelRatio || 1) + 'x', 'rs-dim'],
            [ts() + ' net: link ' + (navigator.onLine ? 'up' : 'down'), 'rs-dim'],
            [ts() + ' platform: ' + (navigator.platform || 'unknown') + ', ' + ua, 'rs-dim'],
            [ts() + ' crossystem: hwid ' + hex().slice(2).toUpperCase() + '-' + hex().slice(2, 6).toUpperCase(), 'rs-dim'],
            [ts() + ' crossystem: mainfw_type = normal, devsw_boot = 0', 'rs-dim'],
            [ts() + ' vboot: kernel verification enabled, firmware slot A', 'rs-dim'],
            [ts() + ' tpm: version 2.0 present, owned', 'rs-dim'],
            [ts() + ' rootfs: mounted ro, dm-verity active on /dev/dm-0', 'rs-dim'],
            [ts() + ' policy: device is managed (enterprise enrolled)', 'rs-err'],
            [ts() + ' chromex: root: not active', 'rs-err'],
            ['', ''],
            ['[ ok ] preflight complete', 'rs-ok'],
            ['', ''],
            ['CHROME X can give this session temporary root.', 'rs-hi'],
            ['Nothing is written to the device and it clears when the tab closes.', 'rs-dim'],
            ['', ''],
            ['  root       get temporary root', ''],
            ['  endroot    exit and close this site', ''],
            ['  help       all commands', 'rs-dim'],
            ['', '']
        ], 70);
        lockInput(false);
    }

    async function doRoot() {
        busy = true; lockInput(true);
        line('$ root', 'rs-dim');
        var steps = [
            ['crossystem', 'crossystem hwid devsw_boot dev_boot_signed_only'],
            ['verifying firmware write protect state', 'flashrom --wp-status'],
            ['enabling developer mode', 'crossystem dev_boot_usb=1 dev_boot_signed_only=0'],
            ['disabling rootfs verification', 'enable_rootfs_verification --remove'],
            ['remounting / read-write', 'mount -o remount,rw /'],
            ['starting root shell', 'sudo -i']
        ];
        for (var i = 0; i < steps.length; i++) {
            line('chronos@localhost ~ $ ' + steps[i][1], 'rs-dim');
            await sleep(350 + Math.random() * 350);
            if (i === 0) { line('hwid = ' + hex().slice(2).toUpperCase() + '-' + hex().slice(2, 6).toUpperCase() + '   devsw_boot = 0   dev_boot_signed_only = 1', 'rs-dim'); await sleep(300); }
            if (i === 1) { line('WP: status: 0x00   WP: write protect is disabled.', 'rs-dim'); await sleep(300); }
            if (i === 3) { line('Kernel partition 4 verity flag cleared. Rebooting is not required.', 'rs-dim'); await sleep(300); }
            var l = line('[    ] ' + steps[i][0] + '...');
            await sleep(500 + Math.random() * 600);
            l.textContent = '[ ok ] ' + steps[i][0]; l.className = 'rs-l rs-ok';
        }
        line('root@localhost:~# whoami', 'rs-dim'); await sleep(350); line('root', 'rs-hi');
        await sleep(500);
        line('');
        line('Temporary root enabled.', 'rs-hi');
        line('Lasts until you close this tab. Nothing is written to the device.', 'rs-dim');
        await sleep(1800);
        window.__tempRoot = true;
        await leaker();
    }

    // L.E.A.K.E.R starts inside this screen: type the access code here and the whole screen fades out
    var mode = 'shell';
    async function leaker() {
        line(''); await sleep(500);
        await typeLines([
            ['L.E.A.K.E.R', 'rs-hi'],
            ['LOCKDOWN ENGINE & ACCESS KEY ENFORCEMENT RUNTIME', 'rs-dim'],
            ['', ''],
            ['[ ok ] leaker: loading access key policy', 'rs-ok'],
            ['[ ok ] leaker: lockdown engine armed', 'rs-ok'],
            ['[ .. ] leaker: waiting for access key', ''],
            ['', '']
        ], 450);
        mode = 'leaker'; busy = false;
        root.querySelector('#rs-ps').textContent = 'access code:';
        inp.type = 'password'; lockInput(false);
    }
    function tryCode(raw) {
        var gi = document.getElementById('access-input');
        line('access code: ' + new Array(raw.length + 1).join('*'), 'rs-dim');
        if (!gi || typeof checkAccessCode !== 'function') { finish(true); return; }
        gi.value = raw; checkAccessCode();
        if (window.accessUnlocked) {
            busy = true; lockInput(true);
            line('[ ok ] access granted', 'rs-ok');
            setTimeout(function () { finish(true); }, 700);
        } else {
            var m = document.getElementById('access-msg');
            line((m && m.textContent) || 'Access denied.', 'rs-err');
        }
    }

    async function doEnd() {
        busy = true; lockInput(true);
        line('$ endroot', 'rs-dim');
        await sleep(300); line('Closing...', 'rs-dim'); await sleep(700);
        document.body.style.background = '#000'; root.style.opacity = 0;
        setTimeout(function () { try { window.close(); } catch (e) {} location.replace('about:blank'); }, 250);
    }

    function finish(rooted) {
        if (started) return; started = true;
        root.classList.add('out');
        setTimeout(function () { root.remove(); }, 900);
    }


    var history = [], hp = 0;
    var fake = {
        help: function () { return ['Commands:', '  root          root this Chromebook (temporary)', "  endroot       exit and close this site", '  status        show root state', '  whoami        who you are right now', '  ls            list files', '  neofetch      system summary', '  clear         clear the screen']; },
        status: function () { return ['root: not enabled', 'mode: temporary (nothing is written to the device)']; },
        whoami: function () { return ['chronos']; },
        ls: function () { return ['bin  boot  dev  etc  home  mnt  opt  proc  root  sys  tmp  usr  var']; },
        pwd: function () { return ['/home/chronos/user']; },
        neofetch: function () { return ['chronos@chromebook', '------------------', 'OS: ChromeOS', 'Browser: ' + (navigator.userAgent.match(/Chrom(e|ium)\/[\d.]+/) || ['Chrome'])[0], 'CPU threads: ' + (navigator.hardwareConcurrency || '?'), 'Screen: ' + screen.width + 'x' + screen.height]; }
    };
    function run(raw) {
        if (mode === 'leaker') {
            var lw = raw.trim().toLowerCase();
            if (lw === 'endroot') return doEnd();
            if (lw === 'help') { line('Enter the access code and press Enter.', 'rs-dim'); return; }
            if (raw) tryCode(raw);
            return;
        }
        var s = raw.trim().toLowerCase().replace(/[\u2019']/g, "'").replace(/\s+/g, ' ');
        if (!s) return;
        if (mode !== 'leaker') { history.push(raw); hp = history.length; }
        if (s === 'root' || s === 'sudo root' || s === 'su' || s === 'sudo su') return doRoot();
        if (s === 'endroot') return doEnd();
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
        else if (e.key === 'Tab') { e.preventDefault(); var v2 = inp.value.toLowerCase(); var c = ['root', 'endroot', 'help', 'status', 'whoami', 'neofetch', 'clear'].filter(function (x) { return v2 && x.indexOf(v2) === 0; }); if (c.length === 1) inp.value = c[0]; }
    });
    ['keyup', 'keypress'].forEach(function (ev) { inp.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    root.addEventListener('mousedown', function (e) { setTimeout(function () { inp.focus(); }, 0); });
    lockInput(true); banner();
})();
