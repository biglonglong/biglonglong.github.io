import { mountScene } from './runtime.js';

function createStardust() {
    const palettes = {
        dark: { dust: '214, 224, 255', spark: '255, 226, 160', gain: 1 },
        light: { dust: '74, 96, 176', spark: '215, 154, 46', gain: 1.15 }
    };
    let motes = [];
    let sparks = [];

    function glow(ctx, size, color, stops) {
        const half = size / 2;
        const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
        for (const [offset, alpha] of stops) gradient.addColorStop(offset, `rgba(${color}, ${alpha})`);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, size, size);
    }

    function sprite(size, paint) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        paint(ctx, size);
        return canvas;
    }

    const sprites = {};
    for (const [mode, palette] of Object.entries(palettes)) {
        sprites[mode] = {
            dust: sprite(32, (ctx, size) => glow(ctx, size, palette.dust, [[0, 1], [.3, .9], [.62, .28], [1, 0]])),
            spark: sprite(48, (ctx, size) => {
                glow(ctx, size, palette.spark, [[0, .5], [.4, .14], [1, 0]]);
                const centre = size / 2;
                const tip = size * .1;
                const waist = size * .06;
                ctx.fillStyle = `rgba(${palette.spark}, 1)`;
                ctx.beginPath();
                ctx.moveTo(centre, tip);
                ctx.quadraticCurveTo(centre + waist, centre - waist, size - tip, centre);
                ctx.quadraticCurveTo(centre + waist, centre + waist, centre, size - tip);
                ctx.quadraticCurveTo(centre - waist, centre + waist, tip, centre);
                ctx.quadraticCurveTo(centre - waist, centre - waist, centre, tip);
                ctx.fill();
            })
        };
    }

    function resize(width, height) {
        const compact = width < 768;
        const count = Math.min(compact ? 22 : 60, Math.max(compact ? 10 : 28, Math.round(width * height / 26000)));
        motes = Array.from({ length: count }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            radius: .8 + Math.random() * 1.4,
            speed: 5 + Math.random() * 9,
            drift: (Math.random() - .5) * 3,
            phase: Math.random() * Math.PI * 2,
            alpha: .45 + Math.random() * .4
        }));
        sparks = Array.from({ length: compact ? 2 : Math.max(3, Math.round(count / 9)) }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            radius: 5 + Math.random() * 5,
            speed: 9 + Math.random() * 8,
            drift: (Math.random() - .5) * 4,
            phase: Math.random() * Math.PI * 2,
            spin: (Math.random() < .5 ? -1 : 1) * (.12 + Math.random() * .2),
            alpha: .55 + Math.random() * .35
        }));
    }

    function draw(ctx, { width, height, dt, time, dark, opacityAt }) {
        const mode = dark ? 'dark' : 'light';
        const { dust, spark } = sprites[mode];
        const palette = palettes[mode];
        if (!dust || !spark) return;
        const breeze = Math.sin(time * .13) * 3 + Math.sin(time * .047 + 2.1) * 2;

        for (const mote of motes) {
            mote.x += (breeze * .4 + mote.drift + Math.sin(time * .5 + mote.phase) * 2) * dt;
            mote.y += mote.speed * dt;
            if (mote.y > height + 8) {
                mote.y = -8;
                mote.x = Math.random() * width;
            }
            if (mote.x < -8) mote.x = width + 8;
            else if (mote.x > width + 8) mote.x = -8;
            const shimmer = .55 + .45 * Math.sin(time * (.6 + mote.radius * .3) + mote.phase) ** 2;
            const size = mote.radius * 2.8;
            ctx.globalAlpha = Math.min(1, mote.alpha * shimmer * palette.gain * opacityAt(mote.x, mote.y));
            ctx.drawImage(dust, mote.x - size / 2, mote.y - size / 2, size, size);
        }

        for (const star of sparks) {
            star.x += (breeze + star.drift) * dt;
            star.y += star.speed * dt;
            if (star.y > height + 12) {
                star.y = -12;
                star.x = Math.random() * width;
            }
            if (star.x < -12) star.x = width + 12;
            else if (star.x > width + 12) star.x = -12;
            const shimmer = .5 + .5 * Math.sin(time * .9 + star.phase) ** 2;
            ctx.globalAlpha = Math.min(1, star.alpha * shimmer * palette.gain * opacityAt(star.x, star.y));
            ctx.save();
            ctx.translate(star.x, star.y);
            ctx.rotate(star.spin * time + star.phase);
            ctx.drawImage(spark, -star.radius, -star.radius, star.radius * 2, star.radius * 2);
            ctx.restore();
        }

        ctx.globalAlpha = 1;
    }

    return { resize, draw };
}

mountScene('christmas', createStardust);
