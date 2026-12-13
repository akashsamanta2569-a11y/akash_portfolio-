"use strict";
{
    const screen = document.getElementById('intro-screen');
    const key = 'akash.intro.v1';
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (screen && document.documentElement.classList.contains('intro-active') && !motion.matches) {
        const root = document.documentElement;
        const button = screen.querySelector('button');
        const content = document.getElementById('page');
        const started = performance.now();
        let done = false;
        let wait = 0;
        function finish() {
            if (done)
                return;
            done = true;
            clearTimeout(deadline);
            clearTimeout(wait);
            motion.removeEventListener('change', finish);
            window.removeEventListener('hashchange', finish);
            window.removeEventListener('keydown', escapeIntro);
            try {
                sessionStorage.setItem(key, 'shown');
            }
            catch { /* Keep the page accessible. */ }
            const hadFocus = document.activeElement === button;
            content.inert = false;
            root.classList.remove('intro-active');
            screen.classList.add('leaving');
            screen.inert = true;
            if (hadFocus)
                document.querySelector('header .logo')?.focus({ preventScroll: true });
            window.setTimeout(() => screen.remove(), 430);
        }
        function escapeIntro(event) {
            if (event.key === 'Escape')
                finish();
        }
        const deadline = window.setTimeout(finish, 2900);
        button.onclick = finish;
        motion.addEventListener('change', finish);
        window.addEventListener('hashchange', finish);
        window.addEventListener('keydown', escapeIntro);
        content.inert = true;
        const image = document.querySelector('.sky img');
        Promise.allSettled([image.decode(), document.fonts.load('650 32px Manrope')]).then(() => {
            if (!done)
                wait = window.setTimeout(finish, Math.max(0, 1600 - (performance.now() - started)));
        });
    }
    else {
        document.documentElement.classList.remove('intro-active');
        screen?.remove();
    }
}
const get = (selector) => {
    const el = document.querySelector(selector);
    if (!el)
        throw new Error('Missing element ' + selector);
    return el;
};
const header = get('header');
const menu = get('.menu');
const nav = get('nav');
const navLinks = Array.from(nav.querySelectorAll('a'));
const sections = [...navLinks.map(link => get(link.hash)), get('#contact')];
function toggleMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
}
menu.onclick = () => toggleMenu(!nav.classList.contains('open'));
document.addEventListener('click', e => {
    if (e.target instanceof Node && !menu.contains(e.target))
        toggleMenu(false);
});
document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
        toggleMenu(false);
        menu.focus();
    }
});
header.addEventListener('focusout', e => {
    if (e.relatedTarget instanceof Node && !header.contains(e.relatedTarget))
        toggleMenu(false);
});
let active = -1;
function updateNav() {
    header.classList.toggle('scrolled', scrollY > 45);
    let index = 0;
    sections.forEach((section, i) => {
        if (section.getBoundingClientRect().top <= innerHeight * .35)
            index = i;
    });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2)
        index = sections.length - 1;
    if (index !== active) {
        navLinks.forEach((link, i) => {
            if (i === index)
                link.setAttribute('aria-current', 'location');
            else
                link.removeAttribute('aria-current');
        });
        active = index;
    }
}
updateNav();
window.addEventListener('scroll', updateNav, { passive: true });
window.addEventListener('resize', updateNav);
const sparks = get('.sparks');
for (let i = 0; i < 64; i++) {
    const spark = document.createElement('i');
    spark.style.cssText = 'left:' + Math.random() * 100 + '%;top:' + Math.random() * 96 + '%;animation-delay:-' + Math.random() * 11 + 's;animation-duration:' + (Math.random() * 7 + 6) + 's';
    sparks.append(spark);
}
if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('show');
            observer.unobserve(entry.target);
        }
    }), { threshold: .06 });
    document.querySelectorAll('.reveal').forEach(section => observer.observe(section));
}
const dialog = get('dialog');
const contents = get('.contents');
document.querySelectorAll('.detail').forEach(button => {
    button.onclick = () => {
        const template = button.closest('article')?.querySelector('template');
        if (!template)
            return;
        contents.replaceChildren(template.content.cloneNode(true));
        dialog.showModal();
        dialog.scrollTop = 0;
    };
});
get('.close').onclick = () => dialog.close();
dialog.onclick = event => {
    if (event.target === dialog)
        dialog.close();
};
const copy = get('.copy');
let timer = 0;
copy.onclick = async () => {
    const email = get('.email a');
    try {
        await navigator.clipboard.writeText(email.innerText);
        copy.innerText = 'Copied!';
    }
    catch {
        const range = document.createRange();
        range.selectNodeContents(email);
        const selection = getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        copy.innerText = 'Email selected';
    }
    clearTimeout(timer);
    timer = window.setTimeout(() => copy.innerText = 'Copy email', 2200);
};
// Opt-in ambient chord with slowly shifting harmonics.
const sound = get('.sound');
const label = get('#sound-label');
let audio;
let master;
let enabled = false;
function initializeAudio() {
    const ctx = new AudioContext();
    audio = ctx;
    const output = ctx.createGain();
    output.gain.value = 0;
    master = output;
    output.connect(ctx.destination);
    [110, 164.81, 220.25, 277.18, 329.63, 493.88].forEach((frequency, i) => {
        const voice = ctx.createOscillator();
        const level = ctx.createGain();
        const drift = ctx.createOscillator();
        const depth = ctx.createGain();
        voice.frequency.value = frequency;
        level.gain.value = .28 / (i + 1);
        drift.frequency.value = .034 + i * .013;
        depth.gain.value = level.gain.value * .88;
        drift.connect(depth).connect(level.gain);
        voice.connect(level).connect(output);
        voice.start();
        drift.start();
    });
}
function volume() {
    if (!audio || !master)
        return;
    master.gain.setTargetAtTime(enabled && !document.hidden ? .17 : 0, audio.currentTime, enabled ? .4 : .08);
}
sound.onclick = async () => {
    try {
        if (!audio)
            initializeAudio();
        await audio?.resume();
        enabled = !enabled;
        volume();
        sound.setAttribute('aria-pressed', String(enabled));
        label.innerText = enabled ? 'Sound on' : 'Sound off';
    }
    catch {
        label.innerText = 'Audio unavailable';
    }
};
document.addEventListener('visibilitychange', volume);
