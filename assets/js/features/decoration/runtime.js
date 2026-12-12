const frameInterval = 1000 / 30;
// Decorative particles do not need a full native-resolution backing store on large displays.
const pixelBudget = 3_000_000;

export function mountScene(scene, createEffect) {
    function start() {
        const body = document.body;
        if (!body?.classList.contains(`decoration-${scene}`)) return;
        if (document.querySelector('canvas.decoration-canvas')) return;

        const canvas = document.createElement('canvas');
        canvas.className = 'decoration-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        canvas.hidden = true;
        body.append(canvas);

        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const print = window.matchMedia('print');
        const readingElements = [...document.querySelectorAll('.main, .profile')];
        const avatarHost = document.querySelector('.planet-face');
        const frameState = { width: 0, height: 0, dt: 0, time: 0, dark: body.classList.contains('dark'), opacityAt, inView };
        let ctx;
        let effect;
        let quietLeft = 0;
        let quietRight = 0;
        let feather = 1;
        let frame = null;
        let lastFrame = null;
        let resizeTimer = null;
        let needsResize = true;
        let suspended = false;
        let printing = false;
        let dialogOpen = false;

        function active() {
            return !suspended && !printing && !print.matches && !document.hidden && !motion.matches && !dialogOpen;
        }

        function opacityAt(x, y) {
            const distance = Math.max(quietLeft - x, x - quietRight, 0);
            const fade = Math.min(1, distance / feather);
            const edge = Math.max(0, Math.min(1, y / 48, (frameState.height - y) / 48));
            return (0.035 + 0.965 * fade * fade * (3 - 2 * fade)) * (0.6 + 0.4 * edge);
        }

        function inView(x, y, reach) {
            return x + reach > 0 && y + reach > 0 && x - reach < frameState.width && y - reach < frameState.height;
        }

        function resize() {
            const width = Math.max(1, window.innerWidth);
            const height = Math.max(1, window.innerHeight);
            const dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(pixelBudget / (width * height)));
            const pixelsWide = Math.max(1, Math.floor(width * dpr));
            const pixelsHigh = Math.max(1, Math.floor(height * dpr));
            if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
            if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
            ctx.setTransform(pixelsWide / width, 0, 0, pixelsHigh / height, 0, 0);

            const areas = readingElements.map(element => element.getBoundingClientRect())
                .filter(rect => rect.width > 0 && rect.height > 0 && rect.right > 0 && rect.left < width);
            const inset = Math.min(28, width * 0.055);
            quietLeft = areas.length ? Math.min(...areas.map(rect => rect.left)) + inset : width * 0.22;
            quietRight = areas.length ? Math.max(...areas.map(rect => rect.right)) - inset : width * 0.78;
            if (quietLeft > quietRight) quietLeft = quietRight = (quietLeft + quietRight) / 2;
            feather = Math.min(110, width * 0.16);
            // Content layout changes can move the quiet area without changing the viewport.
            if (width !== frameState.width || height !== frameState.height) effect.resize(width, height);
            frameState.width = width;
            frameState.height = height;
            needsResize = false;
        }

        function schedule() {
            if (frame === null) frame = requestAnimationFrame(draw);
        }

        function draw(now) {
            frame = null;
            if (!active()) {
                sync();
                return;
            }
            if (lastFrame !== null && now - lastFrame < frameInterval) {
                schedule();
                return;
            }

            frameState.dt = lastFrame === null ? 0 : Math.min(0.05, (now - lastFrame) / 1000);
            lastFrame = now;
            frameState.time += frameState.dt;
            ctx.clearRect(0, 0, frameState.width, frameState.height);
            ctx.save();
            effect.draw(ctx, frameState);
            ctx.restore();
            schedule();
        }

        function sync() {
            const running = active();
            body.classList.toggle('decoration-page-hidden', document.hidden || suspended);
            canvas.hidden = !running;
            if (!running) {
                if (frame !== null) cancelAnimationFrame(frame);
                frame = null;
                lastFrame = null;
                return;
            }
            if (ctx === undefined) {
                ctx = canvas.getContext('2d');
                if (ctx) effect = createEffect();
            }
            if (!ctx) {
                canvas.hidden = true;
                return;
            }
            if (needsResize) resize();
            schedule();
        }

        function queueResize() {
            clearTimeout(resizeTimer);
            needsResize = true;
            if (!active()) return;
            resizeTimer = setTimeout(sync, 120);
        }

        function updateBody() {
            frameState.dark = body.classList.contains('dark');
            const locked = body.classList.contains('decoration-dialog-open');
            if (locked === dialogOpen) return;
            dialogOpen = locked;
            sync();
        }

        new MutationObserver(updateBody).observe(body, { attributes: true, attributeFilter: ['class'] });
        if (avatarHost && typeof IntersectionObserver !== 'undefined') {
            const observer = new IntersectionObserver(([entry]) => {
                avatarHost.classList.toggle('decoration-offscreen', !entry.isIntersecting);
            }, { rootMargin: '48px' });
            observer.observe(avatarHost);
        }
        window.addEventListener('resize', queueResize);
        if (typeof ResizeObserver !== 'undefined') {
            const observer = new ResizeObserver(queueResize);
            readingElements.forEach(element => observer.observe(element));
        }
        document.addEventListener('visibilitychange', sync);
        motion.addEventListener('change', sync);
        print.addEventListener('change', sync);
        window.addEventListener('beforeprint', () => {
            printing = true;
            sync();
        });
        window.addEventListener('afterprint', () => {
            printing = false;
            sync();
        });
        window.addEventListener('pagehide', () => {
            suspended = true;
            clearTimeout(resizeTimer);
            needsResize = true;
            sync();
        });
        window.addEventListener('pageshow', event => {
            if (!event.persisted) return;
            suspended = false;
            printing = false;
            sync();
        });

        updateBody();
        sync();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start, { once: true });
    } else {
        start();
    }
}
