/* Custom cursor: dot + trailing ring, driven by the Cursor settings in sysConfig. */
(function () {
    var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    var root = document.documentElement;
    var dot, ring, mx = -100, my = -100, rx = -100, ry = -100, raf = 0, running = false, lastTrail = 0;

    var F = 'fill:var(--cc-color,#fff);stroke:#000;stroke-width:1.3;stroke-linejoin:round';
    var L = 'fill:none;stroke:var(--cc-color,#fff);stroke-width:2;stroke-linecap:round';
    var HAND = '<path d="M9 2.5c-.9 0-1.5.7-1.5 1.5v8.2l-1.3-1.3c-.7-.7-1.7-.6-2.3 0-.5.6-.4 1.4.1 2l4.2 5.6c.9 1.2 2.1 1.8 3.5 1.8h3.6c2.4 0 4-1.8 4-4.2V10c0-.8-.6-1.4-1.4-1.4s-1.4.6-1.4 1.4V9c0-.8-.6-1.4-1.4-1.4S13.6 8.2 13.6 9V8c0-.8-.6-1.4-1.4-1.4S10.8 7.2 10.8 8V4c0-.8-.6-1.5-1.8-1.5z"/>';
    var ARROW = '<path d="M3.5 2.5v16.2l4.2-3.9 2.9 6.5 2.6-1.2-2.9-6.4h6z"/>';
    // name -> [svg inner, style, hotspot x, hotspot y, size factor]
    var SHAPES = {
        arrow:     [ARROW, F, 0.15, 0.1, 0.9],
        arrowdark: [ARROW, 'fill:#111;stroke:#fff;stroke-width:1.3;stroke-linejoin:round', 0.15, 0.1, 0.9],
        crosshair: ['<path d="M12 2v7M12 15v7M2 12h7M15 12h7"/><circle cx="12" cy="12" r="1" style="fill:var(--cc-color,#fff)"/>', L, 0.5, 0.5, 1],
        plus:      ['<path d="M12 4v16M4 12h16"/>', L, 0.5, 0.5, 0.9],
        x:         ['<path d="M5 5l14 14M19 5L5 19"/>', L, 0.5, 0.5, 0.8],
        target:    ['<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="0.8" style="fill:var(--cc-color,#fff)"/>', L, 0.5, 0.5, 1],
        square:    ['<rect x="5" y="5" width="14" height="14" rx="3"/>', L, 0.5, 0.5, 0.9],
        diamond:   ['<path d="M12 2.5l8.5 9.5-8.5 9.5L3.5 12z"/>', F, 0.5, 0.5, 0.9],
        triangle:  ['<path d="M12 3l9 17H3z"/>', F, 0.5, 0.55, 0.9],
        star:      ['<path d="M12 2.5l2.9 6.2 6.6.7-5 4.5 1.5 6.6L12 17l-6 3.5 1.5-6.6-5-4.5 6.6-.7z"/>', F, 0.5, 0.5, 1],
        heart:     ['<path d="M12 21s-8.5-5.2-8.5-11.3C3.5 6.5 5.8 4.5 8.3 4.5c1.7 0 3 .9 3.7 2.2.7-1.3 2-2.2 3.7-2.2 2.5 0 4.8 2 4.8 5.2C20.5 15.8 12 21 12 21z"/>', F, 0.5, 0.5, 1],
        bolt:      ['<path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z"/>', F, 0.5, 0.5, 1],
        ring2:     ['<circle cx="12" cy="12" r="8"/>', L, 0.5, 0.5, 0.9],
        custom:    ['', F, 0.5, 0.5, 1]     // drawn in Settings > Cursor editor
    };
    var HANDS = { arrow: 1, arrowdark: 1 };
    var VCENTER = { arrow: [0.43, 0.49], arrowdark: [0.43, 0.49] };
    var shape, curShape = '', isHand = false, shapeOff = { x: 0, y: 0 };
    function setShape(name, hand) {
        var key = name + (hand ? ':h' : '');
        if (key === curShape || !shape) return;
        curShape = key;
        var d = SHAPES[name]; if (!d) return;
        var inner = hand ? HAND : d[0], hx = hand ? 0.37 : d[2], hy = hand ? 0.1 : d[3];
        if (name === 'custom') {
            var cu = cfg().cursorCustom;
            if (cu && cu.img) { inner = '<image href="' + cu.img + '" width="24" height="24"' + ((cu.n || 24) <= 64 ? ' style="image-rendering:pixelated"' : '') + '/>'; hx = cu.hx; hy = cu.hy; }
            else { inner = ARROW; hx = 0.15; hy = 0.1; }
        }
        shape.innerHTML = '<svg viewBox="0 0 24 24" width="100%" height="100%" style="' + (hand ? d[1] : d[1]) + '">' + inner + '</svg>';
        var s = parseFloat(getComputedStyle(root).getPropertyValue('--cc-size')) || 30;
        var px = s * d[4];
        shape.style.width = px + 'px'; shape.style.height = px + 'px';
        var vc = hand ? [0.5, 0.55] : (VCENTER[name] || [0.5, 0.5]);
        if (name === 'custom') vc = [0.5, 0.5];
        shapeOff = { x: (vc[0] - hx) * px, y: (vc[1] - hy) * px };
        shape.style.marginLeft = (-hx * px) + 'px'; shape.style.marginTop = (-hy * px) + 'px';
    }
    function cfg() { return window.sysConfig || {}; }
    // Everything cursor-related lives in the browser's top layer (popover) so modal dialogs
    // (Wallpaper Protocols, etc.) can't cover it. promote() re-stacks it above anything opened later.
    var tops = [], canPop = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;
    function addTop(el) {
        el.classList.add('cc-top');
        document.body.appendChild(el);
        if (canPop) { el.setAttribute('popover', 'manual'); try { el.showPopover(); } catch (e) {} }
        tops.push(el);
    }
    function promote() {
        if (!canPop) return;
        tops.forEach(function (el) { try { el.hidePopover(); el.showPopover(); } catch (e) {} });
    }
    if (window.HTMLDialogElement) {
        var _sm = HTMLDialogElement.prototype.showModal;
        HTMLDialogElement.prototype.showModal = function () { var r = _sm.apply(this, arguments); promote(); setTimeout(promote, 30); return r; };
    }
    function make() {
        if (dot) return;
        dot = document.createElement('div'); dot.id = 'cc-dot';
        ring = document.createElement('div'); ring.id = 'cc-ring';
        shape = document.createElement('div'); shape.id = 'cc-shape';
        clonesBox = document.createElement('div'); clonesBox.id = 'cc-clones';
        addTop(clonesBox); addTop(ring); addTop(dot); addTop(shape);
    }
    function isField(el) {
        if (!el || !el.closest) return false;
        return !!el.closest('input:not([type=range]):not([type=checkbox]):not([type=color]):not([type=button]), textarea, [contenteditable="true"], .win-resize-n, .win-resize-s, .win-resize-e, .win-resize-w, .win-resize-ne, .win-resize-nw, .win-resize-se, .win-resize-sw, .wg-resize, #split-divider');
    }
    function isClickable(el) {
        return !!(el && el.closest && el.closest('button, a, select, label, [role="button"], .dock-item, .drawer-item, .desktop-icon, .app-icon, .widget.card, .setting-card, .switch, input[type=range], input[type=checkbox], input[type=color], .win-btn, .win-header button'));
    }
    // ---- same-origin app iframes (Settings etc.): forward their mouse events and hide the native cursor inside too ----
    var IF_CSS = 'html.cc-on:not(.cc-hidden),html.cc-on:not(.cc-hidden) *{cursor:none!important}html.cc-on input:not([type=range]):not([type=checkbox]):not([type=color]):not([type=button]):not([type=radio]),html.cc-on textarea{cursor:text!important}';
    var attached = [];
    var ZERO = function () { return { x: 0, y: 0 }; };
    function attach(ifr, parentOff) {
        var d;
        try { d = ifr.contentDocument; if (!d || !d.documentElement || !d.body) return; } catch (e) { return; }
        var off = function () { var r = ifr.getBoundingClientRect(), p = parentOff(); return { x: r.left + p.x, y: r.top + p.y }; };
        if (d.__cc) { d.__ccOff = off; syncDoc(d); scanDoc(d, off); return; }
        d.__cc = 1; d.__ccOff = off;
        var st = d.createElement('style'); st.textContent = IF_CSS; (d.head || d.documentElement).appendChild(st);
        ifr.setAttribute('data-cc-same', '1');
        function fwd(ev) { var o = d.__ccOff(); return { clientX: ev.clientX + o.x, clientY: ev.clientY + o.y, target: ev.target, fromFrame: true }; }
        d.addEventListener('mousemove', function (ev) { onMove(fwd(ev)); }, true);
        d.addEventListener('mousedown', function (ev) { onDown(fwd(ev)); }, true);
        d.addEventListener('mouseup', onUp, true);
        d.addEventListener('dragend', onUp, true);
        attached.push(d);
        syncDoc(d);
        scanDoc(d, off);
    }
    function scanDoc(doc, off) {
        var f; try { f = doc.getElementsByTagName('iframe'); } catch (e) { return; }
        for (var i = 0; i < f.length; i++) attach(f[i], off);
    }
    function syncDoc(d) { try { d.documentElement.classList.toggle('cc-on', root.classList.contains('cc-on')); } catch (e) {} }
    function scanFrames() {
        scanDoc(document, ZERO);
        attached = attached.filter(function (d) { try { return d.defaultView && d.documentElement; } catch (e) { return false; } });
    }
    function isSameFrame(el) { return !!(el && el.getAttribute && el.getAttribute('data-cc-same')); }

    function setHidden(v) {
        if (root.classList.contains('cc-hidden') === v) return;
        root.classList.toggle('cc-hidden', v);
        attached.forEach(function (d) { try { d.documentElement.classList.toggle('cc-hidden', v); } catch (e) {} });
    }
    function colorOf(c) { return c || ''; }

    var last = {};
    window.applyCursor = function () {
        var c = cfg();
        var on = !coarse && c.cursorOn !== false && !document.fullscreenElement;
        var st = c.cursorStyle || 'dotring', size = c.cursorSize || 30, col = colorOf(c.cursorColor);
        var tm = trailMode(), tcol = c.cursorTrailColor || '';
        if (on) make();
        // only touch the DOM for what actually changed (sliders fire this dozens of times a second)
        if (last.on !== on) { root.classList.toggle('cc-on', on); attached.forEach(syncDoc); if (on) scanFrames(); }
        if (last.st !== st) {
            Object.keys(SHAPES).concat(['dotring', 'dot', 'ring', 'glow']).forEach(function (s) { root.classList.remove('cc-style-' + s); });
            root.classList.add('cc-style-' + st);
            root.classList.toggle('cc-shape', !!SHAPES[st]);
            curShape = '';
        }
        if (last.col !== col) {
            root.classList.toggle('cc-has-color', !!col);
            if (col) root.style.setProperty('--cc-color', col); else root.style.removeProperty('--cc-color');
        }
        var cv0 = (c.cursorCustom && c.cursorCustom.v) || 0;
        if (last.cv !== cv0) curShape = '';
        if (last.size !== size) { root.style.setProperty('--cc-size', size + 'px'); curShape = ''; }
        if (on && SHAPES[st] && !curShape) setShape(st, false);
        if (last.tm !== tm) { root.dataset.ccTrail = tm; }
        if (last.tcol !== tcol) root.classList.toggle('cc-trail-color', !!tcol);
        if (on && tm !== 'off' && tm !== 'clones') ensureCanvas();
        if (on && !running) { running = true; raf = requestAnimationFrame(loop); }
        if (!on) { running = false; cancelAnimationFrame(raf); }
        last = { cv: cv0, on: on, st: st, col: col, size: size, tm: tm, tcol: tcol };
    };


    // ---------------- trails ----------------
    var clonesBox, cv, cx2, pts = [], parts = [], lastClone = 0, lastPt = { x: -1, y: -1 }, cloneCount = 0;
    function trailMode() {
        var c = cfg();
        if (c.cursorTrailMode) return c.cursorTrailMode;
        return c.cursorTrail ? 'dots' : 'off';
    }
    function trailLife() { var l = cfg().cursorTrailLen; if (!l) l = 30; return 150 + l * 20; }
    function ensureCanvas() {
        if (cv) return;
        cv = document.createElement('canvas'); cv.id = 'cc-canvas';
        tops.splice(0, 0, cv); cv.classList.add('cc-top'); document.body.appendChild(cv); cx2 = cv.getContext('2d'); sizeCanvas();
        if (canPop) { cv.setAttribute('popover', 'manual'); } promote();
        window.addEventListener('resize', sizeCanvas);
    }
    function sizeCanvas() { if (!cv) return; cv.width = window.innerWidth; cv.height = window.innerHeight; }
    function trailColor(a, hue) {
        if (hue !== undefined) return 'hsla(' + hue + ',100%,60%,' + a + ')';
        var col = cfg().cursorTrailColor || cfg().cursorColor;
        if (!col) return 'rgba(255,255,255,' + a + ')';
        var m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(col);
        return m ? 'rgba(' + parseInt(m[1], 16) + ',' + parseInt(m[2], 16) + ',' + parseInt(m[3], 16) + ',' + a + ')' : col;
    }
    function addTrailPoint(x, y) {
        var mode = trailMode(); if (mode === 'off') return;
        var now = performance.now();
        if (mode === 'clones') {
            var d = Math.hypot(x - lastPt.x, y - lastPt.y);
            if (now - lastClone > 45 && d > 10) { lastClone = now; lastPt = { x: x, y: y }; spawnClone(); }
            return;
        }
        ensureCanvas();
        var dx = x - lastPt.x, dy = y - lastPt.y;
        if (!dx && !dy) return;
        if (mode === 'dots' || mode === 'bubbles') { if (dx * dx + dy * dy < 49) return; }
        var prev = lastPt;
        lastPt = { x: x, y: y };
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (prev.x >= 0 && dist > 9 && dist < 900 && (mode === 'line' || mode === 'comet' || mode === 'rainbow' || mode === 'dots')) {
            var n = Math.min(40, Math.floor(dist / 6)), tp = pts.length ? pts[pts.length - 1].t : now;
            for (var j = 1; j < n; j++) { var f = j / n; pts.push({ x: prev.x + dx * f, y: prev.y + dy * f, t: tp + (now - tp) * f }); }
        }
        pts.push({ x: x, y: y, t: now }); cvDirty = true;
        if (mode === 'sparkle' || mode === 'bubbles') {
            for (var i = 0; i < (mode === 'sparkle' ? 2 : 1); i++)
                parts.push({ x: x, y: y, vx: (Math.random() - .5) * 1.6, vy: (mode === 'bubbles' ? -0.5 - Math.random() : (Math.random() - .5) * 1.6), r: 2 + Math.random() * (mode === 'bubbles' ? 7 : 4), t: now, h: Math.random() * 360 });
        }
        if (pts.length > 400) pts.splice(0, pts.length - 400);
        if (parts.length > 200) parts.splice(0, parts.length - 200);
    }
    function spawnClone() {
        if (cloneCount > 40) return;
        var life = trailLife();
        var srcs = root.classList.contains('cc-shape') ? [[shape, sx, sy]] : [[ring, rx, ry], [dot, sx, sy]];
        srcs.forEach(function (s) {
            var el = s[0]; if (!el) return;
            var cl = el.cloneNode(true); cl.removeAttribute('popover'); cl.classList.remove('cc-top'); cl.classList.add('cc-clone');
            cl.classList.remove('cc-grow', 'cc-down');
            cl.style.transform = 'none'; cl.style.translate = s[1] + 'px ' + s[2] + 'px';
            cl.style.animationDuration = life + 'ms';
            cl.style.scale = String(Math.max(0.2, (cfg().cursorTrailSize || 50) / 50));
            if (cfg().cursorTrailColor) { cl.style.setProperty('--cc-color', cfg().cursorTrailColor); cl.style.setProperty('--cc-blend', 'normal'); }
            clonesBox.appendChild(cl); cloneCount++;
            setTimeout(function () { cl.remove(); cloneCount--; }, life + 30);
        });
    }
    function drawTrail(now) {
        var mode = trailMode();
        if (!cv) return;
        if (mode === 'off' || mode === 'clones') { pts = []; parts = []; cx2.clearRect(0, 0, cv.width, cv.height); return; }
        var life = trailLife();
        while (pts.length && now - pts[0].t > life) pts.shift();
        parts = parts.filter(function (p) { return now - p.t < life; });
        cx2.clearRect(0, 0, cv.width, cv.height);
        cx2.lineCap = 'round'; cx2.lineJoin = 'round';
        var ts = (cfg().cursorTrailSize || 50) / 50, B = 20 * (cfg().cursorTrailSize || 50) / 100, i, p, a, q;
        if (mode === 'dots') {
            for (i = 0; i < pts.length; i++) { p = pts[i]; a = 1 - (now - p.t) / life; cx2.fillStyle = trailColor(a * .7); cx2.beginPath(); cx2.arc(p.x, p.y, Math.max(0.6, B * 0.1 + B * 0.3 * a), 0, 6.3); cx2.fill(); }
        } else if (mode === 'line' || mode === 'comet' || mode === 'rainbow') {
            var maxW = mode === 'comet' ? B * 1.1 : Math.max(1.2, B * 0.45);
            var passes = mode === 'comet' ? [2.4, 1] : [1];
            for (var ps = 0; ps < passes.length; ps++) {
                var wMul = passes[ps], glow = ps === 0 && mode === 'comet';
                for (i = 1; i < pts.length; i++) {
                    p = pts[i - 1]; q = pts[i];
                    if (q.t - p.t > 120) continue;                 // pointer paused: break the line
                    a = 1 - (now - q.t) / life;
                    cx2.strokeStyle = trailColor(glow ? a * .22 : a * .9, mode === 'rainbow' ? ((q.t * 0.25) % 360) : undefined);
                    cx2.lineWidth = Math.max(0.5, maxW * a * wMul);
                    var m0x = (p.x + q.x) / 2, m0y = (p.y + q.y) / 2, nx = pts[i + 1], m1x, m1y;
                    cx2.beginPath();
                    if (i > 1) { var pp = pts[i - 2]; cx2.moveTo((pp.x + p.x) / 2, (pp.y + p.y) / 2); cx2.quadraticCurveTo(p.x, p.y, m0x, m0y); }
                    else cx2.moveTo(p.x, p.y);
                    if (nx && nx.t - q.t <= 120) { m1x = (q.x + nx.x) / 2; m1y = (q.y + nx.y) / 2; cx2.quadraticCurveTo(q.x, q.y, m1x, m1y); }
                    else cx2.lineTo(q.x, q.y);
                    cx2.stroke();
                }
            }
        } else if (mode === 'sparkle') {
            parts.forEach(function (s) {
                a = 1 - (now - s.t) / life; var age = (now - s.t) / 16;
                var x = s.x + s.vx * age, y = s.y + s.vy * age + age * age * 0.01, r = s.r * ts * (0.4 + a);
                cx2.fillStyle = trailColor(a, (cfg().cursorTrailColor || cfg().cursorColor) ? undefined : s.h);
                cx2.beginPath();
                cx2.moveTo(x, y - r * 1.6); cx2.quadraticCurveTo(x, y, x + r * 1.6, y); cx2.quadraticCurveTo(x, y, x, y + r * 1.6);
                cx2.quadraticCurveTo(x, y, x - r * 1.6, y); cx2.quadraticCurveTo(x, y, x, y - r * 1.6); cx2.fill();
            });
        } else if (mode === 'bubbles') {
            parts.forEach(function (s) {
                a = 1 - (now - s.t) / life; var age = (now - s.t) / 16;
                var x = s.x + s.vx * age + Math.sin(age * 0.15 + s.h) * 6, y = s.y + s.vy * age;
                cx2.strokeStyle = trailColor(a * .85); cx2.lineWidth = 1.6;
                cx2.beginPath(); cx2.arc(x, y, s.r * ts * (1 + (1 - a) * 0.8), 0, 6.3); cx2.stroke();
                cx2.fillStyle = trailColor(a * .12); cx2.fill();
            });
        }
    }
    var vx = 0, vy = 0, lastEvt = 0;
    // Cross-origin (e.g. game) iframes swallow mouse events with no 'leave' for us, which used to freeze the cursor.
    // If events stop while the pointer was heading toward such an iframe, assume it went inside and hide.
    function checkStall() {
        if (root.classList.contains('cc-hidden') || (!vx && !vy)) return;
        var len = Math.sqrt(vx * vx + vy * vy), ux = vx / len, uy = vy / len;
        for (var d = 4; d <= 36; d += 8) {
            var el = document.elementFromPoint(mx + ux * d, my + uy * d);
            if (el && el.tagName === 'IFRAME' && !isSameFrame(el)) { setHidden(true); vx = vy = 0; return; }
        }
        vx = vy = 0;
    }
    var pmx = NaN, pmy = NaN, prx = NaN, pry = NaN, cvDirty = false;
    var sx = -100, sy = -100, lastFrame = 0, vsx = 0, vsy = 0, wasIdle = false;
    function loop() {
        if (!running) return;
        var nowF = performance.now(), dt = Math.min(50, nowF - (lastFrame || nowF - 16.7)); lastFrame = nowF;
        if (lastEvt && nowF - lastEvt > 45) checkStall();
        var s = cfg().cursorSmooth; if (s === undefined) s = 45;
        // dot/shape glide a little behind the real pointer so fast flicks look soft instead of jumpy
        var kd = 1 - Math.pow(1 - Math.max(0.12, 1 - s / 100 * 0.9), dt / 16.7);
        if (sx < -50) { sx = mx; sy = my; vsx = vsy = 0; }
        var accel = cfg().cursorAccel; if (accel === undefined) accel = 100;
        var maxSp = cfg().cursorMaxSpeed || 0;           // px per second, 0 = no limit
        if (accel >= 100 && !maxSp) {
            sx += (mx - sx) * kd; sy += (my - sy) * kd; vsx = vsy = 0;
        } else {
            // velocity based: the cursor speeds up toward where the pointer is (acceleration) and can't exceed a top speed
            var ka = 1 - Math.pow(1 - Math.max(0.02, accel / 100), dt / 16.7);
            vsx += ((mx - sx) * kd / dt - vsx) * ka; vsy += ((my - sy) * kd / dt - vsy) * ka;
            if (maxSp) {
                var lim = maxSp / 1000, sp = Math.sqrt(vsx * vsx + vsy * vsy);
                if (sp > lim) { vsx *= lim / sp; vsy *= lim / sp; }
            }
            sx += vsx * dt; sy += vsy * dt;
            if (Math.abs(sx - mx) < 0.3 && Math.abs(sy - my) < 0.3 && Math.abs(vsx) + Math.abs(vsy) < 0.02) { sx = mx; sy = my; vsx = vsy = 0; }
        }
        if (Math.abs(sx - mx) < 0.05 && Math.abs(sy - my) < 0.05) { sx = mx; sy = my; }
        var idle = cfg().cursorIdle || 0;
        var isIdle = idle > 0 && lastEvt && nowF - lastEvt > idle * 1000;
        if (isIdle !== wasIdle) { wasIdle = isIdle; root.classList.toggle('cc-idle', isIdle); }
        var kr = 1 - Math.pow(Math.min(0.95, s / 100), dt / 16.7);   // ring: slower
        rx += (sx - rx) * kr; ry += (sy - ry) * kr;
        if (Math.abs(rx - sx) < 0.05 && Math.abs(ry - sy) < 0.05) { rx = sx; ry = sy; }
        if (!root.classList.contains('cc-hidden') && trailMode() !== 'off') {
            // trail follows the visible CENTER of whatever cursor is showing
            var cx0 = sx, cy0 = sy, stl = cfg().cursorStyle || 'dotring';
            if (SHAPES[stl]) { cx0 += shapeOff.x; cy0 += shapeOff.y; }
            else if (stl === 'ring' || stl === 'glow') { cx0 = rx; cy0 = ry; }
            addTrailPoint(cx0, cy0);
        }
        if (cv && (pts.length || parts.length || cvDirty)) { drawTrail(nowF); cvDirty = !!(pts.length || parts.length); }
        if (sx !== pmx || sy !== pmy) {
            pmx = sx; pmy = sy;
            var t1 = 'translate(' + sx.toFixed(2) + 'px,' + sy.toFixed(2) + 'px)';
            if (dot) dot.style.transform = t1;
            if (shape) shape.style.transform = t1;
        }
        if (rx !== prx || ry !== pry) { prx = rx; pry = ry; if (ring) ring.style.transform = 'translate(' + rx.toFixed(2) + 'px,' + ry.toFixed(2) + 'px)'; }
        raf = requestAnimationFrame(loop);
    }

    function spawn(cls, x, y, life) {
        var e = document.createElement('div'); e.className = cls;
        e.style.translate = x + 'px ' + y + 'px';
        document.body.appendChild(e);
        setTimeout(function () { e.remove(); }, life);
    }

    var lastT = null, lastHide = false, lastClk = false;
    function onMove(e) {
        if (!e.fromFrame && e.clientX === mx && e.clientY === my && e.target === lastT) return;
        var now0 = performance.now();
        if (!e.fromFrame) { vx = e.clientX - mx; vy = e.clientY - my; }
        else { vx = vy = 0; }
        mx = e.clientX; my = e.clientY; lastEvt = now0;
        if (!root.classList.contains('cc-on')) return;
        if (rx < -50) { rx = mx; ry = my; }
        var t = e.target;
        if (t !== lastT) { lastT = t; lastHide = isField(t) || (t && t.tagName === 'IFRAME' && !isSameFrame(t)); lastClk = !lastHide && isClickable(t); }
        var hide = lastHide;
        setHidden(hide);
        var clk = !hide && cfg().cursorHover !== false && lastClk;
        if (ring) ring.classList.toggle('cc-grow', clk);
        var st = cfg().cursorStyle || 'dotring';
        if (HANDS[st]) setShape(st, clk);
        else if (SHAPES[st] && shape) shape.classList.toggle('cc-grow', clk);
    }
    document.addEventListener('pointermove', onMove, true);
    document.addEventListener('mousemove', onMove, true);
    document.addEventListener('dragover', onMove, true);
    document.addEventListener('drag', function (e) { if (e.clientX || e.clientY) onMove(e); }, true);
    // pointer moved into an iframe (no events reach us there) or out of the page: hide instead of freezing
    document.addEventListener('mouseout', function (e) {
        var r = e.relatedTarget;
        if (!r || (r.tagName === 'IFRAME' && !isSameFrame(r))) setHidden(true);
    }, true);
    document.addEventListener('mouseover', function (e) { if (e.target.tagName !== 'IFRAME' || isSameFrame(e.target)) setHidden(false); }, true);
    window.addEventListener('blur', function () { if (document.activeElement && document.activeElement.tagName === 'IFRAME') setHidden(true); });
    function onDown(e) {
        if (!root.classList.contains('cc-on')) return;
        onMove(e);
        if (ring) ring.classList.add('cc-down');
        if (shape) shape.classList.add('cc-down');
        if (cfg().cursorClick !== false && !isField(e.target)) spawn('cc-ripple', e.clientX, e.clientY, 520);
    }
    document.addEventListener('mousedown', onDown, true);
    function onUp() { if (ring) ring.classList.remove('cc-down'); if (shape) shape.classList.remove('cc-down'); }
    document.addEventListener('mouseup', onUp, true);
    document.addEventListener('dragend', function () { if (ring) ring.classList.remove('cc-down'); }, true);
    document.documentElement.addEventListener('mouseleave', function () { setHidden(true); });
    document.documentElement.addEventListener('mouseenter', function () { setHidden(false); });

    document.addEventListener('load', function (e) { if (e.target && e.target.tagName === 'IFRAME') setTimeout(scanFrames, 0); }, true);
    setInterval(scanFrames, 800);
    document.addEventListener('fullscreenchange', function () { window.applyCursor(); });
    function init() { window.applyCursor(); }
    if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
    // sysConfig is defined in script.js (loaded after this file): re-apply once it exists.
    window.addEventListener('load', init);
})();
