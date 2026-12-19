/* Ambient effects (snow, rain, fireflies, dust), click sounds, wallpaper parallax and the font style.
   Everything is driven by sysConfig keys that start with "vibe" (plus fontStyle). */
(function () {
    var root = document.documentElement;
    function cfg() { return window.sysConfig || {}; }
    function num(v, d) { return typeof v === 'number' && !isNaN(v) ? v : d; }

    // ---------------- font style ----------------
    var FONTS = {
        default: null,
        clean:   { main: "'Inter', sans-serif", head: "'Inter', sans-serif", gf: 'Inter:wght@400;600;700;800' },
        space:   { main: "'Space Grotesk', sans-serif", head: "'Space Grotesk', sans-serif", gf: 'Space+Grotesk:wght@400;500;700' },
        mono:    { main: "'JetBrains Mono', monospace", head: "'JetBrains Mono', monospace", gf: 'JetBrains+Mono:wght@400;600;800' },
        round:   { main: "'Nunito', sans-serif", head: "'Nunito', sans-serif", gf: 'Nunito:wght@400;600;800' },
        robot:   { main: "'Orbitron', sans-serif", head: "'Orbitron', sans-serif", gf: 'Orbitron:wght@500;900' },
        serif:   { main: "Georgia, 'Times New Roman', serif", head: "Georgia, 'Times New Roman', serif" }
    };
    var fontLoaded = {};
    function applyFont() {
        var f = FONTS[cfg().fontStyle || 'default'];
        if (!f) { root.style.removeProperty('--font-main'); root.style.removeProperty('--font-header'); }
        else {
            if (f.gf && !fontLoaded[f.gf]) {
                fontLoaded[f.gf] = 1;
                var l = document.createElement('link'); l.rel = 'stylesheet';
                l.href = 'https://fonts.googleapis.com/css2?family=' + f.gf + '&display=swap';
                document.head.appendChild(l);
            }
            root.style.setProperty('--font-main', f.main); root.style.setProperty('--font-header', f.head);
        }
        // app windows built from srcdoc (Settings and friends) take the font too
        var fr = document.querySelectorAll('iframe[srcdoc]');
        for (var i = 0; i < fr.length; i++) {
            try {
                var b = fr[i].contentDocument && fr[i].contentDocument.body;
                if (b) b.style.fontFamily = f ? f.main : '';
            } catch (e) {}
        }
    }

    // ---------------- ambient effects ----------------
    var cv, cx, W = 0, H = 0, items = [], curFx = '', amount = 40, raf = 0, ripples = [];
    function size() {
        if (!cv) return;
        W = cv.width = window.innerWidth; H = cv.height = window.innerHeight;
    }
    function build() {
        items = []; ripples = [];
        var n, i;
        if (curFx === 'snow') {
            n = Math.round(10 + amount * 1.3);
            for (i = 0; i < n; i++) items.push({ x: Math.random() * W, y: Math.random() * H, r: 0.7 + Math.random() * 2.2, s: 0.4 + Math.random() * 0.9, p: Math.random() * 6.3, d: 0.3 + Math.random() * 0.6 });
        } else if (curFx === 'rain') {
            n = Math.round(30 + amount * 3.2);
            for (i = 0; i < n; i++) items.push({ x: Math.random() * (W + 200), y: Math.random() * H, l: 10 + Math.random() * 16, s: 13 + Math.random() * 10, a: 0.14 + Math.random() * 0.22 });
        } else if (curFx === 'fireflies') {
            n = Math.round(6 + amount * 0.4);
            for (i = 0; i < n; i++) items.push({ x: Math.random() * W, y: Math.random() * H, a: Math.random() * 6.3, v: 0.2 + Math.random() * 0.4, p: Math.random() * 6.3, ps: 0.01 + Math.random() * 0.02, r: 2 + Math.random() * 2.5 });
        } else if (curFx === 'dust') {
            n = Math.round(14 + amount * 1.4);
            for (i = 0; i < n; i++) items.push({ x: Math.random() * W, y: Math.random() * H, r: 0.6 + Math.random() * 1.8, vx: 0.08 + Math.random() * 0.22, vy: -0.05 - Math.random() * 0.15, a: 0.1 + Math.random() * 0.28, p: Math.random() * 6.3 });
        }
    }
    function frame(t) {
        raf = 0;
        if (!curFx) return;
        if (document.hidden || (typeof isDesktopActive !== 'undefined' && !isDesktopActive)) { raf = requestAnimationFrame(frame); return; }
        cx.clearRect(0, 0, W, H);
        var i, o;
        if (curFx === 'snow') {
            cx.fillStyle = 'rgba(255,255,255,0.45)';
            for (i = 0; i < items.length; i++) {
                o = items[i]; o.y += o.s; o.p += 0.012; o.x += Math.sin(o.p) * o.d;
                if (o.y > H + 4) { o.y = -4; o.x = Math.random() * W; }
                cx.globalAlpha = 0.25 + o.r / 4; cx.beginPath(); cx.arc(o.x, o.y, o.r, 0, 6.3); cx.fill();
            }
            cx.globalAlpha = 1;
        } else if (curFx === 'rain') {
            cx.lineWidth = 1; cx.lineCap = 'round';
            for (i = 0; i < items.length; i++) {
                o = items[i];
                cx.strokeStyle = 'rgba(190,210,255,' + o.a + ')';
                cx.beginPath(); cx.moveTo(o.x, o.y); cx.lineTo(o.x - o.l * 0.18, o.y + o.l); cx.stroke();
                o.y += o.s; o.x -= o.s * 0.18;
                if (o.y > H) {
                    if (Math.random() < 0.25 && ripples.length < 40) ripples.push({ x: o.x, y: H - 2 - Math.random() * 6, r: 1, a: 0.3 });
                    o.y = -o.l; o.x = Math.random() * (W + 200);
                }
            }
            cx.lineWidth = 1;
            for (i = ripples.length - 1; i >= 0; i--) {
                o = ripples[i]; o.r += 0.6; o.a -= 0.012;
                if (o.a <= 0) { ripples.splice(i, 1); continue; }
                cx.strokeStyle = 'rgba(190,210,255,' + o.a + ')';
                cx.beginPath(); cx.ellipse(o.x, o.y, o.r * 2, o.r * 0.6, 0, 0, 6.3); cx.stroke();
            }
        } else if (curFx === 'fireflies') {
            for (i = 0; i < items.length; i++) {
                o = items[i];
                o.a += (Math.random() - 0.5) * 0.25; o.p += o.ps;
                o.x += Math.cos(o.a) * o.v; o.y += Math.sin(o.a) * o.v;
                if (o.x < -20) o.x = W + 20; else if (o.x > W + 20) o.x = -20;
                if (o.y < -20) o.y = H + 20; else if (o.y > H + 20) o.y = -20;
                var glow = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(o.p * 6));
                var rad = o.r * 6;
                var g = cx.createRadialGradient(o.x, o.y, 0, o.x, o.y, rad);
                g.addColorStop(0, 'rgba(220,255,140,' + (0.85 * glow) + ')');
                g.addColorStop(0.25, 'rgba(200,255,110,' + (0.28 * glow) + ')');
                g.addColorStop(1, 'rgba(200,255,110,0)');
                cx.fillStyle = g; cx.beginPath(); cx.arc(o.x, o.y, rad, 0, 6.3); cx.fill();
            }
        } else if (curFx === 'dust') {
            cx.fillStyle = '#fff';
            for (i = 0; i < items.length; i++) {
                o = items[i]; o.p += 0.01;
                o.x += o.vx + Math.sin(o.p) * 0.15; o.y += o.vy + Math.cos(o.p * 0.8) * 0.1;
                if (o.x > W + 5) o.x = -5; if (o.y < -5) o.y = H + 5;
                cx.globalAlpha = o.a * (0.6 + 0.4 * Math.sin(o.p * 2));
                cx.beginPath(); cx.arc(o.x, o.y, o.r, 0, 6.3); cx.fill();
            }
            cx.globalAlpha = 1;
        }
        raf = requestAnimationFrame(frame);
    }
    var lastFx = null, lastAmt = null;
    function applyFx() {
        var c = cfg(), fx = c.vibeFx === undefined ? 'snow' : c.vibeFx, a = num(c.vibeFxAmount, 40);
        if (fx === 'off') fx = '';
        if (fx === lastFx && a === lastAmt) return;
        lastFx = fx; lastAmt = a;
        cv = document.getElementById('snow-fx');
        if (!cv) return;
        cx = cv.getContext('2d');
        curFx = fx; amount = a;
        size();
        if (!curFx) { if (raf) cancelAnimationFrame(raf); raf = 0; cx.clearRect(0, 0, W, H); items = []; return; }
        build();
        if (!raf) raf = requestAnimationFrame(frame);
    }
    window.addEventListener('resize', function () { size(); if (curFx) build(); });

    // ---------------- click sounds ----------------
    var ac, master;
    function audio() {
        if (!ac) {
            try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.connect(ac.destination); } catch (e) { return null; }
        }
        if (ac.state === 'suspended') ac.resume();
        return ac;
    }
    function tone(type, f0, f1, dur, vol, t0) {
        var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (t0 || 0);
        o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
    }
    function noise(dur, vol, hp) {
        var n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
        for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
        var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = b; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol;
        s.connect(f); f.connect(g); g.connect(master); s.start();
    }
    function clickSound() {
        var c = cfg(), st = c.vibeClick;
        if (!st || st === 'off') return;
        if (!audio()) return;
        master.gain.value = Math.pow(num(c.vibeClickVol, 40) / 100, 1.6) * 0.8;
        if (st === 'soft') tone('sine', 620, 300, 0.06, 0.5);
        else if (st === 'tick') noise(0.025, 0.6, 3500);
        else if (st === 'pop') tone('sine', 280, 760, 0.07, 0.55);
        else if (st === 'key') { noise(0.02, 0.35, 1800); tone('triangle', 180, 110, 0.05, 0.4); }
        else if (st === 'blip') { tone('square', 880, 880, 0.035, 0.18); tone('square', 1320, 1320, 0.04, 0.16, 0.035); }
    }
    window.playClickSound = clickSound;
    document.addEventListener('mousedown', function (e) { if (e.button === 0) clickSound(); }, true);

    // ---------------- wallpaper parallax ----------------
    var px = 0, py = 0, tx = 0, ty = 0, pOn = false, pRaf = 0, pAmt = 40;
    function pmove(e) { tx = (e.clientX / window.innerWidth - 0.5) * 2; ty = (e.clientY / window.innerHeight - 0.5) * 2; kick(); }
    function kick() { if (!pRaf && pOn) pRaf = requestAnimationFrame(pstep); }
    function bgs() { return [document.getElementById('bg-video'), document.getElementById('bg-img')]; }
    function paint() {
        var s = 1 + pAmt / 1000 * 1.6, mx = pAmt * 0.45;
        var tr = 'translate3d(' + (-px * mx).toFixed(2) + 'px,' + (-py * mx).toFixed(2) + 'px,0) scale(' + s.toFixed(4) + ')';
        bgs().forEach(function (b) { if (b) b.style.transform = tr; });
    }
    function pstep() {
        pRaf = 0;
        if (!pOn) return;
        px += (tx - px) * 0.04; py += (ty - py) * 0.04;     // slow, floaty follow
        paint();
        if (Math.abs(tx - px) > 0.001 || Math.abs(ty - py) > 0.001) pRaf = requestAnimationFrame(pstep);
    }
    var lastP = null;
    function applyParallax() {
        var c = cfg(), on = !!c.vibeParallax, a = num(c.vibeParallaxAmt, 40);
        pAmt = a;
        if (on === lastP) { if (on) { paint(); } return; }
        lastP = on; pOn = on;
        if (on) { document.addEventListener('mousemove', pmove, true); paint(); }
        else {
            document.removeEventListener('mousemove', pmove, true);
            px = py = tx = ty = 0;
            bgs().forEach(function (b) { if (b) b.style.transform = ''; });
        }
    }

    window.applyVibes = function () { applyFont(); applyFx(); applyParallax(); };
    function init() { window.applyVibes(); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
    window.addEventListener('load', init);
    window.Vibes = { fonts: FONTS };
})();
