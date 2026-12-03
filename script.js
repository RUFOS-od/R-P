/* ═══════════════════════════════════════════════════════════
   RUFOS & PRISCA — FAIRE PART DE MARIAGE
   Script Premium — Optimisé Mobile
   ═══════════════════════════════════════════════════════════ */

/* ─── Détection mobile ───────────────────────────────────── */
const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
              || window.innerWidth <= 768;

/* ─── 1. LOADING SCREEN ─────────────────────────────────── */
const loadingScreen = document.getElementById('loading-screen');
const musicPlayer   = document.getElementById('music-player');

// Connexion très lente : le filet de sécurité CSS (style.css, #loading-screen) a
// déjà retiré l'écran de chargement et le contenu est affiché — on n'anime plus rien.
const introSkipped = getComputedStyle(loadingScreen).visibility === 'hidden';

// La feuille AOS est injectée ici plutôt que dans le <head> : AOS masque les
// éléments animés tant qu'il n'est pas lancé, donc si ce script ne s'exécute pas,
// la page reste lisible.
if (!introSkipped) {
    const link = document.createElement('link');
    link.rel  = 'stylesheet';
    link.href = 'vendor/aos.css';
    document.head.appendChild(link);
}

function startAnimations() {
    if (window.AOS) {
        AOS.init({
            once:     true,
            offset:   isMobile ? 30 : 80,
            duration: isMobile ? 500 : 900,
            easing:   'ease-out-cubic',
            disable:  false,
        });
    } else {
        // aos.js n'a pas pu être chargé : on affiche tout, sans animation
        document.querySelectorAll('[data-aos]').forEach(el => el.classList.add('aos-animate'));
    }
}

if (introSkipped) {
    loadingScreen.remove();
    musicPlayer.classList.add('is-ready');
} else {
    // Mobile : intro courte (1.4s) | Desktop : cinématique (2.6s)
    // (script en defer : le DOM est déjà prêt ici)
    setTimeout(() => {
        loadingScreen.classList.add('hidden');
        // Les animations démarrent pendant le fondu : plus de « trou » où l'écran de
        // chargement a disparu mais où le titre est encore invisible.
        startAnimations();
        // L'infobulle du bouton musique n'apparaît qu'une fois l'intro terminée
        musicPlayer.classList.add('is-ready');
        // Retirer l'écran de chargement (et ses animations infinies) après le fondu
        loadingScreen.addEventListener('transitionend', () => loadingScreen.remove(), { once: true });
    }, isMobile ? 1400 : 2600);
}

/* ─── 4. SCROLL PROGRESS BAR ─────────────────────────────── */
const progressBar = document.getElementById('scroll-progress');
const header      = document.querySelector('.header');
let   scrollTicking = false;

function updateScrollUI() {
    const scrollTop     = document.documentElement.scrollTop || document.body.scrollTop;
    const scrollHeight  = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const progress      = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
    progressBar.style.width = progress + '%';

    // Shrink nav on scroll
    if (scrollTop > 60) {
        header.classList.add('scrolled');
    } else {
        header.classList.remove('scrolled');
    }
    scrollTicking = false;
}

window.addEventListener('scroll', () => {
    if (!scrollTicking) {
        requestAnimationFrame(updateScrollUI);
        scrollTicking = true;
    }
}, { passive: true });

/* ─── 5. MOBILE MENU ────────────────────────────────────── */
const mobileMenu = document.getElementById('mobile-menu');
const navLinks   = document.querySelector('.nav-links');

function setMenu(open) {
    mobileMenu.classList.toggle('active', open);
    navLinks.classList.toggle('active', open);
    mobileMenu.setAttribute('aria-expanded', String(open));
    mobileMenu.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
}

mobileMenu.addEventListener('click', () => {
    setMenu(!navLinks.classList.contains('active'));
});

document.querySelectorAll('.nav-links li a').forEach(link => {
    link.addEventListener('click', () => setMenu(false));
});

// Fermer avec Échap ou en touchant en dehors du menu
document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && navLinks.classList.contains('active')) {
        setMenu(false);
        mobileMenu.focus();
    }
});

document.addEventListener('click', e => {
    if (navLinks.classList.contains('active') && !e.target.closest('.navbar')) {
        setMenu(false);
    }
});

/* ─── 6. COUNTDOWN ─────────────────────────────────────── */
// Le jour J, le compteur laisse place à un message ; le lendemain, le bandeau disparaît.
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
            }
            return;
        }

        const d = Math.floor(gap / 86400000);
        const h = Math.floor((gap % 86400000) / 3600000);
        const m = Math.floor((gap % 3600000)  /   60000);
        const s = Math.floor((gap %   60000)  /    1000);
        const fmt = n => String(n).padStart(2, '0');

        if (elements[0]) elements[0].textContent = fmt(d);
        if (elements[1]) elements[1].textContent = fmt(h);
        if (elements[2]) elements[2].textContent = fmt(m);
        if (elements[3]) elements[3].textContent = fmt(s);
    }

    // Remplir immédiatement (pas attendre 1s) — `interval` doit exister avant cet appel :
    // si la date cible est déjà passée, update() appelle clearInterval(interval) tout de suite.
    interval = setInterval(update, 1000);
    update();
}

// Côte d'Ivoire est en UTC+0 toute l'année (pas de changement d'heure) :
// on fixe l'offset explicitement pour que le compte à rebours soit correct
// quel que soit le fuseau horaire du visiteur.

// Mariage Civil — 20 Fév 2027, 14h, Abidjan
startCountdown('2027-02-20T14:00:00Z',
    ['days', 'hours', 'minutes', 'seconds'],
    'countdown',
    'Le mariage civil, c\'est maintenant ! 💍',
    '2027-02-20T23:59:59Z');

/* ─── 7. SMOOTH SCROLL ──────────────────────────────────── */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            const offsetTop = target.getBoundingClientRect().top + window.scrollY - 70;
            window.scrollTo({ top: offsetTop, behavior: 'smooth' });
        }
    });
});

/* ─── 8. MUSIC PLAYER ───────────────────────────────────── */
const musicBtn   = document.getElementById('music-toggle');
const bgMusic    = document.getElementById('bg-music');
const musicIcon  = document.getElementById('music-icon');
const musicLabel = document.querySelector('.music-label');
let   userPaused     = false;
let   resumeOnReturn = false;

// Volume très doux. Attention : iOS ignore cette valeur (le volume y est celui du téléphone).
bgMusic.volume = 0.05;

// L'interface suit l'état réel du lecteur (pause imposée par un appel entrant,
// chargement en cours, erreur réseau…) au lieu d'une variable qui pouvait diverger.
function setPlayingState(playing) {
    musicIcon.textContent = playing ? '⏸' : '♪';
    musicBtn.classList.toggle('playing', playing);
    musicBtn.setAttribute('aria-pressed', String(playing));
    musicLabel.textContent = playing ? '🎵 Appuyez pour couper' : '🎵 Appuyez pour la musique';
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
const SUBMIT_LABEL   = 'Confirmer ma Présence ✦';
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
                document.querySelectorAll('.rsvp-wrapper .section-title, .rsvp-subtitle')
                    .forEach(el => el.style.display = 'none');
                rsvpSuccess.style.display = 'block';
                rsvpSuccess.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
    let   current  = 0;

    function showPhoto(i) {
        current = (i + galleryLinks.length) % galleryLinks.length;
        const link = galleryLinks[current];
        const src  = link.getAttribute('href');
        if (lbImg.getAttribute('src') !== src) lbImg.classList.add('is-loading');
        lbSource.srcset = link.dataset.webp;
        lbImg.src = src;
        lbImg.alt = link.querySelector('img').alt;
        lbCount.textContent = (current + 1) + ' / ' + galleryLinks.length;
    }

    lbImg.addEventListener('load',  () => lbImg.classList.remove('is-loading'));
    lbImg.addEventListener('error', () => lbImg.classList.remove('is-loading'));

    galleryLinks.forEach((link, i) => {
        link.addEventListener('click', e => {
            e.preventDefault();
            showPhoto(i);
            lightbox.showModal();
            document.body.style.overflow = 'hidden';
        });
    });

    lightbox.querySelector('.lb-prev').addEventListener('click', () => showPhoto(current - 1));
    lightbox.querySelector('.lb-next').addEventListener('click', () => showPhoto(current + 1));
    lightbox.querySelector('.lb-close').addEventListener('click', () => lightbox.close());

    // Un clic sur le fond sombre (hors photo et boutons) ferme la visionneuse
    lightbox.addEventListener('click', e => {
        if (e.target === lightbox || e.target === lightbox.querySelector('.lb-figure')) lightbox.close();
    });

    lightbox.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft')  showPhoto(current - 1);
        if (e.key === 'ArrowRight') showPhoto(current + 1);
    });

    // Balayage gauche/droite sur téléphone
    let touchX = null;
    lightbox.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
    lightbox.addEventListener('touchend', e => {
        if (touchX === null) return;
        const dx = e.changedTouches[0].clientX - touchX;
        touchX = null;
        if (Math.abs(dx) > 50) showPhoto(current + (dx < 0 ? 1 : -1));
    }, { passive: true });

    // Échap ferme nativement le <dialog> ; on rend le défilement et le focus à la vignette
    lightbox.addEventListener('close', () => {
        document.body.style.overflow = '';
        galleryLinks[current].focus({ preventScroll: true });
    });
}
