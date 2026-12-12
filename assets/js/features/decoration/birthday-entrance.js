import { createPetalHeart } from './petal-heart.js';

export function mount() {
    const root = document.querySelector('.hp-entrance');
    if (!root || !document.body.classList.contains('decoration-birthday')) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const heart = root.querySelector('.hp-heart');
    const envelope = root.querySelector('.hp-env--front');
    const card = root.querySelector('.hp-card');
    const close = root.querySelector('.hp-close');
    const veil = root.querySelector('.hp-veil');
    if (!heart || !envelope || !card || !close || !veil) return;

    let opened = false;
    let popped = false;
    let petals;
    const listeners = new AbortController();
    const { signal } = listeners;
    const previousFocus = document.activeElement;
    let timers = [];

    function schedule(fn, delay) {
        const id = setTimeout(() => {
            timers = timers.filter(item => item !== id);
            fn();
        }, delay);
        timers.push(id);
    }

    function cancel() {
        timers.forEach(clearTimeout);
        timers = [];
    }

    const wait = ms => (motion.matches ? Math.min(ms, 40) : ms);

    function hideEntrance() {
        cancel();
        opened = false;
        const hadFocus = root.contains(document.activeElement);
        root.hidden = true;
        root.classList.remove('hp-on', 'hp-assembled', 'hp-pop', 'hp-envelope', 'hp-unfold', 'hp-rise', 'hp-open', 'hp-closing');
        envelope.disabled = true;
        card.inert = true;
        card.setAttribute('aria-hidden', 'true');
        listeners.abort();
        petals?.stop();
        document.body.classList.remove('decoration-dialog-open');
        if (hadFocus && previousFocus instanceof HTMLElement) {
            previousFocus.focus({ preventScroll: true });
        }
    }

    function popHeart() {
        if (popped || !root.classList.contains('hp-assembled')) return;
        popped = true;
        cancel();
        petals?.release();
        root.classList.add('hp-pop');
        heart.disabled = true;
        document.body.classList.add('decoration-dialog-open');
        schedule(() => {
            root.classList.add('hp-envelope');
            schedule(() => {
                envelope.disabled = false;
                envelope.focus({ preventScroll: true });
            }, wait(520));
        }, wait(550));
    }

    function openEnvelope() {
        if (envelope.disabled || !root.classList.contains('hp-envelope')) return;
        envelope.disabled = true;
        root.classList.add('hp-unfold');
        schedule(() => root.classList.add('hp-rise'), wait(1000));
        schedule(() => {
            root.classList.add('hp-open');
            card.inert = false;
            card.setAttribute('aria-hidden', 'false');
            opened = true;
            close?.focus({ preventScroll: true });
        }, wait(1900));
    }

    function closeCard() {
        if (!opened) return;
        opened = false;
        cancel();
        card.inert = true;
        card.setAttribute('aria-hidden', 'true');
        root.classList.add('hp-closing');
        root.classList.remove('hp-open');
        schedule(hideEntrance, wait(340));
    }

    heart.addEventListener('click', popHeart, { signal });
    envelope.addEventListener('click', openEnvelope, { signal });
    close.addEventListener('click', closeCard, { signal });
    veil.addEventListener('click', () => {
        if (opened) closeCard();
    }, { signal });

    document.addEventListener('keydown', event => {
        if (root.hidden) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            if (opened) closeCard();
            else if (!root.classList.contains('hp-closing')) hideEntrance();
        } else if (opened && event.key === 'Tab') {
            event.preventDefault();
            close.focus({ preventScroll: true });
        }
    }, { signal });

    schedule(() => {
        root.hidden = false;
        root.classList.add('hp-on');
        if (!heart) return;
        const ready = () => {
            heart.disabled = false;
            root.classList.add('hp-assembled');
        };
        petals = createPetalHeart(heart.querySelector('canvas'), motion, ready);
        if (!petals) {
            heart.classList.add('hp-no-canvas');
            ready();
        }
    }, wait(380));
}

if (document.body?.dataset.decorationManual === 'birthday') mount();
