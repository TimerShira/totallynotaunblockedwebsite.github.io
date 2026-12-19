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
        ring2:     ['<circle cx="12" cy="12" r="8"/>', L, 0.5, 0.5, 0.9]
    };
    var HANDS = { arrow: 1, arrowdark: 1 };
    var shape, curShape = '', isHand = false;
    function setShape(name, hand) {
        var key = name + (hand ? ':h' : '');
        if (key === curShape || !shape) return;
        curShape = key;
        var d = SHAPES[name]; if (!d) return;
        var inner = hand ? HAND : d[0], hx = hand ? 0.37 : d[2], hy = hand ? 0.1 : d[3];
        shape.innerHTML = '<svg viewBox="0 0 24 24" width="100%" height="100%" style="' + (hand ? d[1] : d[1]) + '">' + inner + '</svg>';
        var s = parseFloat(getComputedStyle(root).getPropertyValue('--cc-size')) || 30;
        var px = s * d[4];
        shape.style.width = px + 'px'; shape.style.height = px + 'px';
        shape.style.marginLeft = (-hx * px) + 'px'; shape.style.marginTop = (-hy * px) + 'px';
    }
    function cfg() { return window.sysConfig || {}; }
    function make() {
        if (dot) return;
        dot = document.createElement('div'); dot.id = 'cc-dot';
        ring = document.createElement('div'); ring.id = 'cc-ring';
        shape = document.createElement('div'); shape.id = 'cc-shape';
        document.body.appendChild(ring); document.body.appendChild(dot); document.body.appendChild(shape);
    }
    function isField(el) {
        if (!el || !el.closest) return false;
        return !!el.closest('input:not([type=range]):not([type=checkbox]):not([type=color]):not([type=button]), textarea, [contenteditable="true"], .win-resize-n, .win-resize-s, .win-resize-e, .win-resize-w, .win-resize-ne, .win-resize-nw, .win-resize-se, .win-resize-sw, .wg-resize, #split-divider');
    }
    function isClickable(el) {
        return !!(el && el.closest && el.closest('button, a, select, label, [role="button"], .dock-item, .drawer-item, .desktop-icon, .app-icon, .widget.card, .setting-card, .switch, input[type=range], input[type=checkbox], input[type=color], .win-btn, .win-header button'));
    }
    // ---- same-origin app iframes (Settings etc.): forward their mouse events and hide the native cursor inside too ----
    var IF_CSS = 'html.cc-on,html.cc-on *{cursor:none!important}html.cc-on input:not([type=range]):not([type=checkbox]):not([type=color]):not([type=button]):not([type=radio]),html.cc-on textarea{cursor:text!important}';
    var attached = [];
    function attach(ifr) {
        var d;
        try { d = ifr.contentDocument; if (!d || !d.documentElement || !d.body) return; } catch (e) { return; }
        if (d.__cc) { syncDoc(d); return; }
        d.__cc = 1;
        var st = d.createElement('style'); st.textContent = IF_CSS; (d.head || d.documentElement).appendChild(st);
        ifr.setAttribute('data-cc-same', '1');
        function fwd(ev) { var r = ifr.getBoundingClientRect(); return { clientX: ev.clientX + r.left, clientY: ev.clientY + r.top, target: ev.target, fromFrame: true }; }
        d.addEventListener('mousemove', function (ev) { onMove(fwd(ev)); }, true);
        d.addEventListener('mousedown', function (ev) { onDown(fwd(ev)); }, true);
        d.addEventListener('mouseup', onUp, true);
        d.addEventListener('dragend', onUp, true);
        attached.push(d);
        syncDoc(d);
    }
    function syncDoc(d) { try { d.documentElement.classList.toggle('cc-on', root.classList.contains('cc-on')); } catch (e) {} }
    function scanFrames() {
        var f = document.getElementsByTagName('iframe');
        for (var i = 0; i < f.length; i++) attach(f[i]);
        attached = attached.filter(function (d) { try { return d.defaultView && d.documentElement; } catch (e) { return false; } });
    }
    function isSameFrame(el) { return !!(el && el.getAttribute && el.getAttribute('data-cc-same')); }

    function colorOf(c) { return c || ''; }

    window.applyCursor = function () {
        var c = cfg();
        var on = !coarse && c.cursorOn !== false;
        if (on) make();
        root.classList.toggle('cc-on', on);
        var st = c.cursorStyle || 'dotring';
        Object.keys(SHAPES).concat(['dotring', 'dot', 'ring', 'glow']).forEach(function (s) { root.classList.remove('cc-style-' + s); });
        root.classList.add('cc-style-' + st);
        root.classList.toggle('cc-shape', !!SHAPES[st]);
        curShape = '';
        if (on && SHAPES[st]) setShape(st, false);
        var col = colorOf(c.cursorColor);
        root.classList.toggle('cc-has-color', !!col);
        if (col) root.style.setProperty('--cc-color', col); else root.style.removeProperty('--cc-color');
        root.style.setProperty('--cc-size', (c.cursorSize || 30) + 'px');
        if (on && !running) { running = true; raf = requestAnimationFrame(loop); }
        if (!on) { running = false; cancelAnimationFrame(raf); }
        attached.forEach(syncDoc); scanFrames();
    };

    var vx = 0, vy = 0, lastEvt = 0;
    // Cross-origin (e.g. game) iframes swallow mouse events with no 'leave' for us, which used to freeze the cursor.
    // If events stop while the pointer was heading toward such an iframe, assume it went inside and hide.
    function checkStall() {
        if (root.classList.contains('cc-hidden') || (!vx && !vy)) return;
        var len = Math.sqrt(vx * vx + vy * vy), ux = vx / len, uy = vy / len;
        for (var d = 4; d <= 36; d += 8) {
            var el = document.elementFromPoint(mx + ux * d, my + uy * d);
            if (el && el.tagName === 'IFRAME' && !isSameFrame(el)) { root.classList.add('cc-hidden'); vx = vy = 0; return; }
        }
    }
    function loop() {
        if (!running) return;
        if (lastEvt && performance.now() - lastEvt > 45) checkStall();
        var s = cfg().cursorSmooth; if (s === undefined) s = 45;
        var k = 1 - Math.min(0.95, s / 100);       // lerp factor
        rx += (mx - rx) * k; ry += (my - ry) * k;
        if (dot) dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
        if (shape) shape.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
        if (ring) ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px)';
        raf = requestAnimationFrame(loop);
    }

    function spawn(cls, x, y, life) {
        var e = document.createElement('div'); e.className = cls;
        e.style.transform = 'translate(' + x + 'px,' + y + 'px)';
        document.body.appendChild(e);
        setTimeout(function () { e.remove(); }, life);
    }

    function onMove(e) {
        var now0 = performance.now();
        if (!e.fromFrame) { vx = e.clientX - mx; vy = e.clientY - my; }
        else { vx = vy = 0; }
        mx = e.clientX; my = e.clientY; lastEvt = now0;
        if (!root.classList.contains('cc-on')) return;
        if (rx < -50) { rx = mx; ry = my; }
        var t = e.target;
        var hide = isField(t) || (t && t.tagName === 'IFRAME' && !isSameFrame(t));
        root.classList.toggle('cc-hidden', hide);
        var clk = !hide && cfg().cursorHover !== false && isClickable(t);
        if (ring) ring.classList.toggle('cc-grow', clk);
        var st = cfg().cursorStyle || 'dotring';
        if (HANDS[st]) setShape(st, clk);
        else if (SHAPES[st] && shape) shape.classList.toggle('cc-grow', clk);
        if (cfg().cursorTrail && !hide) {
            var now = performance.now();
            if (now - lastTrail > 28) { lastTrail = now; spawn('cc-trail', mx, my, 520); }
        }
    }
    document.addEventListener('pointermove', onMove, true);
    document.addEventListener('mousemove', onMove, true);
    document.addEventListener('dragover', onMove, true);
    document.addEventListener('drag', function (e) { if (e.clientX || e.clientY) onMove(e); }, true);
    // pointer moved into an iframe (no events reach us there) or out of the page: hide instead of freezing
    document.addEventListener('mouseout', function (e) {
        var r = e.relatedTarget;
        if (!r || (r.tagName === 'IFRAME' && !isSameFrame(r))) root.classList.add('cc-hidden');
    }, true);
    document.addEventListener('mouseover', function (e) { if (e.target.tagName !== 'IFRAME' || isSameFrame(e.target)) root.classList.remove('cc-hidden'); }, true);
    window.addEventListener('blur', function () { if (document.activeElement && document.activeElement.tagName === 'IFRAME') root.classList.add('cc-hidden'); });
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
    document.documentElement.addEventListener('mouseleave', function () { root.classList.add('cc-hidden'); });
    document.documentElement.addEventListener('mouseenter', function () { root.classList.remove('cc-hidden'); });

    document.addEventListener('load', function (e) { if (e.target && e.target.tagName === 'IFRAME') setTimeout(function () { attach(e.target); }, 0); }, true);
    setInterval(scanFrames, 800);
    function init() { window.applyCursor(); }
    if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
    // sysConfig is defined in script.js (loaded after this file): re-apply once it exists.
    window.addEventListener('load', init);
})();
