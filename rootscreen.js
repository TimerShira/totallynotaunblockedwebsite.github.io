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
        '.rs-l.rs-art{display:flex;min-height:0;height:12px;line-height:0}.rs-art i{display:block;width:12px;height:12px;flex:none}.rs-art i.on{background:#fff;box-shadow:0 0 0 .5px #fff}'+
        '.rs-l{white-space:pre;word-break:break-word;min-height:1.5em}.rs-dim{color:#777}.rs-err{color:#e06c6c}.rs-hi{color:#fff}.rs-ok{color:#7fc97f}' +
        '#rs-prompt{display:flex;gap:8px;align-items:center;padding:0 22px 22px}#rs-prompt b{color:#7fc97f;font-weight:500}' +
        '#rs-in{flex:1;background:none;border:0;outline:0;color:#fff;font:inherit;caret-color:#fff;padding:0}';
    document.head.appendChild(css);

    var root = document.createElement('div'); root.id = 'root-screen';
    root.innerHTML = '<div id="rs-wrap"></div><div id="rs-prompt"><b id="rs-ps">chronos@localhost $</b><input id="rs-in" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="terminal"></div>';
    (document.body || document.documentElement).appendChild(root);
    var wrap = root.querySelector('#rs-wrap'), inp = root.querySelector('#rs-in');

    var ART = [' ████  █   █  ████    ███   █   █  █████       █   █', '█      █   █  █   █  █   █  ██ ██  █            █ █', '█      █████  ████   █   █  █ █ █  ████          █', '█      █   █  █  █   █   █  █   █  █            █ █', ' ████  █   █  █   █   ███   █   █  █████       █   █'];
    function stamp() { var n = new Date(), p = function (x) { return String(x).padStart(2, '0'); }; return '[' + p(n.getHours()) + ':' + p(n.getMinutes()) + ':' + p(n.getSeconds()) + '] '; }
    function line(t, k, plain) {
        var d = document.createElement('div'); d.className = 'rs-l ' + (k || '');
        if (/rs-art/.test(k || '')) {      // logo is drawn with boxes so every font shows it the same way
            for (var ci = 0; ci < t.length; ci++) { var c = document.createElement('i'); if (t[ci] === '\u2588') c.className = 'on'; d.appendChild(c); }
            wrap.appendChild(d); wrap.scrollTop = wrap.scrollHeight; return d;
        }
        d.textContent = (t && !plain ? stamp() : '') + t; wrap.appendChild(d); wrap.scrollTop = wrap.scrollHeight; return d; }
    function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function hex() { return '0x' + ((Math.random() * 0xffffffff) >>> 0).toString(16).padStart(8, '0'); }
    var busy = false, started = false;
    function lockInput(v) { inp.disabled = v; root.querySelector('#rs-prompt').style.visibility = v ? 'hidden' : ''; if (!v) inp.focus(); }

    async function typeLines(arr, d) { for (var i = 0; i < arr.length; i++) { line(arr[i][0], arr[i][1]); await sleep(d || 90); } }

    async function banner() {
        var ua = (navigator.userAgent.match(/Chrom(e|ium)\/[\d.]+/) || ['Chrome'])[0];
        var t0 = 0;
        for (var ai = 0; ai < ART.length; ai++) { line(ART[ai], 'rs-hi rs-art', true); await sleep(60); }
        await typeLines([
            ['', ''],
            ['root helper 0.9', 'rs-dim'],
            ['Copyright (c) Chrome X - TRRN official rooter', 'rs-dim'],
            ['', ''],
            ['chromex: starting preflight checks', 'rs-dim'],
            ['cpu: ' + (navigator.hardwareConcurrency || 4) + ' logical cores detected', 'rs-dim'],
            ['mem: ' + (navigator.deviceMemory ? navigator.deviceMemory + ' GB' : 'unknown') + ' reported by browser', 'rs-dim'],
            ['display: ' + screen.width + 'x' + screen.height + ' @ ' + (window.devicePixelRatio || 1) + 'x', 'rs-dim'],
            ['net: link ' + (navigator.onLine ? 'up' : 'down'), 'rs-dim'],
            ['platform: ' + (navigator.platform || 'unknown') + ', ' + ua, 'rs-dim'],
            ['crossystem: hwid ' + hex().slice(2).toUpperCase() + '-' + hex().slice(2, 6).toUpperCase(), 'rs-dim'],
            ['crossystem: mainfw_type = normal, devsw_boot = 0', 'rs-dim'],
            ['vboot: kernel verification enabled, firmware slot A', 'rs-dim'],
            ['tpm: version 2.0 present, owned', 'rs-dim'],
            ['rootfs: mounted ro, dm-verity active on /dev/dm-0', 'rs-dim'],
            ['policy: device is managed (enterprise enrolled)', 'rs-err'],
            ['chromex: root: not active', 'rs-err'],
            ['', ''],
            ['[ ok ] preflight complete', 'rs-ok'],
            ['', ''],
            ['CHROME X can give this session temporary root.', 'rs-hi'],
            ['Root is temporary and clears when the tab closes.', 'rs-dim'],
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
            l.textContent = stamp() + '[ ok ] ' + steps[i][0]; l.className = 'rs-l rs-ok';
        }
        line('root@localhost:~# whoami', 'rs-dim'); await sleep(350); line('root', 'rs-hi');
        await sleep(500);
        line('');
        line('Temporary root enabled.', 'rs-hi');
        line('Lasts until you close this tab.', 'rs-dim');
        await sleep(1800);
        window.__tempRoot = true;
        await sleep(700);
        await fakeReboot();
        await leaker();
    }


    // Pretend reboot: lines, screen goes black, splash and boot text, then back
    async function fakeReboot() {
        line(''); line('Rebooting into developer mode...', 'rs-hi'); await sleep(450);
        var ps = root.querySelector('#rs-prompt');
        wrap.style.opacity = 0; await sleep(150);
        wrap.textContent = ''; await sleep(450);                 // black screen
        wrap.style.transition = 'none'; wrap.style.opacity = 1;
        for (var ai = 0; ai < ART.length; ai++) { line(ART[ai], 'rs-hi rs-art', true); await sleep(35); }
        line('Chrome X - TRRN official rooter', 'rs-dim', true); line('', '', true); await sleep(250);
        var boot = [
            'coreboot-chromex bootblock starting (log level: 7)...',
            'verstage: verifying RW A firmware... skipped (developer mode)',
            'ramstage: mapping 0xfed40000 (tpm)',
            'depthcharge: boot mode: developer',
            'kernel: Linux version 5.10.0-chromex (chromeos-bot@build) #1 SMP PREEMPT',
            'kernel: Command line: cros_secure dm_verity.dev_wait=0 rootwait ro noresume',
            'kernel: CPU: ' + (navigator.hardwareConcurrency || 4) + ' cores online',
            'kernel: dm-verity: disabled by developer flag',
            'kernel: EXT4-fs (mmcblk0p3): mounted filesystem read-write',
            'init: upstart-chromex started',
            'init: tpm-managerd main process (' + (300 + (Math.random() * 400 | 0)) + ') started',
            'init: session_manager main process (' + (700 + (Math.random() * 400 | 0)) + ') started',
            'chromex: developer mode active, temporary root granted',
            'chromex: handing control to leaker'
        ];
        for (var i = 0; i < boot.length; i++) { line(boot[i], i === boot.length - 1 ? 'rs-ok' : 'rs-dim'); await sleep(25 + Math.random() * 45); }
        await sleep(250); line('');
    }

    // Scrambled letters settle into a target text, left to right
    var GL = '0123456789ABCDEF#$%&@*+=<>?';
    function decryptInto(el, target, ms, scrambleLen) {
        return new Promise(function (res) {
            var t0 = Date.now(), n = Math.max(target.length, scrambleLen || 0);
            (function tick() {
                var p = Math.min(1, (Date.now() - t0) / ms), fixed = Math.floor(p * target.length), out = '';
                for (var i = 0; i < n; i++) out += i < fixed ? target[i] : (i < target.length || p < 1 ? GL[Math.random() * GL.length | 0] : '');
                el.textContent = el._pre + out.slice(0, p < 1 ? n : target.length);
                if (p < 1) setTimeout(tick, 40); else { el.textContent = el._pre + target; res(); }
            })();
        });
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
    async function tryCode(raw) {
        busy = true; lockInput(true);
        var gi = document.getElementById('access-input');
        line('access code: ' + new Array(raw.length + 1).join('*'), 'rs-dim');
        var d = line('decrypting ', 'rs-hi'); d._pre = d.textContent;
        await decryptInto(d, (hex() + hex() + hex() + hex()).replace(/0x/g, '').toUpperCase(), 1500, 32);
        d.textContent = d._pre + 'done';
        if (!gi || typeof checkAccessCode !== 'function') { finish(true); return; }
        gi.value = raw; checkAccessCode();
        if (window.accessUnlocked) {
            var g = line('', 'rs-ok'); g._pre = stamp();
            await decryptInto(g, '[ ok ] ACCESS GRANTED', 900, 21);
            await sleep(500);
            finish(true);
        } else {
            line('failedroot', 'rs-err');
            busy = false; lockInput(false);
        }
    }

    function finish() {
        if (started) return; started = true;
        root.classList.add('out');
        setTimeout(function () { root.remove(); }, 900);
    }

    var history = [], hp = 0;
    var fake = {
        help: function () { return ['Commands:', '  root          root this Chromebook (temporary)', "  endroot       exit and close this site", '  status        show root state', '  whoami        who you are right now', '  ls            list files', '  neofetch      system summary', '  clear         clear the screen']; },
        status: function () { return ['root: not enabled', 'mode: temporary']; },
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
