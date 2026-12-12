export function mount() {
    const root = document.querySelector('.cj-entrance');
    if (!root || !document.body.classList.contains('decoration-chunjie')) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const trigger = root.querySelector('.cj-trigger');
    const card = root.querySelector('.cj-card');
    const close = root.querySelector('.cj-close');
    const veil = root.querySelector('.cj-veil');
    if (!trigger || !card || !close || !veil) return;

    let previousFocus;
    let state = 'waiting';

    function land() {
        if (state !== 'arriving') return;
        state = 'ready';
        root.classList.add('cj-landed');
        trigger.disabled = false;
        trigger.focus({ preventScroll: true });
    }

    function openCard() {
        if (state !== 'ready') return;
        state = 'open';
        root.classList.add('cj-open');
        document.body.classList.add('decoration-dialog-open');
        card.inert = false;
        card.setAttribute('aria-hidden', 'false');
        close.focus({ preventScroll: true });
        trigger.disabled = true;
    }

    function dismiss() {
        if (state !== 'ready' && state !== 'open') return;
        state = 'closing';
        document.activeElement?.blur();
        trigger.disabled = true;
        card.inert = true;
        card.setAttribute('aria-hidden', 'true');
        root.classList.add('cj-closing');
        root.classList.remove('cj-open');
        function hide() {
            state = 'done';
            root.hidden = true;
            root.classList.remove('cj-on', 'cj-landed', 'cj-closing');
            document.body.classList.remove('decoration-dialog-open');
            if (previousFocus?.isConnected && document.activeElement === document.body) {
                previousFocus.focus({ preventScroll: true });
            }
        }
        if (motion.matches) hide();
        else window.setTimeout(hide, 370);
    }

    trigger.addEventListener('animationend', event => {
        if (event.target === trigger && event.animationName === 'cj-packet-arrive') land();
    });
    trigger.addEventListener('click', openCard);
    close.addEventListener('click', dismiss);
    veil.addEventListener('click', () => {
        if (state === 'arriving') land();
        else dismiss();
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && ['arriving', 'ready', 'open'].includes(state)) {
            event.preventDefault();
            if (state === 'arriving') land();
            else dismiss();
        } else if (event.key === 'Tab' && state === 'open') {
            event.preventDefault();
            close.focus({ preventScroll: true });
        }
    });

    function show() {
        previousFocus = document.activeElement;
        state = 'arriving';
        root.hidden = false;
        root.classList.add('cj-on');
        if (motion.matches || getComputedStyle(trigger).animationName === 'none') land();
    }

    if (motion.matches) show();
    else window.setTimeout(show, 450);
}

if (document.body?.dataset.decorationManual === 'chunjie') mount();
