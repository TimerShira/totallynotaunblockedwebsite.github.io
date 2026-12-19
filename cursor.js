/* Custom cursor: dot + trailing ring, driven by the Cursor settings in sysConfig. */
(function () {
    var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    var root = document.documentElement;
    var dot, ring, mx = -100, my = -100, rx = -100, ry = -100, raf = 0, running = false, lastTrail = 0;

    function cfg() { return window.sysConfig || {}; }
    function make() {
        if (dot) return;
        dot = document.createElement('div'); dot.id = 'cc-dot';
        ring = document.createElement('div'); ring.id = 'cc-ring';
        document.body.appendChild(ring); document.body.appendChild(dot);
    }
    function isField(el) {
        if (!el || !el.closest) return false;
        return !!el.closest('input:not([type=range]):not([type=checkbox]):not([type=color]):not([type=button]), textarea, [contenteditable="true"], .win-resize-n, .win-resize-s, .win-resize-e, .win-resize-w, .win-resize-ne, .win-resize-nw, .win-resize-se, .win-resize-sw, .wg-resize, #split-divider');
    }
    function isClickable(el) {
        return !!(el && el.closest && el.closest('button, a, select, label, [role="button"], .dock-item, .drawer-item, .desktop-icon, .app-icon, .widget.card, .setting-card, .switch, input[type=range], input[type=checkbox], input[type=color], .win-btn, .win-header button'));
    }
    function colorOf(c) { return c || ''; }

    window.applyCursor = function () {
        var c = cfg();
        var on = !coarse && c.cursorOn !== false;
        if (on) make();
        root.classList.toggle('cc-on', on);
        ['dotring', 'dot', 'ring', 'glow'].forEach(function (s) { root.classList.remove('cc-style-' + s); });
        root.classList.add('cc-style-' + (c.cursorStyle || 'dotring'));
        var col = colorOf(c.cursorColor);
        root.classList.toggle('cc-has-color', !!col);
        if (col) root.style.setProperty('--cc-color', col); else root.style.removeProperty('--cc-color');
        root.style.setProperty('--cc-size', (c.cursorSize || 30) + 'px');
        if (on && !running) { running = true; raf = requestAnimationFrame(loop); }
        if (!on) { running = false; cancelAnimationFrame(raf); }
    };

    function loop() {
        if (!running) return;
        var s = cfg().cursorSmooth; if (s === undefined) s = 45;
        var k = 1 - Math.min(0.95, s / 100);       // lerp factor
        rx += (mx - rx) * k; ry += (my - ry) * k;
        if (dot) dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
        if (ring) ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px)';
        raf = requestAnimationFrame(loop);
    }

    function spawn(cls, x, y, life) {
        var e = document.createElement('div'); e.className = cls;
        e.style.transform = 'translate(' + x + 'px,' + y + 'px)';
        document.body.appendChild(e);
        setTimeout(function () { e.remove(); }, life);
    }

    document.addEventListener('mousemove', function (e) {
        mx = e.clientX; my = e.clientY;
        if (!root.classList.contains('cc-on')) return;
        if (rx < -50) { rx = mx; ry = my; }
        var t = e.target;
        var hide = isField(t) || (t && t.tagName === 'IFRAME');
        root.classList.toggle('cc-hidden', hide);
        if (ring && cfg().cursorHover !== false) ring.classList.toggle('cc-grow', !hide && isClickable(t));
        else if (ring) ring.classList.remove('cc-grow');
        if (cfg().cursorTrail && !hide) {
            var now = performance.now();
            if (now - lastTrail > 28) { lastTrail = now; spawn('cc-trail', mx, my, 520); }
        }
    }, true);
    document.addEventListener('mousedown', function (e) {
        if (!root.classList.contains('cc-on')) return;
        if (ring) ring.classList.add('cc-down');
        if (cfg().cursorClick !== false && !isField(e.target)) spawn('cc-ripple', e.clientX, e.clientY, 520);
    }, true);
    document.addEventListener('mouseup', function () { if (ring) ring.classList.remove('cc-down'); }, true);
    document.documentElement.addEventListener('mouseleave', function () { root.classList.add('cc-hidden'); });
    document.documentElement.addEventListener('mouseenter', function () { root.classList.remove('cc-hidden'); });

    function init() { window.applyCursor(); }
    if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
    // sysConfig is defined in script.js (loaded after this file): re-apply once it exists.
    window.addEventListener('load', init);
})();
