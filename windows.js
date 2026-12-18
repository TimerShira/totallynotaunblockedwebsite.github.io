/*
 * Floating window chrome for TRRN-OS.
 *
 * Gives every app window: drag by the title bar, resize from any edge or
 * corner, maximize / restore (button or double-click on the title bar), and
 * remembers each app's last size and position between sessions.
 *
 * script.js owns window creation, focus, minimize and close; it calls
 * WinChrome.attach() once per new window and toggleMaximize() from the
 * title bar button.
 */
var WinChrome = (function () {
    var MIN_W = 320;
    var MIN_H = 220;
    var HEADER_H = 38;
    var KEEP_VISIBLE_X = 100; // px of a window that must stay on screen horizontally
    var STORE_KEY = 'trrn_win_geo_v1';
    var cascadeStep = 0;

    function readStore() {
        try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; }
        catch (e) { return {}; }
    }

    function writeStore(all) {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(all)); }
        catch (e) { /* storage full or blocked: geometry just won't persist */ }
    }

    function persist(win) {
        var g = win._geo;
        var all = readStore();
        all[win.dataset.appId] = { x: g.x, y: g.y, w: g.w, h: g.h, max: win.classList.contains('maximized') };
        writeStore(all);
    }

    function clampNum(v, lo, hi) {
        return Math.min(Math.max(v, lo), Math.max(lo, hi));
    }

    // Keeps a window reachable: sane size, title bar on screen, some of it visible sideways.
    function clampGeo(g) {
        var w = clampNum(Math.round(g.w), MIN_W, window.innerWidth);
        var h = clampNum(Math.round(g.h), MIN_H, window.innerHeight);
        var x = clampNum(Math.round(g.x), KEEP_VISIBLE_X - w, window.innerWidth - KEEP_VISIBLE_X);
        var y = clampNum(Math.round(g.y), 0, window.innerHeight - HEADER_H);
        return { x: x, y: y, w: w, h: h };
    }

    function defaultGeo() {
        var w = Math.min(1000, Math.round(window.innerWidth * 0.7));
        var h = Math.min(680, Math.round(window.innerHeight * 0.72));
        var off = (cascadeStep++ % 8) * 30;
        return {
            x: Math.round((window.innerWidth - w) / 2 + off - 105),
            y: Math.round((window.innerHeight - h) / 2 + off - 105),
            w: w,
            h: h
        };
    }

    function apply(win) {
        var g = win._geo;
        win.style.left = g.x + 'px';
        win.style.top = g.y + 'px';
        win.style.width = g.w + 'px';
        win.style.height = g.h + 'px';
    }

    // ---- Edge snapping -------------------------------------------------
    // Drop a window on the left/right edge for a half, a corner for a quarter,
    // or the top edge to maximize. A preview outline shows where it will land.
    var SNAP_EDGE = 8;     // px from the screen edge that triggers a snap
    var SNAP_CORNER = 60;  // px along an edge that counts as its corner
    var snapPreview = null;

    function snapZone(x, y) {
        var W = window.innerWidth, H = window.innerHeight;
        if (y <= SNAP_EDGE) {
            if (x <= SNAP_CORNER) return 'tl';
            if (x >= W - SNAP_CORNER) return 'tr';
            return 'max';
        }
        if (x <= SNAP_EDGE) {
            if (y <= SNAP_CORNER) return 'tl';
            if (y >= H - SNAP_CORNER) return 'bl';
            return 'left';
        }
        if (x >= W - SNAP_EDGE) {
            if (y <= SNAP_CORNER) return 'tr';
            if (y >= H - SNAP_CORNER) return 'br';
            return 'right';
        }
        return null;
    }

    // Snapped windows stop above the dock instead of hiding behind it.
    function usableHeight() {
        var dock = document.getElementById('dock-container');
        if (dock && !dock.classList.contains('dock-hidden')) {
            // offsetTop is the dock's layout position; unlike getBoundingClientRect it
            // ignores the slide in/out transform, so it is right even mid-animation.
            var top = dock.offsetTop;
            if (top > MIN_H * 2) return Math.floor(top - 8);
        }
        return window.innerHeight;
    }

    function zoneRect(zone) {
        var W = window.innerWidth;
        var H = usableHeight();
        var hw = Math.floor(W / 2);
        var hh = Math.floor(H / 2);
        switch (zone) {
            case 'max':   return { x: 0, y: 0, w: W, h: window.innerHeight };
            case 'left':  return { x: 0, y: 0, w: hw, h: H };
            case 'right': return { x: hw, y: 0, w: W - hw, h: H };
            case 'tl':    return { x: 0, y: 0, w: hw, h: hh };
            case 'tr':    return { x: hw, y: 0, w: W - hw, h: hh };
            case 'bl':    return { x: 0, y: hh, w: hw, h: H - hh };
            case 'br':    return { x: hw, y: hh, w: W - hw, h: H - hh };
        }
        return null;
    }

    function showSnapPreview(zone) {
        if (!snapPreview) {
            snapPreview = document.createElement('div');
            snapPreview.id = 'snap-preview';
            document.body.appendChild(snapPreview);
        }
        var r = zone && zoneRect(zone);
        if (!r) { snapPreview.classList.remove('show'); return; }
        snapPreview.style.left = r.x + 'px';
        snapPreview.style.top = r.y + 'px';
        snapPreview.style.width = r.w + 'px';
        snapPreview.style.height = r.h + 'px';
        snapPreview.classList.add('show');
    }

    function applySnap(win, zone) {
        if (zone === 'max') { setMaximized(win, true, false); return; }
        var r = zoneRect(zone);
        if (!r) return;
        // Remember the pre-snap size so dragging the window back out restores it.
        if (!win._restore) win._restore = { x: win._geo.x, y: win._geo.y, w: win._geo.w, h: win._geo.h };
        win.classList.add('win-anim');
        setTimeout(function () { win.classList.remove('win-anim'); }, 300);
        win._geo = r;
        apply(win);
        persist(win);
        refreshSplit();
    }

    // ---- Split screen ---------------------------------------------------
    // Two windows filling the left and right halves, side by side. The title bar
    // "split" button (or dropping a window on a side edge) snaps one window to a
    // half and opens a picker for the other half. A divider between the two halves
    // resizes both at once.
    var picker = null;
    var pickerCleanup = null;
    var divider = null;

    function closeSplitPicker() {
        if (picker) { picker.remove(); picker = null; }
        if (pickerCleanup) { pickerCleanup(); pickerCleanup = null; }
    }

    // Puts an app (opening it if needed) into one half of the screen.
    function placeInHalf(id, side) {
        var win = document.getElementById('win-' + id);
        if (!win) {
            openWindow(id);
            win = document.getElementById('win-' + id);
        }
        if (!win || !win._geo) return null;
        win.classList.remove('minimized');
        win.classList.add('active');
        if (win.classList.contains('maximized')) setMaximized(win, false, true);
        applySnap(win, side);
        focusWindow(id);
        return win;
    }

    function openSplitPicker(side, anchorId) {
        closeSplitPicker();
        var r = zoneRect(side);
        if (!r) return;

        picker = document.createElement('div');
        picker.id = 'split-picker';
        picker.setAttribute('role', 'dialog');
        picker.setAttribute('aria-label', 'Choose an app for the other half of the screen');
        picker.style.left = r.x + 'px';
        picker.style.top = r.y + 'px';
        picker.style.width = r.w + 'px';
        picker.style.height = r.h + 'px';

        var head = document.createElement('div');
        head.className = 'sp-head';
        var title = document.createElement('span');
        title.textContent = 'Pick an app for this side';
        var x = document.createElement('button');
        x.type = 'button';
        x.className = 'sp-close';
        x.title = 'Close';
        x.setAttribute('aria-label', 'Close');
        x.textContent = '\u00d7';
        x.onclick = closeSplitPicker;
        head.appendChild(title);
        head.appendChild(x);

        var grid = document.createElement('div');
        grid.className = 'sp-grid';

        var openIds = Array.prototype.map.call(document.querySelectorAll('.window'), function (w) { return w.dataset.appId; })
            .filter(function (id) { return id && id !== anchorId && APPS[id]; });
        var otherIds = Object.keys(APPS).filter(function (id) { return id !== anchorId && openIds.indexOf(id) < 0; });

        function label(text) {
            var l = document.createElement('div');
            l.className = 'sp-sub';
            l.textContent = text;
            grid.appendChild(l);
        }
        function tile(id, isOpen) {
            var app = APPS[id];
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'sp-tile';
            b.dataset.app = id;
            if (app.icon) {
                var im = document.createElement('img');
                im.src = app.icon;
                im.alt = '';
                im.loading = 'lazy';
                im.onerror = function () { im.remove(); };
                b.appendChild(im);
            }
            var t = document.createElement('span');
            t.textContent = app.title || id;
            b.appendChild(t);
            if (isOpen) {
                var tag = document.createElement('em');
                tag.className = 'sp-tag';
                tag.textContent = 'open';
                b.appendChild(tag);
            }
            b.onclick = function () {
                closeSplitPicker();
                placeInHalf(id, side);
                refreshSplit();
            };
            grid.appendChild(b);
        }
        if (openIds.length) { label('Open windows'); openIds.forEach(function (id) { tile(id, true); }); }
        if (otherIds.length) { label(openIds.length ? 'Apps' : 'Choose an app'); otherIds.forEach(function (id) { tile(id, false); }); }

        picker.appendChild(head);
        picker.appendChild(grid);
        document.body.appendChild(picker);

        function onKey(e) { if (e.key === 'Escape') closeSplitPicker(); }
        function onOutside(e) { if (picker && !picker.contains(e.target)) closeSplitPicker(); }
        // A click inside an app's frame never reaches this page, but it moves keyboard
        // focus into the frame, which shows up here as a window blur.
        function onBlur() {
            setTimeout(function () {
                var el = document.activeElement;
                if (picker && el && el.tagName === 'IFRAME') closeSplitPicker();
            }, 0);
        }
        document.addEventListener('keydown', onKey);
        document.addEventListener('pointerdown', onOutside, true);
        window.addEventListener('blur', onBlur);
        pickerCleanup = function () {
            document.removeEventListener('keydown', onKey);
            document.removeEventListener('pointerdown', onOutside, true);
            window.removeEventListener('blur', onBlur);
        };
        var first = grid.querySelector('.sp-tile');
        if (first) first.focus({ preventScroll: true });
    }

    function sameRect(a, b) {
        return Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1 && Math.abs(a.w - b.w) <= 1 && Math.abs(a.h - b.h) <= 1;
    }

    // After a window lands in a half: if the other half is already taken, the two
    // form a split; otherwise offer to fill it.
    function offerSplit(win, zone) {
        if (zone !== 'left' && zone !== 'right') { refreshSplit(); return; }
        var other = zone === 'left' ? 'right' : 'left';
        var want = zoneRect(other);
        var taken = Array.prototype.some.call(document.querySelectorAll('.window.active:not(.minimized):not(.maximized)'), function (w) {
            return w !== win && w._geo && sameRect(w._geo, want);
        });
        refreshSplit();
        if (!taken) openSplitPicker(other, win.dataset.appId);
    }

    // The two visible windows (if any) that tile the screen's full width side by side.
    function findSplitPair() {
        var W = window.innerWidth;
        var wins = Array.prototype.filter.call(document.querySelectorAll('.window.active:not(.minimized):not(.maximized)'), function (w) { return w._geo; });
        var best = null;
        wins.forEach(function (L) {
            if (Math.abs(L._geo.x) > 1) return;
            wins.forEach(function (R) {
                if (R === L) return;
                var gl = L._geo, gr = R._geo;
                if (Math.abs(gr.x - (gl.x + gl.w)) > 1 || Math.abs(gr.x + gr.w - W) > 1) return;
                if (Math.abs(gl.y - gr.y) > 1 || Math.abs(gl.h - gr.h) > 1) return;
                var z = Math.max(+L.style.zIndex || 0, +R.style.zIndex || 0);
                if (!best || z > best.z) best = { l: L, r: R, z: z };
            });
        });
        return best;
    }

    function hideDivider() {
        if (divider) { divider.style.display = 'none'; divider._pair = null; }
    }

    function ensureDivider() {
        if (divider) return divider;
        divider = document.createElement('div');
        divider.id = 'split-divider';
        divider.title = 'Drag to resize both windows';
        document.body.appendChild(divider);

        divider.addEventListener('pointerdown', function (e) {
            var pair = divider._pair;
            if (e.button !== 0 || !pair) return;
            e.preventDefault();
            divider.setPointerCapture(e.pointerId);
            document.body.classList.add('win-interacting');
            document.body.dataset.resizeDir = 'e';

            function onMove(ev) {
                var W = window.innerWidth;
                var x = Math.round(Math.min(Math.max(ev.clientX, MIN_W), Math.max(MIN_W, W - MIN_W)));
                pair.l._geo.w = x;
                pair.r._geo.x = x;
                pair.r._geo.w = W - x;
                apply(pair.l);
                apply(pair.r);
                divider.style.left = (x - 4) + 'px';
            }
            function onEnd(ev) {
                divider.removeEventListener('pointermove', onMove);
                divider.removeEventListener('pointerup', onEnd);
                divider.removeEventListener('pointercancel', onEnd);
                if (divider.hasPointerCapture(ev.pointerId)) divider.releasePointerCapture(ev.pointerId);
                document.body.classList.remove('win-interacting');
                delete document.body.dataset.resizeDir;
                persist(pair.l);
                persist(pair.r);
                refreshSplit();
            }
            divider.addEventListener('pointermove', onMove);
            divider.addEventListener('pointerup', onEnd);
            divider.addEventListener('pointercancel', onEnd);
        });
        return divider;
    }

    // Shows the divider while a left/right pair is in place, hides it otherwise.
    function refreshSplit() {
        var pair = findSplitPair();
        if (!pair) { hideDivider(); return; }
        var d = ensureDivider();
        var gl = pair.l._geo;
        d.style.left = (gl.w - 4) + 'px';
        d.style.top = gl.y + 'px';
        d.style.height = gl.h + 'px';
        d.style.display = 'block';
        // Another window stacked above the pair and covering the seam? Then don't draw
        // the divider on top of it. This uses window positions and stacking order, not
        // hit-testing, so it is right even while windows are still animating.
        var seamX = gl.w, seamY = gl.y + Math.floor(gl.h / 2);
        var zMin = Math.min(+pair.l.style.zIndex || 0, +pair.r.style.zIndex || 0);
        var covered = Array.prototype.some.call(document.querySelectorAll('.window.active:not(.minimized)'), function (w) {
            if (w === pair.l || w === pair.r || (+w.style.zIndex || 0) < zMin) return false;
            if (w.classList.contains('maximized')) return true;
            var g = w._geo;
            return g && seamX >= g.x && seamX <= g.x + g.w && seamY >= g.y && seamY <= g.y + g.h;
        });
        if (covered) { hideDivider(); return; }
        d._pair = pair;
        d.style.pointerEvents = 'auto';
    }

    function splitScreen(id) {
        var win = placeInHalf(id, 'left');
        if (!win) return;
        offerSplit(win, 'left');
    }

    function syncMaxButton(win) {
        var btn = win.querySelector('.btn-max');
        if (btn) btn.title = win.classList.contains('maximized') ? 'Restore' : 'Maximize';
    }

    function setMaximized(win, on, instant) {
        if (!instant) {
            win.classList.add('win-anim');
            setTimeout(function () { win.classList.remove('win-anim'); }, 300);
        }
        win.classList.toggle('maximized', on);
        if (on) win.classList.remove('header-visible');
        syncMaxButton(win);
        persist(win);
        if (win.dataset.appId === activeWindowId) startImmersiveMode(win);
        refreshSplit();
    }

    function wireDrag(win) {
        var header = win.querySelector('.win-header');

        header.addEventListener('pointerdown', function (e) {
            if (e.button !== 0 || e.target.closest('.win-controls')) return;
            closeSplitPicker();
            focusWindow(win.dataset.appId);

            var startX = e.clientX;
            var startY = e.clientY;
            var wasMax = win.classList.contains('maximized');
            var moved = false;
            var origin = null;
            var zone = null;
            header.setPointerCapture(e.pointerId);

            function onMove(ev) {
                var dx = ev.clientX - startX;
                var dy = ev.clientY - startY;
                if (!moved) {
                    if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
                    moved = true;
                    document.body.classList.add('win-interacting');
                    if (wasMax || win._restore) {
                        // Pulling a maximized or snapped window away restores its old size under the cursor.
                        var ratio = wasMax ? startX / window.innerWidth : (startX - win._geo.x) / win._geo.w;
                        if (wasMax) setMaximized(win, false, true);
                        if (win._restore) {
                            win._geo.w = win._restore.w;
                            win._geo.h = win._restore.h;
                            win._restore = null;
                        }
                        win._geo.x = Math.round(startX - win._geo.w * ratio);
                        win._geo.y = Math.max(0, Math.round(startY - HEADER_H / 2));
                        apply(win);
                    }
                    origin = { x: win._geo.x, y: win._geo.y };
                }
                var g = clampGeo({ x: origin.x + dx, y: origin.y + dy, w: win._geo.w, h: win._geo.h });
                win._geo = g;
                apply(win);
                refreshSplit(); // a window pulled out of a split takes the divider away
                zone = snapZone(ev.clientX, ev.clientY);
                showSnapPreview(zone);
            }

            function onEnd(ev) {
                header.removeEventListener('pointermove', onMove);
                header.removeEventListener('pointerup', onEnd);
                header.removeEventListener('pointercancel', onEnd);
                if (header.hasPointerCapture(ev.pointerId)) header.releasePointerCapture(ev.pointerId);
                document.body.classList.remove('win-interacting');
                showSnapPreview(null);
                if (!moved) return;
                if (zone && ev.type === 'pointerup') { applySnap(win, zone); offerSplit(win, zone); }
                else { persist(win); refreshSplit(); }
            }

            header.addEventListener('pointermove', onMove);
            header.addEventListener('pointerup', onEnd);
            header.addEventListener('pointercancel', onEnd);
        });

        header.addEventListener('dblclick', function (e) {
            if (e.target.closest('.win-controls')) return;
            toggleMaximize(win.dataset.appId);
        });
    }

    function wireResize(win) {
        ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].forEach(function (dir) {
            var handle = document.createElement('div');
            handle.className = 'win-resize win-resize-' + dir;
            win.appendChild(handle);

            handle.addEventListener('pointerdown', function (e) {
                if (e.button !== 0 || win.classList.contains('maximized')) return;
                e.preventDefault();
                focusWindow(win.dataset.appId);
                win._restore = null; // a hand-resized window is no longer "snapped"

                var startX = e.clientX;
                var startY = e.clientY;
                var s = { x: win._geo.x, y: win._geo.y, w: win._geo.w, h: win._geo.h };
                handle.setPointerCapture(e.pointerId);
                document.body.classList.add('win-interacting');
                document.body.dataset.resizeDir = dir;

                function onMove(ev) {
                    var dx = ev.clientX - startX;
                    var dy = ev.clientY - startY;
                    var g = { x: s.x, y: s.y, w: s.w, h: s.h };

                    if (dir.indexOf('e') > -1) g.w = s.w + dx;
                    if (dir.indexOf('s') > -1) g.h = s.h + dy;
                    if (dir.indexOf('w') > -1) { g.w = s.w - dx; g.x = s.x + dx; }
                    if (dir.indexOf('n') > -1) { g.h = s.h - dy; g.y = s.y + dy; }

                    // Title bar can't go above the screen.
                    if (g.y < 0) {
                        if (dir.indexOf('n') > -1) g.h += g.y;
                        g.y = 0;
                    }
                    // Minimum size; pinned edge stays put when dragging from the top/left.
                    if (g.w < MIN_W) {
                        if (dir.indexOf('w') > -1) g.x = s.x + s.w - MIN_W;
                        g.w = MIN_W;
                    }
                    if (g.h < MIN_H) {
                        if (dir.indexOf('n') > -1) g.y = s.y + s.h - MIN_H;
                        g.h = MIN_H;
                    }
                    win._geo = g;
                    apply(win);
                    refreshSplit();
                }

                function onEnd(ev) {
                    handle.removeEventListener('pointermove', onMove);
                    handle.removeEventListener('pointerup', onEnd);
                    handle.removeEventListener('pointercancel', onEnd);
                    if (handle.hasPointerCapture(ev.pointerId)) handle.releasePointerCapture(ev.pointerId);
                    document.body.classList.remove('win-interacting');
                    delete document.body.dataset.resizeDir;
                    persist(win);
                }

                handle.addEventListener('pointermove', onMove);
                handle.addEventListener('pointerup', onEnd);
                handle.addEventListener('pointercancel', onEnd);
            });
        });
    }

    function attach(win, id) {
        win.dataset.appId = id;
        var saved = readStore()[id];
        win._geo = clampGeo(saved || defaultGeo());
        apply(win);

        wireDrag(win);
        wireResize(win);

        // Clicking anywhere on a window (borders, body outside iframes) brings it forward.
        win.addEventListener('pointerdown', function () {
            if (activeWindowId !== id) focusWindow(id);
        }, true);

        if (saved && saved.max) win.classList.add('maximized');
        syncMaxButton(win);
    }

    // Keep floating windows reachable when the browser window shrinks.
    window.addEventListener('resize', function () {
        document.querySelectorAll('.window').forEach(function (win) {
            if (!win._geo) return;
            win._geo = clampGeo(win._geo);
            apply(win);
        });
        closeSplitPicker();
        refreshSplit();
    });

    // Clicks inside an app's iframe never reach this page, but the iframe takes
    // keyboard focus, so use that to raise the window the user just clicked.
    window.addEventListener('blur', function () {
        setTimeout(function () {
            var el = document.activeElement;
            if (!el || el.tagName !== 'IFRAME') return;
            var win = el.closest('.window');
            if (win && win.dataset.appId !== activeWindowId) focusWindow(win.dataset.appId);
        }, 0);
    });

    return { attach: attach, setMaximized: setMaximized, refreshSplit: refreshSplit, splitScreen: splitScreen };
})();

function splitScreen(id) {
    WinChrome.splitScreen(id);
}

function toggleMaximize(id) {
    var win = document.getElementById('win-' + id);
    if (!win) return;
    WinChrome.setMaximized(win, !win.classList.contains('maximized'), false);
}
