/* Home screen widgets: clock, calendar, text and image.
   Right-click the desktop > Add Widget. Drag to move, drag the corner to resize,
   right-click a widget to edit, duplicate or delete it.
   Layout is saved in localStorage (trrn_widgets_v1); images live in IndexedDB. */
(function () {
    'use strict';

    var KEY = 'trrn_widgets_v1';
    var IDB_NAME = 'trrn_widget_images';
    var MIN_W = 90, MIN_H = 60;
    var TYPES = {
        clock:    { label: 'Clock',    icon: 'fa-clock',          w: 230, h: 120 },
        calendar: { label: 'Calendar', icon: 'fa-calendar-alt',   w: 270, h: 270 },
        text:     { label: 'Text',     icon: 'fa-font',           w: 240, h: 130 },
        image:    { label: 'Image',    icon: 'fa-image',          w: 260, h: 190 },
        timer:    { label: 'Timer',    icon: 'fa-stopwatch',      w: 240, h: 270 },
        weather:  { label: 'Weather',  icon: 'fa-cloud-sun',      w: 270, h: 130 },
        calc:     { label: 'Calculator', icon: 'fa-calculator',   w: 240, h: 330 },
        sysinfo:  { label: 'System Stats', icon: 'fa-microchip',  w: 250, h: 230 },
        ticker:   { label: 'Crypto & Stocks', icon: 'fa-chart-line', w: 260, h: 200 },
        quote:    { label: 'Quote',      icon: 'fa-quote-left',     w: 300, h: 150 },
        countdown:{ label: 'Countdown',  icon: 'fa-hourglass-half', w: 240, h: 150 },
        habit:    { label: 'Habit Streak', icon: 'fa-fire',         w: 240, h: 160 },
        dice:     { label: 'Dice & Coin', icon: 'fa-dice',          w: 160, h: 160 },
        nowplaying:{ label: 'Now Playing', icon: 'fa-music',        w: 300, h: 110 },
        // quick-access cards (these used to be the fixed right sidebar)
        lastgame:  { label: 'Jump Back In', icon: 'fa-gamepad',      w: 300, h: 84, card: true, action: function () { if (window.launchLastPlayed) window.launchLastPlayed(); } },
        quickplay: { label: 'Quick Play',   icon: 'fa-music',        w: 300, h: 84, card: true, action: function () { if (window.resumeSpotify) window.resumeSpotify(); } },
        updatelog: { label: 'Update Log',   icon: 'fa-scroll',       w: 300, h: 72, card: true, action: function () { if (window.openUpdateLog) window.openUpdateLog(); } }
    };
    var GAME_ICON = 'https://cdn-icons-png.flaticon.com/512/732/732244.png';
    var SPOTIFY_ICON = 'https://cdn.pixabay.com/photo/2016/10/22/00/15/spotify-1759471_1280.jpg';
    var BG = { glass: 'Glass', solid: 'Solid', none: 'Transparent' };
    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    var widgets = [];
    var els = {};            // id -> element
    var imageUrls = {};      // id -> object URL for the stored blob
    var layer, menuEl, pickerEl, editorEl;
    var topZ = 1;
    var lastCtx = { x: 120, y: 120 };
    var editingId = null;

    /* ---------- storage ---------- */
    function load() {
        try {
            var raw = JSON.parse(localStorage.getItem(KEY));
            if (Array.isArray(raw)) {
                widgets = raw.filter(function (w) {
                    return w && TYPES[w.type] && typeof w.id === 'string' && isFinite(w.x) && isFinite(w.y) && isFinite(w.w) && isFinite(w.h);
                });
            }
        } catch (e) { widgets = []; }
    }
    function save() {
        try { localStorage.setItem(KEY, JSON.stringify(widgets)); } catch (e) { /* storage blocked: widgets last for this visit only */ }
    }
    function uid() { return 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
    function find(id) { for (var i = 0; i < widgets.length; i++) if (widgets[i].id === id) return widgets[i]; return null; }

    /* images (IndexedDB) */
    function openDB() {
        return new Promise(function (res, rej) {
            try {
                var rq = indexedDB.open(IDB_NAME, 1);
                rq.onupgradeneeded = function () { rq.result.createObjectStore('img'); };
                rq.onsuccess = function () { res(rq.result); };
                rq.onerror = function () { rej(rq.error); };
            } catch (e) { rej(e); }
        });
    }
    function idbDo(mode, fn) {
        return openDB().then(function (db) {
            return new Promise(function (res, rej) {
                var tx = db.transaction('img', mode), st = tx.objectStore('img'), rq = fn(st);
                tx.oncomplete = function () { res(rq ? rq.result : undefined); db.close(); };
                tx.onerror = tx.onabort = function () { rej(tx.error); db.close(); };
            });
        });
    }
    function putBlob(id, blob) { return idbDo('readwrite', function (s) { return s.put(blob, id); }); }
    function getBlob(id) { return idbDo('readonly', function (s) { return s.get(id); }); }
    function delBlob(id) { return idbDo('readwrite', function (s) { return s.delete(id); }).catch(function () {}); }
    function setImageUrl(id, blob) {
        if (imageUrls[id]) URL.revokeObjectURL(imageUrls[id]);
        imageUrls[id] = URL.createObjectURL(blob);
    }
    function canDecode(file) {
        return new Promise(function (res) {
            var u = URL.createObjectURL(file), im = new Image();
            im.onload = function () { URL.revokeObjectURL(u); res(true); };
            im.onerror = function () { URL.revokeObjectURL(u); res(false); };
            im.src = u;
        });
    }

    /* ---------- tiny DOM helper (text is always set with textContent) ---------- */
    function h(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }
    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
    function pad(n) { return (n < 10 ? '0' : '') + n; }

    /* ---------- widget content ---------- */
    function fillClock(w, body) {
        var d = new Date(), o = w.o;
        var hr = d.getHours(), suffix = '';
        if (!o.h24) { suffix = hr >= 12 ? ' PM' : ' AM'; hr = hr % 12 || 12; }
        var t = (o.h24 ? pad(hr) : hr) + ':' + pad(d.getMinutes()) + (o.seconds ? ':' + pad(d.getSeconds()) : '');
        var box = body.querySelector('.wg-clock');
        if (!box) {
            box = h('div', 'wg-clock');
            box.appendChild(h('div', 'wg-clock-label'));
            box.appendChild(h('div', 'wg-clock-time'));
            box.appendChild(h('div', 'wg-clock-date'));
            body.textContent = '';
            body.appendChild(box);
        }
        var lab = box.children[0], tm = box.children[1], dt = box.children[2];
        lab.textContent = o.label || '';
        lab.style.display = o.label ? '' : 'none';
        tm.textContent = t + suffix;
        box.style.setProperty('--ch', String((t + suffix).length));
        dt.textContent = o.date ? d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }) : '';
        dt.style.display = o.date ? '' : 'none';
    }

    function fillCalendar(w, body) {
        var o = w.o, now = new Date();
        if (w._view == null) w._view = now.getFullYear() * 12 + now.getMonth();
        var y = Math.floor(w._view / 12), m = w._view % 12;
        body.textContent = '';
        var box = h('div', 'wg-cal');
        var head = h('div', 'wg-cal-head');
        var prev = h('button', 'wg-cal-nav', '\u2039'); prev.type = 'button'; prev.setAttribute('aria-label', 'Previous month');
        var next = h('button', 'wg-cal-nav', '\u203A'); next.type = 'button'; next.setAttribute('aria-label', 'Next month');
        var title = h('button', 'wg-cal-title', MONTHS[m] + ' ' + y); title.type = 'button'; title.title = 'Back to today';
        prev.onclick = function () { w._view--; fillCalendar(w, body); };
        next.onclick = function () { w._view++; fillCalendar(w, body); };
        title.onclick = function () { w._view = now.getFullYear() * 12 + now.getMonth(); fillCalendar(w, body); };
        head.appendChild(prev); head.appendChild(title); head.appendChild(next);
        box.appendChild(head);
        var grid = h('div', 'wg-cal-grid');
        var names = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
        var start = o.monday ? 1 : 0;
        for (var i = 0; i < 7; i++) grid.appendChild(h('div', 'wg-cal-dow', names[(i + start) % 7]));
        var first = new Date(y, m, 1).getDay();
        var lead = (first - start + 7) % 7;
        var days = new Date(y, m + 1, 0).getDate();
        for (var b = 0; b < lead; b++) grid.appendChild(h('div', 'wg-cal-day wg-cal-empty'));
        for (var d = 1; d <= days; d++) {
            var c = h('div', 'wg-cal-day', String(d));
            if (d === now.getDate() && m === now.getMonth() && y === now.getFullYear()) c.classList.add('wg-cal-today');
            grid.appendChild(c);
        }
        box.appendChild(grid);
        body.appendChild(box);
    }

    function fillText(w, body) {
        var o = w.o;
        var t = body.querySelector('.wg-text');
        if (!t) { body.textContent = ''; t = h('div', 'wg-text'); body.appendChild(t); }
        var mode = o.mode || 'text';
        t.classList.toggle('wg-listmode', mode !== 'text');
        t.textContent = o.text || '';
        t.style.textAlign = o.align || 'left';
        t.style.fontWeight = o.bold ? '800' : '500';
        if (mode !== 'text') { fillList(w, t, mode); t.style.opacity = ''; }
        else if (!o.text) { t.textContent = 'Double-click to edit'; t.style.opacity = '0.5'; } else { t.style.opacity = ''; }
        t.classList.toggle('wg-fit', o.autofit !== false);
        if (o.autofit === false) t.style.fontSize = (o.size || 22) + 'px';
        else fitText(w);
    }

    // checklist ("[ ] item" / "[x] item" lines) and bullet list modes of the text widget
    function fillList(w, t, mode) {
        var o = w.o, lines = (o.text || '').split('\n');
        t.textContent = '';
        lines.forEach(function (line, i) {
            if (!line.trim()) return;
            var m = /^\[( |x|X)\]\s?/.exec(line), done = !!m && m[1] !== ' ', txt = m ? line.slice(m[0].length) : line;
            var item = h('div', 'wg-li' + (done && mode === 'check' ? ' done' : ''));
            if (mode === 'check') {
                var bx = h('button', 'wg-cb' + (done ? ' on' : ''));
                bx.type = 'button'; bx.setAttribute('aria-label', done ? 'Mark not done' : 'Mark done');
                bx.onclick = function (e) {
                    e.stopPropagation();
                    lines[i] = (done ? '[ ] ' : '[x] ') + txt; o.text = lines.join('\n'); syncEditorText(w); save(); fillContent(w);
                };
                item.appendChild(bx);
            } else item.appendChild(h('span', 'wg-dot', '\u2022'));
            item.appendChild(h('span', 'wg-li-t', txt));
            var rm = h('button', 'wg-lx', '\u2715'); rm.type = 'button'; rm.setAttribute('aria-label', 'Remove');
            rm.onclick = function (e) { e.stopPropagation(); lines.splice(i, 1); o.text = lines.join('\n'); syncEditorText(w); save(); fillContent(w); };
            item.appendChild(rm);
            t.appendChild(item);
        });
        var add = h('input', 'wg-add'); add.type = 'text'; add.placeholder = '+ Add item'; add.maxLength = 120;
        add.onkeydown = function (e) {
            e.stopPropagation();
            if (e.key !== 'Enter') return;
            var v = add.value.trim(); if (!v) return;
            o.text = (o.text ? o.text.replace(/\s+$/, '') + '\n' : '') + (mode === 'check' ? '[ ] ' : '') + v;
            syncEditorText(w); save(); fillContent(w);
            var again = els[w.id] && els[w.id].querySelector('.wg-add'); if (again) again.focus();
        };
        t.appendChild(add);
    }
    function syncEditorText(w) {
        if (editingId !== w.id || !editorEl) return;
        var ta = editorEl.querySelector('textarea'); if (ta) ta.value = w.o.text || '';
    }

    // Make the text as large as fits inside the widget, so tall, thin or tiny widgets all stay readable.
    function fitText(w) {
        var el = els[w.id];
        if (!el || w.o.autofit === false) return;
        var t = el.querySelector('.wg-text');
        if (!t || !t.clientWidth || !t.clientHeight) return;
        var lo = 8, hi = 400, best = lo;
        while (lo <= hi) {
            var mid = (lo + hi) >> 1;
            t.style.fontSize = mid + 'px';
            if (t.scrollHeight <= t.clientHeight + 1 && t.scrollWidth <= t.clientWidth + 1) { best = mid; lo = mid + 1; } else { hi = mid - 1; }
        }
        t.style.fontSize = best + 'px';
    }
    function watchSize(w, el) {
        if (!window.ResizeObserver) return;
        var raf = 0;
        new ResizeObserver(function () {
            if (w.type !== 'text' || raf) return;
            raf = requestAnimationFrame(function () { raf = 0; fitText(w); });
        }).observe(el);
    }

    function fillImage(w, body) {
        var o = w.o;
        body.textContent = '';
        var src = o.url || imageUrls[w.id];
        if (src) {
            var im = h('img', 'wg-img');
            im.alt = '';
            im.draggable = false;
            im.style.objectFit = o.fit === 'fill' ? 'fill' : (o.fit === 'contain' ? 'contain' : 'cover');
            im.onerror = function () { body.textContent = ''; body.appendChild(h('div', 'wg-empty', 'Image could not load')); };
            im.src = src;
            body.appendChild(im);
        } else if (o.hasImage) {
            body.appendChild(h('div', 'wg-empty', 'Loading\u2026'));
        } else {
            var e = h('div', 'wg-empty');
            e.appendChild(h('i', 'fas fa-image'));
            e.appendChild(h('span', null, 'Right-click \u203A Edit to choose an image'));
            body.appendChild(e);
        }
    }

    function cardData(type) {
        if (type === 'lastgame') {
            var name = 'No Recent Game';
            try { var ps = JSON.parse(localStorage.getItem('ps_purchased')); if (ps && ps.length > 0) name = 'PS5 Library Ready'; } catch (e) {}
            return { icon: GAME_ICON, name: name, sub: 'PS5 Emu' };
        }
        if (type === 'quickplay') {
            var d = { icon: SPOTIFY_ICON, name: 'Not Playing', sub: 'Spotify', play: true };
            try {
                var sp = JSON.parse(localStorage.getItem('cinify_cache'));
                var k = sp ? Object.keys(sp) : [];
                if (k.length > 0) { var t = sp[k[k.length - 1]]; d.name = t.title || 'Liked Song'; if (t.cover) d.icon = t.cover; }
            } catch (e) {}
            return d;
        }
        return { icon: '', name: 'Update Log', sub: 'View latest patches', chevron: true };
    }
    function fillCard(w, body) {
        var d = cardData(w.type);
        var card = body.querySelector('.wg-card');
        if (!card) {
            body.textContent = '';
            card = h('div', 'wg-card');
            var im = h('img', 'wg-card-icon'); im.alt = ''; im.draggable = false;
            var info = h('div', 'wg-card-info');
            info.appendChild(h('strong'));
            info.appendChild(h('small'));
            card.appendChild(im); card.appendChild(info);
            var tail = h('i', 'fas wg-card-tail');
            card.appendChild(tail);
            body.appendChild(card);
        }
        var img = card.children[0], info2 = card.children[1], tail2 = card.children[2];
        if (d.icon) { img.style.display = ''; if (img.getAttribute('src') !== d.icon) img.src = d.icon; } else { img.style.display = 'none'; }
        if (info2.children[0].textContent !== d.name) info2.children[0].textContent = d.name;
        if (info2.children[1].textContent !== d.sub) info2.children[1].textContent = d.sub;
        tail2.className = 'fas wg-card-tail ' + (d.play ? 'fa-play' : (d.chevron ? 'fa-chevron-right' : ''));
    }

    function fillContent(w) {
        var el = els[w.id];
        if (!el) return;
        var body = el.querySelector('.wg-body');
        if (w.type === 'clock') fillClock(w, body);
        else if (w.type === 'calendar') fillCalendar(w, body);
        else if (w.type === 'text') fillText(w, body);
        else if (w.type === 'timer') fillTimer(w, body);
        else if (w.type === 'weather') fillWeather(w, body);
        else if (w.type === 'calc') fillCalc(w, body);
        else if (w.type === 'sysinfo') fillSys(w, body);
        else if (w.type === 'ticker') fillTicker(w, body);
        else if (w.type === 'quote') fillQuote(w, body);
        else if (w.type === 'countdown') fillCountdown(w, body);
        else if (w.type === 'habit') fillHabit(w, body);
        else if (w.type === 'dice') fillDice(w, body);
        else if (w.type === 'nowplaying') fillNow(w, body);
        else if (TYPES[w.type].card) fillCard(w, body);
        else fillImage(w, body);
    }


    /* ---------- timer / stopwatch / pomodoro ---------- */
    var MODES = { timer: 'Timer', stopwatch: 'Stopwatch', pomodoro: 'Pomodoro' };
    var RING_C = 2 * Math.PI * 44;
    var audioCtx = null;
    function beep() {
        try {
            var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
            if (!audioCtx) audioCtx = new AC();
            if (audioCtx.state === 'suspended') audioCtx.resume();
            [0, 0.22, 0.44].forEach(function (d, i) {
                var osc = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime + d;
                osc.type = 'sine'; osc.frequency.value = i === 2 ? 1046 : 784;
                g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
                osc.connect(g); g.connect(audioCtx.destination); osc.start(t); osc.stop(t + 0.2);
            });
        } catch (e) {}
    }
    function runOf(w) { if (!w.o.run) w.o.run = { s: 'idle', phase: 'work', left: 0, base: 0, start: 0, end: 0, round: 1 }; return w.o.run; }
    function totalMs(w) {
        var o = w.o, r = runOf(w);
        if (o.mode === 'pomodoro') return Math.max(1, (r.phase === 'break' ? o.breakMin : o.workMin) || 1) * 60000;
        return Math.max(1, o.minutes || 1) * 60000;
    }
    function readTimer(w, now) {
        var o = w.o, r = runOf(w);
        if (o.mode === 'stopwatch') {
            var el = r.s === 'running' ? r.base + (now - r.start) : r.base;
            return { ms: el, frac: (el % 60000) / 60000, running: r.s === 'running', left: el };
        }
        var tot = totalMs(w), left = r.s === 'running' ? r.end - now : (r.s === 'paused' ? r.left : tot);
        left = Math.max(0, left);
        return { ms: left, frac: 1 - left / tot, running: r.s === 'running', left: left };
    }
    function fmtTime(ms, countdown) {
        var s = countdown ? Math.ceil(ms / 1000) : Math.floor(ms / 1000);
        var hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
        return hh > 0 ? hh + ':' + pad(mm) + ':' + pad(ss) : pad(mm) + ':' + pad(ss);
    }
    function notify(title, msg) { try { if (window.showNotification) window.showNotification(title, msg); } catch (e) {} }

    function timerAction(w, act) {
        var o = w.o, r = runOf(w), now = Date.now();
        if (act === 'toggle') {
            if (o.mode === 'stopwatch') {
                if (r.s === 'running') { r.base += now - r.start; r.s = 'paused'; } else { r.start = now; r.s = 'running'; }
            } else if (r.s === 'running') { r.left = Math.max(0, r.end - now); r.s = 'paused'; }
            else { r.end = now + (r.s === 'paused' ? r.left : totalMs(w)); r.s = 'running'; }
            if (o.sound !== false) { try { var AC = window.AudioContext || window.webkitAudioContext; if (AC && !audioCtx) audioCtx = new AC(); if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) {} }
        } else if (act === 'reset') {
            w.o.run = null; runOf(w);
        }
        save(); updateTimer(w);
    }
    function setMode(w, m) {
        if (!MODES[m] || w.o.mode === m) return;
        w.o.mode = m; w.o.run = null; runOf(w);
        save(); fillContent(w);
    }
    function fillTimer(w, body) {
        var box = body.querySelector('.wg-timer');
        if (!box) {
            body.textContent = '';
            box = h('div', 'wg-timer');
            var tabs = h('div', 'wg-t-tabs');
            Object.keys(MODES).forEach(function (m) {
                var b = h('button', 'wg-t-tab', MODES[m]); b.type = 'button'; b.dataset.m = m;
                b.onclick = function () { setMode(w, m); };
                tabs.appendChild(b);
            });
            var ring = h('div', 'wg-t-ring');
            ring.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="wg-t-bg" cx="50" cy="50" r="44"/><circle class="wg-t-fg" cx="50" cy="50" r="44" transform="rotate(-90 50 50)"/></svg>';
            var mid = h('div', 'wg-t-mid');
            mid.appendChild(h('div', 'wg-t-time', '00:00'));
            mid.appendChild(h('div', 'wg-t-sub'));
            ring.appendChild(mid);
            var btns = h('div', 'wg-t-btns');
            var go = h('button', 'wg-t-btn wg-t-go', '\u25B6'); go.type = 'button'; go.setAttribute('aria-label', 'Start or pause');
            go.onclick = function () { timerAction(w, 'toggle'); };
            var rs = h('button', 'wg-t-btn', '\u21BA'); rs.type = 'button'; rs.setAttribute('aria-label', 'Reset');
            rs.onclick = function () { timerAction(w, 'reset'); };
            btns.appendChild(go); btns.appendChild(rs);
            box.appendChild(tabs); box.appendChild(ring); box.appendChild(btns);
            body.appendChild(box);
        }
        updateTimer(w);
    }
    function updateTimer(w) {
        var el = els[w.id]; if (!el) return;
        var box = el.querySelector('.wg-timer'); if (!box) return;
        var o = w.o, r = runOf(w), now = Date.now(), t = readTimer(w, now);
        // finished?
        if (o.mode !== 'stopwatch' && r.s === 'running' && t.left <= 0) {
            var sound = o.sound !== false;
            if (o.mode === 'pomodoro') {
                var wasWork = r.phase === 'work';
                r.phase = wasWork ? 'break' : 'work'; if (!wasWork) r.round = (r.round || 1) + 1;
                r.end = now + totalMs(w); r.s = 'running';
                notify(wasWork ? 'Break time' : 'Back to focus', wasWork ? 'Nice work. Take ' + o.breakMin + ' minutes.' : 'Round ' + r.round + ' starts now.');
            } else {
                w.o.run = null; runOf(w);
                notify('Timer done', (o.minutes || 1) + ' minute timer finished.');
            }
            if (sound) beep();
            box.classList.add('wg-t-flash'); setTimeout(function () { box.classList.remove('wg-t-flash'); }, 1500);
            save(); r = runOf(w); t = readTimer(w, now);
        }
        var cd = o.mode !== 'stopwatch';
        var txt = fmtTime(t.ms, cd);
        var tm = box.querySelector('.wg-t-time');
        if (tm.textContent !== txt) { tm.textContent = txt; box.style.setProperty('--ch', String(txt.length)); }
        var sub = box.querySelector('.wg-t-sub'), st = '';
        if (o.mode === 'pomodoro') st = (r.phase === 'break' ? 'Break' : 'Focus') + ' \u00B7 round ' + (r.round || 1);
        else if (o.mode === 'stopwatch') st = r.s === 'running' ? 'Running' : (t.ms > 0 ? 'Paused' : 'Ready');
        else st = r.s === 'running' ? 'Running' : (r.s === 'paused' ? 'Paused' : (o.minutes || 1) + ' min');
        if (sub.textContent !== st) sub.textContent = st;
        var fg = box.querySelector('.wg-t-fg');
        fg.style.strokeDasharray = RING_C.toFixed(2);
        fg.style.strokeDashoffset = (RING_C * (1 - clamp(t.frac, 0, 1))).toFixed(2);
        box.classList.toggle('wg-t-break', o.mode === 'pomodoro' && r.phase === 'break');
        var go = box.querySelector('.wg-t-go'), glyph = t.running ? '\u275A\u275A' : '\u25B6';
        if (go.textContent !== glyph) go.textContent = glyph;
        box.querySelectorAll('.wg-t-tab').forEach(function (b) { b.classList.toggle('on', b.dataset.m === o.mode); });
    }
    function tickTimers() {
        for (var i = 0; i < widgets.length; i++) if (widgets[i].type === 'timer') updateTimer(widgets[i]);
    }

    /* ---------- weather (Open-Meteo, no key needed) ---------- */
    var WX = {
        0: ['Clear', 'fa-sun', 'fa-moon'], 1: ['Mostly clear', 'fa-cloud-sun', 'fa-cloud-moon'], 2: ['Partly cloudy', 'fa-cloud-sun', 'fa-cloud-moon'],
        3: ['Overcast', 'fa-cloud'], 45: ['Fog', 'fa-smog'], 48: ['Fog', 'fa-smog'],
        51: ['Drizzle', 'fa-cloud-rain'], 53: ['Drizzle', 'fa-cloud-rain'], 55: ['Drizzle', 'fa-cloud-rain'], 56: ['Freezing drizzle', 'fa-cloud-rain'], 57: ['Freezing drizzle', 'fa-cloud-rain'],
        61: ['Light rain', 'fa-cloud-rain'], 63: ['Rain', 'fa-cloud-showers-heavy'], 65: ['Heavy rain', 'fa-cloud-showers-heavy'], 66: ['Freezing rain', 'fa-cloud-rain'], 67: ['Freezing rain', 'fa-cloud-showers-heavy'],
        71: ['Light snow', 'fa-snowflake'], 73: ['Snow', 'fa-snowflake'], 75: ['Heavy snow', 'fa-snowflake'], 77: ['Snow grains', 'fa-snowflake'],
        80: ['Showers', 'fa-cloud-rain'], 81: ['Showers', 'fa-cloud-showers-heavy'], 82: ['Heavy showers', 'fa-cloud-showers-heavy'],
        85: ['Snow showers', 'fa-snowflake'], 86: ['Snow showers', 'fa-snowflake'],
        95: ['Thunderstorm', 'fa-bolt'], 96: ['Thunderstorm', 'fa-bolt'], 99: ['Thunderstorm', 'fa-bolt']
    };
    var wxBusy = {};
    function wxUnit(o) { return o.unit || ((navigator.language || '').toLowerCase() === 'en-us' ? 'f' : 'c'); }
    function wxLoad(w, force) {
        var o = w.o;
        if (o.lat == null || o.lon == null || wxBusy[w.id]) return;
        var c = o.cache, unit = wxUnit(o);
        if (!force && c && c.unit === unit && Date.now() - c.t < 15 * 60000) return;
        if (!force && w._retryAt && Date.now() < w._retryAt) return;
        wxBusy[w.id] = 1;
        var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + encodeURIComponent(o.lat) + '&longitude=' + encodeURIComponent(o.lon) +
            '&current=temperature_2m,apparent_temperature,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto&temperature_unit=' + (unit === 'f' ? 'fahrenheit' : 'celsius');
        fetch(url).then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); }).then(function (j) {
            var cu = j.current, dd = j.daily;
            o.cache = { t: Date.now(), unit: unit, temp: cu.temperature_2m, feels: cu.apparent_temperature, code: cu.weather_code, day: cu.is_day, hi: dd.temperature_2m_max[0], lo: dd.temperature_2m_min[0] };
            w._err = false; w._retryAt = 0;
        }).catch(function () { w._err = true; w._retryAt = Date.now() + 60000; }).then(function () {
            delete wxBusy[w.id]; if (els[w.id]) fillContent(w); save();
        });
    }
    function fillWeather(w, body) {
        var o = w.o, box = body.querySelector('.wg-wx');
        if (!box) {
            body.textContent = '';
            box = h('div', 'wg-wx');
            var main = h('div', 'wg-wx-main');
            main.appendChild(h('i', 'fas wg-wx-icon'));
            main.appendChild(h('div', 'wg-wx-temp'));
            var info = h('div', 'wg-wx-info');
            info.appendChild(h('div', 'wg-wx-desc'));
            info.appendChild(h('div', 'wg-wx-city'));
            info.appendChild(h('div', 'wg-wx-range'));
            box.appendChild(main); box.appendChild(info);
            body.appendChild(box);
        }
        var icon = box.querySelector('.wg-wx-icon'), temp = box.querySelector('.wg-wx-temp'), desc = box.querySelector('.wg-wx-desc'),
            city = box.querySelector('.wg-wx-city'), range = box.querySelector('.wg-wx-range');
        var c = o.cache, unit = wxUnit(o), deg = '\u00B0';
        if (o.lat == null) {
            icon.className = 'fas wg-wx-icon fa-location-dot'; temp.textContent = '--'; desc.textContent = 'No location yet'; city.textContent = 'Double-click to set a city'; range.textContent = '';
            return;
        }
        city.textContent = o.city || 'My location';
        if (c) {
            var info = WX[c.code] || ['Weather', 'fa-cloud'];
            icon.className = 'fas wg-wx-icon ' + ((c.day === 0 && info[2]) ? info[2] : info[1]);
            temp.textContent = Math.round(c.temp) + deg;
            desc.textContent = info[0];
            range.textContent = 'H ' + Math.round(c.hi) + deg + '  L ' + Math.round(c.lo) + deg + '  \u00B7  Feels ' + Math.round(c.feels) + deg;
            if (w._err) range.textContent += '  (offline)';
        } else {
            icon.className = 'fas wg-wx-icon ' + (w._err ? 'fa-triangle-exclamation' : 'fa-cloud');
            temp.textContent = '--'; desc.textContent = w._err ? 'Weather unavailable' : 'Loading\u2026'; range.textContent = '';
        }
        wxLoad(w, false);
    }
    function geocode(q) {
        return fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=' + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(function (j) {
            if (!j.results || !j.results.length) throw new Error('none');
            var g = j.results[0];
            return { lat: g.latitude, lon: g.longitude, name: g.name + (g.admin1 && g.admin1 !== g.name ? ', ' + g.admin1 : (g.country ? ', ' + g.country : '')) };
        });
    }

    /* ---------- calculator ---------- */
    var CALC_KEYS = [['AC', 'fn'], ['\u232B', 'fn'], ['%', 'fn'], ['\u00F7', 'op'],
                     ['7'], ['8'], ['9'], ['\u00D7', 'op'],
                     ['4'], ['5'], ['6'], ['\u2212', 'op'],
                     ['1'], ['2'], ['3'], ['+', 'op'],
                     ['\u00B1', 'fn'], ['0'], ['.'], ['=', 'eq']];
    function calcEval(src) {
        var s = src.replace(/\u00D7/g, '*').replace(/\u00F7/g, '/').replace(/\u2212/g, '-').replace(/\s/g, ''), i = 0;
        function peek() { return s.charAt(i); }
        function expr() {
            var v = term();
            while (peek() === '+' || peek() === '-') { var op = s.charAt(i++), r = term(); v = op === '+' ? v + r : v - r; }
            return v;
        }
        function term() {
            var v = unary();
            while (peek() === '*' || peek() === '/') { var op = s.charAt(i++), r = unary(); v = op === '*' ? v * r : v / r; }
            return v;
        }
        function unary() { if (peek() === '-') { i++; return -unary(); } if (peek() === '+') { i++; return unary(); } return factor(); }
        function factor() {
            var v;
            if (peek() === '(') { i++; v = expr(); if (peek() === ')') i++; }
            else {
                var m = /^\d*\.?\d+|^\d+\.?/.exec(s.slice(i));
                if (!m) throw new Error('syntax');
                v = parseFloat(m[0]); i += m[0].length;
            }
            while (peek() === '%') { i++; v = v / 100; }
            return v;
        }
        var r = expr();
        if (i < s.length) throw new Error('syntax');
        return r;
    }
    function calcFmt(n) {
        if (!isFinite(n)) return n !== n ? 'Error' : (n < 0 ? '-\u221E' : '\u221E');
        var t = parseFloat(n.toPrecision(12));
        var str = String(t);
        if (str.length > 14) str = t.toExponential(6).replace(/\.?0+e/, 'e');
        return str;
    }
    function calcState(w) { if (!w._c) w._c = { expr: '', done: false, prev: '' }; return w._c; }
    function calcResult(c) {
        if (!c.expr) return null;
        var e = c.expr.replace(/[+\u2212\u00D7\u00F7\-(]+$/, '');
        if (!e) return null;
        try { return calcEval(e); } catch (x) { return null; }
    }
    function calcKey(w, k) {
        var c = calcState(w), last = c.expr.slice(-1), isOp = /[+\u2212\u00D7\u00F7]/.test(k);
        if (k === 'AC') { c.expr = ''; c.prev = ''; c.done = false; }
        else if (k === '\u232B') { if (c.done) { c.expr = ''; c.prev = ''; c.done = false; } else c.expr = c.expr.slice(0, -1); }
        else if (k === '=') {
            var r = calcResult(c);
            if (r != null && c.expr) { c.prev = c.expr + ' ='; c.expr = r === r && isFinite(r) ? calcFmt(r) : ''; c.done = true; if (!c.expr) c.prev = 'Error'; }
        }
        else if (k === '\u00B1') {
            if (c.done) c.done = false;
            var m = /([+\u2212\u00D7\u00F7(]|^)(-?)(\d*\.?\d*)$/.exec(c.expr);
            if (m && m[3] !== '') c.expr = c.expr.slice(0, m.index) + m[1] + (m[2] ? '' : '-') + m[3];
            else if (m && !m[3] && !m[2]) c.expr += '-';
        }
        else if (isOp) {
            if (c.done) { c.done = false; c.prev = ''; }
            if (!c.expr) { if (k === '\u2212') c.expr = '-'; }
            else if (/[+\u2212\u00D7\u00F7]/.test(last)) c.expr = c.expr.slice(0, -1) + k;
            else if (last !== '-' || c.expr.length > 1) c.expr += k;
        }
        else if (k === '%') { if (/[\d)%]/.test(last)) { c.done = false; c.expr += '%'; } }
        else if (k === '.') {
            if (c.done) { c.expr = ''; c.prev = ''; c.done = false; }
            var cur = c.expr.split(/[+\u2212\u00D7\u00F7(]/).pop();
            if (cur.indexOf('.') < 0) c.expr += cur === '' || cur === '-' ? '0.' : '.';
        }
        else { // digit
            if (c.done) { c.expr = ''; c.prev = ''; c.done = false; }
            if (last === '%') c.expr += '\u00D7';
            if (c.expr.length < 60) c.expr += k;
        }
        paintCalc(w);
    }
    function paintCalc(w) {
        var el = els[w.id]; if (!el) return;
        var c = calcState(w), a = el.querySelector('.wg-c-expr'), b = el.querySelector('.wg-c-res');
        if (!a || !b) return;
        var r = c.done ? null : calcResult(c), has = /[+\u2212\u00D7\u00F7%]/.test(c.expr.replace(/^-/, ''));
        var top = c.done ? c.prev : (has ? c.expr : ''), big = c.done ? c.expr : (has && r != null ? calcFmt(r) : (c.expr || '0'));
        if (c.done && !c.expr) big = 'Error';
        if (a.textContent !== top) a.textContent = top;
        if (b.textContent !== big) b.textContent = big;
        b.style.setProperty('--len', String(Math.max(big.length, 6)));
    }
    function fillCalc(w, body) {
        if (body.querySelector('.wg-calc')) { paintCalc(w); return; }
        body.textContent = '';
        var box = h('div', 'wg-calc');
        var disp = h('div', 'wg-c-disp'); disp.appendChild(h('div', 'wg-c-expr')); disp.appendChild(h('div', 'wg-c-res', '0'));
        var grid = h('div', 'wg-c-grid');
        CALC_KEYS.forEach(function (k) {
            var b = h('button', 'wg-c-key' + (k[1] ? ' ' + k[1] : ''), k[0]); b.type = 'button'; b.dataset.k = k[0];
            b.onclick = function (e) { e.stopPropagation(); calcKey(w, k[0]); };
            grid.appendChild(b);
        });
        box.appendChild(disp); box.appendChild(grid); body.appendChild(box);
        var KEYMAP = { '*': '\u00D7', '/': '\u00F7', '-': '\u2212', Enter: '=', '=': '=', Backspace: '\u232B', Escape: 'AC', Delete: 'AC' };
        var host = els[w.id];
        if (host && !host._calcKeys) {
            host._calcKeys = true;
            host.addEventListener('keydown', function (e) {
                if (e.ctrlKey || e.metaKey || e.altKey) return;
                var k = KEYMAP[e.key] || e.key;
                if (/^[0-9.+%]$/.test(k) || ['\u00D7', '\u00F7', '\u2212', '=', '\u232B', 'AC'].indexOf(k) >= 0) { e.preventDefault(); e.stopPropagation(); calcKey(w, k); }
            });
        }
        paintCalc(w);
    }

    /* ---------- system stats ---------- */
    var sys = { fps: 0, hist: [], frames: 0, last: 0, run: false, lag: 0, tickAt: 0, gpu: null, bat: null, loaded: false };
    function sysActive() { for (var i = 0; i < widgets.length; i++) if (widgets[i].type === 'sysinfo') return true; return false; }
    function sysLoop(t) {
        sys.frames++;
        if (t - sys.last >= 1000) {
            sys.fps = Math.round(sys.frames * 1000 / (t - sys.last)); sys.frames = 0; sys.last = t;
            sys.hist.push(sys.fps); if (sys.hist.length > 40) sys.hist.shift();
        }
        if (sysActive()) requestAnimationFrame(sysLoop); else sys.run = false;
    }
    function sysStart() {
        if (!sys.run) { sys.run = true; sys.last = performance.now(); sys.frames = 0; requestAnimationFrame(sysLoop); }
        if (!sys.loaded) {
            sys.loaded = true;
            try {
                var cv = document.createElement('canvas'), gl = cv.getContext('webgl') || cv.getContext('experimental-webgl');
                var ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
                var raw = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : (gl ? gl.getParameter(gl.RENDERER) : '');
                var m = /ANGLE \((.*)\)$/.exec(raw || ''), name = raw || 'Unknown';
                if (m) { var parts = m[1].split(', '); name = parts.length > 1 ? parts[1] : parts[0]; }
                name = name.replace(/\s*(Direct3D\d*|OpenGL).*$/i, '').replace(/\s*vs_\d_\d.*$/i, '').replace(/\(0x[0-9a-f]+\)/ig, '').trim();
                sys.gpu = name || 'Unknown';
            } catch (e) { sys.gpu = 'Unknown'; }
            try { if (navigator.getBattery) navigator.getBattery().then(function (b) { sys.bat = b; }); } catch (e) {}
        }
    }
    var SYS_ROWS = [['fps', 'FPS'], ['frame', 'Frame time'], ['lag', 'Main thread'], ['mem', 'Memory'], ['cpu', 'CPU'], ['gpu', 'GPU'], ['bat', 'Battery'], ['net', 'Network'], ['scr', 'Screen'], ['up', 'Uptime']];
    function sysValue(k) {
        var n;
        if (k === 'fps') return String(sys.fps || '--');
        if (k === 'frame') return sys.fps ? (1000 / sys.fps).toFixed(1) + ' ms' : '--';
        if (k === 'lag') return sys.lag + ' ms';
        if (k === 'mem') {
            var pm = performance.memory, dm = navigator.deviceMemory;
            if (pm) return Math.round(pm.usedJSHeapSize / 1048576) + ' MB used' + (dm ? ' of ' + dm + '+ GB' : '');
            return dm ? dm + '+ GB' : 'n/a';
        }
        if (k === 'cpu') return navigator.hardwareConcurrency ? navigator.hardwareConcurrency + ' threads' : 'n/a';
        if (k === 'gpu') return sys.gpu || '...';
        if (k === 'bat') return sys.bat ? Math.round(sys.bat.level * 100) + '%' + (sys.bat.charging ? ' charging' : '') : 'n/a';
        if (k === 'net') {
            var c = navigator.connection; if (!c) return navigator.onLine ? 'online' : 'offline';
            return (navigator.onLine ? '' : 'offline ') + (c.effectiveType || '').toUpperCase() + (c.downlink ? ' ' + c.downlink + ' Mbps' : '') + (c.rtt ? ' ' + c.rtt + ' ms' : '');
        }
        if (k === 'scr') return window.innerWidth + '\u00D7' + window.innerHeight + ' @' + (window.devicePixelRatio || 1) + 'x';
        if (k === 'up') { n = Math.floor(performance.now() / 1000); var hh = Math.floor(n / 3600), mm = Math.floor(n % 3600 / 60); return (hh ? hh + 'h ' : '') + mm + 'm ' + (n % 60) + 's'; }
        return '';
    }
    function drawSpark(cv, hist) {
        var cx = cv.getContext('2d'), W = cv.width, H = cv.height;
        cx.clearRect(0, 0, W, H);
        if (hist.length < 2) return;
        var mx = Math.max(60, Math.max.apply(null, hist)), col = getComputedStyle(cv).color || '#fff';
        cx.strokeStyle = col; cx.lineWidth = 2; cx.lineJoin = 'round'; cx.beginPath();
        hist.forEach(function (v, i) { var x = i / (40 - 1) * W + (40 - hist.length) / (40 - 1) * 0, y = H - 2 - (v / mx) * (H - 4); i ? cx.lineTo(x, y) : cx.moveTo(x, y); });
        cx.stroke();
    }
    function fillSys(w, body) {
        sysStart();
        var shown = SYS_ROWS.filter(function (r) { return w.o.show && w.o.show[r[0]]; });
        var key = shown.map(function (r) { return r[0]; }).join(',');
        var box = body.querySelector('.wg-sys');
        if (!box || w._sysKey !== key) {
            body.textContent = '';
            box = h('div', 'wg-sys');
            shown.forEach(function (r) {
                var row = h('div', 'wg-sys-row' + (r[0] === 'fps' ? ' big' : '')); row.dataset.k = r[0];
                row.appendChild(h('span', 'wg-sys-l', r[1]));
                row.appendChild(h('span', 'wg-sys-v', ''));
                if (r[0] === 'fps') { var cv = h('canvas', 'wg-sys-g'); cv.width = 160; cv.height = 28; row.appendChild(cv); }
                box.appendChild(row);
            });
            if (!shown.length) box.appendChild(h('div', 'wg-empty', 'Pick some stats in the editor'));
            body.appendChild(box); w._sysKey = key;
        }
        box.querySelectorAll('.wg-sys-row').forEach(function (row) {
            var v = row.querySelector('.wg-sys-v'), t = sysValue(row.dataset.k);
            if (v.textContent !== t) v.textContent = t;
            var g = row.querySelector('canvas'); if (g) drawSpark(g, sys.hist);
        });
    }
    function tickSys() {
        var now = performance.now();
        if (sys.tickAt) sys.lag = Math.max(0, Math.round(now - sys.tickAt - 1000));
        sys.tickAt = now;
        tickN2++;
        widgets.forEach(function (w) {
            if (w.type === 'sysinfo') fillSys(w, els[w.id] && els[w.id].querySelector('.wg-body'));
            if (w.type === 'ticker' && tickN2 % 15 === 0) tkLoad(w, false);
        });
    }
    var tickN2 = 0;

    /* ---------- crypto and stock ticker ---------- */
    var CG = { btc: 'bitcoin', eth: 'ethereum', sol: 'solana', doge: 'dogecoin', xrp: 'ripple', ada: 'cardano', bnb: 'binancecoin', ltc: 'litecoin', dot: 'polkadot', avax: 'avalanche-2', matic: 'matic-network', link: 'chainlink', shib: 'shiba-inu', trx: 'tron', atom: 'cosmos', xmr: 'monero', usdt: 'tether', usdc: 'usd-coin', ton: 'the-open-network', near: 'near', bch: 'bitcoin-cash', xlm: 'stellar', uni: 'uniswap', etc: 'ethereum-classic', pepe: 'pepe', sui: 'sui', apt: 'aptos', arb: 'arbitrum', op: 'optimism', fil: 'filecoin', hbar: 'hedera-hashgraph', algo: 'algorand', icp: 'internet-computer', vet: 'vechain', sand: 'the-sandbox', mana: 'decentraland', cro: 'crypto-com-chain', aave: 'aave', xtz: 'tezos', eos: 'eos', theta: 'theta-token' };
    function tkParse(o) {
        return (o.symbols || '').split(/[\s,;]+/).filter(Boolean).slice(0, 12).map(function (raw) {
            var forced = raw.charAt(0) === '$', sym = raw.replace(/^\$/, '').toUpperCase(), lc = sym.toLowerCase();
            return CG[lc] && !forced ? { sym: sym, kind: 'c', id: CG[lc] } : { sym: sym, kind: 's' };
        });
    }
    function tkLoad(w, force) {
        var o = w.o;
        if (w._tkBusy) return;
        if (!force && o.cache && Date.now() - o.cache.t < 55000) return;
        if (!force && w._tkRetry && Date.now() < w._tkRetry) return;
        var items = tkParse(o); if (!items.length) { o.cache = null; fillContent(w); return; }
        w._tkBusy = true;
        var data = {}, jobs = [], coins = items.filter(function (i) { return i.kind === 'c'; });
        if (coins.length) {
            var ids = coins.map(function (c) { return c.id; }).join(',');
            jobs.push(fetch('https://api.coingecko.com/api/v3/simple/price?vs_currencies=usd&include_24hr_change=true&ids=' + encodeURIComponent(ids))
                .then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
                .then(function (j) { coins.forEach(function (c) { if (j[c.id]) data[c.sym] = { p: j[c.id].usd, c: j[c.id].usd_24h_change }; }); }));
        }
        if (o.key) items.filter(function (i) { return i.kind === 's'; }).forEach(function (st) {
            jobs.push(fetch('https://finnhub.io/api/v1/quote?symbol=' + encodeURIComponent(st.sym) + '&token=' + encodeURIComponent(o.key))
                .then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
                .then(function (j) { if (j && j.c) data[st.sym] = { p: j.c, c: j.dp }; }));
        });
        Promise.all(jobs.map(function (p) { return p.catch(function () { w._tkErr = true; }); })).then(function () {
            if (Object.keys(data).length) { o.cache = { t: Date.now(), data: data }; w._tkErr = false; save(); w._tkRetry = 0; }
            else w._tkRetry = Date.now() + 60000;
        }).then(function () { w._tkBusy = false; if (els[w.id]) fillContent(w); });
    }
    function tkPrice(p) {
        if (p >= 1000) return '$' + Math.round(p).toLocaleString();
        if (p >= 1) return '$' + p.toFixed(2);
        return '$' + parseFloat(p.toPrecision(3));
    }
    function fillTicker(w, body) {
        var o = w.o, items = tkParse(o);
        var box = body.querySelector('.wg-tk');
        if (!box) {
            body.textContent = ''; box = h('div', 'wg-tk');
            var head = h('div', 'wg-tk-head'); head.appendChild(h('span', 'wg-tk-title', 'Markets')); head.appendChild(h('span', 'wg-tk-time', ''));
            head.title = 'Click to refresh'; head.onclick = function () { tkLoad(w, true); };
            box.appendChild(head); box.appendChild(h('div', 'wg-tk-list')); body.appendChild(box);
            setTimeout(function () { tkLoad(w, false); }, 50);
        }
        var list = box.querySelector('.wg-tk-list'); list.textContent = '';
        var cache = o.cache && o.cache.data || {};
        items.forEach(function (it) {
            var d = cache[it.sym], row = h('div', 'wg-tk-row');
            row.appendChild(h('span', 'wg-tk-sym', it.sym));
            if (d) {
                row.appendChild(h('span', 'wg-tk-p', tkPrice(d.p)));
                var ch = d.c, up = ch >= 0;
                row.appendChild(h('span', 'wg-tk-c ' + (up ? 'up' : 'down'), ch == null || isNaN(ch) ? '' : (up ? '\u25B2 ' : '\u25BC ') + Math.abs(ch).toFixed(2) + '%'));
            } else row.appendChild(h('span', 'wg-tk-p wg-tk-na', it.kind === 's' && !o.key ? 'needs key' : (w._tkBusy ? '...' : '--')));
            list.appendChild(row);
        });
        if (!items.length) list.appendChild(h('div', 'wg-empty', 'Add symbols in the editor'));
        var tm = box.querySelector('.wg-tk-time');
        tm.textContent = w._tkErr && !o.cache ? 'offline' : (o.cache ? new Date(o.cache.t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '');
    }

    /* ---------- quote of the day ---------- */
    var QUOTES = ['The secret of getting ahead is getting started. | Mark Twain', 'It always seems impossible until it is done. | Nelson Mandela', 'Well done is better than well said. | Benjamin Franklin', 'Whether you think you can or you think you cannot, you are right. | Henry Ford', 'Do what you can, with what you have, where you are. | Theodore Roosevelt', 'You miss every shot you do not take. | Wayne Gretzky', 'Small steps every day. ', 'Done is better than perfect. ', 'The best time to start was yesterday. The next best time is now. ', 'Stay curious. '];
    function fillQuote(w, body) {
        var o = w.o, list = (o.quotes || '').split('\n').filter(function (l) { return l.trim(); });
        var box = body.querySelector('.wg-q');
        if (!box) {
            body.textContent = ''; box = h('div', 'wg-q'); box.appendChild(h('div', 'wg-q-t')); box.appendChild(h('div', 'wg-q-a'));
            body.appendChild(box);
            w._tap = function () { if (o.daily === false) { o.idx = (o.idx || 0) + 1; save(); fillQuote(w, body); } };
        }
        var pick = '';
        if (list.length) {
            var d = new Date(), day = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);
            pick = list[(o.daily === false ? (o.idx || 0) : day) % list.length];
        }
        var parts = pick.split('|'), q = (parts[0] || '').trim(), a = (parts[1] || '').trim();
        var t = box.querySelector('.wg-q-t'), au = box.querySelector('.wg-q-a');
        t.textContent = q ? '\u201C' + q + '\u201D' : 'Add some quotes in the editor';
        au.textContent = a ? '\u2014 ' + a : '';
        // longer quotes get smaller text so they still fit
        t.style.fontSize = (q.length > 110 ? 0.72 : q.length > 70 ? 0.86 : q.length > 40 ? 1 : 1.18) + 'em';
    }

    /* ---------- countdown ---------- */
    function fillCountdown(w, body) {
        var o = w.o, box = body.querySelector('.wg-cd');
        if (!box) {
            body.textContent = ''; box = h('div', 'wg-cd');
            box.appendChild(h('div', 'wg-cd-n')); box.appendChild(h('div', 'wg-cd-l')); box.appendChild(h('div', 'wg-cd-t'));
            body.appendChild(box);
        }
        var n = box.querySelector('.wg-cd-n'), l = box.querySelector('.wg-cd-l'), t = box.querySelector('.wg-cd-t');
        var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(o.date || '');
        if (!m) { n.textContent = '--'; l.textContent = 'Pick a date in the editor'; t.textContent = ''; return; }
        var target = new Date(+m[1], +m[2] - 1, +m[3], 0, 0, 0), now = new Date();
        var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        var days = Math.round((target - today) / 864e5), name = o.title || 'Countdown';
        if (days > 0) {
            n.textContent = String(days); l.textContent = (days === 1 ? 'day until ' : 'days until ') + name;
            var ms = target - now, hh = Math.floor(ms / 36e5) % 24, mm = Math.floor(ms / 6e4) % 60, ss = Math.floor(ms / 1000) % 60;
            t.textContent = ('0' + hh).slice(-2) + ':' + ('0' + mm).slice(-2) + ':' + ('0' + ss).slice(-2) + ' left today';
            t.textContent = ('0' + hh).slice(-2) + 'h ' + ('0' + mm).slice(-2) + 'm ' + ('0' + ss).slice(-2) + 's';
        } else if (days === 0) { n.textContent = 'Today'; l.textContent = name; t.textContent = ''; }
        else { n.textContent = String(-days); l.textContent = (days === -1 ? 'day since ' : 'days since ') + name; t.textContent = ''; }
    }

    /* ---------- habit streak ---------- */
    function dayKey(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function streakOf(days) {
        var set = {}; days.forEach(function (k) { set[k] = 1; });
        var d = new Date(), n = 0;
        if (!set[dayKey(d)]) d.setDate(d.getDate() - 1);   // today not done yet does not break it
        while (set[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
        return n;
    }
    function fillHabit(w, body) {
        var o = w.o; if (!o.days) o.days = [];
        body.textContent = '';
        var box = h('div', 'wg-hb'), set = {}; o.days.forEach(function (k) { set[k] = 1; });
        var top = h('div', 'wg-hb-top');
        top.appendChild(h('span', 'wg-hb-n', String(streakOf(o.days))));
        top.appendChild(h('span', 'wg-hb-l', streakOf(o.days) === 1 ? 'day streak' : 'day streak'));
        box.appendChild(top); box.appendChild(h('div', 'wg-hb-t', o.title || 'Habit'));
        var dots = h('div', 'wg-hb-dots'), d = new Date(); d.setDate(d.getDate() - 6);
        for (var i = 0; i < 7; i++) {
            var k = dayKey(d), dot = h('span', 'wg-hb-dot' + (set[k] ? ' on' : '') + (i === 6 ? ' today' : ''));
            dot.title = k; dots.appendChild(dot); d.setDate(d.getDate() + 1);
        }
        box.appendChild(dots);
        var tk = dayKey(new Date()), done = !!set[tk];
        var b = h('button', 'wg-hb-b' + (done ? ' done' : ''), done ? 'Done today' : 'Mark today done'); b.type = 'button';
        b.onclick = function (e) {
            e.stopPropagation();
            if (done) o.days = o.days.filter(function (x) { return x !== tk; }); else o.days.push(tk);
            if (o.days.length > 400) o.days = o.days.slice(-400);
            save(); fillHabit(w, body);
        };
        box.appendChild(b); body.appendChild(box);
    }

    /* ---------- dice and coin ---------- */
    function fillDice(w, body) {
        var o = w.o, box = body.querySelector('.wg-dice');
        if (!box) {
            body.textContent = ''; box = h('div', 'wg-dice'); box.appendChild(h('div', 'wg-dice-v')); box.appendChild(h('div', 'wg-dice-l'));
            body.appendChild(box);
            w._tap = function () { rollDice(w, body); };
        }
        var kinds = { coin: 'Coin', d6: 'D6', d20: 'D20', d100: 'D100' };
        box.querySelector('.wg-dice-v').textContent = o.last || '?';
        box.querySelector('.wg-dice-l').textContent = (kinds[o.kind || 'd6'] || 'D6') + ' - click to roll';
    }
    function rollDice(w, body) {
        var o = w.o, k = o.kind || 'd6', v = body.querySelector('.wg-dice-v'); if (!v || w._rolling) return;
        var out = function () { return k === 'coin' ? (Math.random() < 0.5 ? 'Heads' : 'Tails') : String(1 + Math.floor(Math.random() * ({ d6: 6, d20: 20, d100: 100 }[k] || 6))); };
        w._rolling = true; var n = 0;
        v.classList.add('rolling');
        var iv = setInterval(function () {
            v.textContent = out();
            if (++n > 9) { clearInterval(iv); o.last = out(); v.textContent = o.last; v.classList.remove('rolling'); w._rolling = false; save(); }
        }, 60);
    }

    /* ---------- now playing (reads the Spotify app window) ---------- */
    function spotifyDoc() {
        var f = document.getElementById('frame-term');
        try { return f && f.contentDocument && f.contentDocument.getElementById('pb-title') ? f.contentDocument : null; } catch (e) { return null; }
    }
    function fillNow(w, body) {
        var box = body.querySelector('.wg-np');
        if (!box) {
            body.textContent = ''; box = h('div', 'wg-np');
            box.appendChild(h('div', 'wg-np-art'));
            var info = h('div', 'wg-np-info'); info.appendChild(h('div', 'wg-np-t')); info.appendChild(h('div', 'wg-np-a'));
            var ctl = h('div', 'wg-np-c');
            [['prev', '\u23EE', 'player.prev()'], ['play', '\u25B6', 'player.togglePlay()'], ['next', '\u23ED', 'player.next()']].forEach(function (b) {
                var bt = h('button', 'wg-np-b ' + b[0], b[1]); bt.type = 'button'; bt.setAttribute('aria-label', b[0]);
                bt.onclick = function (e) {
                    e.stopPropagation();
                    var d = spotifyDoc(); if (!d) { if (typeof toggleApp === 'function') toggleApp('term'); return; }
                    var t = d.querySelector('[onclick="' + b[2] + '"]'); if (t) t.click();
                    setTimeout(function () { fillNow(w, body); }, 150);
                };
                ctl.appendChild(bt);
            });
            info.appendChild(ctl);
            var bar = h('div', 'wg-np-bar'); bar.appendChild(h('i')); info.appendChild(bar);
            box.appendChild(info); body.appendChild(box);
            w._tap = function () { if (!spotifyDoc() && typeof toggleApp === 'function') toggleApp('term'); };
        }
        var d = spotifyDoc(), t = box.querySelector('.wg-np-t'), a = box.querySelector('.wg-np-a'), art = box.querySelector('.wg-np-art'), pl = box.querySelector('.wg-np-b.play'), pr = box.querySelector('.wg-np-bar i');
        if (!d) { t.textContent = 'Nothing playing'; a.textContent = 'Click to open Spotify'; art.style.backgroundImage = ''; pl.textContent = '\u25B6'; pr.style.width = '0'; return; }
        var title = d.getElementById('pb-title').innerText, artist = d.getElementById('pb-artist').innerText;
        var bg = d.getElementById('pb-art').style.backgroundImage;
        if (t.textContent !== title) t.textContent = title;
        if (a.textContent !== artist) a.textContent = artist;
        if (art.style.backgroundImage !== bg) art.style.backgroundImage = bg;
        var ic = d.getElementById('main-play-icon'), playing = !!(ic && ic.classList.contains('fa-pause'));
        pl.textContent = playing ? '\u23F8' : '\u25B6';
        var sk = d.getElementById('seek-bar'); pr.style.width = (sk ? Math.max(0, Math.min(100, +sk.value || 0)) : 0) + '%';
    }
    function tickMisc() {
        widgets.forEach(function (w) {
            var el = els[w.id]; if (!el) return;
            var body = el.querySelector('.wg-body'); if (!body) return;
            if (w.type === 'countdown') fillCountdown(w, body);
            else if (w.type === 'nowplaying') fillNow(w, body);
            else if (w.type === 'habit' || w.type === 'quote') {
                var k = new Date().getDate(); if (w._day !== k) { w._day = k; w.type === 'habit' ? fillHabit(w, body) : fillQuote(w, body); }
            }
        });
    }

    /* ---------- widget element ---------- */
    function applyLook(w) {
        var el = els[w.id];
        if (!el) return;
        el.style.left = w.x + 'px';
        el.style.top = w.y + 'px';
        el.style.width = w.w + 'px';
        el.style.height = w.h + 'px';
        el.style.borderRadius = (w.o.radius == null ? 18 : w.o.radius) + 'px';
        el.classList.remove('wg-bg-glass', 'wg-bg-solid', 'wg-bg-none');
        el.classList.add('wg-bg-' + (BG[w.o.bg] ? w.o.bg : 'glass'));
        el.style.color = w.o.color || '';
        el.dataset.type = w.type;
        if (TYPES[w.type].action) el.dataset.action = '1';
    }

    function build(w) {
        var el = h('div', 'widget');
        el.dataset.id = w.id;
        el.tabIndex = 0;
        el.setAttribute('role', 'group');
        el.setAttribute('aria-label', TYPES[w.type].label + ' widget');
        el.style.zIndex = ++topZ;
        el.appendChild(h('div', 'wg-body'));
        var rz = h('div', 'wg-resize'); rz.title = 'Drag to resize';
        el.appendChild(rz);
        layer.appendChild(el);
        els[w.id] = el;
        applyLook(w);
        fillContent(w);
        wire(el, w);
        watchSize(w, el);
        if (w.type === 'image' && w.o.hasImage && !imageUrls[w.id]) {
            getBlob(w.id).then(function (b) { if (b && els[w.id]) { setImageUrl(w.id, b); fillContent(w); } }).catch(function () {
                var body = el.querySelector('.wg-body'); body.textContent = ''; body.appendChild(h('div', 'wg-empty', 'Image not available'));
            });
        }
    }

    function raise(el) { el.style.zIndex = ++topZ; }

    function wire(el, w) {
        // move
        el.addEventListener('pointerdown', function (e) {
            if (e.button !== 0) return;
            if (e.target.closest('button, textarea, input, select, .wg-resize')) return;
            raise(el);
            var sx = e.clientX, sy = e.clientY, ox = w.x, oy = w.y, moved = false;
            el.setPointerCapture(e.pointerId);
            function mv(ev) {
                var dx = ev.clientX - sx, dy = ev.clientY - sy;
                if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
                moved = true;
                el.classList.add('wg-dragging');
                w.x = clamp(ox + dx, 0, Math.max(0, window.innerWidth - w.w));
                w.y = clamp(oy + dy, 0, Math.max(0, window.innerHeight - 40));
                applyLook(w);
            }
            function up() {
                el.removeEventListener('pointermove', mv);
                el.removeEventListener('pointerup', up);
                el.removeEventListener('pointercancel', up);
                el.classList.remove('wg-dragging');
                if (moved) save();
                else if (TYPES[w.type].action) TYPES[w.type].action();
                else if (w._tap) w._tap();
            }
            el.addEventListener('pointermove', mv);
            el.addEventListener('pointerup', up);
            el.addEventListener('pointercancel', up);
        });
        // resize
        var rz = el.querySelector('.wg-resize');
        rz.addEventListener('pointerdown', function (e) {
            if (e.button !== 0) return;
            e.stopPropagation(); e.preventDefault();
            raise(el);
            var sx = e.clientX, sy = e.clientY, ow = w.w, oh = w.h;
            rz.setPointerCapture(e.pointerId);
            function mv(ev) {
                w.w = clamp(ow + ev.clientX - sx, MIN_W, Math.max(MIN_W, window.innerWidth - w.x));
                w.h = clamp(oh + ev.clientY - sy, MIN_H, Math.max(MIN_H, window.innerHeight - w.y));
                applyLook(w);
                if (editingId === w.id) syncEditorSize(w);
            }
            function up() {
                rz.removeEventListener('pointermove', mv);
                rz.removeEventListener('pointerup', up);
                rz.removeEventListener('pointercancel', up);
                save();
            }
            rz.addEventListener('pointermove', mv);
            rz.addEventListener('pointerup', up);
            rz.addEventListener('pointercancel', up);
        });
        el.addEventListener('dblclick', function (e) {
            if (e.target.closest('button, .wg-resize') || TYPES[w.type].action) return;
            openEditor(w.id);
        });
        el.addEventListener('contextmenu', function (e) {
            e.preventDefault(); e.stopPropagation();
            closePopups();
            openMenu(e.clientX, e.clientY, w.id);
        });
        el.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && e.target === el) { if (TYPES[w.type].action) TYPES[w.type].action(); else openEditor(w.id); }
            if (e.key === 'Delete' && e.target === el) removeWidget(w.id);
        });
    }

    /* ---------- add / remove / duplicate ---------- */
    function defaults(type) {
        var o = { bg: 'glass', radius: 18, color: '' };
        if (type === 'clock') { o.h24 = false; o.seconds = false; o.date = true; o.label = ''; }
        if (type === 'calendar') { o.monday = false; }
        if (type === 'text') { o.text = 'Hello \u{1F44B}'; o.size = 24; o.align = 'left'; o.bold = true; o.autofit = true; }
        if (type === 'timer') { o.mode = 'timer'; o.minutes = 10; o.workMin = 25; o.breakMin = 5; o.sound = true; o.run = null; }
        if (type === 'calc') { o.bg = 'glass'; }
        if (type === 'quote') { o.quotes = QUOTES.join('\n'); o.daily = true; o.idx = 0; }
        if (type === 'countdown') { var dd = new Date(Date.now() + 14 * 864e5); o.title = 'Break'; o.date = dd.getFullYear() + '-' + ('0' + (dd.getMonth() + 1)).slice(-2) + '-' + ('0' + dd.getDate()).slice(-2); }
        if (type === 'habit') { o.title = 'Daily habit'; o.days = []; }
        if (type === 'dice') { o.kind = 'd6'; o.last = ''; }
        if (type === 'sysinfo') { o.show = { fps: true, frame: true, lag: true, mem: true, cpu: true, gpu: true, bat: true, net: true, scr: false, up: false }; }
        if (type === 'ticker') { o.symbols = 'btc, eth, sol, doge'; o.key = ''; o.cache = null; }
        if (type === 'weather') { o.city = ''; o.lat = null; o.lon = null; o.unit = ''; o.cache = null; }
        if (type === 'image') { o.fit = 'cover'; o.url = ''; o.hasImage = false; o.bg = 'none'; o.radius = 18; }
        return o;
    }
    function addWidget(type, x, y) {
        if (!TYPES[type]) return null;
        var t = TYPES[type];
        var w = { id: uid(), type: type, x: 0, y: 0, w: t.w, h: t.h, o: defaults(type) };
        w.x = clamp(Math.round(x == null ? lastCtx.x : x), 0, Math.max(0, window.innerWidth - w.w));
        w.y = clamp(Math.round(y == null ? lastCtx.y : y), 0, Math.max(0, window.innerHeight - w.h));
        widgets.push(w);
        build(w);
        save();
        return w;
    }
    function removeWidget(id) {
        var w = find(id);
        if (!w) return;
        widgets.splice(widgets.indexOf(w), 1);
        if (els[id]) { els[id].remove(); delete els[id]; }
        if (imageUrls[id]) { URL.revokeObjectURL(imageUrls[id]); delete imageUrls[id]; }
        delBlob(id);
        if (editingId === id) closeEditor();
        save();
    }
    function duplicateWidget(id) {
        var w = find(id);
        if (!w) return;
        var c = JSON.parse(JSON.stringify(w));
        c.id = uid(); delete c._view; if (c.type === 'timer') c.o.run = null;
        c.x = clamp(w.x + 24, 0, Math.max(0, window.innerWidth - w.w));
        c.y = clamp(w.y + 24, 0, Math.max(0, window.innerHeight - 40));
        widgets.push(c);
        build(c);
        if (c.type === 'image' && w.o.hasImage) {
            getBlob(w.id).then(function (b) { if (b) { putBlob(c.id, b).catch(function () {}); setImageUrl(c.id, b); fillContent(c); } });
        }
        save();
    }

    /* ---------- popups (picker / widget menu) ---------- */
    function placePopup(el, x, y) {
        el.style.display = 'block';
        var r = el.getBoundingClientRect();
        el.style.left = clamp(x, 8, Math.max(8, window.innerWidth - r.width - 8)) + 'px';
        el.style.top = clamp(y, 8, Math.max(8, window.innerHeight - r.height - 8)) + 'px';
    }
    function closePopups() {
        if (menuEl) menuEl.style.display = 'none';
        if (pickerEl) pickerEl.style.display = 'none';
    }
    function menuItem(icon, label, fn, danger) {
        var b = h('button', 'wg-menu-item' + (danger ? ' wg-danger' : ''));
        b.type = 'button';
        b.appendChild(h('i', 'fas ' + icon));
        b.appendChild(h('span', null, label));
        b.onclick = function (e) { e.stopPropagation(); closePopups(); fn(); };
        return b;
    }
    function openMenu(x, y, id) {
        menuEl.textContent = '';
        menuEl.appendChild(menuItem('fa-sliders-h', 'Edit\u2026', function () { openEditor(id); }));
        menuEl.appendChild(menuItem('fa-clone', 'Duplicate', function () { duplicateWidget(id); }));
        menuEl.appendChild(menuItem('fa-layer-group', 'Bring to front', function () { if (els[id]) raise(els[id]); }));
        menuEl.appendChild(menuItem('fa-trash', 'Delete', function () { removeWidget(id); }, true));
        placePopup(menuEl, x, y);
    }
    // Widget gallery: pick a widget from a grid (like the wallpaper menu), then it opens its editor
    var META = {
        clock: ['basics', 'Digital or analog time'], calendar: ['basics', 'A month with today marked'], text: ['basics', 'Notes, checklists and bullet lists'], image: ['basics', 'Show a picture or GIF'],
        timer: ['tools', 'Timer, stopwatch and pomodoro'], calc: ['tools', 'A small calculator'], countdown: ['tools', 'Days until a date'], habit: ['tools', 'Keep a daily streak'], sysinfo: ['tools', 'FPS, memory, GPU and more'],
        weather: ['info', 'Forecast for your city'], ticker: ['info', 'Live crypto and stock prices'], quote: ['info', 'A new quote every day'], nowplaying: ['info', 'Controls for the Spotify app'],
        dice: ['fun', 'Roll a die or flip a coin'], lastgame: ['shortcuts', 'Jump back into your last game'], quickplay: ['shortcuts', 'Quick launch a game'], updatelog: ['shortcuts', 'See what is new']
    };
    var galleryEl = null, galleryCat = 'all', galleryQ = '';
    function renderGallery() {
        var grid = galleryEl.querySelector('.wg-gal-grid'); grid.textContent = '';
        var n = 0;
        Object.keys(TYPES).forEach(function (type) {
            var m = META[type] || ['basics', ''], T = TYPES[type];
            if (galleryCat !== 'all' && m[0] !== galleryCat) return;
            if (galleryQ && (T.label + ' ' + m[1]).toLowerCase().indexOf(galleryQ) < 0) return;
            n++;
            var c = h('button', 'wg-gal-card'); c.type = 'button';
            var ic = h('div', 'wg-gal-ic'); ic.appendChild(h('i', 'fas ' + T.icon)); c.appendChild(ic);
            c.appendChild(h('b', null, T.label)); c.appendChild(h('span', null, m[1]));
            c.onclick = function () {
                closeGallery();
                var w = addWidget(type, lastCtx.x, lastCtx.y);
                if (w) openEditor(w.id);     // choose it, then edit it
            };
            grid.appendChild(c);
        });
        if (!n) grid.appendChild(h('div', 'wg-gal-empty', 'No widgets match that.'));
        galleryEl.querySelectorAll('.wg-gal-chip').forEach(function (b) { b.classList.toggle('on', b.dataset.cat === galleryCat); });
    }
    function closeGallery() { if (!galleryEl) return; if (window.softCloseDialog) softCloseDialog(galleryEl); else { if (galleryEl.close) galleryEl.close(); galleryEl.classList.remove('open'); } }
    function buildGallery() {
        galleryEl = document.createElement('dialog'); galleryEl.id = 'widget-gallery'; galleryEl.className = 'wg-gallery'; galleryEl.setAttribute('aria-label', 'Add a widget');
        var head = h('header', 'wg-gal-head'); head.appendChild(h('h2', null, 'ADD A WIDGET'));
        var x = h('i', 'fas fa-times close-icon'); x.setAttribute('role', 'button'); x.tabIndex = 0; x.onclick = closeGallery; head.appendChild(x);
        galleryEl.appendChild(head);
        var bar = h('div', 'wg-gal-bar'), chips = h('div', 'wg-gal-chips');
        [['all', 'All'], ['basics', 'Basics'], ['tools', 'Tools'], ['info', 'Info'], ['fun', 'Fun'], ['shortcuts', 'Shortcuts']].forEach(function (c) {
            var b = h('button', 'wg-gal-chip', c[1]); b.type = 'button'; b.dataset.cat = c[0];
            b.onclick = function () { galleryCat = c[0]; renderGallery(); }; chips.appendChild(b);
        });
        var q = h('input', 'wg-gal-q'); q.type = 'text'; q.placeholder = 'Search widgets'; q.oninput = function () { galleryQ = q.value.trim().toLowerCase(); renderGallery(); };
        q.onkeydown = function (e) { e.stopPropagation(); };
        bar.appendChild(chips); bar.appendChild(q); galleryEl.appendChild(bar);
        galleryEl.appendChild(h('div', 'wg-gal-grid'));
        galleryEl.addEventListener('click', function (e) { if (e.target === galleryEl) closeGallery(); });
        galleryEl.addEventListener('close', function () { galleryEl.classList.remove('open', 'out'); });
        galleryEl.addEventListener('cancel', function (e) { e.preventDefault(); closeGallery(); });
        document.body.appendChild(galleryEl);
    }
    function openPicker() {
        if (!galleryEl) buildGallery();
        galleryCat = 'all'; galleryQ = ''; galleryEl.querySelector('.wg-gal-q').value = '';
        renderGallery();
        if (galleryEl.showModal) { if (!galleryEl.open) galleryEl.showModal(); } else galleryEl.style.display = 'flex';
        galleryEl.classList.add('open');
    }

    /* ---------- editor panel ---------- */
    function row(labelText, control) {
        var r = h('label', 'wg-row');
        r.appendChild(h('span', 'wg-row-label', labelText));
        r.appendChild(control);
        return r;
    }
    function checkbox(val, cb) {
        var i = h('input'); i.type = 'checkbox'; i.checked = !!val;
        i.onchange = function () { cb(i.checked); };
        return i;
    }
    function select(opts, val, cb) {
        var s = h('select');
        Object.keys(opts).forEach(function (k) { var o = h('option', null, opts[k]); o.value = k; s.appendChild(o); });
        s.value = val;
        s.onchange = function () { cb(s.value); };
        return s;
    }
    function range(min, max, val, cb) {
        var i = h('input'); i.type = 'range'; i.min = min; i.max = max; i.value = val;
        i.oninput = function () { cb(+i.value); };
        return i;
    }
    function numberInput(val, cb) {
        var i = h('input'); i.type = 'number'; i.value = val; i.min = 1;
        i.onchange = function () { cb(+i.value); };
        return i;
    }

    function syncEditorSize(w) {
        if (!editorEl) return;
        var a = editorEl.querySelector('[data-f="w"]'), b = editorEl.querySelector('[data-f="h"]');
        if (a) a.value = Math.round(w.w);
        if (b) b.value = Math.round(w.h);
    }

    function changed(w, relayout) {
        applyLook(w);
        fillContent(w);
        save();
    }

    function openEditor(id) {
        var w = find(id);
        if (!w) return;
        closePopups();
        editingId = id;
        editorEl.textContent = '';
        editorEl.style.display = 'block';
        var head = h('div', 'wg-ed-head');
        head.appendChild(h('div', 'wg-ed-title', 'Edit ' + TYPES[w.type].label.toLowerCase() + ' widget'));
        var x = h('button', 'wg-ed-x', '\u2715'); x.type = 'button'; x.setAttribute('aria-label', 'Close');
        x.onclick = closeEditor;
        head.appendChild(x);
        editorEl.appendChild(head);
        var body = h('div', 'wg-ed-body');
        editorEl.appendChild(body);
        var o = w.o;

        if (w.type === 'clock') {
            var lab = h('input'); lab.type = 'text'; lab.maxLength = 30; lab.placeholder = 'e.g. Home'; lab.value = o.label || '';
            lab.oninput = function () { o.label = lab.value; changed(w); };
            body.appendChild(row('Label', lab));
            body.appendChild(row('24-hour time', checkbox(o.h24, function (v) { o.h24 = v; changed(w); })));
            body.appendChild(row('Show seconds', checkbox(o.seconds, function (v) { o.seconds = v; changed(w); })));
            body.appendChild(row('Show date', checkbox(o.date, function (v) { o.date = v; changed(w); })));
        } else if (w.type === 'calendar') {
            body.appendChild(row('Week starts Monday', checkbox(o.monday, function (v) { o.monday = v; changed(w); })));
        } else if (w.type === 'text') {
            body.appendChild(row('Style', select({ text: 'Plain text', check: 'Checklist', bullets: 'Bullet list' }, o.mode || 'text', function (v) {
                var old = o.mode || 'text'; o.mode = v;
                if (v === 'check' && old !== 'check') o.text = (o.text || '').split('\n').filter(function (l) { return l.trim(); }).map(function (l) { return /^\[( |x|X)\]/.test(l) ? l : '[ ] ' + l; }).join('\n');
                if (v !== 'check' && old === 'check') o.text = (o.text || '').split('\n').map(function (l) { return l.replace(/^\[( |x|X)\]\s?/, ''); }).join('\n');
                changed(w); openEditor(w.id);
            })));
            var ta = h('textarea'); ta.rows = 4; ta.maxLength = 2000; ta.value = o.text || '';
            if ((o.mode || 'text') !== 'text') ta.placeholder = 'One item per line' + (o.mode === 'check' ? '. Start with [x] for done.' : '.');
            ta.oninput = function () { o.text = ta.value; changed(w); };
            body.appendChild(row((o.mode || 'text') === 'text' ? 'Text' : 'Items', ta));
            var sizeRange = range(10, 96, o.size || 24, function (v) { o.size = v; changed(w); });
            sizeRange.disabled = o.autofit !== false;
            body.appendChild(row('Fit text to widget', checkbox(o.autofit !== false, function (v) { o.autofit = v; sizeRange.disabled = v; changed(w); })));
            body.appendChild(row('Size (fit off)', sizeRange));
            body.appendChild(row('Align', select({ left: 'Left', center: 'Center', right: 'Right' }, o.align || 'left', function (v) { o.align = v; changed(w); })));
            body.appendChild(row('Bold', checkbox(o.bold, function (v) { o.bold = v; changed(w); })));
            setTimeout(function () { ta.focus(); ta.select(); }, 30);
        } else if (w.type === 'timer') {
            body.appendChild(row('Mode', select(MODES, o.mode || 'timer', function (v) { setMode(w, v); openEditor(w.id); })));
            if (o.mode === 'timer') body.appendChild(row('Minutes', numberInput(o.minutes || 10, function (v) { o.minutes = clamp(v || 10, 1, 600); w.o.run = null; changed(w); })));
            if (o.mode === 'pomodoro') {
                body.appendChild(row('Focus (min)', numberInput(o.workMin || 25, function (v) { o.workMin = clamp(v || 25, 1, 180); w.o.run = null; changed(w); })));
                body.appendChild(row('Break (min)', numberInput(o.breakMin || 5, function (v) { o.breakMin = clamp(v || 5, 1, 60); w.o.run = null; changed(w); })));
            }
            body.appendChild(row('Sound when done', checkbox(o.sound !== false, function (v) { o.sound = v; save(); })));
        } else if (w.type === 'weather') {
            var city = h('input'); city.type = 'text'; city.maxLength = 60; city.placeholder = 'City, e.g. Tokyo'; city.value = o.city || '';
            var status = h('div', 'wg-ed-note', o.lat == null ? 'Type a city and press Enter.' : 'Showing ' + (o.city || 'your location') + '.');
            function setLoc(l) {
                o.lat = l.lat; o.lon = l.lon; o.city = l.name; o.cache = null; w._err = false; w._retryAt = 0;
                city.value = l.name; status.textContent = 'Showing ' + l.name + '.'; changed(w); wxLoad(w, true);
            }
            function search() {
                var q = city.value.trim(); if (!q) return;
                status.textContent = 'Searching\u2026';
                geocode(q).then(setLoc).catch(function () { status.textContent = 'Could not find that place (or you are offline).'; });
            }
            city.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); search(); } };
            body.appendChild(row('City', city));
            var sb = h('button', 'wg-ed-btn', 'Search'); sb.type = 'button'; sb.onclick = search;
            var gb = h('button', 'wg-ed-btn wg-ed-ghost', 'Use my location'); gb.type = 'button';
            gb.onclick = function () {
                if (!navigator.geolocation) { status.textContent = 'Location is not available in this browser.'; return; }
                status.textContent = 'Asking your browser\u2026';
                navigator.geolocation.getCurrentPosition(function (p) { setLoc({ lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3), name: 'My location' }); },
                    function () { status.textContent = 'Location was blocked. Type a city instead.'; }, { timeout: 10000 });
            };
            var br = h('div', 'wg-row wg-row-wide'); br.appendChild(sb); br.appendChild(gb); body.appendChild(br);
            body.appendChild(status);
            body.appendChild(row('Units', select({ '': 'Automatic', f: 'Fahrenheit', c: 'Celsius' }, o.unit || '', function (v) { o.unit = v; o.cache = null; changed(w); wxLoad(w, true); })));
            setTimeout(function () { if (o.lat == null) city.focus(); }, 30);
        } else if (w.type === 'sysinfo') {
            var labels = { fps: 'FPS (with graph)', frame: 'Frame time', lag: 'Main thread lag', mem: 'Memory', cpu: 'CPU cores', gpu: 'GPU name', bat: 'Battery', net: 'Network', scr: 'Screen size', up: 'Uptime' };
            Object.keys(labels).forEach(function (k) {
                body.appendChild(row(labels[k], checkbox(o.show[k], function (v) { o.show[k] = v; w._sysKey = ''; changed(w); })));
            });
            body.appendChild(h('div', 'wg-ed-note', 'Browsers do not share real GPU or CPU load or temperature, so this shows what they do share.'));
        } else if (w.type === 'quote') {
            var qa = h('textarea'); qa.rows = 6; qa.maxLength = 4000; qa.value = o.quotes || '';
            qa.placeholder = 'One per line. Use | for the author, like: Stay hungry | Steve Jobs';
            qa.oninput = function () { o.quotes = qa.value; changed(w); };
            body.appendChild(row('Quotes', qa));
            body.appendChild(row('New one every day', checkbox(o.daily !== false, function (v) { o.daily = v; changed(w); })));
            body.appendChild(h('div', 'wg-ed-note', 'When the daily switch is off, click the widget to see the next quote.'));
        } else if (w.type === 'countdown') {
            var ct = h('input'); ct.type = 'text'; ct.maxLength = 30; ct.value = o.title || '';
            ct.oninput = function () { o.title = ct.value; changed(w); };
            body.appendChild(row('Name', ct));
            var cd = h('input'); cd.type = 'date'; cd.value = o.date || '';
            cd.onchange = function () { o.date = cd.value; changed(w); };
            body.appendChild(row('Date', cd));
        } else if (w.type === 'habit') {
            var ht = h('input'); ht.type = 'text'; ht.maxLength = 30; ht.value = o.title || '';
            ht.oninput = function () { o.title = ht.value; changed(w); };
            body.appendChild(row('Habit', ht));
            var rs = h('button', 'wg-btn', 'Reset streak'); rs.type = 'button';
            rs.onclick = function () { o.days = []; changed(w); };
            body.appendChild(row('History', rs));
        } else if (w.type === 'dice') {
            body.appendChild(row('Roll', select({ coin: 'Coin flip', d6: 'Six sided die', d20: 'Twenty sided die', d100: 'Percent (1 to 100)' }, o.kind || 'd6', function (v) { o.kind = v; o.last = ''; changed(w); })));
        } else if (w.type === 'ticker') {
            var sy = h('input'); sy.type = 'text'; sy.maxLength = 120; sy.placeholder = 'btc, eth, sol, AAPL'; sy.value = o.symbols || '';
            sy.onchange = function () { o.symbols = sy.value; o.cache = null; changed(w); tkLoad(w, true); };
            body.appendChild(row('Symbols', sy));
            var ky = h('input'); ky.type = 'password'; ky.maxLength = 80; ky.placeholder = 'optional, for stocks'; ky.value = o.key || '';
            ky.onchange = function () { o.key = ky.value.trim(); o.cache = null; changed(w); tkLoad(w, true); };
            body.appendChild(row('Stock key', ky));
            body.appendChild(h('div', 'wg-ed-note', 'Crypto works as is (btc, eth, sol, doge, xrp, ada and more). Stocks need a free key from finnhub.io. Put a $ in front of a stock that looks like a coin, like $LINK.'));
        } else if (w.type === 'image') {
            var file = h('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
            var pick = h('button', 'wg-ed-btn', o.hasImage || o.url ? 'Change image\u2026' : 'Choose image\u2026'); pick.type = 'button';
            pick.onclick = function () { file.click(); };
            file.onchange = function () { if (file.files && file.files[0]) importImage(w, file.files[0], pick); file.value = ''; };
            var pr = h('div', 'wg-row wg-row-wide'); pr.appendChild(pick); pr.appendChild(file);
            body.appendChild(pr);
            var url = h('input'); url.type = 'text'; url.placeholder = 'https://\u2026 (optional)'; url.value = o.url || '';
            url.onchange = function () {
                var v = url.value.trim();
                if (v && !/^https?:\/\//i.test(v)) { url.value = ''; v = ''; }
                o.url = v; changed(w);
            };
            body.appendChild(row('Or image link', url));
            body.appendChild(row('Fit', select({ cover: 'Fill (crop)', contain: 'Fit inside', fill: 'Stretch' }, o.fit || 'cover', function (v) { o.fit = v; changed(w); })));
            var rm = h('button', 'wg-ed-btn wg-ed-ghost', 'Remove image'); rm.type = 'button';
            rm.onclick = function () {
                o.hasImage = false; o.url = ''; url.value = '';
                if (imageUrls[w.id]) { URL.revokeObjectURL(imageUrls[w.id]); delete imageUrls[w.id]; }
                delBlob(w.id); changed(w); pick.textContent = 'Choose image\u2026';
            };
            var rr = h('div', 'wg-row wg-row-wide'); rr.appendChild(rm); body.appendChild(rr);
        }

        body.appendChild(h('div', 'wg-ed-sep'));
        body.appendChild(row('Background', select(BG, o.bg || 'glass', function (v) { o.bg = v; changed(w); })));
        body.appendChild(row('Corners', range(0, 48, o.radius == null ? 18 : o.radius, function (v) { o.radius = v; changed(w); })));
        var col = h('input'); col.type = 'color'; col.value = o.color || '#ffffff';
        col.oninput = function () { o.color = col.value; changed(w); };
        var colWrap = h('span', 'wg-color');
        colWrap.appendChild(col);
        var auto = h('button', 'wg-ed-btn wg-ed-ghost wg-small', 'Auto'); auto.type = 'button';
        auto.onclick = function (e) { e.preventDefault(); o.color = ''; changed(w); };
        colWrap.appendChild(auto);
        body.appendChild(row('Text color', colWrap));
        var wi = numberInput(Math.round(w.w), function (v) { w.w = clamp(v || w.w, MIN_W, 2000); changed(w); });
        wi.dataset.f = 'w';
        var hi = numberInput(Math.round(w.h), function (v) { w.h = clamp(v || w.h, MIN_H, 2000); changed(w); });
        hi.dataset.f = 'h';
        var sz = h('span', 'wg-size'); sz.appendChild(wi); sz.appendChild(h('span', null, '\u00D7')); sz.appendChild(hi);
        body.appendChild(row('Size (px)', sz));

        var foot = h('div', 'wg-ed-foot');
        var del = h('button', 'wg-ed-btn wg-ed-danger', 'Delete'); del.type = 'button';
        del.onclick = function () { removeWidget(w.id); };
        var done = h('button', 'wg-ed-btn wg-ed-primary', 'Done'); done.type = 'button';
        done.onclick = closeEditor;
        foot.appendChild(del); foot.appendChild(done);
        editorEl.appendChild(foot);
        if (els[id]) els[id].classList.add('wg-editing');
    }

    function closeEditor() {
        if (editingId && els[editingId]) els[editingId].classList.remove('wg-editing');
        editingId = null;
        if (editorEl) { editorEl.style.display = 'none'; editorEl.textContent = ''; }
    }

    function importImage(w, file, btn) {
        if (file.size > 30 * 1024 * 1024) { alert('That image is bigger than 30 MB. Pick a smaller one.'); return; }
        canDecode(file).then(function (ok) {
            if (!ok) { alert('That file could not be read as an image.'); return; }
            setImageUrl(w.id, file);
            w.o.hasImage = true; w.o.url = '';
            var urlBox = editorEl && editorEl.querySelector('input[type="text"]');
            if (btn) btn.textContent = 'Change image\u2026';
            changed(w);
            putBlob(w.id, file).catch(function () {
                alert('This browser would not save the image, so it will be gone after you close the tab.');
            });
        });
    }

    /* ---------- clock tick ---------- */
    var tickN = 0;
    function tick() {
        var today = new Date().toDateString();
        tickN++;
        widgets.forEach(function (w) {
            if (w.type === 'clock') fillContent(w);
            if (TYPES[w.type].card && tickN % 5 === 0) fillContent(w);
            if (w.type === 'weather' && tickN % 20 === 0) wxLoad(w, false);
            if (w.type === 'calendar' && w._day !== today) { w._day = today; w._view = null; fillContent(w); }
        });
    }

    /* ---------- init ---------- */
    function init() {
        layer = document.createElement('div');
        layer.id = 'widgets-layer';
        document.body.appendChild(layer);
        menuEl = h('div', 'wg-popup wg-menu'); menuEl.id = 'wg-menu';
        pickerEl = h('div', 'wg-popup wg-picker'); pickerEl.id = 'wg-picker';
        editorEl = h('div', 'wg-popup wg-editor'); editorEl.id = 'wg-editor';
        [menuEl, pickerEl, editorEl].forEach(function (e) { e.style.display = 'none'; document.body.appendChild(e); });
        menuEl.setAttribute('role', 'menu');
        editorEl.setAttribute('role', 'dialog'); editorEl.setAttribute('aria-label', 'Edit widget');

        load();
        widgets.forEach(build);

        // remember where the desktop was right-clicked so "Add Widget" drops it there
        document.addEventListener('contextmenu', function (e) { lastCtx = { x: e.clientX, y: e.clientY }; }, true);
        document.addEventListener('pointerdown', function (e) {
            if (!e.target.closest('.wg-popup')) closePopups();
        }, true);
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') { closePopups(); if (editingId) closeEditor(); }
        });
        window.addEventListener('resize', function () {
            widgets.forEach(function (w) {
                w.x = clamp(w.x, 0, Math.max(0, window.innerWidth - w.w));
                w.y = clamp(w.y, 0, Math.max(0, window.innerHeight - 40));
                applyLook(w);
            });
        });
        setInterval(tick, 1000);
        setInterval(tickTimers, 200);
        setInterval(tickSys, 1000);
        setInterval(tickMisc, 1000);
    }

    window.Widgets = {
        add: addWidget,
        openPicker: function () { openPicker(lastCtx.x, lastCtx.y); },
        list: function () { return widgets; },
        remove: removeWidget,
        edit: openEditor,
        _closeEditor: closeEditor
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
