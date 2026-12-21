var _SYSTEM_PATHS = ["C:/Windows/System32/kernel32.dll", "/var/www/html/cine-os/", "https://cine-os.local/api/v1/auth"];
var _devBuildVer = "3.0.1";

var APPS = {
    'cine': {title: 'Geometry Dash', path: 'script/Apps/Cine/index.html', icon: 'https://cdn.phototourl.com/member/2026-10-20-746f34d6-2390-49a7-93a2-ff0c78257028.png', pinned: true},
    'term': {title: 'Spotify', path: 'script/Apps/Spotify/index.html', icon: 'https://cdn.pixabay.com/photo/2016/10/22/00/15/spotify-1759471_1280.jpg', pinned: true},
    'files': {title: 'PS5 Emu', path: 'script/Apps/Ps5/index.html', icon: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ-OeL_be7RFaoHi3PswkuAR5XcMgBNRDynsg&s', pinned: true},
    'web': {title: 'Flamed Lite', path: 'script/Apps/Web/index.html', icon: 'https://cdn.phototourl.com/anon/2026-12-17-c15da27b-eaba-4d54-b999-a284cbbba1e4.png', pinned: true},
    'settings': {title: 'CONFIG', internal: true, icon: 'https://cdn.phototourl.com/member/2026-09-25-77b6be6d-96fd-4443-aa86-87e445ca7471.png', pinned: true},
    'discord': {title: 'Gorilla Tag', path: 'script/Apps/Discord/index.html', icon: 'https://cdn.phototourl.com/anon/2026-12-04-acd60d0e-2a6b-4aaf-9824-023829cff80f.png', pinned: false},
    'roblox': {title: 'DESYNC', path: 'script/Apps/Roblox/index.html', icon: 'https://cdn.phototourl.com/member/2026-10-29-5fe19e38-b375-49c3-a133-62d021949632.png', pinned: false},
    'android': {title: 'Deltarune 1-5', path: 'script/Apps/Android/index.html', icon: 'https://cdn.phototourl.com/member/2026-09-24-a0fae82e-6659-44d0-bcde-fc596af49347.png', pinned: false},
    'ciniai': {title: 'EaglerCraft', path: 'script/Apps/Cini/index.html', icon: 'https://cdn.phototourl.com/member/2026-09-24-d47cf00b-8916-43b4-b88b-7c00eb5b236a.png', pinned: false},
    'VM': {title: 'Youtube', path: 'script/Apps/VM/index.html', icon: 'https://cdn.phototourl.com/member/2026-09-25-3c4a1e92-b357-47f4-80fc-7d0cc933285c.png', pinned: false},
    'crunchyroll': {title: 'Calculator', path: 'script/Apps/Crunchy/index.html', icon: 'https://cdn.phototourl.com/member/2026-10-06-2fcd7969-6a98-4a22-b42b-21f57cd21489.png', pinned: false},
    'Geforce': {title: 'Rook', path: 'script/Apps/Geforce/index.html', icon: 'https://cdn.phototourl.com/anon/2026-12-14-9ae22418-40ff-4e1d-8315-7aefefb00784.png', pinned: false},
    'Fern': {title: 'Fern', path: 'script/Apps/Fern/index.html', icon: 'https://cdn.phototourl.com/member/2026-11-10-8d1c6ac0-3e66-441f-8541-7250477c308a.png', pinned: false},
    'RocketL': {title: 'Gilla', path: 'script/Apps/RocketL/index.html', icon: 'https://cdn.phototourl.com/anon/2026-12-11-167344e5-6bbd-463d-9309-6782227baad4.png', pinned: false},
    'Xbox': {title: 'Cherri', path: 'script/Apps/Xbox/index.html', icon: 'https://cdn.phototourl.com/anon/2026-12-14-7f85a788-ee02-4add-8e7c-928834522b2e.png', pinned: false},};

var savedPins = localStorage.getItem('c_pins_v2');
if(savedPins) {
    let p = JSON.parse(savedPins);
    for(let k in p) {
        if(APPS[k]) APPS[k].pinned = p[k];
    }
}

// order of the pinned apps on the taskbar (drag them to rearrange)
var dockOrder = [];
try { dockOrder = JSON.parse(localStorage.getItem('c_dock_order') || '[]') || []; } catch(e) { dockOrder = []; }
function pinnedInOrder() {
    let ids = Object.keys(APPS).filter(function(k) { return APPS[k].pinned; });
    return ids.sort(function(a, b) {
        let ia = dockOrder.indexOf(a), ib = dockOrder.indexOf(b);
        if(ia < 0) ia = 999 + ids.indexOf(a);
        if(ib < 0) ib = 999 + ids.indexOf(b);
        return ia - ib;
    });
}
function moveDockApp(id, x, atOverride) {
    let order = pinnedInOrder().filter(function(k) { return k !== id; });
    let items = Array.prototype.slice.call(document.querySelectorAll('#dock-container .dock-item[data-id]')).filter(function(el) { return el.dataset.id !== id && APPS[el.dataset.id] && APPS[el.dataset.id].pinned; });
    let at = order.length;
    if(typeof atOverride === 'number') at = Math.min(atOverride, order.length);
    else for(let i = 0; i < items.length; i++) {
        let r = items[i].getBoundingClientRect();
        if(x < r.left + r.width / 2) { at = order.indexOf(items[i].dataset.id); break; }
    }
    order.splice(at, 0, id);
    dockOrder = order;
    localStorage.setItem('c_dock_order', JSON.stringify(dockOrder));
    renderUI();
    if(typeof syncDockDots === 'function') syncDockDots();
}

function syncPins() {
    let obj = {};
    for(let k in APPS) obj[k] = APPS[k].pinned;
    localStorage.setItem('c_pins_v2', JSON.stringify(obj));
}

var wallpaperRegistry = {
    "Default": {id: "Default", name: "Snake Skeleton", url: "Videos/default.mp4", locked: false},
    "green": {id: "green", name: "Green Anime", url: "Videos/green.mp4", locked: false},
    "33A56": {id: "hunt_trait", name: "Hunt Showdown", url: "Videos/33A56.mp4", locked: true},
    "45E33": {id: "45E33", name: "45E33", url: "Videos/45E33.mp4", locked: false},
    "55Cine": {id: "55Cine", name: "Cine 55", url: "Videos/55Cine.PNG", locked: false},
    "99Med": {id: "99Med", name: "99 Med", url: "Videos/99Med.mp4", locked: false},
    "Brother": {id: "Brother", name: "Brother", url: "Videos/Brother.mp4", locked: false},
    "F-1": {id: "F-1", name: "F-1 Formula", url: "Videos/F-1.mp4", locked: false},
    "Gojo-Sukuna": {id: "Gojo-Sukuna", name: "Gojo vs Sukuna", url: "Videos/Gojo-Sukuna.mp4", locked: false},
    "Hunt": {id: "Hunt", name: "Hunt Showdown 2", url: "Videos/Hunt.mp4", locked: false},
    "cherryblossom": {id: "cherryblossom", name: "Minecraft 01", url: "Videos/cherryblossom.png", locked: false},
    "Minecraft02": {id: "Minecraft02", name: "Minecraft 02", url: "Videos/Minecraft02.mp4", locked: false},
    "Minecraftchill": {id: "Minecraft03", name: "Minecraft 03", url: "Videos/Minecraft03.mp4", locked: false},
    "snowfall": {id: "snowfall", name: "Snowfall", url: "Videos/snowfall.mp4", locked: false},
    "Skello": {id: "Skello", name: "Skello", url: "Videos/Skello.MP4", locked: false},
    "SnowFox": {id: "SnowFox", name: "Snow Fox", url: "Videos/SnowFox.mp4", locked: false},
    "Supra": {id: "Supra", name: "Supra Drift", url: "Videos/Supra.PNG", locked: false},
    "Yuji52": {id: "Yuji52", name: "Yuji 52", url: "Videos/Yuji52.mp4", locked: false},
    "sukuna-fire": {id: "sukuna-fire", name: "Sukuna Fire", url: "Videos/sukuna-fire.mp4", locked: false},
    "CozyFox": {id: "CozyFox", name: "Cozy Fox", url: "Videos/CozyFox.mp4", locked: false},
    "RainyCity": {id: "RainyCity", name: "Rainy City", url: "Videos/RainyCity.mp4", locked: false},
    "Gojo": {id: "Gojo", name: "Gojo", url: "Videos/Gojo.mp4", locked: false},
    "BlackHole": {id: "BlackHole", name: "Black Hole", url: "Videos/BlackHole.mp4", locked: false},
    "Yuta": {id: "Yuta", name: "Yuta", url: "Videos/Yuta.mp4", locked: false},
    "Desktop": {id: "Desktop", name: "Desktop Lines", url: "Videos/Desktop.mp4", locked: false},
    "minimalistic": {id: "minimalistic", name: "Minimal", url: "Videos/minimalistic.png", locked: false},
    "whitespace": {id: "whitespace", name: "Whitespace", url: "Videos/whitespace.png", locked: false},
    "city": {id: "city", name: "City", url: "Videos/city.png", locked: false},
    "windowswallpaper": {id: "windowswallpaper", name: "Windows", url: "Videos/windowswallpaper.png", locked: false},
    "frutiger": {id: "frutiger", name: "Frutiger Aero", url: "Videos/frutiger.png", locked: false},
    "artic": {id: "artic", name: "Artic", url: "Videos/artic.png", locked: false}
};

var sysConfig = JSON.parse(localStorage.getItem('cine_sys_config')) || {};
if(sysConfig.optBg === undefined) sysConfig.optBg = false;
if(sysConfig.shortBoot === undefined) sysConfig.shortBoot = false;
if(sysConfig.wpLoop === undefined) sysConfig.wpLoop = true;
// One-time switch: looping wallpapers became the default, so turn it on for people who still have the old default saved.
if(!sysConfig.wpLoopDefaultV2) { sysConfig.wpLoop = true; sysConfig.wpLoopDefaultV2 = true; try { localStorage.setItem('cine_sys_config', JSON.stringify(sysConfig)); } catch(e) {} }
if(sysConfig.showFps === undefined) sysConfig.showFps = false;
// custom cursor defaults
if(sysConfig.cursorOn === undefined) sysConfig.cursorOn = true;
if(!sysConfig.cursorStyle) sysConfig.cursorStyle = 'arrow';
if(sysConfig.cursorColor === undefined) sysConfig.cursorColor = '';
if(!sysConfig.cursorSize) sysConfig.cursorSize = 30;
if(sysConfig.cursorSmooth === undefined) sysConfig.cursorSmooth = 45;
if(!sysConfig.cursorTrailMode) sysConfig.cursorTrailMode = sysConfig.cursorTrail ? 'dots' : 'off';
if(!sysConfig.cursorTrailLen) sysConfig.cursorTrailLen = 30;
if(!sysConfig.cursorTrailSize) sysConfig.cursorTrailSize = 50;
if(sysConfig.cursorTrailColor === undefined) sysConfig.cursorTrailColor = '';
if(sysConfig.cursorHover === undefined) sysConfig.cursorHover = true;
if(sysConfig.cursorClick === undefined) sysConfig.cursorClick = true;
if(sysConfig.homeDay === undefined) sysConfig.homeDay = true;
if(sysConfig.homeDate === undefined) sysConfig.homeDate = false;
if(sysConfig.homeDateFmt === undefined) sysConfig.homeDateFmt = 'monthday';
if(sysConfig.homeTime === undefined) sysConfig.homeTime = false;
if(sysConfig.homeTimeFmt === undefined) sysConfig.homeTimeFmt = '12';
if(!sysConfig.winAnim) sysConfig.winAnim = 'pop';
if(sysConfig.winSpeed === undefined) sysConfig.winSpeed = 100;
if(!sysConfig.lockAnim) sysConfig.lockAnim = 'track';
if(sysConfig.lockLine === undefined) sysConfig.lockLine = false;
if(sysConfig.lockDay === undefined) sysConfig.lockDay = true;
if(sysConfig.lockDate === undefined) sysConfig.lockDate = true;
if(sysConfig.lockDateFmt === undefined) sysConfig.lockDateFmt = 'long';
if(sysConfig.lockTime === undefined) sysConfig.lockTime = true;
if(sysConfig.lockTimeFmt === undefined) sysConfig.lockTimeFmt = '24';
if(sysConfig.lockDash === undefined) sysConfig.lockDash = true;
if(sysConfig.cursorAccel === undefined) sysConfig.cursorAccel = 100;
if(sysConfig.cursorMaxSpeed === undefined) sysConfig.cursorMaxSpeed = 0;
if(sysConfig.cursorIdle === undefined) sysConfig.cursorIdle = 0;
// vibes
if(sysConfig.vibeFx === undefined) sysConfig.vibeFx = 'snow';
if(sysConfig.vibeFxAmount === undefined) sysConfig.vibeFxAmount = 40;
if(sysConfig.vibeParallax === undefined) sysConfig.vibeParallax = false;
if(sysConfig.vibeParallaxAmt === undefined) sysConfig.vibeParallaxAmt = 40;
if(!sysConfig.fontStyle) sysConfig.fontStyle = 'default';
applyFpsVisibility();
if(['shiny','glass','legacy'].indexOf(sysConfig.taskbarStyle) < 0) sysConfig.taskbarStyle = 'shiny';
function applyDockLen() {
    var v = sysConfig.dockLen; if(v === undefined) v = 0;
    var dk = document.getElementById('dock-container');
    if(dk) dk.style.setProperty('--dock-len', v + 'vw');
    document.documentElement.classList.toggle('dock-long', v > 0);
}
function applyTaskbarStyle() {
    var d = document.getElementById('dock-container');
    if(!d) return;
    d.classList.remove('tb-shiny', 'tb-glass', 'tb-legacy');
    d.classList.add('tb-' + sysConfig.taskbarStyle);
    // the sidebar cards follow the same style
    var h = document.documentElement;
    h.classList.remove('ui-shiny', 'ui-glass', 'ui-legacy');
    h.classList.add('ui-' + sysConfig.taskbarStyle);
}
applyTaskbarStyle();
applyDockLen();
if(['dark','light','auto'].indexOf(sysConfig.theme) < 0) sysConfig.theme = 'dark';
// Dark / Light / Match system. data-theme on <html> always holds the resolved value.
function applyTheme() {
    var t = sysConfig.theme;
    if(t === 'auto') t = (window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', t === 'light' ? 'light' : 'dark');
    // keep an open Settings window in step
    try {
        var f = document.querySelector('#win-settings iframe');
        if(f && f.contentDocument) f.contentDocument.documentElement.setAttribute('data-theme', document.documentElement.getAttribute('data-theme'));
    } catch(e) {}
}
applyTheme();
if(window.matchMedia) {
    var themeMq = matchMedia('(prefers-color-scheme: light)');
    var onThemeMq = function() { if(sysConfig.theme === 'auto') applyTheme(); };
    if(themeMq.addEventListener) themeMq.addEventListener('change', onThemeMq); else if(themeMq.addListener) themeMq.addListener(onThemeMq);
}
if(sysConfig.idleLock === undefined) sysConfig.idleLock = false; 
if(sysConfig.redirectConfirm === undefined) sysConfig.redirectConfirm = false; 
if(!sysConfig.panicKey) sysConfig.panicKey = '`';
if(!sysConfig.homeWallpaper) sysConfig.homeWallpaper = 'snowfall';
if(!sysConfig.lockWallpaper) sysConfig.lockWallpaper = 'green';
if(!sysConfig.cloak) sysConfig.cloak = 'none';

// The low-FPS protection pauses backgrounds for this visit only. While it is the
// reason optBg is on, never write that to storage, or every later visit would
// start with frozen wallpapers.
var autoOptActive = false;
function saveSysConfig() {
    let toSave = Object.assign({}, sysConfig);
    if(autoOptActive) toSave.optBg = false;
    localStorage.setItem('cine_sys_config', JSON.stringify(toSave));
}

window.updateSysSetting = function(key, value) {
    sysConfig[key] = value;
    if(key === 'optBg') autoOptActive = false; // the user chose this value themselves
    saveSysConfig();
    if(key === 'optBg') applySystemSettings();
    if(key === 'showFps') applyFpsVisibility();
    if(key === 'taskbarStyle') applyTaskbarStyle();
    if(key === 'dockLen') applyDockLen();
    if(key === 'theme') applyTheme();
    if(key.indexOf('cursor') === 0 && window.applyCursor) window.applyCursor();
    if(key === 'wpLoop') updateWallpaperLoop();
    if(key.indexOf('lock') === 0 || key.indexOf('home') === 0) updateClock();
    if(key.indexOf('win') === 0 || key.indexOf('lock') === 0) applyLook();
    if((key.indexOf('vibe') === 0 || key === 'fontStyle') && window.applyVibes) window.applyVibes();
};

var cloaks = {
    none: {title: "Cine-OS", icon: "https://cdn.phototourl.com/anon/2026-12-17-9e1880d2-4e83-41e8-a2f2-06c299748d8d.jpg"},
    google: {title: "Google", icon: "https://www.google.com/favicon.ico"},
    drive: {title: "My Drive - Google Drive", icon: "https://ssl.gstatic.com/images/branding/product/1x/drive_2020q4_32dp.png"},
    canvas: {title: "Dashboard", icon: "https://du11hjcvx0uqb.cloudfront.net/br/dist/images/favicon-e10d657a73.ico"},
    classroom: {title: "Classes", icon: "https://ssl.gstatic.com/classroom/favicon.png"}
};

window.updateCloak = function(key) {
    sysConfig.cloak = key;
    saveSysConfig();
    applyCloak();
};

function applyCloak() {
    var k = sysConfig.cloak || 'none';
    var sel = cloaks[k];
    var icons = document.querySelectorAll("link[rel*='icon']");
    for(var i=0; i<icons.length; i++) icons[i].remove();
    
    if(sel && k !== 'none') {
        document.title = sel.title;
        let n = document.createElement('link');
        n.type = 'image/x-icon';
        n.rel = 'shortcut icon';
        n.href = sel.icon;
        document.getElementsByTagName('head')[0].appendChild(n);
    } else {
        document.title = "TRRN+";
    }
}
setInterval(applyCloak, 2000);

var isDesktopActive = false;
var bootActive = true;
window.accessUnlocked = false;
var lastWrongMsg = -1;
var lastWrongAt = 0;

// Access gate: the code lives in config.js (ACCESS_PASSWORD). Case does not matter.
function checkAccessCode(e) {
    if(e) e.preventDefault();
    if(typeof ACCESS_PASSWORD === 'undefined') console.error('config.js did not load: it probably has a typo (a missing or extra quote, or a missing comma). Nobody can unlock until it is fixed.');
    var inp = document.getElementById('access-input');
    var msg = document.getElementById('access-msg');
    var typed = (inp.value || '').trim().toLowerCase();
    var real = String(typeof ACCESS_PASSWORD !== 'undefined' ? ACCESS_PASSWORD : '').trim().toLowerCase();
    if(real !== '' && typed === real) {
        window.accessUnlocked = true;
        var gate = document.getElementById('access-gate');
        var content = document.getElementById('boot-content');
        inp.blur();
        gate.classList.add('gate-out');           // fades the lock screen away
        setTimeout(function() {
            gate.style.display = 'none';
            content.style.display = '';
            content.classList.add('gate-in');     // the Enter TRRN screen fades in
            var b = document.getElementById('boot-btn');
            if(b) b.focus();
        }, 600);
        return false;
    }
    // Holding Enter (or mashing it) must not spam the buzzer: one wrong try per cooldown.
    var now = Date.now();
    if(now - lastWrongAt < 1000) return false;
    lastWrongAt = now;
    var list = (typeof WRONG_CODE_MESSAGES !== 'undefined' && WRONG_CODE_MESSAGES.length) ? WRONG_CODE_MESSAGES : ["Try again."];
    var i = Math.floor(Math.random() * list.length);
    if(list.length > 1 && i === lastWrongMsg) i = (i + 1) % list.length;
    lastWrongMsg = i;
    msg.textContent = list[i];
    inp.value = '';
    inp.classList.remove('wrong'); void inp.offsetWidth; inp.classList.add('wrong');
    var vg = document.getElementById('gate-vignette');
    if(vg) { vg.classList.remove('flash'); void vg.offsetWidth; vg.classList.add('flash'); }
    playWrongSound();
    return false;
}

// Short "wrong" buzzer made with the browser's audio engine (no sound file needed).
var gateAudioCtx = null;
function playWrongSound() {
    try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if(!AC) return;
        if(!gateAudioCtx) gateAudioCtx = new AC();
        if(gateAudioCtx.state === 'suspended') gateAudioCtx.resume();
        var t = gateAudioCtx.currentTime;
        var gain = gateAudioCtx.createGain();
        gain.connect(gateAudioCtx.destination);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
        gain.gain.setValueAtTime(0.25, t + 0.28);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
        [[220, 0], [165, 0.16]].forEach(function(n) {
            var o = gateAudioCtx.createOscillator();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(n[0], t + n[1]);
            o.connect(gain);
            o.start(t + n[1]);
            o.stop(t + 0.5);
        });
    } catch(e) {}
}
// Keep the code box focused (the boot layer is only shown after DOMContentLoaded, so wait a moment),
// and give it focus back when someone clicks anywhere on the locked screen.
function focusAccessInput() {
    var inp = document.getElementById('access-input');
    if(inp && !window.accessUnlocked) inp.focus();
}
document.addEventListener('keydown', function(e) {
    // key auto-repeat from holding Enter on the code box is ignored completely
    if(e.repeat && e.key === 'Enter' && e.target && e.target.id === 'access-input') e.preventDefault();
}, true);
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(focusAccessInput, 50);
    setTimeout(focusAccessInput, 400);
    var layer = document.getElementById('boot-layer');
    if(layer) layer.addEventListener('pointerdown', function(e) {
        if(!window.accessUnlocked && e.target.id !== 'access-input') setTimeout(focusAccessInput, 0);
    });
});
var enterCount = 0;
var highestZ = 500;
var activeWindowId = null;
var isMediaPlaying = false;
var isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
var activeCtxId = null;

if(isMobile) {
    var mobWarn = document.getElementById('mobile-warning');
    if(mobWarn && mobWarn.showModal) mobWarn.showModal();
    else if(mobWarn) mobWarn.style.display = 'flex';
    
    var lastTap = 0;
    document.addEventListener('touchstart', function(e) {
        let t = new Date().getTime();
        let tl = t - lastTap;
        if(tl < 500 && tl > 0) {
            if(mobWarn && mobWarn.close) mobWarn.close();
            else if(mobWarn) mobWarn.style.display = 'none';
        }
        lastTap = t;
    });
}

async function loadDynamicResources() {
    renderUI();
    await loadCustomWallpapers(); // imported wallpapers must be known before the saved choice is applied
    initWallpapers();
    setupAppContextMenu();
}

window.onbeforeunload = function(e) {
    if(sysConfig.redirectConfirm) {
        let msg = "Are you sure you want to leave? This helps block Securly redirects.";
        e.returnValue = msg;
        return msg;
    }
};

document.addEventListener("DOMContentLoaded", function() {
    applyCloak();
    loadDynamicResources();
    document.getElementById('boot-layer').style.display = 'block';
    loadDesktop();
    updateSidebarData();
});

// Icons grow as the cursor gets close: taskbar, All Apps menu and desktop icons.
(function() {
    function bump(t) { return 0.5 - 0.5 * Math.cos(Math.PI * t); }   // smooth 0..1
    // Taskbar: icons grow big and the neighbours spread apart so nothing overlaps.
    var DOCK_MAX = 1.3, DOCK_RANGE = 100;
    function dockMove(dock, e) {
        if(dock.classList.contains('dock-hidden')) return;
        if(window.DragSystem && DragSystem.dragging) return;   // while rearranging, the drag preview owns the icons
        var items = Array.prototype.slice.call(dock.querySelectorAll('.dock-item'));
        var base = dock.getBoundingClientRect().left;
        var k = [], extra = [], total = 0;
        items.forEach(function(it) {
            var cx = base + it.offsetLeft + it.offsetWidth / 2;   // layout position: unaffected by our own scaling
            var ki = 1 + (DOCK_MAX - 1) * bump(Math.max(0, 1 - Math.abs(e.clientX - cx) / DOCK_RANGE));
            k.push(ki); extra.push((ki - 1) * it.offsetWidth); total += (ki - 1) * it.offsetWidth;
        });
        var before = 0;
        items.forEach(function(it, i) {
            var shift = before + extra[i] / 2 - total / 2;
            before += extra[i];
            it.style.transform = 'translate(' + shift.toFixed(1) + 'px,' + (-(k[i] - 1) * 12).toFixed(1) + 'px) scale(' + k[i].toFixed(3) + ')';
        });
    }
    function dockReset(dock) { dock.querySelectorAll('.dock-item').forEach(function(it) { it.style.transform = ''; }); }
    // Grids (All Apps, desktop): only the icon itself grows, so layout and drag/folder code are untouched.
    var GRID_MAX = 1.18, GRID_RANGE = 100;
    function gridMove(box, itemSel, iconSel, e) {
        // read every box first, then write, so the browser lays out once instead of once per icon
        var jobs = [], list = box.querySelectorAll(itemSel);
        for(var i = 0; i < list.length; i++) {
            var it = list[i], icon = it.querySelector(iconSel);
            if(!icon) continue;
            var r = it.getBoundingClientRect();   // the item box is not scaled, only its icon is
            if(r.width === 0) continue;
            jobs.push([icon, Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2))]);
        }
        jobs.forEach(function(j) {
            var icon = j[0], ki = 1 + (GRID_MAX - 1) * bump(Math.max(0, 1 - j[1] / GRID_RANGE));
            var on = ki > 1.005;
            icon.style.transform = on ? 'scale(' + ki.toFixed(3) + ')' : '';
            icon.style.position = on ? 'relative' : '';
            icon.style.zIndex = on ? Math.round(ki * 10) : '';
        });
    }
    function rafThrottle(fn) {
        var pending = null, id = 0;
        return function(e) { pending = e; if(!id) id = requestAnimationFrame(function() { id = 0; fn(pending); }); };
    }
    function gridReset(box, itemSel, iconSel) {
        box.querySelectorAll(itemSel + ' ' + iconSel).forEach(function(i) { i.style.transform = ''; i.style.position = ''; i.style.zIndex = ''; });
    }
    document.addEventListener('DOMContentLoaded', function() {
        var dock = document.getElementById('dock-container');
        if(dock) {
            var dm = rafThrottle(function(e) { dockMove(dock, e); });
            dock.addEventListener('mousemove', dm);
            dock.addEventListener('mouseleave', function() { dockReset(dock); });
        }
        var drawer = document.getElementById('app-drawer');
        if(drawer) {
            drawer.addEventListener('mousemove', rafThrottle(function(e) { gridMove(drawer, '.drawer-item', 'img', e); }));
            drawer.addEventListener('mouseleave', function() { gridReset(drawer, '.drawer-item', 'img'); });
        }
        var fv = document.getElementById('folder-view');
        if(fv) {
            fv.addEventListener('mousemove', rafThrottle(function(e) { gridMove(fv, '.drawer-item', 'img', e); }));
            fv.addEventListener('mouseleave', function() { gridReset(fv, '.drawer-item', 'img'); });
        }
        var desk = document.getElementById('desktop-area');
        if(desk) {
            var DI = '.desktop-app:not(.expanded-folder)', DS = '.d-icon, .d-folder-grid';
            var dsk = rafThrottle(function(e) { gridMove(desk, DI, '.d-icon, .d-folder-grid', e); });
            desk.addEventListener('mousemove', function(e) {
                if(e.buttons) return;   // not while dragging an icon
                dsk(e);
            });
            desk.addEventListener('mouseleave', function() { gridReset(desk, DI, DS); });
        }
    });
})();

// Dots under dock icons: bright = focused app, normal = open, small = minimized.
function syncRunningApps() {
    var dk = document.getElementById('dock-container'); if(!dk) return;
    var open = {};
    document.querySelectorAll('#windows-layer .window').forEach(function(w) {
        if(w.id && w.id.indexOf('win-') === 0) open[w.id.slice(4)] = 1;
    });
    // remove entries whose app closed
    dk.querySelectorAll('.dock-running').forEach(function(it) { if(!open[it.dataset.id]) it.remove(); });
    for(var id in open) {
        if(!APPS[id] || APPS[id].pinned || APPS[id].internal && id === 'settings') continue;
        if(dk.querySelector('.dock-item[data-id="' + id + '"]')) continue;
        var el = document.createElement('div');
        el.className = 'dock-item dock-running';
        el.dataset.id = id;
        el.title = APPS[id].title;
        el.setAttribute('onclick', "toggleApp('" + id + "')");
        el.setAttribute('oncontextmenu', "openDockCtx(event, '" + id + "')");
        el.innerHTML = '<img src="' + APPS[id].icon + '">';
        dk.appendChild(el);
    }
}
function syncDockDots() {
    syncRunningApps();
    document.querySelectorAll('#dock-container .dock-item[data-id]').forEach(function(it) {
        var w = document.getElementById('win-' + it.dataset.id);
        it.classList.toggle('is-open', !!w);
        it.classList.toggle('is-min', !!w && w.classList.contains('minimized'));
        it.classList.toggle('is-active', !!w && w.classList.contains('focused') && !w.classList.contains('minimized'));
    });
}
document.addEventListener('DOMContentLoaded', function() {
    var wl = document.getElementById('windows-layer'), dk = document.getElementById('dock-container');
    if(wl) new MutationObserver(syncDockDots).observe(wl, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'id'] });
    if(dk) new MutationObserver(syncDockDots).observe(dk, { childList: true });
    syncDockDots();
});

function renderUI() {
    let dock = document.getElementById('dock-container');
    let dHTML = '<div class="dock-item dock-apps" title="All apps" onclick="toggleAppDrawer()"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="5" r="1.9"/><circle cx="12" cy="5" r="1.9"/><circle cx="19" cy="5" r="1.9"/><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/><circle cx="5" cy="19" r="1.9"/><circle cx="12" cy="19" r="1.9"/><circle cx="19" cy="19" r="1.9"/></svg></div><div class="dock-sep"></div>';
    
    
    let pinIds = pinnedInOrder();
    for(let pi = 0; pi < pinIds.length; pi++) {
        let id = pinIds[pi];
        {
            dHTML += '<div class="dock-item" data-id="'+id+'" onmousedown="DragSystem.start(event,this,\'dock\',\''+id+'\')" onclick="toggleApp(\''+id+'\')" oncontextmenu="openDockCtx(event, \''+id+'\')"><img src="'+APPS[id].icon+'"></div>';
        }
    }
    
    dock.innerHTML = dHTML;
    populateDrawer();
}

function openDockCtx(e, id) {
    e.preventDefault(); e.stopPropagation();
    hideAllCtx();
    activeCtxId = id;
    let m = document.getElementById('dock-ctx-menu');
    if(m) {
        m.style.display = 'block';
        m.style.left = e.pageX + 'px';
        m.style.top = e.pageY + 'px';
    }
}

function openDrawerCtx(e, id) {
    e.preventDefault(); 
  e.stopPropagation();
    hideAllCtx();
    activeCtxId = id;
    let m = document.getElementById('drawer-ctx-menu');
    if(m) {
        m.style.display = 'block';
        m.style.left = e.pageX + 'px';
        m.style.top = e.pageY + 'px';
    }
}

document.getElementById('ctx-pin-app').onclick = function() {
    if(activeCtxId && APPS[activeCtxId]) {
        APPS[activeCtxId].pinned = true;
        syncPins();
        renderUI();
    }
    hideAllCtx();
}

document.getElementById('ctx-unpin-app').onclick = function() {
    if(activeCtxId && APPS[activeCtxId]) {
        APPS[activeCtxId].pinned = false;
        syncPins();
        renderUI();
    }
    hideAllCtx();
}

function hideAllCtx() {
    let menus = ['app-context-menu','desktop-context-menu','drawer-ctx-menu','dock-ctx-menu'];
    for(let i=0; i<menus.length; i++) {
        let m = document.getElementById(menus[i]);
        if(m) m.style.display = 'none';
    }
}
document.addEventListener('click', hideAllCtx);

document.addEventListener('keydown', function(e) {
    if(e.key === 'Escape') closeFolderView();
    if(bootActive && e.key === 'Enter' && window.accessUnlocked && document.getElementById('boot-layer').style.display !== 'none') {
        enterCount++;
        if(enterCount >= 2) skipBootSequence();
        setTimeout(function(){ enterCount = 0; }, 500);
    }
    if(e.key && sysConfig.panicKey && e.key.toLowerCase() === sysConfig.panicKey.toLowerCase()) {
        window.location.href = "https://google.com";
    }
});

function startBootSequence() {
    let cb = document.getElementById('boot-content');
    let bv = document.getElementById('boot-video');
    cb.style.display = 'none';
    bv.style.display = 'block';
    bv.muted = false;
    bv.volume = 1.0;
    
    if(sysConfig.shortBoot) {
        bv.src = "Videos/QuickBoot.mp4";
        bv.load();
    }
    
    let p = bv.play();
    if(p !== undefined) {
        p.catch(function() {
            bv.muted = true;
            bv.play();
        });
    }
    bv.onended = function() {
        if(bootActive) skipBootSequence();
    };
}

function skipBootSequence() {
    if(!bootActive) return;
    bootActive = false;
    let lay = document.getElementById('boot-layer');
    let bv = document.getElementById('boot-video');
    if(bv) bv.pause();
    
    if(lay) {
        lay.style.opacity = '0';
        document.getElementById('lock-screen').classList.add('active');
        
        let lv = document.getElementById('lock-video');
        if(lv.style.display !== 'none') {
            lv.play().catch(function(e) {});
        }
        
        setTimeout(function() { lay.style.display = 'none'; }, 600);
        updateClock();
    }
}

function showNotification(title, msg) {
    let c = document.getElementById('toast-container');
    let t = document.createElement('div');
    t.className = 'toast-notification';
    t.innerHTML = '<div class="toast-header"><div class="toast-app-info"><div class="toast-icon"><i class="fas fa-bell"></i></div><span>System</span></div><i class="fas fa-times toast-close"></i></div><div class="toast-title">' + title + '</div><div class="toast-body">' + msg + '</div>';
    c.appendChild(t);
    
    setTimeout(function(){ t.classList.add('show'); }, 100);
    t.onclick = function() {
        t.classList.remove('show');
        setTimeout(function(){ t.remove(); }, 400);
    };
    setTimeout(t.onclick, 6000);
}

var welcomeShown = false;
window.unlockSystem = function() {
    let scr = document.getElementById('lock-screen');
    scr.classList.add('slide-up');
    setTimeout(function() {
        scr.classList.remove('active');
        isDesktopActive = true;
        document.getElementById('lock-video').pause();
        
        if(!sysConfig.optBg) {
            let bV = document.getElementById('bg-video');
            if(bV.style.display !== 'none') bV.play().catch(function(e){});
        }
        if(!welcomeShown) {
            showNotification("Welcome To TRRN+", "Checkout Settings for FAQ!");
            welcomeShown = true;
        }
    }, 600);
    resetIdle();
};

function applyMediaToElements(url, vidEl, imgEl, isBg, kind) {
    if(!url) return;
    // Imported wallpapers are blob: URLs with no file extension, so they say what they are via `kind`.
    let isImg = kind === 'image' || /\.(png|jpg|jpeg|gif|webp)$/i.test(url);
    if(isImg) {
        vidEl.style.display = 'none';
        vidEl.pause();
        imgEl.style.display = 'block';
        imgEl.src = url;
    } else {
        imgEl.style.display = 'none';
        vidEl.style.display = 'block';
        vidEl.src = url;
        vidEl.load();
        if(isBg && isDesktopActive && !sysConfig.optBg) vidEl.play().catch(function(e){});
        if(!isBg && document.getElementById('lock-screen').classList.contains('active')) vidEl.play().catch(function(e){});
    }
}

function initWallpapers() {
    let bV = document.getElementById('bg-video');
    let bI = document.getElementById('bg-img');
    let lV = document.getElementById('lock-video');
    let lI = document.getElementById('lock-img');
    
    // A saved wallpaper can vanish (an imported one that was deleted, or browser storage cleared): fall back to the defaults.
    if(!wallpaperRegistry[sysConfig.homeWallpaper]) sysConfig.homeWallpaper = 'Default';
    if(!wallpaperRegistry[sysConfig.lockWallpaper]) sysConfig.lockWallpaper = 'green';
    let hw = wallpaperRegistry[sysConfig.homeWallpaper];
    applyMediaToElements(hw.url, bV, bI, true, hw.kind);
    if(wallpaperRegistry[sysConfig.lockWallpaper]) {
        let lw = wallpaperRegistry[sysConfig.lockWallpaper];
        applyMediaToElements(lw.url, lV, lI, false, lw.kind);
    } else {
        applyMediaToElements("Videos/green.mp4", lV, lI, false);
    }
    
    updateWallpaperLoop();
    let wChk = document.getElementById('wp-loop-chk');
    if(wChk) wChk.checked = sysConfig.wpLoop;
}

// Applies the "optimize background" setting straight away: pause the wallpaper
// videos when it is on, start them again when it is turned off.
function applyFpsVisibility() {
    let f = document.getElementById('fps-counter');
    if(f) f.style.display = sysConfig.showFps ? 'flex' : 'none';
}

function applySystemSettings() {
    let bV = document.getElementById('bg-video');
    let lV = document.getElementById('lock-video');
    let lockUp = document.getElementById('lock-screen').classList.contains('active');
    if(sysConfig.optBg) {
        if(bV) bV.pause();
        if(lV) lV.pause();
    } else {
        if(isDesktopActive && bV && bV.style.display !== 'none') bV.play().catch(function(e){});
        if(lockUp && lV && lV.style.display !== 'none') lV.play().catch(function(e){});
    }
}

function updateWallpaperLoop() {
    let bV = document.getElementById('bg-video');
    let lV = document.getElementById('lock-video');
    if(bV) bV.loop = sysConfig.wpLoop;
    if(lV) lV.loop = sysConfig.wpLoop;
    if(!sysConfig.optBg && isDesktopActive && bV && bV.paused && bV.style.display !== 'none') {
        bV.play().catch(function(e){});
    }
}

function updateClock() {
    let n = new Date();
    let dArr = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];
    let mArr = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
    
    let hrs = n.getHours().toString().padStart(2, '0');
    let min = n.getMinutes().toString().padStart(2, '0');
    let dNum = n.getDate().toString().padStart(2, '0');
    let dName = dArr[n.getDay()];
    let yr = n.getFullYear();
    
    let lDay = document.getElementById('lock-day-large');
    let lDat = document.getElementById('lock-date');
    let lTim = document.getElementById('lock-time');
    let hDay = document.getElementById('lbl-day');
    
    let c = (typeof sysConfig !== 'undefined' && sysConfig) || {};
    let mName = mArr[n.getMonth()];
    function fmtDate(f) {
        switch(f) {
            case 'short': return mName.slice(0, 3) + ' ' + dNum;
            case 'monthday': return mName + ' ' + dNum;
            case 'us': return (n.getMonth() + 1) + '/' + n.getDate() + '/' + yr;
            case 'eu': return n.getDate() + '/' + (n.getMonth() + 1) + '/' + yr;
            default: return dNum + ' ' + mName + ', ' + yr + '.';
        }
    }
    function fmtTime(f) {
        if(f === '12') return (n.getHours() % 12 || 12) + ':' + min + ' ' + (n.getHours() < 12 ? 'AM' : 'PM');
        return hrs + ':' + min;
    }
    let dateTxt = fmtDate(c.lockDateFmt);
    let timeTxt = fmtTime(c.lockTimeFmt);
    if(c.lockDash !== false) timeTxt = '- ' + timeTxt + ' -';
    let hDat = document.getElementById('lbl-date'), hTim = document.getElementById('lbl-time');
    if(hDay) hDay.style.display = c.homeDay === false ? 'none' : '';
    if(hDat) { hDat.innerText = fmtDate(c.homeDateFmt || 'monthday'); hDat.style.display = c.homeDate ? '' : 'none'; }
    if(hTim) { hTim.innerText = fmtTime(c.homeTimeFmt || '12'); hTim.style.display = c.homeTime ? '' : 'none'; }

    if(lDay) { lDay.innerText = dName; lDay.style.display = c.lockDay === false ? 'none' : ''; }
    if(hDay) hDay.innerText = dName;
    if(lDat) { lDat.innerText = dateTxt; lDat.style.display = c.lockDate === false ? 'none' : ''; }
    if(lTim) { lTim.innerText = timeTxt; lTim.style.display = c.lockTime === false ? 'none' : ''; }
}
setInterval(updateClock, 1000);

var idleTime = 0;
function resetIdle() { idleTime = 0; }
document.addEventListener('mousemove', resetIdle);
document.addEventListener('keypress', resetIdle);

setInterval(function() {
    idleTime++;
    let scr = document.getElementById('lock-screen');
    if(sysConfig.idleLock && idleTime >= 180 && !scr.classList.contains('active') && !bootActive) {
        if(isMediaPlaying) {
            idleTime = 0; 
        } else {
            isDesktopActive = false;
            scr.classList.remove('slide-up');
            scr.classList.add('active');
            document.getElementById('bg-video').pause();
            let lv = document.getElementById('lock-video');
            if(lv.style.display !== 'none') lv.play().catch(function(e){});
        }
    }
}, 1000);

window.launchLastPlayed = function() { toggleApp('files'); };
window.resumeSpotify = function() { toggleApp('term'); };
window.openUpdateLog = function() {
    let u = document.getElementById('update-modal');
    if(!u || u.open) return;
    if(u.showModal) u.showModal(); else u.setAttribute('open', '');
};
window.closeUpdateLog = function() {
    let u = document.getElementById('update-modal');
    if(!u) return;
    if(u.close) u.close(); else u.removeAttribute('open');
};
(function(){
    let u = document.getElementById('update-modal');
    if(!u) return;
    // click on the dark backdrop (outside the card) closes it
    u.addEventListener('click', function(e){ if(e.target === u) closeUpdateLog(); });
    let card = document.querySelector('.update-card');
    if(card) card.addEventListener('keydown', function(e){
        if(e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openUpdateLog(); }
    });
})();

function updateSidebarData() {
    // The old fixed sidebar is gone; these cards now live in home screen widgets (widgets.js).
    if(!document.getElementById('last-game-name')) return;
    try {
        let ps = JSON.parse(localStorage.getItem('ps_purchased'));
        if(ps && ps.length > 0) document.getElementById('last-game-name').innerText = "PS5 Library Ready";
        let sp = JSON.parse(localStorage.getItem('cinify_cache'));
        if(sp) {
            let k = Object.keys(sp);
            if(k.length > 0) {
                document.getElementById('spotify-track-name').innerText = sp[k[k.length-1]].title || "Liked Song";
                if(sp[k[k.length-1]].cover) document.getElementById('spotify-album-art').src = sp[k[k.length-1]].cover;
            }
        }
    } catch(e) {}
}
setInterval(updateSidebarData, 5000);

function populateDrawer() {
    let g = document.getElementById('drawer-grid');
    g.innerHTML = '';
    for(let key in APPS) {
        let a = APPS[key];
        let d = document.createElement('div');
        d.className = 'drawer-item';
        d.dataset.id = key;
        d.innerHTML = '<img src="' + a.icon + '" style="pointer-events:none;"><span>' + a.title + '</span>';
        
        d.onmousedown = function(e) { DragSystem.start(e, this, 'drawer', this.dataset.id); };
        d.onclick = function(e) {
            if(!DragSystem.isDragMove) {
                toggleApp(this.dataset.id);
                toggleAppDrawer();
            }
        };
        d.oncontextmenu = function(e) { openDrawerCtx(e, this.dataset.id); }
        g.appendChild(d);
    }
}

function filterDrawer(val) {
    let items = document.querySelectorAll('.drawer-item');
    let q = val.toLowerCase();
    for(let i=0; i<items.length; i++) {
        let txt = items[i].innerText.toLowerCase();
        if(txt.includes(q)) items[i].style.display = 'flex';
        else items[i].style.display = 'none';
    }
}

function toggleAppDrawer() {
    let d = document.getElementById('app-drawer');
    clearTimeout(d._hideT);
    if(d.classList.contains('open')) {
        d.classList.remove('open');
        d._hideT = setTimeout(function(){ d.style.display='none'; }, 300);
    } else {
        d.style.display = 'flex';
        setTimeout(function(){ d.classList.add('open'); }, 10);
    }
}

function toggleApp(id) {
    let w = document.getElementById('win-' + id);
    if(w) {
        if(w.classList.contains('minimized')) {
            w.classList.remove('minimized');
            w.classList.add('active');
            focusWindow(id);
        } else if(activeWindowId === id) {
            minimizeWindow(id);
        } else {
            focusWindow(id);
        }
    } else {
        openWindow(id);
    }
}

// Brings a window to the front and makes it the focused one.
function focusWindow(id) {
    let w = document.getElementById('win-' + id);
    if(!w) return;
    // Window z-indexes must stay below the dock (1000), so renumber before they get there.
    if(highestZ >= 900) {
        let all = Array.from(document.querySelectorAll('.window'));
        all.sort(function(a, b) { return a.style.zIndex - b.style.zIndex; });
        highestZ = 500;
        all.forEach(function(x) { x.style.zIndex = ++highestZ; });
    }
    w.style.zIndex = ++highestZ;
    activeWindowId = id;
    document.querySelectorAll('.window.focused').forEach(function(x) { x.classList.remove('focused'); });
    w.classList.add('focused');
    startImmersiveMode(w);
    WinChrome.refreshSplit(); // z-order changed: the split divider may now be covered or uncovered
}

function openWindow(id) {
    let m = document.getElementById('start-menu');
    if(m) {
        m.classList.remove('open');
        setTimeout(function(){ m.style.display='none'; }, 300);
    }
    
    let layer = document.getElementById('windows-layer');
    let win = document.getElementById('win-' + id);
    
    if(!win) {
        let dat = APPS[id] || {title: 'APP', path: 'about:blank'};
        win = document.createElement('div');
        win.id = 'win-' + id;
        win.className = 'window active header-visible';
        win.style.zIndex = ++highestZ;

        let iframeStr = dat.internal ? '<iframe id="frame-' + id + '" allowfullscreen></iframe>' : '<iframe id="frame-' + id + '" src="' + dat.path + '" allowfullscreen></iframe>';

        win.innerHTML = '<div class="win-header"><div class="win-title">' + dat.title + '</div><div class="win-controls"><div class="win-btn btn-min" title="Minimize" onclick="minimizeWindow(\'' + id + '\')"></div><div class="win-btn btn-split" title="Split screen" onclick="splitScreen(\'' + id + '\')"></div><div class="win-btn btn-max" title="Maximize" onclick="toggleMaximize(\'' + id + '\')"></div><div class="win-btn btn-close" title="Close" onclick="closeWindow(\'' + id + '\')"></div></div></div><div class="win-body">' + iframeStr + '</div>';

        layer.appendChild(win);
        WinChrome.attach(win, id);
        if (id === 'terminal' && window.TerminalApp) TerminalApp.mount(document.getElementById('frame-terminal'));
        if (id === 'settings') {
            // Settings is a fixed, centered panel (not movable, resizable or maximizable) over a blurred backdrop
            win.classList.remove('maximized'); win.classList.add('win-modal');
            let wh = win.querySelector('.win-header');
            ['pointerdown', 'dblclick'].forEach(function(ev) { wh.addEventListener(ev, function(e) { if (!e.target.closest('.win-controls')) e.stopImmediatePropagation(); }, true); });
            let bd = document.createElement('div'); bd.id = 'settings-backdrop';
            bd.style.zIndex = highestZ - 1; bd.onclick = function() { closeWindow('settings'); };
            document.body.appendChild(bd); requestAnimationFrame(function() { bd.classList.add('on'); });
            syncSettingsBackdrop();
        }

        if(dat.internal && id === 'settings') {
            let f = document.getElementById('frame-' + id);
            if(f) {
                let html = `
                <!DOCTYPE html>
                <html>
                <head>
                    <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@900&family=Rajdhani:wght@400;600;700&display=swap" rel="stylesheet">
                    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
                    <style>
                        :root { --hair: rgba(255,255,255,0.14); }
                        html, body { background: transparent; }
                        body { color: #fff; font-family: 'Rajdhani', sans-serif; padding: 26px 28px 34px; margin: 0; outline: none; letter-spacing: 0.3px; }
                        * { outline: none; -webkit-tap-highlight-color: transparent; box-sizing: border-box; }
                        h2 { font-family: 'Orbitron', 'Rajdhani', sans-serif; font-weight: 900; font-size: 20px; letter-spacing: 4px; margin: 0 0 6px; text-shadow: 0 0 24px rgba(255,255,255,0.25); }
                        .sub { color: #9a9aa5; font-size: 13px; letter-spacing: 1px; margin: 0 0 22px; padding-bottom: 14px; border-bottom: 1px solid var(--hair); }
                        .group { font-family: 'Orbitron', sans-serif; font-size: 10px; letter-spacing: 3px; color: #8d8d99; margin: 22px 4px 10px; text-transform: uppercase; }
                        .setting-card { position: relative; background: linear-gradient(160deg, rgba(255,255,255,0.14), rgba(255,255,255,0.04) 35%, rgba(255,255,255,0.03)); border: 1px solid var(--hair); box-shadow: inset 0 1px 0 rgba(255,255,255,0.18), 0 8px 24px rgba(0,0,0,0.25); padding: 14px 18px; border-radius: 16px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center; gap: 16px; transition: background .2s, border-color .2s; }
                        .setting-card:hover { border-color: rgba(255,255,255,0.28); }
                        .setting-text { display: flex; flex-direction: column; }
                        .setting-text b { color: #fff; font-size: 16px; font-weight: 700; letter-spacing: 0.6px; }
                        .setting-text small { color: #a8a8b3; font-size: 13px; }
                        .switch { position: relative; display: inline-block; width: 44px; height: 24px; flex: none; }
                        .switch input { opacity: 0; width: 0; height: 0; }
                        .slider { position: absolute; cursor: pointer; inset: 0; background: rgba(255,255,255,0.16); border: 1px solid var(--hair); transition: .3s; border-radius: 34px; }
                        .slider:before { position: absolute; content: ""; height: 16px; width: 16px; left: 3px; top: 3px; background-color: #fff; transition: .3s; border-radius: 50%; box-shadow: 0 2px 6px rgba(0,0,0,0.5); }
                        input:checked + .slider { background: var(--accent, #fff); }
                        input:checked + .slider:before { transform: translateX(20px); background-color: #000; }
                        input[type="text"], select { background: rgba(0,0,0,0.35); color: #fff; border: 1px solid var(--hair); padding: 8px 12px; border-radius: 10px; font-family: 'Rajdhani', sans-serif; font-size: 14px; font-weight: 600; }
                        select option { background: #15151b; color: #fff; }
                        input[type="range"] { width: 150px; accent-color: #fff; }
                        input[type="color"] { width: 40px; height: 30px; padding: 0; border: 1px solid var(--hair); border-radius: 8px; background: none; cursor: pointer; }
                        .cur-color-wrap { display: flex; align-items: center; gap: 8px; }
                        .mini-btn { background: rgba(255,255,255,0.12); color: inherit; border: 1px solid var(--hair); border-radius: 8px; padding: 5px 10px; font: inherit; font-weight: 700; cursor: pointer; }
                        .mini-btn:hover { background: rgba(255,255,255,0.25); }
                        .group { cursor: pointer; user-select: none; display: flex; align-items: center; gap: 8px; }
                        .group:hover { color: #fff; }
                        .group-body { transition: max-height .3s ease, opacity .25s ease; display: flex; flex-direction: column; gap: 14px; padding: 2px 0 10px; }
                        .group-body > .setting-card { margin-bottom: 0; padding: 16px 20px; }
                        .group-body > .setting-card .setting-text small { margin-top: 2px; }
                        .group .chev { display: inline-block; transition: transform .2s; font-size: 12px; }
                        .group.folded .chev { transform: rotate(-90deg); }
                        .mini-btn.on { background: var(--accent, #fff); color: #000; }
                        .th-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 10px; }
                        .th-card { display: flex; flex-direction: column; gap: 8px; align-items: flex-start; padding: 10px; border-radius: 12px; border: 1px solid var(--hair); background: rgba(0,0,0,0.25); color: inherit; font: inherit; cursor: pointer; text-align: left; }
                        .th-card:hover { background: rgba(255,255,255,0.1); }
                        .th-card.cur { border-color: var(--accent, #fff); box-shadow: 0 0 0 1px var(--accent, #fff); }
                        .th-card b { font-size: 14px; }
                        .th-sw { width: 100%; height: 34px; border-radius: 8px; position: relative; border: 1px solid var(--hair); }
                        .th-sw i { position: absolute; right: 8px; top: 50%; width: 16px; height: 16px; margin-top: -8px; border-radius: 50%; }
                        .ed-card { display: block !important; }
                        .ed-body { display: flex; gap: 18px; flex-wrap: wrap; margin-top: 14px; }
                        .ed-view { width: 300px; height: 300px; max-width: 100%; overflow: auto; border-radius: 10px; border: 1px solid var(--hair); background: #222; flex: none; }
                        #ed-cv { display: block; image-rendering: pixelated; touch-action: none; }
                        .ed-row input[type=number], .ed-imp input[type=number] { background: rgba(255,255,255,0.1); color: inherit; border: 1px solid var(--hair); border-radius: 8px; padding: 4px 6px; font: inherit; }
                        .ed-dim { opacity: .6; font-weight: 600; font-size: 12px; }
                        .ed-imp { display: flex; flex-direction: column; gap: 6px; padding: 10px; border: 1px solid var(--hair); border-radius: 10px; background: rgba(0,0,0,0.25); font-size: 13px; font-weight: 600; }
                        .ed-imp label { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
                        .ed-side { display: flex; flex-direction: column; gap: 10px; flex: 1; min-width: 190px; }
                        .ed-tools { display: flex; flex-wrap: wrap; gap: 6px; }
                        .ed-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-weight: 700; font-size: 13px; }
                        .ed-sw { width: 20px; height: 20px; border-radius: 5px; border: 1px solid var(--hair); cursor: pointer; padding: 0; }
                        .ed-prev { display: inline-flex; align-items: center; justify-content: center; width: 56px; height: 56px; border-radius: 8px; border: 1px solid var(--hair); background: repeating-conic-gradient(#555 0 25%, #333 0 50%) 0 0 / 12px 12px; }
                        #ed-prev { width: 48px; height: 48px; image-rendering: pixelated; }
                        .ed-libhead { margin: 16px 0 8px; font-weight: 700; font-size: 13px; letter-spacing: 1px; text-transform: uppercase; color: #8d8d99; }
                        .ed-list { display: flex; flex-wrap: wrap; gap: 10px; }
                        .ed-item { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border: 1px solid var(--hair); border-radius: 10px; background: rgba(0,0,0,0.2); }
                        .ed-item.cur { border-color: #fff; }
                        .ed-item img { width: 36px; height: 36px; image-rendering: pixelated; background: repeating-conic-gradient(#555 0 25%, #333 0 50%) 0 0 / 9px 9px; border-radius: 6px; }
                        .ed-item b { font-size: 14px; display: block; max-width: 110px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
                        .ed-item .ed-tools { gap: 4px; }
                        .ed-item .mini-btn { padding: 3px 8px; font-size: 12px; }
                        .ed-empty { color: #8d8d99; font-size: 13px; }
                        .ed-save { background: var(--accent, #fff); color: #000; }
                        .ed-msg { color: #a8a8b3; font-size: 12px; min-height: 16px; }
                        html[data-theme="light"] input[type="range"] { accent-color: #14141a; }
                        input:focus, select:focus { border-color: rgba(255,255,255,0.5); box-shadow: 0 0 16px rgba(255,255,255,0.12); }
                        html[data-theme="light"] { --hair: rgba(0,0,0,0.14); }
                        html[data-theme="light"] body { color: #14141a; }
                        html[data-theme="light"] h2 { text-shadow: none; }
                        html[data-theme="light"] .sub, html[data-theme="light"] .group { color: #5a5a66; }
                        html[data-theme="light"] .setting-card { background: linear-gradient(160deg, rgba(255,255,255,0.9), rgba(255,255,255,0.5)); box-shadow: inset 0 1px 0 #fff, 0 6px 18px rgba(0,0,0,0.08); }
                        html[data-theme="light"] .setting-card:hover { border-color: rgba(0,0,0,0.3); }
                        html[data-theme="light"] .setting-text b { color: #14141a; }
                        html[data-theme="light"] .setting-text small { color: #5a5a66; }
                        html[data-theme="light"] .slider { background: rgba(0,0,0,0.18); }
                        html[data-theme="light"] input:checked + .slider { background: #14141a; }
                        html[data-theme="light"] input:checked + .slider:before { background-color: #fff; }
                        html[data-theme="light"] input[type="text"], html[data-theme="light"] select { background: rgba(255,255,255,0.8); color: #14141a; }
                        html[data-theme="light"] select option { background: #fff; color: #14141a; }
                    </style>
                </head>
                <body>
                    <h2>SYSTEM CONFIGURATION</h2>
                    <p class="sub">Tune how TRRN-OS looks, runs and protects you.</p>
                    <div class="group">Accent</div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Accent Color</b><small>Tints toggles, highlights and focused windows</small></div>
                        <div style="display:flex;gap:8px;align-items:center"><input type="color" id="th-accent" value="#ffffff" oninput="window.parent.updateSysSetting('accent',this.value)"><button type="button" class="mini-btn" onclick="window.parent.updateSysSetting('accent','');document.getElementById('th-accent').value='#ffffff'">Reset</button></div>
                    </div>
                    <div class="group">Display &amp; performance</div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Optimized Background</b><small>Disables video background</small></div>
                        <label class="switch"><input type="checkbox" id="chk-bg" onchange="window.parent.updateSysSetting('optBg',this.checked)"><span class="slider"></span></label>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Theme</b><small>Dark, light, or follow your device</small></div>
                        <select id="theme-select" onchange="window.parent.updateSysSetting('theme',this.value)">
                            <option value="dark">Dark</option>
                            <option value="light">Light</option>
                            <option value="auto">Match system</option>
                        </select>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Taskbar &amp; Card Style</b><small>Taskbar, cards, title bars, pop-ups and folders: shiny glass, plain glass, or the old solid look</small></div>
                        <select id="tb-select" onchange="window.parent.updateSysSetting('taskbarStyle',this.value)">
                            <option value="shiny">Shiny</option>
                            <option value="glass">Glass</option>
                            <option value="legacy">Legacy</option>
                        </select>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Taskbar Length</b><small>Left: fits your apps. Right: a longer bar</small></div>
                        <input type="range" id="dock-len" min="0" max="90" step="1" oninput="window.parent.updateSysSetting('dockLen',+this.value)">
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>FPS Counter</b><small>Shows the frame rate in the corner</small></div>
                        <label class="switch"><input type="checkbox" id="chk-fps" onchange="window.parent.updateSysSetting('showFps',this.checked)"><span class="slider"></span></label>
                    </div>
                    <div class="group">Cursor</div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Custom Cursor</b><small>Replaces the arrow with a smooth glowing pointer</small></div>
                        <label class="switch"><input type="checkbox" id="cur-on" onchange="window.parent.updateSysSetting('cursorOn',this.checked)"><span class="slider"></span></label>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Cursor Style</b><small>Windows-style arrow, smooth ring, or fun shapes</small></div>
                        <select id="cur-style" onchange="window.parent.updateSysSetting('cursorStyle',this.value)">
                            <optgroup label="Pointers">
                            <option value="arrow">Arrow (Windows-like)</option>
                            <option value="arrowdark">Arrow (dark)</option>
                            </optgroup>
                            <optgroup label="Smooth">
                            <option value="dotring">Dot &amp; ring</option>
                            <option value="dot">Dot</option>
                            <option value="ring">Ring</option>
                            <option value="glow">Glow</option>
                            </optgroup>
                            <optgroup label="Yours">
                            <option value="custom">My drawing (editor below)</option>
                            </optgroup>
                            <optgroup label="Shapes">
                            <option value="crosshair">Crosshair</option>
                            <option value="plus">Plus</option>
                            <option value="x">X</option>
                            <option value="target">Target</option>
                            <option value="square">Square</option>
                            <option value="ring2">Circle</option>
                            <option value="diamond">Diamond</option>
                            <option value="triangle">Triangle</option>
                            <option value="star">Star</option>
                            <option value="heart">Heart</option>
                            <option value="bolt">Lightning</option>
                            </optgroup>
                        </select>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Cursor Color</b><small>Auto adapts to light and dark backgrounds</small></div>
                        <span class="cur-color-wrap"><input type="color" id="cur-color" oninput="window.parent.updateSysSetting('cursorColor',this.value)"><button type="button" class="mini-btn" onclick="window.parent.updateSysSetting('cursorColor',''); document.getElementById('cur-color').value='#ffffff'">Auto</button></span>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Cursor Size</b><small>How big the pointer is</small></div>
                        <input type="range" id="cur-size" min="14" max="64" step="1" oninput="window.parent.updateSysSetting('cursorSize',+this.value)">
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Cursor Smoothness</b><small>Left: instant. Right: floaty and soft</small></div>
                        <input type="range" id="cur-smooth" min="0" max="90" step="1" oninput="window.parent.updateSysSetting('cursorSmooth',+this.value)">
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Acceleration</b><small>Left: slow to speed up, drifts. Right: instant</small></div>
                        <input type="range" id="cur-accel" min="4" max="100" step="1" oninput="window.parent.updateSysSetting('cursorAccel',+this.value)">
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Top Speed</b><small id="cur-speed-txt">No limit</small></div>
                        <input type="range" id="cur-maxspeed" min="300" max="6000" step="100" oninput="curSpeed(+this.value)">
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Hide When Idle</b><small>Fades the cursor out when you stop moving</small></div>
                        <select id="cur-idle" onchange="window.parent.updateSysSetting('cursorIdle',+this.value)">
                            <option value="0">Never</option>
                            <option value="2">After 2 seconds</option>
                            <option value="5">After 5 seconds</option>
                            <option value="10">After 10 seconds</option>
                        </select>
                    </div>
                    <div class="setting-card ed-card">
                        <div class="setting-text"><b>Cursor Editor</b><small>Draw your own cursor pixel by pixel, or import a picture</small></div>
                        <div class="ed-body">
                            <div class="ed-view"><canvas id="ed-cv" width="288" height="288"></canvas></div>
                            <div class="ed-side">
                                <div class="ed-tools">
                                    <button type="button" class="mini-btn on" data-tool="pen">Pen</button>
                                    <button type="button" class="mini-btn" data-tool="erase">Eraser</button>
                                    <button type="button" class="mini-btn" data-tool="fill">Fill</button>
                                    <button type="button" class="mini-btn" data-tool="pick">Pick</button>
                                    <button type="button" class="mini-btn" data-tool="hot">Click point</button>
                                </div>
                                <div class="ed-row"><span>Grid</span><input type="number" id="ed-size" min="4" max="512" value="24" style="width:70px"><button type="button" class="mini-btn" id="ed-setsize">Set size</button><span id="ed-dim" class="ed-dim"></span></div>
                                <div class="ed-row"><span>Zoom</span><input type="range" id="ed-zoom" min="1" max="24" value="12" style="width:110px"><span>Brush</span><select id="ed-brush"><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="5">5</option><option value="8">8</option><option value="12">12</option></select></div>
                                <div class="ed-row"><span>Color</span><input type="color" id="ed-col" value="#ffffff"></div>
                                <div class="ed-row" id="ed-pal"></div>
                                <div class="ed-row"><span>Preview</span><span class="ed-prev"><canvas id="ed-prev" width="24" height="24"></canvas></span></div>
                                <div class="ed-tools">
                                    <button type="button" class="mini-btn" id="ed-undo">Undo</button>
                                    <button type="button" class="mini-btn" id="ed-clear">Clear</button>
                                    <button type="button" class="mini-btn" id="ed-import">Import picture</button>
                                    <input type="file" id="ed-file" accept="image/*" style="display:none">
                                </div>
                                <div id="ed-imp" class="ed-imp" style="display:none">
                                    <div id="ed-imp-info"></div>
                                    <label><input type="radio" name="ed-imp-m" value="orig" checked> Original size <span id="ed-imp-o"></span></label>
                                    <label><input type="radio" name="ed-imp-m" value="grid"> Fit my current grid <span id="ed-imp-g"></span></label>
                                    <label><input type="radio" name="ed-imp-m" value="custom"> Pick a size <input type="number" id="ed-imp-n" min="4" max="512" value="64" style="width:70px"></label>
                                    <div class="ed-tools"><button type="button" class="mini-btn ed-save" id="ed-imp-yes">Import</button><button type="button" class="mini-btn" id="ed-imp-no">Cancel</button></div>
                                </div>
                                <div class="ed-tools">
                                    <button type="button" class="mini-btn ed-save" id="ed-save">Save and use</button>
                                </div>
                                <div class="ed-tools">
                                    <input type="text" id="ed-name" maxlength="24" placeholder="Name this cursor" style="width:150px">
                                    <button type="button" class="mini-btn" id="ed-lib">Add to my cursors</button>
                                </div>
                                <small id="ed-msg" class="ed-msg"></small>
                            </div>
                        </div>
                        <div class="ed-libhead">My cursors</div>
                        <div id="ed-list" class="ed-list"></div>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Cursor Trail</b><small>Clones, comet, rainbow, sparkles and more</small></div>
                        <select id="cur-trail" onchange="window.parent.updateSysSetting('cursorTrailMode',this.value)">
                            <option value="off">Off</option>
                            <option value="clones">Clone cursors</option>
                            <option value="dots">Dots</option>
                            <option value="line">Line</option>
                            <option value="comet">Comet</option>
                            <option value="rainbow">Rainbow</option>
                            <option value="sparkle">Sparkles</option>
                            <option value="bubbles">Bubbles</option>
                        </select>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Trail Color</b><small>Auto uses the cursor color</small></div>
                        <span class="cur-color-wrap"><input type="color" id="cur-trailcolor" oninput="window.parent.updateSysSetting('cursorTrailColor',this.value)"><button type="button" class="mini-btn" onclick="window.parent.updateSysSetting('cursorTrailColor',''); document.getElementById('cur-trailcolor').value='#ffffff'">Auto</button></span>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Trail Size</b><small>Make the trail thinner or chunkier</small></div>
                        <input type="range" id="cur-trailsize" min="10" max="150" step="1" oninput="window.parent.updateSysSetting('cursorTrailSize',+this.value)">
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Trail Length</b><small>How long the trail lingers</small></div>
                        <input type="range" id="cur-traillen" min="3" max="60" step="1" oninput="window.parent.updateSysSetting('cursorTrailLen',+this.value)">
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Grow On Buttons</b><small>The ring swells when you hover something clickable</small></div>
                        <label class="switch"><input type="checkbox" id="cur-hover" onchange="window.parent.updateSysSetting('cursorHover',this.checked)"><span class="slider"></span></label>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Click Ripple</b><small>A small pulse where you click</small></div>
                        <label class="switch"><input type="checkbox" id="cur-click" onchange="window.parent.updateSysSetting('cursorClick',this.checked)"><span class="slider"></span></label>
                    </div>
                    <div class="group">Windows</div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Window Animation</b><small>How windows open and close</small></div>
                        <select id="wn-anim" onchange="window.parent.updateSysSetting('winAnim',this.value)">
                            <option value="pop">Pop</option>
                            <option value="slide">Slide up</option>
                            <option value="fade">Fade</option>
                            <option value="zoom">Zoom</option>
                            <option value="dock">From the taskbar</option>
                            <option value="none">None</option>
                        </select>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Animation Speed</b><small>Left is slower, right is faster</small></div>
                        <input type="range" id="wn-speed" min="50" max="200" step="10" oninput="window.parent.updateSysSetting('winSpeed',+this.value)">
                    </div>
                    <div class="group">Lock Screen</div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Intro Animation</b><small>How the text shows up</small></div>
                        <select id="lk-anim" onchange="window.parent.updateSysSetting('lockAnim',this.value)">
                            <option value="track">Spread in</option>
                            <option value="rise">Rise</option>
                            <option value="fade">Fade</option>
                        </select>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Minute Line</b><small>A thin line that fills over each minute</small></div>
                        <label class="switch"><input type="checkbox" id="lk-line" onchange="window.parent.updateSysSetting('lockLine',this.checked)"><span class="slider"></span></label>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Show Day Of The Week</b><small>The big word at the top</small></div>
                        <label class="switch"><input type="checkbox" id="lk-day" onchange="window.parent.updateSysSetting('lockDay',this.checked)"><span class="slider"></span></label>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Show Date</b><small>The month and day under it</small></div>
                        <label class="switch"><input type="checkbox" id="lk-date" onchange="window.parent.updateSysSetting('lockDate',this.checked)"><span class="slider"></span></label>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Date Style</b><small>How the month and day are written</small></div>
                        <select id="lk-datefmt" onchange="window.parent.updateSysSetting('lockDateFmt',this.value)">
                            <option value="long">20 DECEMBER, 2026.</option>
                            <option value="monthday">DECEMBER 20</option>
                            <option value="short">DEC 20</option>
                            <option value="us">12/20/2026 (US)</option>
                            <option value="eu">20/12/2026</option>
                        </select>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Show Time</b><small>The small line under the date</small></div>
                        <label class="switch"><input type="checkbox" id="lk-time" onchange="window.parent.updateSysSetting('lockTime',this.checked)"><span class="slider"></span></label>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Time Format</b><small>Regular (AM/PM) or military (24 hour)</small></div>
                        <select id="lk-timefmt" onchange="window.parent.updateSysSetting('lockTimeFmt',this.value)">
                            <option value="12">Regular (8:43 PM)</option>
                            <option value="24">Military (20:43)</option>
                        </select>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Dashes Around Time</b><small>The - 20:43 - look</small></div>
                        <label class="switch"><input type="checkbox" id="lk-dash" onchange="window.parent.updateSysSetting('lockDash',this.checked)"><span class="slider"></span></label>
                    </div>
                    <div class="group">Home Screen</div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Show Day Of The Week</b><small>The word at the top of your desktop</small></div>
                        <label class="switch"><input type="checkbox" id="hm-day" onchange="window.parent.updateSysSetting('homeDay',this.checked)"><span class="slider"></span></label>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Show Date</b><small>The month and day under it</small></div>
                        <label class="switch"><input type="checkbox" id="hm-date" onchange="window.parent.updateSysSetting('homeDate',this.checked)"><span class="slider"></span></label>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Date Style</b><small>How the month and day are written</small></div>
                        <select id="hm-datefmt" onchange="window.parent.updateSysSetting('homeDateFmt',this.value)">
                            <option value="long">20 DECEMBER, 2026.</option>
                            <option value="monthday">DECEMBER 20</option>
                            <option value="short">DEC 20</option>
                            <option value="us">12/20/2026 (US)</option>
                            <option value="eu">20/12/2026</option>
                        </select>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Show Time</b><small>The time under the day</small></div>
                        <label class="switch"><input type="checkbox" id="hm-time" onchange="window.parent.updateSysSetting('homeTime',this.checked)"><span class="slider"></span></label>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Time Format</b><small>Regular (AM/PM) or military (24 hour)</small></div>
                        <select id="hm-timefmt" onchange="window.parent.updateSysSetting('homeTimeFmt',this.value)">
                            <option value="12">Regular (8:43 PM)</option>
                            <option value="24">Military (20:43)</option>
                        </select>
                    </div>
                    <div class="group">Effects</div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Ambient Effect</b><small>Something drifting over your wallpaper</small></div>
                        <select id="vb-fx" onchange="window.parent.updateSysSetting('vibeFx',this.value)">
                            <option value="off">Off</option>
                            <option value="snow">Snow</option>
                            <option value="rain">Rain</option>
                            <option value="fireflies">Fireflies</option>
                            <option value="dust">Floating dust</option>
                        </select>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Effect Amount</b><small>How much of it there is</small></div>
                        <input type="range" id="vb-amt" min="5" max="100" step="1" oninput="window.parent.updateSysSetting('vibeFxAmount',+this.value)">
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Wallpaper Parallax</b><small>The wallpaper slowly shifts as you move the mouse</small></div>
                        <label class="switch"><input type="checkbox" id="vb-par" onchange="window.parent.updateSysSetting('vibeParallax',this.checked)"><span class="slider"></span></label>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Parallax Strength</b><small>How far it moves</small></div>
                        <input type="range" id="vb-paramt" min="5" max="100" step="1" oninput="window.parent.updateSysSetting('vibeParallaxAmt',+this.value)">
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Font Style</b><small>Changes the text across the OS</small></div>
                        <select id="vb-font" onchange="window.parent.updateSysSetting('fontStyle',this.value)">
                            <option value="default">Default (Rajdhani)</option>
                            <option value="clean">Clean (Inter)</option>
                            <option value="space">Space Grotesk</option>
                            <option value="mono">Monospace</option>
                            <option value="round">Rounded (Nunito)</option>
                            <option value="robot">Robot (Orbitron)</option>
                            <option value="serif">Serif</option>
                        </select>
                    </div>
                    <div class="group">Startup</div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Fast Boot</b><small>Skips the startup sequence</small></div>
                        <label class="switch"><input type="checkbox" id="chk-boot" onchange="window.parent.updateSysSetting('shortBoot',this.checked)"><span class="slider"></span></label>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Idle Lock Screen</b><small>Locks system when away for 3 minutes</small></div>
                        <label class="switch"><input type="checkbox" id="chk-idle" onchange="window.parent.updateSysSetting('idleLock',this.checked)"><span class="slider"></span></label>
                    </div>
                    <div class="group">Privacy &amp; safety</div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Redirect Confirmation</b><small>Helps Protect Against Securly tracking!</small></div>
                        <label class="switch"><input type="checkbox" id="chk-redir" onchange="window.parent.updateSysSetting('redirectConfirm',this.checked)"><span class="slider"></span></label>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Tab Cloaking</b><small>Disguises OS as another site</small></div>
                        <select id="cloak-select" onchange="window.parent.updateCloak(this.value)">
                            <option value="none">None (TRRN-OS)</option>
                            <option value="google">Google</option>
                            <option value="drive">Google Drive</option>
                            <option value="canvas">Canvas</option>
                        </select>
                    </div>
                    <div class="setting-card">
                        <div class="setting-text"><b>Panic Key</b><small>Instant site redirection shortcut</small></div>
                        <input type="text" id="panic-input" maxlength="1" style="width:40px; text-align:center; font-weight:bold; font-size:16px;" onkeyup="window.parent.updateSysSetting('panicKey',this.value)">
                    </div>
                    <script>
                        var prefs = window.parent.sysConfig;
                        document.getElementById('chk-bg').checked = prefs.optBg;
                        document.getElementById('tb-select').value = prefs.taskbarStyle;
                        document.getElementById('dock-len').value = prefs.dockLen === undefined ? 0 : prefs.dockLen;
                        document.getElementById('theme-select').value = prefs.theme;
                        try { document.documentElement.setAttribute('data-theme', window.parent.document.documentElement.getAttribute('data-theme')); } catch(e) {}
                        document.getElementById('chk-fps').checked = prefs.showFps;
                        document.getElementById('chk-boot').checked = prefs.shortBoot;
                        document.getElementById('cur-on').checked = prefs.cursorOn;
                        document.getElementById('cur-style').value = prefs.cursorStyle;
                        document.getElementById('cur-color').value = prefs.cursorColor || '#ffffff';
                        document.getElementById('cur-size').value = prefs.cursorSize;
                        document.getElementById('cur-smooth').value = prefs.cursorSmooth;
                        document.getElementById('cur-trail').value = prefs.cursorTrailMode;
                        document.getElementById('cur-traillen').value = prefs.cursorTrailLen;
                        document.getElementById('cur-trailsize').value = prefs.cursorTrailSize;
                        document.getElementById('cur-trailcolor').value = prefs.cursorTrailColor || '#ffffff';
                        document.getElementById('cur-hover').checked = prefs.cursorHover;
                        document.getElementById('cur-click').checked = prefs.cursorClick;
                        document.getElementById('cur-accel').value = prefs.cursorAccel;
                        document.getElementById('cur-maxspeed').value = prefs.cursorMaxSpeed || 6000;
                        window.curSpeed = function(v) { var m = v >= 6000 ? 0 : v; document.getElementById('cur-speed-txt').textContent = m ? (m + ' pixels per second max') : 'No limit'; window.parent.updateSysSetting('cursorMaxSpeed', m); };
                        document.getElementById('cur-speed-txt').textContent = prefs.cursorMaxSpeed ? (prefs.cursorMaxSpeed + ' pixels per second max') : 'No limit';
                        document.getElementById('cur-idle').value = String(prefs.cursorIdle || 0);
                        (function() {
                            var P = window.parent, g = document.getElementById('th-grid');
                            if (prefs.accent) { document.getElementById('th-accent').value = prefs.accent; document.documentElement.style.setProperty('--accent', prefs.accent); }
                        })();
                        document.getElementById('wn-anim').value = prefs.winAnim;
                        document.getElementById('wn-speed').value = prefs.winSpeed;
                        document.getElementById('lk-anim').value = prefs.lockAnim;
                        document.getElementById('lk-line').checked = prefs.lockLine;
                        document.getElementById('hm-day').checked = prefs.homeDay;
                        document.getElementById('hm-date').checked = prefs.homeDate;
                        document.getElementById('hm-datefmt').value = prefs.homeDateFmt;
                        document.getElementById('hm-time').checked = prefs.homeTime;
                        document.getElementById('hm-timefmt').value = prefs.homeTimeFmt;
                        document.getElementById('lk-day').checked = prefs.lockDay;
                        document.getElementById('lk-date').checked = prefs.lockDate;
                        document.getElementById('lk-datefmt').value = prefs.lockDateFmt;
                        document.getElementById('lk-time').checked = prefs.lockTime;
                        document.getElementById('lk-timefmt').value = prefs.lockTimeFmt;
                        document.getElementById('lk-dash').checked = prefs.lockDash;
                        document.getElementById('vb-fx').value = prefs.vibeFx;
                        document.getElementById('vb-amt').value = prefs.vibeFxAmount;
                        document.getElementById('vb-par').checked = prefs.vibeParallax;
                        document.getElementById('vb-paramt').value = prefs.vibeParallaxAmt;
                        document.getElementById('vb-font').value = prefs.fontStyle;
                        try { document.body.style.fontFamily = window.parent.getComputedStyle(window.parent.document.documentElement).getPropertyValue('--font-main'); } catch(e) {}
                        // ---- cursor editor ----
                        (function() {
                            var MAXN = 512, N = 24, zoom = 12, pix, pc, cv = document.getElementById('ed-cv'), c = cv.getContext('2d');
                            var undo = [], tool = 'pen', hot = { x: 1, y: 1 }, down = false, lastCell = null, brush = 1;
                            var colEl = document.getElementById('ed-col'), msg = document.getElementById('ed-msg');
                            var sizeEl = document.getElementById('ed-size'), zoomEl = document.getElementById('ed-zoom'), brushEl = document.getElementById('ed-brush');
                            var checker = (function() { var t = document.createElement('canvas'); t.width = t.height = 16; var x = t.getContext('2d'); x.fillStyle = '#2c2c33'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#3a3a42'; x.fillRect(0, 0, 8, 8); x.fillRect(8, 8, 8, 8); return c.createPattern(t, 'repeat'); })();
                            var pal = ['#ffffff', '#000000', '#ff4d4d', '#ff9f1a', '#ffd93d', '#4cd964', '#2ec4f1', '#5b6cff', '#c264ff', '#ff6fb5'];
                            var palEl = document.getElementById('ed-pal');
                            pal.forEach(function(p) { var b = document.createElement('button'); b.type = 'button'; b.className = 'ed-sw'; b.style.background = p; b.onclick = function() { colEl.value = p; if (tool === 'erase' || tool === 'pick' || tool === 'hot') setTool('pen'); }; palEl.appendChild(b); });

                            function newPix(n) { pix = document.createElement('canvas'); pix.width = pix.height = n; pc = pix.getContext('2d', { willReadFrequently: true }); N = n; }
                            function autoZoom() { return N <= 24 ? 12 : N <= 48 ? 7 : N <= 96 ? 4 : N <= 200 ? 3 : 2; }
                            function setZoom(z) { zoom = Math.max(1, Math.min(24, Math.floor(4096 / N), z)); zoomEl.max = Math.min(24, Math.floor(4096 / N)); zoomEl.value = zoom; layout(); }
                            function layout() { cv.width = cv.height = N * zoom; cv.style.width = cv.style.height = (N * zoom) + 'px'; draw(); }
                            function draw() {
                                var S = N * zoom;
                                c.fillStyle = checker; c.fillRect(0, 0, S, S);
                                c.imageSmoothingEnabled = false; c.drawImage(pix, 0, 0, S, S);
                                if (zoom >= 8) {
                                    c.strokeStyle = 'rgba(255,255,255,0.07)'; c.lineWidth = 1; c.beginPath();
                                    for (var k = 1; k < N; k++) { c.moveTo(k * zoom + 0.5, 0); c.lineTo(k * zoom + 0.5, S); c.moveTo(0, k * zoom + 0.5); c.lineTo(S, k * zoom + 0.5); }
                                    c.stroke();
                                }
                                var hs = Math.max(zoom, 8), hx = hot.x * zoom + zoom / 2, hy = hot.y * zoom + zoom / 2;
                                c.strokeStyle = '#ff2d55'; c.lineWidth = 2; c.strokeRect(hx - hs / 2 + 1, hy - hs / 2 + 1, hs - 2, hs - 2);
                                var pv = document.getElementById('ed-prev').getContext('2d'); pv.clearRect(0, 0, 24, 24);
                                pv.imageSmoothingEnabled = N > 48; pv.drawImage(pix, 0, 0, 24, 24);
                                var sz = document.getElementById('ed-dim'); if (sz) sz.textContent = N + ' x ' + N;
                            }
                            function setTool(t) { tool = t; var bs = document.querySelectorAll('[data-tool]'); for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-tool') === t); }
                            var tb = document.querySelectorAll('[data-tool]'); for (var ti = 0; ti < tb.length; ti++) tb[ti].onclick = function() { setTool(this.getAttribute('data-tool')); };
                            function cell(e) { var r = cv.getBoundingClientRect(); return { x: Math.max(0, Math.min(N - 1, Math.floor((e.clientX - r.left) / r.width * N))), y: Math.max(0, Math.min(N - 1, Math.floor((e.clientY - r.top) / r.height * N))) }; }
                            function snap() { try { undo.push(pc.getImageData(0, 0, N, N)); } catch (e) {} if (undo.length > 25) undo.shift(); }
                            function stamp(x, y, erase) {
                                var o = Math.floor(brush / 2);
                                if (erase) pc.clearRect(x - o, y - o, brush, brush); else { pc.fillStyle = colEl.value; pc.fillRect(x - o, y - o, brush, brush); }
                            }
                            function line(a, b, erase) {
                                var dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y), sx = a.x < b.x ? 1 : -1, sy = a.y < b.y ? 1 : -1, err = dx - dy, x = a.x, y = a.y;
                                for (var guard = 0; guard < 2000; guard++) {
                                    stamp(x, y, erase);
                                    if (x === b.x && y === b.y) break;
                                    var e2 = 2 * err; if (e2 > -dy) { err -= dy; x += sx; } if (e2 < dx) { err += dx; y += sy; }
                                }
                            }
                            function hex(d, i) { return '#' + [d[i], d[i + 1], d[i + 2]].map(function(n) { return ('0' + n.toString(16)).slice(-2); }).join(''); }
                            function floodFill(x, y) {
                                var img = pc.getImageData(0, 0, N, N), d = new Uint32Array(img.data.buffer);
                                var t = document.createElement('canvas'); t.width = t.height = 1; var tc = t.getContext('2d'); tc.fillStyle = colEl.value; tc.fillRect(0, 0, 1, 1);
                                var want = new Uint32Array(tc.getImageData(0, 0, 1, 1).data.buffer)[0], from = d[y * N + x];
                                if (from === want) return;
                                var st = [y * N + x];
                                while (st.length) {
                                    var p = st.pop(); if (d[p] !== from) continue;
                                    d[p] = want; var px = p % N;
                                    if (px > 0) st.push(p - 1); if (px < N - 1) st.push(p + 1); if (p >= N) st.push(p - N); if (p < N * (N - 1)) st.push(p + N);
                                }
                                pc.putImageData(img, 0, 0);
                            }
                            function act(e, first) {
                                var p = cell(e);
                                if (tool === 'hot') { hot = p; draw(); return; }
                                if (tool === 'pick') { var px = pc.getImageData(p.x, p.y, 1, 1).data; if (px[3] > 0) colEl.value = hex(px, 0); setTool('pen'); return; }
                                if (tool === 'fill') { if (first) { snap(); floodFill(p.x, p.y); draw(); } return; }
                                var er = tool === 'erase';
                                if (first || !lastCell) stamp(p.x, p.y, er); else line(lastCell, p, er);
                                lastCell = p; draw();
                            }
                            cv.addEventListener('mousedown', function(e) { e.preventDefault(); down = true; lastCell = null; if (tool === 'pen' || tool === 'erase') snap(); act(e, true); });
                            window.addEventListener('mousemove', function(e) { if (down && (tool === 'pen' || tool === 'erase' || tool === 'hot')) act(e, false); });
                            window.addEventListener('mouseup', function() { down = false; lastCell = null; });
                            document.getElementById('ed-undo').onclick = function() { if (undo.length) { var s = undo.pop(); if (s.width !== N) { newPix(s.width); } pc.putImageData(s, 0, 0); sizeEl.value = N; setZoom(zoom); } };
                            document.getElementById('ed-clear').onclick = function() { snap(); pc.clearRect(0, 0, N, N); draw(); };
                            brushEl.onchange = function() { brush = +brushEl.value; };
                            zoomEl.oninput = function() { setZoom(+zoomEl.value); };
                            function resizeGrid(n) {
                                n = Math.max(4, Math.min(MAXN, Math.round(n) || 24));
                                if (n === N) return;
                                snap(); var old = pix; newPix(n); pc.drawImage(old, 0, 0);
                                hot = { x: Math.min(hot.x, n - 1), y: Math.min(hot.y, n - 1) };
                                sizeEl.value = n; undo = undo.filter(function(s) { return s.width === n; }); setZoom(autoZoom());
                            }
                            document.getElementById('ed-setsize').onclick = function() { resizeGrid(+sizeEl.value); msg.textContent = 'Grid is ' + N + ' x ' + N + '. Your drawing stays in the top left corner.'; };
                            sizeEl.onkeydown = function(e) { if (e.key === 'Enter') document.getElementById('ed-setsize').click(); };

                            // ---- import with a size choice ----
                            var fileEl = document.getElementById('ed-file'), imp = document.getElementById('ed-imp'), pending = null;
                            document.getElementById('ed-import').onclick = function() { fileEl.click(); };
                            function impMode() { var r = document.querySelector('input[name=ed-imp-m]:checked'); return r ? r.value : 'orig'; }
                            fileEl.onchange = function() {
                                var f = fileEl.files && fileEl.files[0]; if (!f) return;
                                var im = new Image(), url = URL.createObjectURL(f);
                                im.onload = function() {
                                    pending = im;
                                    var big = Math.max(im.width, im.height), orig = Math.min(MAXN, big);
                                    document.getElementById('ed-imp-info').textContent = 'Picture is ' + im.width + ' x ' + im.height + ' pixels.';
                                    document.getElementById('ed-imp-o').textContent = orig + ' x ' + orig + (big > MAXN ? ' (shrunk, the max is ' + MAXN + ')' : '');
                                    document.getElementById('ed-imp-g').textContent = N + ' x ' + N;
                                    document.getElementById('ed-imp-n').value = Math.min(64, MAXN);
                                    imp.style.display = 'block';
                                };
                                im.onerror = function() { msg.textContent = 'That file could not be read as a picture.'; };
                                im.src = url; fileEl.value = '';
                            };
                            document.getElementById('ed-imp-no').onclick = function() { imp.style.display = 'none'; pending = null; };
                            document.getElementById('ed-imp-yes').onclick = function() {
                                if (!pending) return;
                                var m = impMode(), im = pending, n = N;
                                if (m === 'orig') n = Math.min(MAXN, Math.max(im.width, im.height));
                                else if (m === 'custom') n = Math.max(4, Math.min(MAXN, Math.round(+document.getElementById('ed-imp-n').value) || 64));
                                snap();
                                if (n !== N) { newPix(n); hot = { x: Math.min(hot.x, n - 1), y: Math.min(hot.y, n - 1) }; sizeEl.value = n; undo = undo.filter(function(s) { return s.width === n; }); }
                                pc.clearRect(0, 0, N, N);
                                var sc = Math.min(N / im.width, N / im.height, m === 'orig' ? 1 : 1e9), w = Math.max(1, Math.round(im.width * sc)), h = Math.max(1, Math.round(im.height * sc));
                                pc.imageSmoothingEnabled = (w < im.width || h < im.height);
                                pc.drawImage(im, Math.floor((N - w) / 2), Math.floor((N - h) / 2), w, h);
                                imp.style.display = 'none'; pending = null; setZoom(autoZoom());
                                msg.textContent = 'Imported at ' + N + ' x ' + N + '. Press Save and use.';
                            };

                            function payload() {
                                var d = pc.getImageData(0, 0, N, N).data, any = false;
                                for (var i = 3; i < d.length; i += 4) { if (d[i] > 0) { any = true; break; } }
                                if (!any) { msg.textContent = 'Draw something first.'; return null; }
                                var url = pix.toDataURL('image/png');
                                if (url.length > 900000) { msg.textContent = 'That picture is too big to save. Try a smaller grid.'; return null; }
                                return { img: url, n: N, hx: (hot.x + 0.5) / N, hy: (hot.y + 0.5) / N, v: Date.now() };
                            }
                            function useIt(pl) {
                                try {
                                    window.parent.updateSysSetting('cursorCustom', { img: pl.img, n: pl.n || 24, hx: pl.hx, hy: pl.hy, v: Date.now() });
                                    window.parent.updateSysSetting('cursorStyle', 'custom');
                                    document.getElementById('cur-style').value = 'custom';
                                } catch (e) { msg.textContent = 'Could not save, the browser storage is full. Delete some saved cursors.'; }
                            }
                            document.getElementById('ed-save').onclick = function() {
                                var pl = payload(); if (!pl) return;
                                useIt(pl);
                                msg.textContent = 'Saved. Your cursor is on. The red square is where it clicks.';
                            };
                            // ---- library of named cursors ----
                            var lib = (prefs.cursorLib || []).slice(), armed = -1, nameEl = document.getElementById('ed-name');
                            function saveLib() { try { window.parent.updateSysSetting('cursorLib', lib.slice()); } catch (e) { msg.textContent = 'Could not save, the browser storage is full. Delete some saved cursors.'; } }
                            function loadImg(it) {
                                var im = new Image();
                                im.onload = function() {
                                    snap(); newPix(Math.min(MAXN, it.n || im.width)); pc.imageSmoothingEnabled = false; pc.drawImage(im, 0, 0, N, N);
                                    hot = { x: Math.min(N - 1, Math.floor(it.hx * N)), y: Math.min(N - 1, Math.floor(it.hy * N)) };
                                    sizeEl.value = N; undo = undo.filter(function(s) { return s.width === N; }); setZoom(autoZoom());
                                };
                                im.src = it.img;
                            }
                            function renderLib() {
                                var box = document.getElementById('ed-list'); box.innerHTML = '';
                                if (!lib.length) { box.innerHTML = '<span class="ed-empty">Nothing saved yet. Draw one, name it and press Add to my cursors.</span>'; return; }
                                var curImg = window.parent.sysConfig.cursorCustom && window.parent.sysConfig.cursorCustom.img;
                                lib.forEach(function(it, i) {
                                    var d = document.createElement('div'); d.className = 'ed-item' + (curImg === it.img && window.parent.sysConfig.cursorStyle === 'custom' ? ' cur' : '');
                                    var im = document.createElement('img'); im.src = it.img; d.appendChild(im);
                                    var mid = document.createElement('div'); var nm = document.createElement('b'); nm.textContent = it.name; mid.appendChild(nm);
                                    var bt = document.createElement('div'); bt.className = 'ed-tools';
                                    function btn(t, fn) { var b = document.createElement('button'); b.type = 'button'; b.className = 'mini-btn'; b.textContent = t; b.onclick = fn; bt.appendChild(b); return b; }
                                    btn('Use', function() { useIt(it); renderLib(); });
                                    btn('Edit', function() { loadImg(it); nameEl.value = it.name; msg.textContent = 'Loaded ' + it.name + '. Change it, then Add to my cursors with the same name to replace it.'; });
                                    btn(armed === i ? 'Sure?' : 'Delete', function() {
                                        if (armed !== i) { armed = i; renderLib(); return; }
                                        armed = -1; lib.splice(i, 1); saveLib(); renderLib();
                                    });
                                    mid.appendChild(bt); d.appendChild(mid); box.appendChild(d);
                                });
                            }
                            document.getElementById('ed-lib').onclick = function() {
                                var nm = nameEl.value.trim(); if (!nm) { msg.textContent = 'Give it a name first.'; nameEl.focus(); return; }
                                var pl = payload(); if (!pl) return;
                                pl.name = nm; var at = -1;
                                lib.forEach(function(x, i) { if (x.name.toLowerCase() === nm.toLowerCase()) at = i; });
                                if (at >= 0) lib[at] = pl; else lib.push(pl);
                                saveLib(); armed = -1; renderLib(); msg.textContent = (at >= 0 ? 'Updated ' : 'Added ') + nm + '.';
                            };
                            // start: load the cursor that is currently on, or a blank 24 x 24
                            newPix(24); sizeEl.value = 24; setZoom(12);
                            var cu = prefs.cursorCustom;
                            if (cu && cu.img) loadImg({ img: cu.img, n: cu.n || 24, hx: cu.hx, hy: cu.hy });
                            window.__edUndoReset = function() { undo = []; };
                            renderLib();
                        })();
                        document.getElementById('chk-idle').checked = prefs.idleLock;
                        document.getElementById('chk-redir').checked = prefs.redirectConfirm;
                        document.getElementById('cloak-select').value = prefs.cloak;
                        document.getElementById('panic-input').value = prefs.panicKey;
                        // ---- collapsible categories ----
                        (function() {
                            var saved = {}; try { saved = JSON.parse(localStorage.getItem('cfg_folded') || '{}'); } catch(e) {}
                            var groups = Array.prototype.slice.call(document.querySelectorAll('.group'));
                            groups.forEach(function(g) {
                                var box = document.createElement('div'); box.className = 'group-body';
                                var n = g.nextSibling;
                                while (n && !(n.classList && n.classList.contains('group')) && !(n.tagName === 'SCRIPT')) { var nx = n.nextSibling; box.appendChild(n); n = nx; }
                                g.parentNode.insertBefore(box, g.nextSibling);
                                var key = g.textContent.trim();
                                g.innerHTML = '<span class="chev">&#9662;</span> ' + g.textContent;
                                box.className = 'group-body';
                                function set(folded, anim) {
                                    g.classList.toggle('folded', folded);
                                    if (!anim) { box.style.maxHeight = folded ? '0px' : 'none'; box.style.opacity = folded ? '0' : '1'; box.style.visibility = folded ? 'hidden' : ''; box.style.overflow = folded ? 'hidden' : ''; return; }
                                    box.style.overflow = 'hidden'; box.style.visibility = '';
                                    if (folded) {
                                        box.style.maxHeight = box.scrollHeight + 'px'; box.offsetHeight;
                                        box.style.maxHeight = '0px'; box.style.opacity = '0';
                                        setTimeout(function() { if (g.classList.contains('folded')) box.style.visibility = 'hidden'; }, 320);
                                    } else {
                                        box.style.maxHeight = box.scrollHeight + 'px'; box.style.opacity = '1';
                                        setTimeout(function() { if (!g.classList.contains('folded')) { box.style.maxHeight = 'none'; box.style.overflow = ''; } }, 320);
                                    }
                                }
                                set(saved[key] === 1, false);
                                g.addEventListener('click', function() {
                                    var f = !g.classList.contains('folded'); set(f, true);
                                    saved[key] = f ? 1 : 0; try { localStorage.setItem('cfg_folded', JSON.stringify(saved)); } catch(e) {}
                                });
                            });
                        })();
                    <\/script>
                </body>
                </html>`;
                f.srcdoc = html;
            }
        }
    } else {
        win.classList.remove('minimized');
        win.classList.add('active');
    }

    focusWindow(id);
}

// window animation, lock screen animation and the minute line follow these Settings
function applyLook() {
    let c = (typeof sysConfig !== 'undefined' && sysConfig) || {}, r = document.documentElement;
    r.dataset.wanim = c.winAnim || 'pop';
    r.style.setProperty('--wd', (100 / (c.winSpeed || 100)).toFixed(3));
    r.dataset.lockanim = c.lockAnim || 'track';
    r.dataset.lockline = c.lockLine === false ? 'off' : 'on';
}
function winCloseMs() {
    let c = sysConfig || {};
    return c.winAnim === 'none' ? 0 : Math.round(260 * 100 / (c.winSpeed || 100)) + 40;
}
applyLook();
// the minute line fills over each real minute
(function() {
    let n = new Date(), d = -(n.getSeconds() + n.getMilliseconds() / 1000);
    document.querySelectorAll('.l-line i').forEach(function(i) { i.style.animationDelay = d + 's'; });
})();

function closeWindow(id) {
    let w = document.getElementById('win-' + id);
    if(w) {
        // fade and shrink away, then remove. It stops being 'win-<id>' right away so the app can be reopened at once.
        w.id = 'closing-' + id;
        if (id === 'settings') { let bd = document.getElementById('settings-backdrop'); if (bd) { bd.classList.remove('on'); setTimeout(function() { bd.remove(); }, 400); } }
        w.classList.remove('active', 'focused', 'header-visible');
        w.classList.add('closing');
        setTimeout(function() { if(w.parentNode) w.remove(); }, winCloseMs());
    }
    if(activeWindowId === id) activeWindowId = null;
    endImmersiveMode();
    WinChrome.refreshSplit();
}

function minimizeWindow(id) {
    let w = document.getElementById('win-' + id);
    if(w) {
        // slide toward this app's dock icon (falls back to sliding down)
        let di = document.querySelector('.dock-item[data-id="' + id + '"]');
        if(di) {
            let wr = w.getBoundingClientRect(), dr = di.getBoundingClientRect();
            w.style.setProperty('--mx', Math.round((dr.left + dr.width / 2) - (wr.left + wr.width / 2)) + 'px');
            w.style.setProperty('--my', Math.round((dr.top + dr.height / 2) - (wr.top + wr.height / 2)) + 'px');
        } else {
            w.style.removeProperty('--mx'); w.style.removeProperty('--my');
        }
        w.classList.add('minimized');
        w.classList.remove('active');
        w.classList.remove('focused');
        if(activeWindowId === id) activeWindowId = null;
    }
    endImmersiveMode();
    WinChrome.refreshSplit();
}

// Only a maximized window takes over the screen (dock slides away, title bar
// tucks up until you hover the top edge). Floating windows leave the dock alone.
function startImmersiveMode(win) {
    let dock = document.getElementById('dock-container');
    if(win.classList.contains('maximized')) {
        dock.classList.add('dock-hidden');
        win.classList.remove('header-visible');
    } else {
        dock.classList.remove('dock-hidden');
    }
}

// After a window closes or minimizes, focus whichever visible window is on top.
function endImmersiveMode() {
    let aw = Array.from(document.querySelectorAll('.window.active:not(.minimized):not(.closing)'));
    if(aw.length === 0) {
        document.getElementById('dock-container').classList.remove('dock-hidden');
        activeWindowId = null;
    } else {
        let t = aw.reduce(function(top, w) { return (+w.style.zIndex > +top.style.zIndex) ? w : top; });
        focusWindow(t.id.replace('win-', ''));
    }
}

var dockTimer;
var dEl = document.getElementById('dock-container');
document.getElementById('bottom-trigger').addEventListener('mouseenter', function() {
    dEl.classList.remove('dock-hidden');
    clearTimeout(dockTimer);
});
dEl.addEventListener('mouseleave', function() {
    let top = activeWindowId && document.getElementById('win-' + activeWindowId);
    if(top && top.classList.contains('maximized')) {
        dockTimer = setTimeout(function() { dEl.classList.add('dock-hidden'); }, 1000);
    }
});
dEl.addEventListener('mouseenter', function() { clearTimeout(dockTimer); });

document.getElementById('top-trigger').addEventListener('mouseenter', function() {
    if(activeWindowId) {
        let w = document.getElementById('win-' + activeWindowId);
        if(w && !w.classList.contains('minimized')) w.classList.add('header-visible');
    }
});

// Maximized windows hide their title bar until you hover the top edge.
document.addEventListener('mouseover', function(e) {
    let w = activeWindowId && document.getElementById('win-' + activeWindowId);
    if(!w || !w.classList.contains('maximized')) return;
    if(e.target.closest('.win-header')) w.classList.add('header-visible');
    else if(!e.target.closest('#top-trigger')) w.classList.remove('header-visible');
});

var desktopLayout = JSON.parse(localStorage.getItem('cine_desktop_v2')) || [];

function saveDesktop() {
    localStorage.setItem('cine_desktop_v2', JSON.stringify(desktopLayout));
    loadDesktop();
}

function loadDesktop() {
    let c = document.getElementById('desktop-area');
    let ex = document.querySelectorAll('.desktop-app');
    for(let j=0; j<ex.length; j++) ex[j].remove();
    
    desktopLayout.forEach(function(item, idx) {
        let d = document.createElement('div');
        d.className = 'desktop-app';
        d.style.left = item.x + 'px';
        d.style.top = item.y + 'px';
        d.setAttribute('data-idx', idx);
        
        if(item.type === 'folder') {
            let gHTML = '<div class="d-folder-grid">';
            let mx = item.apps.slice(0, 4);
            mx.forEach(function(a) {
                if(APPS[a]) gHTML += '<img src="' + APPS[a].icon + '">';
            });
            gHTML += '</div>';
            if(!item.hideName) gHTML += '<div class="d-label">' + (item.customName || 'Folder') + '</div>';
            
            d.innerHTML = gHTML;
            d.onclick = function(ev) {
                if(DragSystem.isDragMove) return;
                ev.stopPropagation();
                openFolderView(item);
            };
        } else {
            let a = APPS[item.id];
            if(a) {
                let iSrc = item.customIcon || a.icon;
                let lbl = item.customName || a.title;
                let h = '<img src="' + iSrc + '" class="d-icon">';
                if(!item.hideName) h += '<div class="d-label">' + lbl + '</div>';
                d.innerHTML = h;
                d.ondblclick = function(ev) { ev.stopPropagation(); toggleApp(item.id); };
            }
        }
        
        d.onmousedown = function(ev) {
            ev.stopPropagation();
            if(ev.button === 0) DragSystem.start(ev, d, 'desktop', idx);
        };
        
        d.oncontextmenu = function(ev) {
            ev.preventDefault(); ev.stopPropagation();
            hideAllCtx();
            let m = document.getElementById('app-context-menu');
            if(m) {
                m.style.display = 'block';
                m.style.left = ev.pageX + 'px';
                m.style.top = ev.pageY + 'px';
                m.setAttribute('data-target-idx', idx);
            }
        };
        
        c.appendChild(d);
    });
}

// Folder window: opens like the All Apps menu, but only with this folder's apps and its name on top.
function openFolderView(item) {
    var v = document.getElementById('folder-view');
    if(!v) return;
    document.getElementById('folder-view-title').textContent = item.customName || 'Folder';
    var g = document.getElementById('folder-view-grid');
    g.innerHTML = '';
    var count = 0;
    (item.apps || []).forEach(function(id) {
        var a = APPS[id];
        if(!a) return;
        count++;
        var d = document.createElement('div');
        d.className = 'drawer-item';
        var img = document.createElement('img'); img.src = a.icon; img.style.pointerEvents = 'none';
        var sp = document.createElement('span'); sp.textContent = a.title;
        d.appendChild(img); d.appendChild(sp);
        d.onmousedown = function(e) {
            if(e.button !== 0) return;
            DragSystem.folderItem = item;
            DragSystem.start(e, d, 'folder', id);
        };
        d.onclick = function(e) {
            e.stopPropagation();
            if(Date.now() - (DragSystem.lastDragEnd || 0) < 300) return;   // that was a drag, not a click
            closeFolderView(); toggleApp(id);
        };
        g.appendChild(d);
    });
    document.getElementById('folder-view-count').textContent = count + (count === 1 ? ' app' : ' apps');
    v.style.display = 'block';
    setTimeout(function() { v.classList.add('open'); }, 10);
}
function closeFolderView() {
    var v = document.getElementById('folder-view');
    if(!v || !v.classList.contains('open')) return;
    v.classList.remove('open');
    setTimeout(function() { if(!v.classList.contains('open')) v.style.display = 'none'; }, 300);
}

function expandFolder(el, dat, idx) {
    el.classList.add('expanded-folder');
    
    let h = '<div class="folder-header">' + (dat.customName || 'Folder') + ' <i class="fas fa-times" onclick="closeAllFolders(event)"></i></div>';
    h += '<div class="folder-grid-expanded">';
    for(let k=0; k<dat.apps.length; k++) {
        let aId = dat.apps[k];
        let info = APPS[aId];
        if(info) {
            h += '<div class="f-app" onclick="event.stopPropagation(); toggleApp(\'' + aId + '\')"><img src="' + info.icon + '"><span>' + info.title + '</span></div>';
        }
    }
    h += '</div>';
    el.innerHTML = h;
    
    setTimeout(function() {
        let rect = el.getBoundingClientRect();
        let sibs = document.querySelectorAll('.desktop-app:not(.expanded-folder)');
        for(let s=0; s<sibs.length; s++) {
            let sib = sibs[s];
            let sr = sib.getBoundingClientRect();
            if(!(rect.right < sr.left || rect.left > sr.right || rect.bottom < sr.top || rect.top > sr.bottom)) {
                let push = (rect.bottom - sr.top) + 20;
                sib.style.transform = 'translateY(' + push + 'px)';
                sib.setAttribute('data-pushed', 'true');
            }
        }
    }, 50);
}

function closeAllFolders(ev) {
    if(ev) ev.stopPropagation();
    let op = document.querySelectorAll('.expanded-folder');
    if(op.length === 0) return;
    
    for(let i=0; i<op.length; i++) op[i].classList.remove('expanded-folder');
    
    let push = document.querySelectorAll('.desktop-app[data-pushed="true"]');
    for(let j=0; j<push.length; j++) {
        push[j].style.transform = '';
        push[j].removeAttribute('data-pushed');
    }
    setTimeout(loadDesktop, 250);
}

function setupAppContextMenu() {
    let m = document.getElementById('app-context-menu');
    if(!m) return;
    m.innerHTML = `
        <li class="ctx-item" id="ctx-rename" role="menuitem" tabindex="0"><i class="fas fa-edit fa-fw" aria-hidden="true"></i> Rename</li>
        <li class="ctx-item" id="ctx-hidename" role="menuitem" tabindex="0"><i class="fas fa-eye-slash fa-fw" aria-hidden="true"></i> Toggle Name</li>
        <li class="ctx-item" id="ctx-changeicon" role="menuitem" tabindex="0"><i class="fas fa-image fa-fw" aria-hidden="true"></i> Change Icon</li>
        <li class="ctx-separator" role="separator"></li>
        <li class="ctx-item" id="ctx-delete" role="menuitem" tabindex="0"><i class="fas fa-trash fa-fw" style="color:#aaa;" aria-hidden="true"></i> Remove</li>
    `;
    
    document.getElementById('ctx-rename').onclick = function() {
        let i = m.getAttribute('data-target-idx');
        let nm = prompt("Enter new name:", desktopLayout[i].customName || "");
        if(nm !== null) {
            desktopLayout[i].customName = nm.trim() === "" ? "App" : nm;
            saveDesktop();
        }
        m.style.display = 'none';
    };
    
    document.getElementById('ctx-hidename').onclick = function() {
        let i = m.getAttribute('data-target-idx');
        desktopLayout[i].hideName = !desktopLayout[i].hideName;
        saveDesktop();
        m.style.display = 'none';
    };
    
    document.getElementById('ctx-changeicon').onclick = function() {
        let i = m.getAttribute('data-target-idx');
        let url = prompt("Enter image URL for custom icon:");
        if(url) {
            desktopLayout[i].customIcon = url;
            saveDesktop();
        }
        m.style.display = 'none';
    };
    
    document.getElementById('ctx-delete').onclick = function() {
        let i = m.getAttribute('data-target-idx');
        desktopLayout.splice(i, 1);
        saveDesktop();
        m.style.display = 'none';
    };
}

document.addEventListener('contextmenu', function(e) {
    let ids = ['desktop-area', 'windows-layer', 'bg-video', 'bg-img', 'snow-fx', 'right-sidebar'];
    if(ids.includes(e.target.id) || e.target.tagName === 'BODY' || e.target.closest('#right-sidebar')) {
        e.preventDefault();
        hideAllCtx();
        let m = document.getElementById('desktop-context-menu');
        if(m) {
            m.style.display = 'block';
            let x = e.pageX, y = e.pageY;
            if(x + 200 > window.innerWidth) x = window.innerWidth - 200;
            if(y + 100 > window.innerHeight) y = window.innerHeight - 100;
            m.style.left = x + 'px';
            m.style.top = y + 'px';
        }
    }
});

var DragSystem = {
    dragging: false, startPos: {x:0,y:0}, sourceType: null, sourceEl: null,
    idx: null, appId: null, proxy: document.getElementById('drag-proxy'),
    pImg: document.getElementById('proxy-img'), badge: document.getElementById('folder-badge'),
    
    init: function() {
        window.addEventListener('mousemove', e => this.move(e));
        window.addEventListener('mouseup', e => this.end(e));
    },
    
    start: function(e, el, type, id) {
        this.startPos = {x: e.clientX, y: e.clientY};
        this.sourceType = type; this.sourceEl = el; this.isDragMove = false;
        if(type === 'drawer' || type === 'dock' || type === 'folder') this.appId = id;
        else if(type === 'desktop') { this.idx = id; this.sourceEl.style.opacity = '0.5'; }
    },
    
    move: function(e) {
        if(!this.sourceEl) return;
        let dx = Math.abs(e.clientX - this.startPos.x);
        let dy = Math.abs(e.clientY - this.startPos.y);
        
        if(dx > 3 || dy > 3) {
            if(!this.dragging) document.body.classList.add('is-dragging');   // iframes must not swallow the mouse mid-drag
            this.dragging = true; this.isDragMove = true;
            if(this.sourceType === 'desktop' || this.sourceType === 'drawer' || this.sourceType === 'dock' || this.sourceType === 'folder') {
                if(this.sourceType === 'drawer') toggleAppDrawer();
                if(this.sourceType === 'folder' && !this.folderClosed) {
                    // lift the app out: remember where the folder window was, then get it out of the way
                    let fi = document.querySelector('#folder-view .folder-view-inner');
                    this.panelRect = fi ? fi.getBoundingClientRect() : null;
                    this.folderClosed = true;
                    let fv = document.getElementById('folder-view');
                    if(fv) fv.classList.add('dragging-out');   // fades the window so the desktop shows through
                }
                if(this.sourceType === 'dock') this.dockPreview(e.clientX, e.clientY);
                this.proxy.style.display = 'block';
                this.proxy.style.transform = 'translate3d(' + (e.clientX - 25) + 'px,' + (e.clientY - 25) + 'px,0)';
                
                if(this.sourceType === 'drawer' || this.sourceType === 'dock' || this.sourceType === 'folder') {
                    if(APPS[this.appId]) this.pImg.src = APPS[this.appId].icon;
                } else {
                    let itm = desktopLayout[this.idx];
                    if(itm.type === 'app') {
                        if(APPS[itm.id]) this.pImg.src = APPS[itm.id].icon;
                    } else {
                        this.pImg.src = '';
                        this.badge.style.display = 'flex';
                        this.badge.innerText = itm.apps.length;
                    }
                }
            }
        }
    },
    
    end: function(e) {
        if(!this.sourceEl) return;
        if(!this.isDragMove && this.sourceType === 'desktop') { this.reset(); return; }
        if(!this.dragging) { this.reset(); return; }
        
        if(this.sourceType === 'folder') {
            this.endFromFolder(e);
            this.reset();
            return;
        }
        if(this.sourceType === 'desktop' || this.sourceType === 'drawer' || this.sourceType === 'dock') {
            let nx = Math.round((e.clientX - 40) / 90) * 90;
            let ny = Math.round((e.clientY - 40) / 100) * 100;
            
            let dk = document.getElementById('dock-container'), dr = dk && dk.getBoundingClientRect();
            if(this.sourceType === 'dock' && dr && e.clientY > dr.top - 30 && e.clientY < dr.bottom + 30 && e.clientX > dr.left - 40 && e.clientX < dr.right + 40) {
                // dropped on the taskbar itself: rearrange
                moveDockApp(this.appId, e.clientX, this.dockAt);
                let stop = function(ev) { ev.stopPropagation(); ev.preventDefault(); };
                window.addEventListener('click', stop, true);
                setTimeout(function() { window.removeEventListener('click', stop, true); }, 80);
                this.reset();
                return;
            }
            if(e.clientY > window.innerHeight - 80) {
                if(this.sourceType === 'desktop') desktopLayout.splice(this.idx, 1);
            } else {
                let tIdx = -1;
                let aAll = document.querySelectorAll('.desktop-app');
                for(let i=0; i<aAll.length; i++) {
                    if(aAll[i] !== this.sourceEl) {
                        let r = aAll[i].getBoundingClientRect();
                        if(e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) tIdx = aAll[i].dataset.idx;
                    }
                }
                
                if(tIdx > -1) {
                    let targ = desktopLayout[tIdx];
                    let drp = (this.sourceType === 'drawer' || this.sourceType === 'dock') ? [this.appId] : (desktopLayout[this.idx].type === 'app' ? [desktopLayout[this.idx].id] : desktopLayout[this.idx].apps);
                    
                    if(targ.type === 'app') {
                        targ.type = 'folder';
                        targ.apps = [targ.id].concat(drp);
                        delete targ.id;
                    } else {
                        targ.apps.push.apply(targ.apps, drp);
                    }
                    if(this.sourceType === 'desktop') desktopLayout.splice(this.idx, 1);
                } else {
                    if(this.sourceType === 'drawer' || this.sourceType === 'dock') {
                        desktopLayout.push({type: 'app', id: this.appId, x: nx, y: ny});
                    } else {
                        desktopLayout[this.idx].x = nx;
                        desktopLayout[this.idx].y = ny;
                    }
                }
            }
            saveDesktop();
        }
        this.reset();
    },
    
    // iOS-style: while a pinned app is dragged over the taskbar, the others slide aside to open a gap.
    dockPreview: function(x, y) {
        let dk = document.getElementById('dock-container');
        if(!dk || !this.sourceEl) return;
        let dr = dk.getBoundingClientRect();
        let items = Array.prototype.slice.call(dk.querySelectorAll('.dock-item[data-id]')).filter(function(el) { return APPS[el.dataset.id] && APPS[el.dataset.id].pinned; });
        let src = this.sourceEl, si = items.indexOf(src);
        let over = y > dr.top - 30 && y < dr.bottom + 30 && x > dr.left - 40 && x < dr.right + 40;
        dk.classList.add('dock-reordering');
        src.style.opacity = over ? '0' : '1';
        if(si < 0 || items.length < 2) return;
        let pitch = items[1].offsetLeft - items[0].offsetLeft;
        let others = items.filter(function(el) { return el !== src; });
        let at = others.length;
        if(over) {
            for(let i = 0; i < others.length; i++) {
                let c = dr.left + others[i].offsetLeft + others[i].offsetWidth / 2;   // layout position, ignores our own shifting
                if(x < c) { at = i; break; }
            }
        } else at = si;
        this.dockAt = over ? at : undefined;
        items.forEach(function(el) {
            let to = el === src ? at : (others.indexOf(el) < at ? others.indexOf(el) : others.indexOf(el) + 1);
            el.style.translate = ((to - items.indexOf(el)) * pitch) + 'px 0';
        });
    },
    dockPreviewClear: function() {
        let dk = document.getElementById('dock-container');
        if(!dk) return;
        dk.classList.remove('dock-reordering');
        dk.querySelectorAll('.dock-item').forEach(function(el) { el.style.translate = ''; });
        this.dockAt = undefined;
    },

    // Dropping an app that was dragged out of a folder window.
    endFromFolder: function(e) {
        let src = this.folderItem;
        let id = this.appId;
        let r = this.panelRect;
        this.lastDragEnd = Date.now();
        let fv = document.getElementById('folder-view');
        if(fv) fv.classList.remove('dragging-out');
        let putBack = function() { if(src) openFolderView(src); };   // nothing changes, folder stays open
        if(!src) return;

        // which desktop icon (if any) is under the pointer?
        let tItem = null;
        document.querySelectorAll('.desktop-app').forEach(function(a) {
            let rr = a.getBoundingClientRect();
            if(e.clientX > rr.left && e.clientX < rr.right && e.clientY > rr.top && e.clientY < rr.bottom) tItem = desktopLayout[a.dataset.idx];
        });
        let inPanel = r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        // dropped on the dock, on the folder's own icon, or back on the folder window (with no icon there): put it back
        if(e.clientY > window.innerHeight - 80 || tItem === src || (inPanel && !tItem)) { putBack(); return; }
        let at = src.apps.indexOf(id);
        if(at < 0) { putBack(); return; }

        src.apps.splice(at, 1);
        if(tItem) {
            // onto another icon: join it (an app becomes a folder, a folder just gets the app)
            if(tItem.type === 'app') { tItem.type = 'folder'; tItem.apps = [tItem.id, id]; delete tItem.id; }
            else tItem.apps.push(id);
        } else {
            let nx = Math.round((e.clientX - 40) / 90) * 90;
            let ny = Math.round((e.clientY - 40) / 100) * 100;
            desktopLayout.push({type: 'app', id: id, x: nx, y: ny});
        }
        // tidy the folder it came from: empty folders disappear, a folder with one app turns back into that app
        if(src.apps.length === 0) desktopLayout.splice(desktopLayout.indexOf(src), 1);
        else if(src.apps.length === 1) { src.type = 'app'; src.id = src.apps[0]; delete src.apps; delete src.customName; }
        closeFolderView();
        saveDesktop();
    },

    reset: function() {
        if(this.sourceType === 'dock') this.dockPreviewClear();
        this.folderClosed = false;
        this.dragging = false;
        document.body.classList.remove('is-dragging');
        if(this.sourceEl) this.sourceEl.style.opacity = '1';
        this.sourceEl = null;
        this.proxy.style.display = 'none';
        this.badge.style.display = 'none';
    }
};
DragSystem.init();

window.toggleDesktopSize = function(l) {
    if(l) document.getElementById('desktop-area').classList.add('desktop-large-mode');
    else document.getElementById('desktop-area').classList.remove('desktop-large-mode');
    document.getElementById('desktop-context-menu').style.display = 'none';
};

var unlockedWallpapers = JSON.parse(localStorage.getItem('cine_unlocked_wp')) || ['default'];
window.wpMode = 'both';

// ---- Imported (custom) wallpapers ------------------------------------------
// Pictures and GIFs the user picks from their own device. They live in IndexedDB
// (localStorage is far too small for them) and join wallpaperRegistry under the
// key "custom_<id>", so the rest of the wallpaper code treats them like any other.
var CUSTOM_WP_MAX_BYTES = 30 * 1024 * 1024;
var customWpDB = null;

function openCustomWpDB() {
    return new Promise(function(resolve) {
        try {
            let req = indexedDB.open('trrn_custom_wallpapers', 1);
            req.onupgradeneeded = function() { req.result.createObjectStore('wp', {keyPath: 'id'}); };
            req.onsuccess = function() { resolve(req.result); };
            req.onerror = function() { resolve(null); };
            req.onblocked = function() { resolve(null); };
        } catch(e) { resolve(null); } // storage blocked (private mode, strict settings)
    });
}

function customWpRequest(mode, fn) {
    return new Promise(function(resolve) {
        if(!customWpDB) { resolve(null); return; }
        try {
            let tx = customWpDB.transaction('wp', mode);
            let req = fn(tx.objectStore('wp'));
            tx.oncomplete = function() { resolve(req && req.result !== undefined ? req.result : true); };
            tx.onerror = tx.onabort = function() { resolve(null); };
        } catch(e) { resolve(null); }
    });
}

function registerCustomWallpaper(rec) {
    let key = 'custom_' + rec.id;
    wallpaperRegistry[key] = {id: key, name: rec.name, url: URL.createObjectURL(rec.blob), locked: false, kind: 'image', custom: true};
    return key;
}

async function loadCustomWallpapers() {
    customWpDB = await openCustomWpDB();
    let recs = await customWpRequest('readonly', function(s) { return s.getAll(); });
    if(!Array.isArray(recs)) return;
    recs.sort(function(a, b) { return (a.added || 0) - (b.added || 0); });
    recs.forEach(function(r) { if(r && r.blob) registerCustomWallpaper(r); });
}

// Resolves true if the browser can actually draw the file as a picture.
function canDecodeImage(url) {
    return new Promise(function(resolve) {
        let im = new Image();
        im.onload = function() { resolve(im.naturalWidth > 0); };
        im.onerror = function() { resolve(false); };
        im.src = url;
    });
}

async function importWallpaper(file) {
    let looksLikeImage = (file.type && file.type.indexOf('image/') === 0) || /\.(png|jpe?g|gif|webp|avif|bmp)$/i.test(file.name);
    if(!looksLikeImage) { alert('Please choose a picture or a GIF.'); return; }
    if(file.size > CUSTOM_WP_MAX_BYTES) { alert('That file is too big (limit ' + Math.round(CUSTOM_WP_MAX_BYTES / 1048576) + ' MB).'); return; }

    let probe = URL.createObjectURL(file);
    let ok = await canDecodeImage(probe);
    URL.revokeObjectURL(probe);
    if(!ok) { alert("That file couldn't be read as a picture."); return; }

    let rec = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        name: file.name.replace(/\.[^.]+$/, '').slice(0, 24) || 'My wallpaper',
        blob: file,
        added: Date.now()
    };
    let saved = await customWpRequest('readwrite', function(s) { return s.put(rec); });
    let key = registerCustomWallpaper(rec);
    if(!saved) alert("Your browser won't let this site save files, so this wallpaper will only last until you close the page.");
    setWallpaper(key);
}

async function deleteCustomWallpaper(key) {
    let d = wallpaperRegistry[key];
    if(!d || !d.custom) return;
    if(!confirm('Remove "' + d.name + '" from your wallpapers?')) return;
    await customWpRequest('readwrite', function(s) { return s.delete(key.replace(/^custom_/, '')); });
    URL.revokeObjectURL(d.url);
    delete wallpaperRegistry[key];
    // If it was on screen, put a built-in one back.
    let bV = document.getElementById('bg-video'), bI = document.getElementById('bg-img');
    let lV = document.getElementById('lock-video'), lI = document.getElementById('lock-img');
    if(sysConfig.homeWallpaper === key) {
        updateSysSetting('homeWallpaper', 'Default');
        applyMediaToElements(wallpaperRegistry.Default.url, bV, bI, true);
    }
    if(sysConfig.lockWallpaper === key) {
        updateSysSetting('lockWallpaper', 'green');
        applyMediaToElements(wallpaperRegistry.green.url, lV, lI, false);
    }
    openWallpaperMenu();
}

var wpImportInput = document.getElementById('wp-import-input');
if(wpImportInput) {
    wpImportInput.addEventListener('change', function() {
        let f = this.files && this.files[0];
        this.value = ''; // lets the same file be chosen again later
        if(f) importWallpaper(f);
    });
}

function setWallpaper(k, noti=false, quiet=false) {
    let d = wallpaperRegistry[k];
    if(!d) return;
    
    if(noti && d.locked && !unlockedWallpapers.includes(d.id)) {
        unlockedWallpapers.push(d.id);
        localStorage.setItem('cine_unlocked_wp', JSON.stringify(unlockedWallpapers));
    }
    
    if(window.wpMode === 'home' || window.wpMode === 'both') {
        let bV = document.getElementById('bg-video');
        let bI = document.getElementById('bg-img');
        applyMediaToElements(d.url, bV, bI, true, d.kind);
        updateSysSetting('homeWallpaper', k);
    }
    
    if(window.wpMode === 'lock' || window.wpMode === 'both') {
        let lV = document.getElementById('lock-video');
        let lI = document.getElementById('lock-img');
        applyMediaToElements(d.url, lV, lI, false, d.kind);
        updateSysSetting('lockWallpaper', k);
    }
    
    updateWallpaperLoop();
    if(!quiet) openWallpaperMenu();
}

// Shared smooth close for modal dialogs: play the exit animation, then really close.
function softCloseDialog(d) {
    if (!d || d._closing) return;
    d._closing = true; d.classList.add('out');
    setTimeout(function() { d._closing = false; d.classList.remove('open', 'out'); if (d.close) { try { d.close(); } catch (e) {} } }, 320);
}
(function() {
    var m = document.getElementById('wallpaper-menu');
    if (m) m.addEventListener('cancel', function(e) { e.preventDefault(); softCloseDialog(m); });
})();

function openWallpaperMenu() {
    let m = document.getElementById('wallpaper-menu');
    let gu = document.getElementById('wp-grid-unlocked');
    let gl = document.getElementById('wp-grid-locked');
    if(!m) return;
    
    gu.innerHTML = '';
    gl.innerHTML = '';

    let imp = document.createElement('div');
    imp.className = 'wp-card wp-import';
    imp.setAttribute('role', 'button');
    imp.tabIndex = 0;
    imp.innerHTML = '<i class="fas fa-plus"></i><span>Import picture or GIF</span>';
    let pickFile = function() { let inp = document.getElementById('wp-import-input'); if(inp) inp.click(); };
    imp.onclick = pickFile;
    imp.onkeydown = function(e) { if(e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickFile(); } };
    gu.appendChild(imp);

    for(let k in wallpaperRegistry) {
        let d = wallpaperRegistry[k];
        let ul = !d.locked || unlockedWallpapers.includes(d.id);
        let c = document.createElement('div');
        c.className = "wp-card " + (ul ? "" : "wp-locked");
        
        if(ul) {
            let mHtml = "";
            if(d.kind === 'image' || /\.(png|jpg|jpeg|gif|webp)$/i.test(d.url)) mHtml = '<img src="' + d.url + '" alt="wp">';
            else mHtml = '<video src="' + d.url + '" preload="metadata" playsinline muted loop onmouseover="this.play()" onmouseout="this.pause()"></video>';

            c.innerHTML = mHtml + '<div class="wp-info">' + (d.custom ? '' : d.name) + '</div>';
            if(d.custom) {
                // The name is a file name from the user's device: never put it through innerHTML.
                c.querySelector('.wp-info').textContent = d.name;
                let del = document.createElement('button');
                del.className = 'wp-del';
                del.type = 'button';
                del.title = 'Remove this wallpaper';
                del.setAttribute('aria-label', 'Remove ' + d.name);
                del.innerHTML = '<i class="fas fa-trash"></i>';
                del.onclick = function(e) { e.stopPropagation(); deleteCustomWallpaper(k); };
                c.appendChild(del);
            }
            c.setAttribute('data-key', k);
            c.onclick = function() {
                setWallpaper(this.getAttribute('data-key'));
                let crds = document.querySelectorAll('.wp-card');
                for(let j=0; j<crds.length; j++) crds[j].classList.remove('active-wp');
                this.classList.add('active-wp');
            };
            gu.appendChild(c);
        } else {
            c.innerHTML = '<div class="wp-info"><i class="fas fa-lock"></i></div>';
            gl.appendChild(c);
        }
    }
    
    let chk = document.getElementById('wp-loop-chk');
    if(chk) {
        chk.checked = sysConfig.wpLoop;
        chk.onchange = e => updateSysSetting('wpLoop', e.target.checked);
    }
    // The grid is built first, then the dialog opens, so the fade only has to paint (no layout work mid-animation)
    requestAnimationFrame(function() {
        if(m.showModal) { if(!m.open) m.showModal(); }
        else m.style.display = 'flex';
        m.classList.add('open');
    });
}

var sInp = document.querySelector('.drawer-search-input');  // typing a wallpaper code + Enter works here
function findWallpaperCode(q) {
    q = (q || '').trim().toLowerCase();
    if(!q) return null;
    for(let k in wallpaperRegistry) {
        let d = wallpaperRegistry[k];
        if(k.toLowerCase() === q || String(d.id).toLowerCase() === q) return k;
    }
    return null;
}
if(sInp) {
    sInp.addEventListener('keydown', function(e) {
        if(e.key !== 'Enter') return;
        let key = findWallpaperCode(this.value);
        if(!key) return;
        let d = wallpaperRegistry[key];
        if(!d.locked) return;   // only secret codes; plain names like "green" just search apps
        let wasLocked = d.locked && !unlockedWallpapers.includes(d.id);
        this.value = "";
        filterDrawer('');
        this.blur();
        let dr = document.getElementById('app-drawer');
        if(dr && dr.classList.contains('open')) toggleAppDrawer();
        setWallpaper(key, true, true);
        showNotification(wasLocked ? 'Code accepted' : 'Wallpaper set', d.name + (wasLocked ? ' unlocked.' : ' applied.'));
    });
}

var cvsSnow = document.getElementById('snow-fx');
if(cvsSnow) {
    var ctxSnow = cvsSnow.getContext('2d');
    var sW = window.innerWidth, sH = window.innerHeight;
    cvsSnow.width = sW; cvsSnow.height = sH;
    
    var flakes = [];
    for(var f=0; f<30; f++) flakes.push({x: Math.random()*sW, y: Math.random()*sH, r: Math.random()*2, s: Math.random()+0.5});
    
    function drawSnow() {
        if(isDesktopActive && !window.Vibes) {
            ctxSnow.clearRect(0, 0, sW, sH);
            ctxSnow.fillStyle = "rgba(255,255,255,0.3)";
            for(let i=0; i<flakes.length; i++) {
                let fl = flakes[i];
                ctxSnow.beginPath();
                ctxSnow.arc(fl.x, fl.y, fl.r, 0, Math.PI * 2);
                ctxSnow.fill();
                fl.y += fl.s;
                if(fl.y > sH) fl.y = 0;
            }
        }
        requestAnimationFrame(drawSnow);
    }
    drawSnow();
}

var MODES = ['FAST', 'THINKING', 'LIVE'];
var cMode = 0;
var isCiriActive = false;
var holdTimer = null;
var hasBootCiri = false;
var expectKey = false;
var sStream = null;
var cImgB64 = null;
var cImgMime = null;

function checkApiKey() {
    let st = document.getElementById('status-text');
    let si = document.getElementById('status-icon');
    if(!st) return;
    if(localStorage.getItem('ciri_key')) {
        st.textContent = "Secure"; st.className = "secure";
        si.innerHTML = '<svg class="secure-svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="M9 12l2 2 4-4"></path></svg>';
    } else {
        st.textContent = "Unstable"; st.className = "unstable";
        si.innerHTML = '<svg class="unstable-svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>';
    }
}
checkApiKey();

window.autoGrow = function(el) { el.style.height = "5px"; el.style.height = (el.scrollHeight) + "px"; };

window.addEventListener('keydown', function(e) {
    if(e.altKey && (e.code === 'KeyS' || e.key.toLowerCase() === 's')) {
        if(!holdTimer && !isCiriActive) {
            holdTimer = setTimeout(function() {
                document.body.classList.add('ciri-active');
                isCiriActive = true;
                let cInp = document.getElementById('chat-input');
                if(!hasBootCiri) {
                    let bs = document.getElementById('ciri-boot-screen');
                    if(bs) bs.style.display = 'flex';
                    setTimeout(function(){ document.getElementById('boot-ciri-text').classList.add('typing'); }, 300);
                    setTimeout(function(){ document.getElementById('boot-sub-text').classList.add('show'); }, 1100);
                    setTimeout(function() {
                        document.getElementById('boot-loader').style.opacity = '1';
                        setTimeout(function() {
                            document.getElementById('boot-status-text').textContent = "Connection Established.";
                            document.getElementById('boot-spinner').style.display = 'none';
                            setTimeout(function() {
                                bs.style.filter = 'blur(10px)'; bs.style.opacity = '0';
                                setTimeout(function() {
                                    bs.style.display = 'none';
                                    hasBootCiri = true;
                                    if(cInp) cInp.focus();
                                }, 800);
                            }, 1800);
                        }, 1000);
                    }, 2200);
                } else {
                    setTimeout(function(){ if(cInp) cInp.focus(); }, 100);
                }
            }, 2000);
        }
    } else if(e.code === 'Escape' && isCiriActive) {
        closeCiri();
    }
});

window.addEventListener('keyup', function(e) {
    if(e.code === 'KeyS' || e.key.toLowerCase() === 's' || e.key === 'Alt') {
        clearTimeout(holdTimer); holdTimer = null;
    }
});

window.closeCiri = function() {
    document.body.classList.remove('ciri-active');
    isCiriActive = false;
};

var aMedia = null;
var nHide;
var cNoti = document.getElementById('cine-noti');

function showNoti() {
    if(!cNoti) return;
    cNoti.classList.add('active'); cNoti.classList.remove('minimized');
    let rb = document.getElementById('restore-btn');
    if(rb) rb.classList.remove('visible');
    resetNH();
}

function hideNoti() {
    if(!cNoti) return;
    cNoti.classList.remove('active'); cNoti.classList.remove('minimized');
    let rb = document.getElementById('restore-btn');
    if(rb) rb.classList.remove('visible');
    clearTimeout(nHide);
}

function resetNH() {
    clearTimeout(nHide);
    if(cNoti && cNoti.classList.contains('active') && !cNoti.classList.contains('minimized')) {
        nHide = setTimeout(function() {
            cNoti.classList.add('minimized');
            setTimeout(function(){ let rb = document.getElementById('restore-btn'); if(rb) rb.classList.add('visible'); }, 300);
        }, 5000);
    }
}

if(cNoti) {
    cNoti.addEventListener('mouseenter', function(){ clearTimeout(nHide); });
    cNoti.addEventListener('mouseleave', resetNH);
    let mn = document.getElementById('minimize-noti-btn');
    if(mn) mn.onclick = function() {
        cNoti.classList.add('minimized');
        setTimeout(function(){ let rb = document.getElementById('restore-btn'); if(rb) rb.classList.add('visible'); }, 300);
    };
    let rbtn = document.getElementById('restore-btn');
    if(rbtn) rbtn.onclick = function() {
        this.classList.remove('visible');
        cNoti.classList.remove('minimized');
        resetNH();
    };
    let clbtn = document.getElementById('close-noti-btn');
    if(clbtn) clbtn.onclick = function() {
        if(aMedia) aMedia.pause();
        hideNoti();
    };
}

setInterval(function() {
    let fnd = null;
    let md = document.querySelectorAll('audio, video');
    for(let i=0; i<md.length; i++) {
        let m = md[i];
        if(!m.paused && !m.muted && m.volume > 0 && !['bg-video', 'lock-video', 'boot-video'].includes(m.id)) fnd = m;
    }
    
    let ifr = document.querySelectorAll('iframe');
    for(let j=0; j<ifr.length; j++) {
        try {
            let idc = ifr[j].contentDocument || ifr[j].contentWindow.document;
            if(idc) {
                let imd = idc.querySelectorAll('audio, video');
                for(let k=0; k<imd.length; k++) {
                    if(!imd[k].paused && !imd[k].muted && imd[k].volume > 0) fnd = imd[k];
                }
            }
        } catch(e) {}
    }
    
    isMediaPlaying = !!fnd;
    if(fnd !== aMedia) {
        if(fnd) { aMedia = fnd; setupM(); showNoti(); }
        else { aMedia = null; hideNoti(); }
    }
    
    if(aMedia) {
        let ct = document.getElementById('current-time');
        if(ct) ct.textContent = fmtT(aMedia.currentTime);
        if(isFinite(aMedia.duration) && aMedia.duration > 0) {
            let pf = document.getElementById('progress-fill');
            if(pf) pf.style.width = ((aMedia.currentTime / aMedia.duration) * 100) + "%";
            let tt = document.getElementById('total-time');
            if(tt) tt.textContent = fmtT(aMedia.duration);
        }
    }
}, 1000);

function setupM() {
    if(!aMedia) return;
    let nt = document.getElementById('noti-title');
    if(nt) nt.innerText = aMedia.title || "Web Media Playing";
    
    let pp = document.getElementById('play-pause');
    if(pp) pp.onclick = function() { aMedia.paused ? aMedia.play() : aMedia.pause(); resetNH(); };
    
    aMedia.addEventListener('play', function() {
        let iPl = document.getElementById('icon-play');
        let iPa = document.getElementById('icon-pause');
        if(iPl) iPl.classList.add('hidden-svg');
        if(iPa) iPa.classList.add('visible-svg');
        showNoti();
    });
    
    aMedia.addEventListener('pause', function() {
        let iPl = document.getElementById('icon-play');
        let iPa = document.getElementById('icon-pause');
        if(iPl) { iPl.classList.remove('hidden-svg'); iPl.classList.add('visible-svg'); }
        if(iPa) { iPa.classList.remove('visible-svg'); iPa.classList.add('hidden-svg'); }
    });
    
    let sb = document.getElementById('skip-back');
    if(sb) sb.onclick = function() { if(isFinite(aMedia.currentTime)) aMedia.currentTime = Math.max(0, aMedia.currentTime - 15); resetNH(); };
    
    let sf = document.getElementById('skip-forward');
    if(sf) sf.onclick = function() { if(isFinite(aMedia.duration) && aMedia.duration > 0) aMedia.currentTime = Math.min(aMedia.duration, aMedia.currentTime + 15); resetNH(); };
    
    let pha = document.getElementById('progress-hit-area');
    if(pha) pha.onclick = function(e) {
        if(isFinite(aMedia.duration) && aMedia.duration > 0) {
            let r = this.getBoundingClientRect();
            let p = (e.clientX - r.left) / r.width;
            aMedia.currentTime = p * aMedia.duration;
        }
        resetNH();
    };
}

function fmtT(s) {
    if(isNaN(s) || !isFinite(s)) return "0:00";
    let m = Math.floor(s / 60);
    let se = Math.floor(s % 60);
    return m + ":" + se.toString().padStart(2, '0');
}

function drawFV() {
    requestAnimationFrame(drawFV);
    let cv = document.getElementById('visualizer');
    if(!cv) return;
    let cx = cv.getContext('2d');
    
    cv.width = cv.parentElement.clientWidth;
    cv.height = 14;
    
    let bL = 32;
    cx.clearRect(0, 0, cv.width, cv.height);
    let bW = (cv.width / bL) * 2;
    let xP = 0;
    
    for(let i=0; i<bL; i++) {
        let bH = aMedia && !aMedia.paused ? (Math.random() * cv.height) : 2;
        cx.fillStyle = "#fff";
        cx.beginPath();
        cx.roundRect(xP, cv.height - bH, bW - 1.5, bH, 2);
        cx.fill();
        xP += bW;
    }
}
drawFV();

var fLT = performance.now();
var fFr = 0;
var fLC = 0;

function chkFps() {
    let nw = performance.now();
    fFr++;
    if(nw - fLT >= 1000) {
        let cFps = fFr;
        let fv = document.getElementById('fps-val');
        if(fv) fv.innerText = cFps;

        if(cFps <= 20) {
            fLC++;
            if(fLC >= 5 && !sysConfig.optBg) {
                sysConfig.optBg = true;
                autoOptActive = true; // temporary: not saved, see saveSysConfig()
                let bv = document.getElementById('bg-video');
                let lv = document.getElementById('lock-video');
                if(bv) bv.pause();
                if(lv) lv.pause();
                showNotification("System Optimized", "Low FPS detected. Backgrounds paused until you reload.");
            }
        } else {
            fLC = 0;
        }
        
        fFr = 0;
        fLT = nw;
    }
    requestAnimationFrame(chkFps);
}
requestAnimationFrame(chkFps);


// Lag helper: turn the live blur off while a window or widget is being dragged or resized.
(function() {
    var root = document.documentElement;
    document.addEventListener('pointerdown', function(e) {
        if(e.target && e.target.closest && e.target.closest('.win-header, [class*="win-resize"], .widget, #split-divider')) root.classList.add('dragging-lite');
    }, true);
    function off() { root.classList.remove('dragging-lite'); }
    document.addEventListener('pointerup', off, true);
    document.addEventListener('pointercancel', off, true);
    window.addEventListener('blur', off);
})();


// The blurred backdrop behind Settings only shows while the Settings window is actually open and visible
function syncSettingsBackdrop() {
    let w = document.getElementById('win-settings'), bd = document.getElementById('settings-backdrop');
    let shown = !!(w && w.classList.contains('active') && !w.classList.contains('minimized') && !w.classList.contains('closing'));
    if(bd) {
        if(!shown) { bd.classList.remove('on'); if(!bd._rm) bd._rm = setTimeout(function() { bd.remove(); }, 400); }
        else { clearTimeout(bd._rm); bd._rm = null; bd.classList.add('on'); }
    }
}
(function() {
    let layer = document.getElementById('windows-layer');
    if(!layer) return;
    new MutationObserver(syncSettingsBackdrop).observe(layer, { attributes: true, attributeFilter: ['class', 'id'], subtree: true, childList: true });
})();
