/* ═══════════════════════════════════════════════════════════
   RUFOS & PRISCA — INVITATION DE MARIAGE
   Animations maison (aucune bibliothèque) : une seule boucle
   requestAnimationFrame pour les apparitions, la parallaxe et la frise.
   Seuls transform et opacity bougent pendant l'ouverture et dans l'album, pour rester fluide.
   ═══════════════════════════════════════════════════════════ */

const root     = document.documentElement;
const motionOK = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

/* ─── 1. OUVERTURE : la cire se casse, le rabat se lève, la photo apparaît ─── */
const loadingScreen = document.getElementById('loading-screen');

// Connexion très lente : le filet de sécurité CSS a déjà retiré l'écran d'ouverture
// et le contenu est affiché : on n'anime plus rien, pour ne pas le faire disparaître.
const introSkipped = getComputedStyle(loadingScreen).visibility === 'hidden';
const animated     = motionOK && !introSkipped && 'IntersectionObserver' in window;
// Lien direct vers une rubrique (le bouton « Répondre » de la carte) : on y va sans rejouer l'enveloppe
const deepLink     = location.hash.length > 1 && location.hash !== '#home' && !!document.getElementById(location.hash.slice(1));

if (animated) {
    // « prep » coupe les transitions le temps de poser l'état de départ : sinon les éléments
    // s'effaceraient en fondu derrière l'enveloppe et l'entrée de l'accueil serait décalée.
    root.classList.add('anim', 'prep');
    splitWords();
    void root.offsetHeight;
    root.classList.remove('prep');
}

// La page est à l'invité : tout redevient accessible et l'accueil entre en scène
function openInvitation() {
    if (root.classList.contains('opened')) return;
    root.classList.add('opened');
    // le crème de l'enveloppe laisse place aux teintes de la page : rebond de défilement et barre du navigateur
    root.style.background = '#321E18';
    document.querySelector('meta[name="theme-color"]').content = '#3A100D';
    [...document.body.children].forEach(el => { el.inert = false; });
    startReveals();
    startGoldDust();
}

if (!animated || deepLink || !loadingScreen.animate) {
    loadingScreen.remove();
    queueMicrotask(openInvitation);      // après la lecture complète de ce fichier
    // Les polices, en arrivant, déplacent un peu la page : on se recale sur la rubrique demandée,
    // sauf si l'invité a déjà commencé à défiler
    if (deepLink) {
        let moved = false;
        ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(type => window.addEventListener(type, () => { moved = true; }, { once: true, passive: true }));
        const settle = () => { if (!moved) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant', block: 'start' }); };
        window.addEventListener('load', settle);
        document.fonts?.ready.then(settle);
    }
} else {
    playEnvelope();
}

function playEnvelope() {
    const q     = name => loadingScreen.querySelector('.ouv-' + name);
    const scene = q('scene'), flap = q('rabat'), seal = q('sceau');
    const DOUX  = 'cubic-bezier(.45, .05, .25, 1)';
    const pause   = ms => new Promise(done => setTimeout(done, ms));
    const decoded = imgs => Promise.all(imgs.map(img => img.decode ? img.decode().catch(() => {}) : null));

    // Déjà venu pendant cette visite : l'enveloppe s'ouvre seule, un peu plus vite
    let seen = false;
    try { seen = sessionStorage.getItem('rp-ouvert') === '1'; sessionStorage.setItem('rp-ouvert', '1'); } catch (e) { /* navigation privée */ }

    let speed = seen ? 1.5 : 1, started = false, ready = false, over = false, autoTimer = 0;
    const running = [];
    function anim(el, frames, ms, easing = DOUX, delay = 0) {
        const a = el.animate(frames, { duration: ms, delay, easing, fill: 'both' });
        a.playbackRate = speed;
        running.push(a);
        return a.finished.catch(() => {});
    }
    const beat = ms => anim(q('onde'), [{ opacity: 0 }, { opacity: 0 }], ms);      // une pause qui suit la vitesse

    // Rien derrière l'enveloppe n'est atteignable au clavier ; la page ne défile pas
    [...document.body.children].forEach(el => { if (el !== loadingScreen) el.inert = true; });
    loadingScreen.style.animation = 'none';
    loadingScreen.addEventListener('wheel', e => e.preventDefault(), { passive: false });
    loadingScreen.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
    if (finePointer) q('apres').textContent = "Cliquez sur le sceau pour l'ouvrir";

    function finish() {
        if (over) return;
        over = true;
        openInvitation();
        loadingScreen.remove();
        document.removeEventListener('keydown', onKey);
    }

    function onKey(e) {
        if (e.key === 'Tab') return;
        if (['Enter', ' ', 'Escape', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'End', 'Home'].includes(e.key)) {
            e.preventDefault();
            if (!started) open(); else if (e.key === 'Escape') hurry();
        }
    }
    document.addEventListener('keydown', onKey);
    loadingScreen.addEventListener('click', open);

    function hurry() { speed = 6; running.forEach(a => { a.playbackRate = 6; }); }

    function open() {
        if (started) return;
        started = true;
        if (!ready) return;                              // touché trop tôt : elle s'ouvrira dès qu'elle est là
        clearTimeout(autoTimer);
        setTimeout(finish, 14000);                       // quoi qu'il arrive, l'invité entre
        unfold().catch(finish);
    }

    async function unfold() {
        const hero   = document.querySelector('.hero-media img');
        const loaded = Promise.race([decoded([...$$('.ouv-dos img, .ouv-revers', loadingScreen), hero]), pause(3500)]);
        const halves = [q('cire-haut'), q('cire-bas')];
        loadingScreen.classList.add('pret', 'joue');

        // 1. Le sceau s'enfonce à peine sous le doigt : on sait que le geste est compris
        anim(q('avant'), [{ opacity: 1 }, { opacity: 0 }], 1000, 'ease-in-out');
        anim(q('apres'), [{ opacity: 1 }, { opacity: 0 }], 700, 'ease-in-out');
        [seal, ...halves].forEach(el => anim(el, [{ transform: 'scale(1)' }, { transform: 'scale(.96)' }, { transform: 'scale(1)' }], 700, 'ease-in-out'));
        await Promise.all([beat(420), loaded]);

        // Une seule avancée, lente et continue, vers le sceau : elle porte tout le reste jusqu'à la photo
        anim(scene, [{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }], 6200, 'cubic-bezier(.3, .1, .3, 1)');
        await beat(650);

        // 2. La fêlure court de gauche à droite, et la cire se sépare
        await anim(seal, [{ clipPath: 'inset(-5% -5% -5% -5%)' }, { clipPath: 'inset(-5% -5% -5% 105%)' }], 1300, 'cubic-bezier(.4, .1, .5, .95)');
        anim(halves[1], [{ transform: 'none' }, { transform: 'translate3d(0, 4%, 0) rotate(-1.6deg)' }], 1700);
        await beat(450);

        // 3. Le rabat se lève d'un seul geste, sa moitié de sceau avec lui, et le regard monte avec eux
        anim(q('ombre'), [{ opacity: 1 }, { opacity: 0 }], 1500, 'ease-out');
        anim(flap, [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(180deg)' }], 3300, 'cubic-bezier(.45, .05, .45, .95)');
        anim(scene, [{ translate: '0 0' }, { translate: '0 26vh' }], 3700, 'cubic-bezier(.45, .05, .35, 1)');
        await beat(2250);

        // 4. L'enveloppe se fond dans la lumière, et la photo en sort
        anim(scene, [{ opacity: 1 }, { opacity: 0 }], 1500, 'cubic-bezier(.4, 0, .6, 1)');
        await beat(1000);
        openInvitation();
        await anim(loadingScreen, [{ opacity: 1 }, { opacity: 0 }], 1700, 'cubic-bezier(.4, 0, .4, 1)');
        finish();
    }

    // L'enveloppe entre quand ses images sont prêtes, et s'ouvre seule si personne n'y touche
    // (réseau coupé ou trop lent : on entre directement plutôt que de montrer une enveloppe incomplète)
    const front = $$('.ouv-poche > img:first-child, .ouv-rabat > img:first-child, .ouv-cire-haut, .ouv-cire-bas, .ouv-sceau img', loadingScreen);
    Promise.race([decoded(front), pause(7000)]).then(() => {
        if (!front.every(img => img.complete && img.naturalWidth)) { finish(); return; }
        ready = true;
        loadingScreen.classList.add('pret');
        if (started) { started = false; open(); }
        else autoTimer = setTimeout(open, seen ? 1200 : 10000);
    });
}

/* ─── 2. APPARITIONS ────────────────────────────────────── */
// Découpe un titre en mots : <span class="w"><i>mot</i></span>. Les espaces restent
// du vrai texte, donc la lecture d'écran et la copie ne changent pas.
function splitWords() {
    $$('[data-split]').forEach(el => {
        const out = document.createDocumentFragment();
        let   n   = 0;
        el.childNodes.forEach(node => {
            if (node.nodeName === 'BR') { out.append(document.createElement('br')); return; }
            node.textContent.split(/([ \t\n\r]+)/).forEach(part => {      // garde les espaces insécables
                if (!part) return;
                if (!part.replace(/[ \t\n\r]+/, '')) { out.append(' '); return; }
                const w = document.createElement('span');
                const t = document.createElement('i');
                w.className = 'w';
                w.style.setProperty('--i', n++);
                t.textContent = part;
                w.append(t);
                out.append(w);
            });
        });
        el.replaceChildren(out);
    });
}

// Éléments encore à révéler. On compare leur position à l'écran plutôt que d'utiliser
// IntersectionObserver : un élément masqué par clip-path (rideau, écriture) y est compté
// comme invisible et ne se déclencherait jamais.
let pending = [];

function startReveals() {
    if (!animated) return;
    pending = $$('[data-reveal], [data-split]:not([data-split="scrub"])');
    requestFrame();
}

function revealVisible(vh) {
    if (!pending.length) return;
    const atEnd = window.scrollY + vh >= root.scrollHeight - 4;
    const line  = atEnd ? vh : vh * 0.86;
    // Lire toutes les positions d'abord, écrire ensuite : pas de recalcul en boucle
    const show = pending.filter(el => el.getBoundingClientRect().top < line);
    if (!show.length) return;
    show.forEach(el => el.classList.add('in'));
    pending = pending.filter(el => !show.includes(el));
}

/* ─── 3. DÉFILEMENT : parallaxe, frise, verset, barre ─── */
const header      = document.querySelector('.header');
const progressBar = document.getElementById('scroll-progress');
const timeline    = document.querySelector('.timeline');
const moments     = $$('.moment');
const scrubWords  = $$('[data-split="scrub"] .w');
const scrubBox    = document.querySelector('.interlude-quote');
const musicPlayer = document.getElementById('music-player');
const layers      = animated ? $$('[data-depth]').map(el => ({
    el, box: el.closest('section') === el.parentElement ? el.parentElement : el.parentElement.closest('.arch, .rsvp-visual, section'),
    depth: parseFloat(el.dataset.depth), y: null,
})) : [];

let lastY = window.scrollY, linePos = 0, frame = 0;

function onFrame() {
    frame = 0;
    const y    = window.scrollY;
    const vh   = window.innerHeight;
    const max  = root.scrollHeight - vh;
    let moving = false;

    progressBar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    header.classList.toggle('scrolled', y > 60);
    // La barre s'efface en descendant et revient dès qu'on remonte
    if (Math.abs(y - lastY) > 6) {
        header.classList.toggle('tucked', y > lastY && y > vh * 0.7);
        // Le bouton musique aussi, sauf pendant l'écoute
        musicPlayer.classList.toggle('range', y > lastY && y > vh * 0.7 && !musicPlayer.querySelector('.playing'));
        lastY = y;
    }

    // Parallaxe amortie : chaque image rattrape doucement sa position cible
    layers.forEach(layer => {
        const box = layer.box.getBoundingClientRect();
        if (box.bottom < -200 || box.top > vh + 200) return;
        const isHero = layer.box.id === 'home';
        const target = isHero ? Math.max(0, -box.top) * layer.depth * 1.6
                              : ((box.top + box.height / 2) - vh / 2) * -layer.depth;
        layer.y = layer.y === null ? target : layer.y + (target - layer.y) * 0.14;
        if (Math.abs(target - layer.y) > 0.3) moving = true; else layer.y = target;
        layer.el.style.transform = `translate3d(0, ${layer.y.toFixed(2)}px, 0)`;
    });

    if (animated && timeline) {
        const box    = timeline.getBoundingClientRect();
        const target = Math.min(1, Math.max(0, (vh * 0.62 - box.top) / box.height));
        linePos += (target - linePos) * 0.12;
        if (Math.abs(target - linePos) > 0.001) moving = true; else linePos = target;
        timeline.style.setProperty('--p', linePos.toFixed(4));
        moments.forEach(m => m.classList.toggle('is-past', m.offsetTop + 20 < linePos * box.height));
    }

    if (scrubWords.length) {
        const box  = scrubBox.getBoundingClientRect();
        const done = (vh * 0.97 - box.top) / (vh * 0.36);      // tout est lisible quand le texte arrive au milieu
        scrubWords.forEach((w, i) => w.classList.toggle('lit', i / scrubWords.length < done));
    }

    revealVisible(vh);
    if (moving) requestFrame();
}

function requestFrame() { if (!frame) frame = requestAnimationFrame(onFrame); }
window.addEventListener('scroll', requestFrame, { passive: true });
window.addEventListener('resize', requestFrame);
window.addEventListener('load', requestFrame);
requestFrame();

// Rubrique en cours dans le menu
if ('IntersectionObserver' in window) {
    const links = $$('.nav-links a[href^="#"]');
    const spy = new IntersectionObserver(entries => entries.forEach(entry => {
        if (entry.isIntersecting) links.forEach(a => a.classList.toggle('is-current', a.hash === '#' + entry.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(section => spy.observe(section));
}

/* ─── 4. POUSSIÈRE D'OR (accueil) ───────────────────────── */
function startGoldDust() {
    const canvas = document.querySelector('.gold-dust');
    const ctx    = canvas && canvas.getContext('2d');
    if (!ctx || !animated) return;

    const small = window.innerWidth < 900;
    const dpr   = Math.min(window.devicePixelRatio || 1, 1.5);
    const motes = Array.from({ length: small ? 22 : 46 }, () => ({
        x: Math.random(), y: Math.random(), r: 0.5 + Math.random() * 1.5,
        v: 0.010 + Math.random() * 0.022, sway: Math.random() * 6.28, tw: 0.5 + Math.random() * 1.4,
    }));
    let w, h, last = 0, visible = true, raf = 0;

    // Un seul grain dessiné d'avance, réutilisé partout (bien plus léger qu'un flou par particule)
    const grain = document.createElement('canvas');
    grain.width = grain.height = 32;
    const g = grain.getContext('2d');
    const glow = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, 'rgba(255, 240, 196, 1)');
    glow.addColorStop(0.25, 'rgba(241, 205, 120, .75)');
    glow.addColorStop(1, 'rgba(212, 175, 55, 0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, 32, 32);

    function size() {
        w = canvas.width  = canvas.clientWidth  * dpr;
        h = canvas.height = canvas.clientHeight * dpr;
    }
    function draw(t) {
        raf = requestAnimationFrame(draw);
        if (t - last < 33) return;                       // 30 images/s suffisent
        const dt = Math.min(0.1, (t - last) / 1000);
        last = t;
        ctx.clearRect(0, 0, w, h);
        motes.forEach(m => {
            m.y -= m.v * dt;
            if (m.y < -0.03) { m.y = 1.03; m.x = Math.random(); }
            const x = (m.x + Math.sin(t / 2600 + m.sway) * 0.012) * w;
            const d = m.r * 5 * dpr;
            ctx.globalAlpha = 0.18 + 0.5 * (0.5 + 0.5 * Math.sin(t / 900 * m.tw + m.sway));
            ctx.drawImage(grain, x - d / 2, m.y * h - d / 2, d, d);
        });
    }
    function toggle() {
        const run = visible && !document.hidden;
        if (run && !raf) raf = requestAnimationFrame(draw);
        if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    size();
    window.addEventListener('resize', size);
    document.addEventListener('visibilitychange', toggle);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; toggle(); }).observe(canvas);
}

/* ─── 5. MENU ───────────────────────────────────────────── */
const mobileMenu = document.getElementById('mobile-menu');
const navLinks   = document.querySelector('.nav-links');

function setMenu(open) {
    mobileMenu.classList.toggle('active', open);
    navLinks.classList.toggle('active', open);
    header.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    $$('main, body > .footer, #music-player').forEach(el => { el.inert = open; });      // le clavier reste dans le menu
    mobileMenu.setAttribute('aria-expanded', String(open));
    mobileMenu.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
}

mobileMenu.addEventListener('click', () => setMenu(!navLinks.classList.contains('active')));
$$('.nav-links a, .logo').forEach(link => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && navLinks.classList.contains('active')) {
        setMenu(false);
        mobileMenu.focus();
    }
});
// Téléphone tourné ou fenêtre élargie, menu ouvert : on libère le défilement
matchMedia('(min-width: 901px)').addEventListener?.('change', e => { if (e.matches) setMenu(false); });

/* ─── 6. COUNTDOWN ─────────────────────────────────────── */
// Le jour J, le compteur laisse place à un message ; le lendemain, le bandeau disparaît.
// Le nouveau chiffre monte à la place de l'ancien
function setDigit(el, text) {
    if (!el || el.textContent === text) return;
    const first = el.textContent === '--';
    el.textContent = text;
    if (!first && motionOK && el.animate) {
        el.animate([{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'none', opacity: 1 }],
                   { duration: 620, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    }
}

function startCountdown(targetDate, ids, containerId, doneMsg, dayEndDate) {
    const target   = new Date(targetDate).getTime();
    const dayEnd   = new Date(dayEndDate).getTime();
    const elements = ids.map(id => document.getElementById(id));
    let   interval;

    function update() {
        const now = Date.now();
        const gap = target - now;

        if (gap < 0) {
            clearInterval(interval);
            const container = document.getElementById(containerId);
            if (!container) return;
            if (now > dayEnd) {
                container.closest('.countdown-bar').hidden = true;
            } else {
                container.innerHTML = '<span class="countdown-done">' + doneMsg + '</span>';
                container.closest('.countdown-bar').querySelector('.countdown-label').hidden = true;      // « Le grand jour approche » n'a plus de sens
            }
            return;
        }

        const d = Math.floor(gap / 86400000);
        const h = Math.floor((gap % 86400000) / 3600000);
        const m = Math.floor((gap % 3600000)  /   60000);
        const s = Math.floor((gap %   60000)  /    1000);
        const fmt = n => String(n).padStart(2, '0');

        [d, h, m, s].forEach((value, i) => setDigit(elements[i], fmt(value)));
    }

    // Remplir immédiatement (pas attendre 1s) — `interval` doit exister avant cet appel :
    // si la date cible est déjà passée, update() appelle clearInterval(interval) tout de suite.
    interval = setInterval(update, 1000);
    update();
}

// Côte d'Ivoire est en UTC+0 toute l'année (pas de changement d'heure) :
// on fixe l'offset explicitement pour que le compte à rebours soit correct
// quel que soit le fuseau horaire du visiteur.

// Premier rendez-vous : mairie du Plateau, 20 Fév 2027, 9h
startCountdown('2027-02-20T09:00:00Z',
    ['days', 'hours', 'minutes', 'seconds'],
    'countdown',
    'C\'est aujourd\'hui !',
    '2027-02-20T23:59:59Z');

/* ─── 8. MUSIC PLAYER ───────────────────────────────────── */
const musicBtn   = document.getElementById('music-toggle');
const bgMusic    = document.getElementById('bg-music');
const musicLabel = document.querySelector('.music-label');
let   userPaused     = false;
let   resumeOnReturn = false;

// Volume très doux. Attention : iOS ignore cette valeur (le volume y est celui du téléphone).
bgMusic.volume = 0.05;

// L'interface suit l'état réel du lecteur (pause imposée par un appel entrant,
// chargement en cours, erreur réseau…) au lieu d'une variable qui pouvait diverger.
function setPlayingState(playing) {
    musicBtn.classList.toggle('playing', playing);
    musicBtn.setAttribute('aria-pressed', String(playing));
    musicLabel.textContent = playing ? 'Couper la musique' : 'Musique';
}

bgMusic.addEventListener('play',    () => setPlayingState(true));
bgMusic.addEventListener('playing', () => setPlayingState(true));
bgMusic.addEventListener('pause',   () => setPlayingState(false));
bgMusic.querySelector('source').addEventListener('error', () => setPlayingState(false));

function playMusic() {
    userPaused = false;
    return bgMusic.play();
}

function pauseMusic() {
    userPaused = true;
    bgMusic.pause();
}

// Pas de lecture automatique : la musique ne démarre que sur le bouton.
musicBtn.addEventListener('click', () => {
    if (bgMusic.paused) {
        playMusic().catch(() => {});
    } else {
        pauseMusic();
    }
});

// Couper quand l'invité quitte l'onglet (retour sur WhatsApp…), reprendre au retour
document.addEventListener('visibilitychange', () => {
    if (document.hidden && !bgMusic.paused) {
        resumeOnReturn = true;
        bgMusic.pause();
    } else if (!document.hidden && resumeOnReturn) {
        resumeOnReturn = false;
        if (!userPaused) bgMusic.play().catch(() => {});
    }
});

setPlayingState(false);

/* ─── 9. DRESS CODE : LES QUATRE SOIES ──────────────────── */
const silkBox = document.querySelector('.silks');
const silks   = $$('.silk');
let   silkTimer = null;

function openSilk(target) {
    silks.forEach(silk => {
        const open = silk === target;
        silk.classList.toggle('is-open', open);
        silk.setAttribute('aria-pressed', String(open));
    });
}
function stopSilks() { clearInterval(silkTimer); silkTimer = null; }

silks.forEach(silk => {
    silk.addEventListener('click', () => { silkTouched = true; stopSilks(); openSilk(silk); });
    silk.addEventListener('focus', () => { stopSilks(); if (silk.matches(':focus-visible')) openSilk(silk); });
    if (finePointer) silk.addEventListener('pointerenter', () => { silkTouched = true; stopSilks(); openSilk(silk); });
});

// Tant que l'invité n'y touche pas, les couleurs se présentent tour à tour (un seul tour)
let silkTouched = false;
if (animated) {
    let turns = 0;
    new IntersectionObserver(([entry]) => {
        stopSilks();
        if (!entry.isIntersecting || silkTouched || turns >= silks.length) return;
        silkTimer = setInterval(() => {
            const next = (silks.findIndex(s => s.classList.contains('is-open')) + 1) % silks.length;
            openSilk(silks[next]);
            if (++turns >= silks.length) stopSilks();
        }, 3000);
    }, { threshold: 0.6 }).observe(silkBox);
}

/* ─── 10. RSVP FORM ─────────────────────────────────────── */
const rsvpForm    = document.getElementById('rsvp-form');
const rsvpSuccess = document.getElementById('rsvp-success');
const guestMinus  = document.getElementById('guest-minus');
const guestPlus   = document.getElementById('guest-plus');
const guestDisplay= document.getElementById('guest-display');
const guestInput  = document.getElementById('guest-input');
const submitBtn   = document.querySelector('.btn-rsvp-submit');
const submitText  = document.getElementById('btn-submit-text');
const nameInput   = document.getElementById('rsvp-name');
const phoneInput  = document.getElementById('rsvp-phone');
const groupSelect = document.getElementById('rsvp-groupe');
let   guestCount  = 1;
let   guestPulseTimeout = null;
const GUEST_MIN = 1;
const GUEST_MAX = 20;
const SUBMIT_LABEL   = 'Confirmer ma présence';
const RSVP_TIMEOUT_MS = 30000;

// ── Compteur de personnes ──
function updateGuestCounter() {
    guestDisplay.textContent = guestCount;
    guestInput.value = guestCount;
    guestMinus.disabled = guestCount <= GUEST_MIN;
    guestPlus.disabled  = guestCount >= GUEST_MAX;

    clearTimeout(guestPulseTimeout);
    guestDisplay.style.transform = 'scale(1.3)';
    guestPulseTimeout = setTimeout(() => guestDisplay.style.transform = 'scale(1)', 200);
}

guestMinus.addEventListener('click', () => {
    if (guestCount > GUEST_MIN) {
        guestCount--;
        updateGuestCounter();
    }
});

guestPlus.addEventListener('click', () => {
    if (guestCount < GUEST_MAX) {
        guestCount++;
        updateGuestCounter();
    }
});

updateGuestCounter();

// ── « — Sélectionnez — » affiché en gris tant qu'aucun groupe n'est choisi ──
function updateSelectPlaceholder() {
    groupSelect.classList.toggle('placeholder-selected', !groupSelect.value);
}
groupSelect.addEventListener('change', updateSelectPlaceholder);
updateSelectPlaceholder();

// Effacer le message d'erreur dès que l'invité corrige sa saisie
rsvpForm.querySelectorAll('input, select, textarea').forEach(field => {
    field.addEventListener('input', clearFormError);
    field.addEventListener('change', clearFormError);
});

// ── Soumission via Formspree (AJAX) ──
rsvpForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Validation : nom non vide, numéro plausible
    if (!nameInput.value.trim()) {
        showFormError('Veuillez indiquer votre nom.');
        nameInput.focus();
        return;
    }
    // Espaces, points, tirets et parenthèses acceptés : on ne compte que les chiffres
    if (phoneInput.value.replace(/\D/g, '').length < 8) {
        showFormError('Numéro WhatsApp incomplet.');
        phoneInput.focus();
        return;
    }

    clearFormError();
    submitBtn.disabled = true;
    submitText.textContent = 'Envoi en cours…';

    // Sans délai maximum, une connexion mobile bloquée laissait le bouton sur
    // « Envoi en cours… » indéfiniment.
    const ctrl  = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), RSVP_TIMEOUT_MS);
    let   sent  = false;

    try {
        const response = await fetch(rsvpForm.action, {
            method:  'POST',
            body:    new FormData(rsvpForm),
            headers: { 'Accept': 'application/json' },
            signal:  ctrl.signal,
        });

        if (response.ok) {
            // Succès
            sent = true;
            rsvpForm.style.animation = 'fadeOutForm 0.4s ease forwards';
            setTimeout(() => {
                rsvpForm.style.display = 'none';
                // Le titre « Confirmez votre Présence » et son sous-titre n'ont plus lieu d'être
                document.querySelectorAll('.rsvp-wrapper .eyebrow, .rsvp-wrapper .section-title, .rsvp-subtitle')
                    .forEach(el => el.style.display = 'none');
                rsvpSuccess.style.display = 'block';
                rsvpSuccess.scrollIntoView({ behavior: 'smooth', block: 'start' });
                rsvpSuccess.focus();
            }, 400);
        } else {
            // Toute réponse d'erreur affiche un message, qu'elle contienne `errors` ou non
            showFormError('Votre réponse n\'a pas pu être enregistrée. Réessayez ou écrivez-nous sur WhatsApp.');
        }
    } catch (err) {
        showFormError(err.name === 'AbortError'
            ? 'La connexion est lente : votre réponse a peut-être été envoyée. En cas de doute, confirmez-nous sur WhatsApp.'
            : 'Erreur réseau. Vérifiez votre connexion et réessayez.');
    } finally {
        clearTimeout(timer);
        if (!sent) {
            submitBtn.disabled = false;
            submitText.textContent = SUBMIT_LABEL;
        }
    }
});

function showFormError(msg) {
    let err = document.getElementById('form-error');
    if (!err) {
        err = document.createElement('p');
        err.id = 'form-error';
        err.className = 'form-error';
        err.setAttribute('role', 'alert');
        submitBtn.insertAdjacentElement('afterend', err);
    }
    err.textContent = msg;
}

function clearFormError() {
    const err = document.getElementById('form-error');
    if (err) err.remove();
}

// Animation fadeOut du formulaire
(function () {
    const s = document.createElement('style');
    s.textContent = `@keyframes fadeOutForm {
        to { opacity: 0; transform: translateY(-10px); }
    }`;
    document.head.appendChild(s);
})();

/* ─── 11. GALERIE : VISIONNEUSE ─────────────────────────── */
// Sans <dialog> (très vieux navigateurs), les liens ouvrent simplement la grande photo.
const lightbox     = document.getElementById('lightbox');
const galleryLinks = [...document.querySelectorAll('.gallery-item')];

if (lightbox && typeof lightbox.showModal === 'function' && galleryLinks.length) {
    const lbImg    = lightbox.querySelector('img');
    const lbSource = lightbox.querySelector('source');
    const lbCount  = lightbox.querySelector('.lb-count');
    const lbTitle  = lightbox.querySelector('.lb-titre');
    let   current  = 0;
    let   direction = 0;
    let   from     = null;      // emplacement du tirage touché : la photo grandit depuis là

    function showPhoto(i, dir = 0) {
        current = (i + galleryLinks.length) % galleryLinks.length;
        const link = galleryLinks[current];
        const src  = link.getAttribute('href');
        direction = dir;
        if (lbImg.getAttribute('src') !== src) lbImg.classList.add('is-loading');
        lbSource.srcset = link.dataset.webp;
        lbImg.src = src;
        lbImg.alt = link.querySelector('img').alt;
        lbTitle.textContent = link.dataset.titre || '';
        lbCount.textContent = (current + 1) + ' / ' + galleryLinks.length;
    }

    lbImg.addEventListener('load', () => {
        lbImg.classList.remove('is-loading');
        if (!motionOK || !lbImg.animate) return;
        const to = lbImg.getBoundingClientRect();
        const start = direction ? `translateX(${direction * 60}px)`
            : from && to.width ? `translate(${from.left + from.width / 2 - to.left - to.width / 2}px, ${from.top + from.height / 2 - to.top - to.height / 2}px) scale(${(from.width / to.width).toFixed(3)})`
            : 'scale(.93)';
        lbImg.animate([{ transform: start, opacity: from && !direction ? 1 : 0 }, { transform: 'none', opacity: 1 }],
            { duration: direction ? 600 : 750, easing: 'cubic-bezier(.22, 1, .36, 1)' });
        from = null;
    });
    lbImg.addEventListener('error', () => lbImg.classList.remove('is-loading'));

    galleryLinks.forEach((link, i) => {
        link.addEventListener('click', e => {
            e.preventDefault();
            from = link.getBoundingClientRect();
            showPhoto(i);
            lightbox.showModal();
            document.body.style.overflow = 'hidden';
        });
    });

    lightbox.querySelector('.lb-prev').addEventListener('click', () => showPhoto(current - 1, -1));
    lightbox.querySelector('.lb-next').addEventListener('click', () => showPhoto(current + 1, 1));
    lightbox.querySelector('.lb-close').addEventListener('click', () => lightbox.close());

    // Un clic sur le fond sombre (hors photo et boutons) ferme la visionneuse
    lightbox.addEventListener('click', e => {
        if (e.target === lightbox || e.target === lightbox.querySelector('.lb-figure')) lightbox.close();
    });

    lightbox.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft')  showPhoto(current - 1, -1);
        if (e.key === 'ArrowRight') showPhoto(current + 1, 1);
    });

    // Balayage gauche/droite sur téléphone
    let touchX = null;
    lightbox.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
    lightbox.addEventListener('touchend', e => {
        if (touchX === null) return;
        const dx = e.changedTouches[0].clientX - touchX;
        touchX = null;
        if (Math.abs(dx) > 50) showPhoto(current + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    }, { passive: true });

    // Échap ferme nativement le <dialog> ; on rend le défilement et le focus à la vignette
    lightbox.addEventListener('close', () => {
        document.body.style.overflow = '';
        if (album) album.goTo(current, true);
        galleryLinks[current].focus({ preventScroll: true });
    });
}

/* ─── 12. ALBUM : L'ÉVENTAIL DE TIRAGES ─────────────────── */
// La photo du centre est droite et nette, ses voisines s'écartent en éventail. On glisse, on touche
// une voisine, on utilise les flèches : la boucle est sans fin.
const album = setupAlbum();

function setupAlbum() {
    const box   = document.querySelector('.album');
    const stage = document.querySelector('.album-scene');
    const cards = $$('.carte-photo');
    if (!box || cards.length < 5) return null;

    const N = cards.length, title = box.querySelector('.album-titre'), count = box.querySelector('.album-n'), live = box.querySelector('.album-annonce');
    const links = cards.map(card => card.querySelector('a')), photos = cards.map(card => card.querySelector('img'));
    const veils = cards.map(card => {
        const veil = document.createElement('span');
        veil.className = 'voile';
        card.append(veil);
        return veil;
    });
    box.classList.add('eventail');
    box.querySelector('.album-pied').hidden = false;

    let pos = 0, goal = 0, fan = animated ? 0 : 1, fanGoal = fan, shown = -1, raf = 0, last = 0, width = 0, room = 0;
    const mod = n => ((n % N) + N) % N;

    function measure() { width = cards[mod(Math.round(pos))].offsetWidth || width; room = stage.clientWidth; draw(); }

    function draw() {
        const small = room < 700, reach = small ? 2.2 : 3.4;
        const step  = small ? 0.74 : Math.min(0.86, room / width * 0.27);      // écart entre deux tirages
        cards.forEach((card, i) => {
            let d = mod(i - pos);
            if (d > N / 2) d -= N;
            const a = Math.abs(d), side = Math.sign(d);
            if (a < reach + 1.5) photos[i].loading = 'eager';      // les prochains tirages se chargent d'avance
            if (a > reach) { card.hidden = true; return; }
            card.hidden = false;
            const near = Math.min(a, 1), far = Math.max(0, a - 1);
            const x    = side * (near * step + far * step * 0.62) * width * fan;
            const z    = 1 - 0.15 * near - 0.1 * far;
            const turn = -side * near * 24 * fan;
            const tilt = d * 1.6 * fan + d * 5 * (1 - fan);
            card.style.transform = `perspective(1400px) translate3d(${x.toFixed(1)}px, ${(a * a * 5 * fan).toFixed(1)}px, 0) rotateY(${turn.toFixed(2)}deg) rotate(${tilt.toFixed(2)}deg) scale(${z.toFixed(4)})`;
            card.style.zIndex    = String(100 - Math.round(a * 10));
            card.style.opacity   = Math.min(1, (reach - a) * 2.2).toFixed(3);
            veils[i].style.opacity = (near * 0.1 + far * 0.2).toFixed(3);
        });
        const now = mod(Math.round(pos));
        if (now !== shown) {
            shown = now;
            links.forEach((link, i) => {
                cards[i].classList.toggle('au-centre', i === now);
                link.tabIndex = i === now ? 0 : -1;
                if (i === now) cards[i].removeAttribute('aria-hidden'); else cards[i].setAttribute('aria-hidden', 'true');
            });
            count.textContent = now + 1;
            title.textContent = links[now].dataset.titre;
            if (motionOK && title.animate) title.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.22, 1, .36, 1)' });
        }
    }

    function tick(t) {
        const dt = Math.min(64, t - last || 16);
        last = t;
        pos += (goal - pos) * (1 - Math.exp(-dt / 130));
        fan += (fanGoal - fan) * (1 - Math.exp(-dt / 320));
        const still = Math.abs(goal - pos) < 0.0015 && Math.abs(fanGoal - fan) < 0.002;
        if (still) { pos = goal; fan = fanGoal; }
        draw();
        raf = still ? 0 : requestAnimationFrame(tick);
    }
    function wake() {
        if (!motionOK) { pos = goal; fan = fanGoal; draw(); return; }
        if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    }
    function goTo(i, now = false) {
        let d = mod(i - Math.round(goal));
        if (d > N / 2) d -= N;
        goal = Math.round(goal) + d;
        if (now) { pos = goal; draw(); }      // dessiné tout de suite : la photo peut recevoir le focus
        wake();
    }
    function move(by) {
        goal = Math.round(goal) + by;
        const i = mod(goal);
        live.textContent = `${links[i].dataset.titre}, photo ${i + 1} sur ${N}`;
        if (links.includes(document.activeElement)) stage.focus({ preventScroll: true });      // le focus ne reste pas sur une photo qui s'en va
        wake();
    }

    box.querySelector('.album-prec').addEventListener('click', () => move(-1));
    box.querySelector('.album-suiv').addEventListener('click', () => move(1));
    stage.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft')  { e.preventDefault(); move(-1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); move(1); }
    });

    // Glisser au doigt ou à la souris (le défilement vertical reste au navigateur : touch-action pan-y)
    let drag = null, dragged = false;
    stage.addEventListener('dragstart', e => e.preventDefault());
    stage.addEventListener('pointerdown', e => {
        if (e.button) return;
        drag = { id: e.pointerId, x: e.clientX, from: goal, lastX: e.clientX, lastT: e.timeStamp, v: 0 };
        dragged = false;
    });
    window.addEventListener('pointermove', e => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x;
        if (!dragged && Math.abs(dx) > 8) { dragged = true; stage.classList.add('tire'); }
        if (!dragged) return;
        const dt = Math.max(1, e.timeStamp - drag.lastT);
        drag.v = 0.7 * drag.v + 0.3 * (e.clientX - drag.lastX) / dt;
        drag.lastX = e.clientX; drag.lastT = e.timeStamp;
        goal = drag.from - dx / (width * 0.8);
        wake();
    });
    function release(e) {
        if (!drag || e.pointerId !== drag.id) return;
        if (dragged) {
            const flick = Math.abs(drag.v) > 0.35 ? -Math.sign(drag.v) * 0.45 : 0;
            goal = Math.round(goal + flick);
            wake();
        }
        drag = null;
        setTimeout(() => { stage.classList.remove('tire'); dragged = false; }, 0);
    }
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);

    // Pavé tactile : balayage horizontal
    let wheelTimer = 0;
    stage.addEventListener('wheel', e => {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        e.preventDefault();
        goal += e.deltaX / (width * 1.1);
        clearTimeout(wheelTimer);
        wheelTimer = setTimeout(() => { goal = Math.round(goal); wake(); }, 110);
        wake();
    }, { passive: false });

    // Une voisine touchée vient au centre ; seule celle du centre s'agrandit. Après un glissé, rien ne s'ouvre.
    stage.addEventListener('click', e => {
        const i = cards.indexOf(e.target.closest('.carte-photo'));
        if (dragged) { e.preventDefault(); e.stopPropagation(); return; }
        if (i >= 0 && i !== mod(Math.round(goal))) { e.preventDefault(); e.stopPropagation(); goTo(i); }
    }, true);

    window.addEventListener('resize', measure);
    measure();

    // Le paquet de tirages s'ouvre quand l'album arrive à l'écran
    if (animated) {
        const eye = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            eye.disconnect();
            fanGoal = 1;
            wake();
        }, { threshold: 0.35 });
        eye.observe(stage);
    }
    return { goTo };
}
