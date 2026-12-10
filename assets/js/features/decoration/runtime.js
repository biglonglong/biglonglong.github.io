export function mountScene(scene, createEffect) {
    function start() {
        const body = document.body;
        if (!body?.classList.contains(`decoration-${scene}`)) return;
        if (document.querySelector('canvas.decoration-canvas')) return;

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.className = 'decoration-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        canvas.hidden = true;
        canvas.style.display = 'none';
        body.appendChild(canvas);

        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const print = window.matchMedia('print');
        const readingElements = [...document.querySelectorAll('.main, .profile')];
        const effect = createEffect();
        const frameInterval = 1000 / 30;
        let width = 0;
        let height = 0;
        let quietLeft = 0;
        let quietRight = 0;
        let feather = 1;
        let frame = null;
        let lastFrame = null;
        let time = 0;
        let resizeTimer = null;
        let needsResize = true;
        let suspended = false;
        let printing = false;

        function active() {
            return !suspended && !printing && !print.matches && !document.hidden && !motion.matches;
        }

        function opacityAt(x, y) {
            const distance = Math.max(quietLeft - x, x - quietRight, 0);
            const fade = Math.min(1, distance / feather);
            const edge = Math.max(0, Math.min(1, y / 48, (height - y) / 48));
            return (0.035 + 0.965 * fade * fade * (3 - 2 * fade)) * (0.6 + 0.4 * edge);
        }

        function resize() {
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            width = Math.max(1, window.innerWidth);
            height = Math.max(1, window.innerHeight);
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const areas = readingElements.map(element => element.getBoundingClientRect())
                .filter(rect => rect.width > 0 && rect.height > 0 && rect.right > 0 && rect.left < width);
            const inset = Math.min(28, width * 0.055);
            quietLeft = areas.length ? Math.min(...areas.map(rect => rect.left)) + inset : width * 0.22;
            quietRight = areas.length ? Math.max(...areas.map(rect => rect.right)) - inset : width * 0.78;
            if (quietLeft > quietRight) quietLeft = quietRight = (quietLeft + quietRight) / 2;
            feather = Math.min(110, width * 0.16);
            // Protect the entire reading column without layout reads when the page scrolls.
            effect.resize(width, height);
            needsResize = false;
            lastFrame = null;
        }

        function schedule() {
            if (frame === null && active()) frame = requestAnimationFrame(draw);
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

            const dt = lastFrame === null ? 0 : Math.min(0.05, (now - lastFrame) / 1000);
            lastFrame = now;
            time += dt;
            const dark = body.classList.contains('dark');
            ctx.clearRect(0, 0, width, height);
            ctx.save();
            effect.draw(ctx, { width, height, dt, time, dark, opacityAt });
            ctx.restore();
            schedule();
        }

        function sync() {
            if (!active()) {
                if (frame !== null) cancelAnimationFrame(frame);
                frame = null;
                lastFrame = null;
                ctx.clearRect(0, 0, width, height);
                canvas.hidden = true;
                canvas.style.display = 'none';
                return;
            }
            if (needsResize) resize();
            canvas.hidden = false;
            canvas.style.display = '';
            schedule();
        }

        function queueResize() {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                resizeTimer = null;
                needsResize = true;
                sync();
            }, 120);
        }

        window.addEventListener('resize', queueResize);
        if (typeof ResizeObserver !== 'undefined') {
            const observer = new ResizeObserver(queueResize);
            observer.observe(document.documentElement);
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
            resizeTimer = null;
            needsResize = true;
            sync();
        });
        window.addEventListener('pageshow', event => {
            if (!event.persisted) return;
            suspended = false;
            printing = false;
            needsResize = true;
            sync();
        });

        sync();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start, { once: true });
    } else {
        start();
    }
}
