import { deliverChristmasGift } from './christmas-flight.js';

export function mount() {
    const root = document.querySelector('.xm-entrance');
    if (!root || !document.body.classList.contains('decoration-christmas')) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const trigger = root.querySelector('.xm-trigger');
    const card = root.querySelector('.xm-card');
    const close = root.querySelector('.xm-close');
    const veil = root.querySelector('.xm-veil');
    if (!trigger || !card || !close || !veil) return;

    const listeners = new AbortController();
    const { signal } = listeners;
    let previousFocus;
    let stopDelivery;
    let timer;
    let open = false;
    let closing = false;

    function schedule(fn, delay) {
        clearTimeout(timer);
        timer = setTimeout(fn, delay);
    }

    function land() {
        if (root.hidden || closing || root.classList.contains('xm-landed')) return;
        stopDelivery?.();
        stopDelivery = null;
        previousFocus = document.activeElement;
        root.classList.add('xm-landed');
        trigger.disabled = false;
        trigger.focus({ preventScroll: true });
    }

    function hideEntrance() {
        clearTimeout(timer);
        stopDelivery?.();
        const hadFocus = root.contains(document.activeElement);
        root.hidden = true;
        root.classList.remove('xm-on', 'xm-landed', 'xm-open', 'xm-closing');
        card.inert = true;
        card.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('decoration-dialog-open');
        if (hadFocus && previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
        listeners.abort();
    }

    function openCard() {
        if (open || closing || trigger.disabled) return;
        open = true;
        root.classList.add('xm-open');
        card.inert = false;
        card.setAttribute('aria-hidden', 'false');
        document.body.classList.add('decoration-dialog-open');
        close.focus({ preventScroll: true });
        trigger.disabled = true;
    }

    function closeCard() {
        if (!open || closing) return;
        open = false;
        closing = true;
        root.classList.add('xm-closing');
        root.classList.remove('xm-open');
        schedule(hideEntrance, motion.matches ? 0 : 320);
    }

    trigger.addEventListener('click', openCard, { signal });
    close.addEventListener('click', closeCard, { signal });
    veil.addEventListener('click', () => {
        if (open) closeCard();
        else land();
    }, { signal });

    document.addEventListener('keydown', event => {
        if (root.hidden || closing) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            if (open) closeCard();
            else hideEntrance();
        } else if (event.key === 'Tab' && open) {
            event.preventDefault();
            close.focus({ preventScroll: true });
        }
    }, { signal });

    motion.addEventListener('change', () => {
        if (motion.matches) land();
    }, { signal });

    schedule(() => {
        root.hidden = false;
        root.classList.add('xm-on');
        if (motion.matches) land();
        else stopDelivery = deliverChristmasGift(root, trigger, land);
    }, motion.matches ? 0 : 400);
}

if (document.body?.dataset.decorationManual === 'christmas') mount();
