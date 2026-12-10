import { mountScene } from './runtime.js';

function createRevelry() {
    const palettes = {
        dark: {
            mote: '214, 224, 255',
            spark: '255, 226, 160',
            shells: [
                { trail: 'rgb(255, 214, 130)', head: 'rgb(255, 250, 225)' },
                { trail: 'rgb(255, 160, 152)', head: 'rgb(255, 228, 222)' },
                { trail: 'rgb(140, 184, 255)', head: 'rgb(226, 238, 255)' }
            ],
            gain: 1
        },
        light: {
            mote: '74, 96, 176',
            spark: '215, 154, 46',
            shells: [
                { trail: 'rgb(190, 140, 50)', head: 'rgb(224, 185, 100)' },
                { trail: 'rgb(200, 96, 100)', head: 'rgb(227, 154, 134)' },
                { trail: 'rgb(70, 115, 200)', head: 'rgb(120, 160, 230)' }
            ],
            gain: 1.15
        }
    };
    let motes = [];
    let stars = [];
    let shells = [];
    let sparks = [];
    let flashes = [];
    let fireworks = false;
    let untilLaunch = 1.1;
    let side = Math.random() < 0.5 ? -1 : 1;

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
            mote: sprite(32, (ctx, size) => glow(ctx, size, palette.mote, [[0, 1], [.3, .9], [.62, .28], [1, 0]])),
            flash: sprite(64, (ctx, size) => glow(ctx, size, palette.spark, [[0, .8], [.3, .32], [1, 0]])),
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

    function launch(width, height, opacityAt) {
        const gutter = Math.min(170, width * 0.12);
        const offset = 44 + Math.random() * Math.max(0, gutter - 44);
        const x = side < 0 ? offset : width - offset;
        const peak = height * (0.16 + Math.random() * 0.26);
        side *= -1;
        if (opacityAt(x, peak) < 0.5) return;
        shells.push({ x, y: height * 0.76, peak, lean: (Math.random() - 0.5) * 8, tone: Math.floor(Math.random() * 3) });
    }

    function explode(shell) {
        const total = 18 + Math.floor(Math.random() * 8);
        const power = 96 + Math.random() * 36;
        const turn = Math.random() * Math.PI * 2;
        for (let index = 0; index < total; index += 1) {
            const inner = index % 3 === 2;
            const angle = turn + index / total * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
            const speed = power * (inner ? 0.55 : 1) * (0.88 + Math.random() * 0.16);
            sparks.push({
                x: shell.x,
                y: shell.y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                age: 0,
                life: 1.5 + Math.random() * 0.7,
                size: inner ? 0.8 : 1,
                phase: Math.random() * Math.PI * 2,
                tone: shell.tone
            });
        }
        flashes.push({ x: shell.x, y: shell.y, age: 0 });
    }

    function resize(width, height) {
        const compact = width < 768;
        const count = Math.min(compact ? 20 : 52, Math.max(compact ? 9 : 24, Math.round(width * height / 30000)));
        motes = Array.from({ length: count }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            radius: .8 + Math.random() * 1.4,
            speed: 4 + Math.random() * 8,
            drift: (Math.random() - .5) * 3,
            phase: Math.random() * Math.PI * 2,
            alpha: .45 + Math.random() * .4
        }));
        stars = Array.from({ length: compact ? 2 : Math.max(3, Math.round(count / 8)) }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            radius: 5 + Math.random() * 5,
            speed: 7 + Math.random() * 8,
            drift: (Math.random() - .5) * 4,
            phase: Math.random() * Math.PI * 2,
            spin: (Math.random() < .5 ? -1 : 1) * (.12 + Math.random() * .2),
            alpha: .55 + Math.random() * .35
        }));
        shells = [];
        sparks = [];
        flashes = [];
        fireworks = width >= 900 && height >= 480;
        untilLaunch = 1.1;
    }

    function draw(ctx, { width, height, dt, time, dark, opacityAt }) {
        const mode = dark ? 'dark' : 'light';
        const palette = palettes[mode];
        const art = sprites[mode];
        if (!art.mote || !art.spark || !art.flash) return;
        const breeze = Math.sin(time * .13) * 4 + Math.sin(time * .047 + 2.1) * 2;

        for (const mote of motes) {
            mote.x += (breeze * .4 + mote.drift + Math.sin(time * .5 + mote.phase) * 2) * dt;
            mote.y -= mote.speed * dt;
            if (mote.y < -8) {
                mote.y = height + 8;
                mote.x = Math.random() * width;
            }
            if (mote.x < -8) mote.x = width + 8;
            else if (mote.x > width + 8) mote.x = -8;
            const shimmer = .55 + .45 * Math.sin(time * (.6 + mote.radius * .3) + mote.phase) ** 2;
            const size = mote.radius * 2.8;
            ctx.globalAlpha = Math.min(1, mote.alpha * shimmer * palette.gain * opacityAt(mote.x, mote.y));
            ctx.drawImage(art.mote, mote.x - size / 2, mote.y - size / 2, size, size);
        }

        for (const star of stars) {
            star.x += (breeze + star.drift) * dt;
            star.y -= star.speed * dt;
            if (star.y < -12) {
                star.y = height + 12;
                star.x = Math.random() * width;
            }
            if (star.x < -12) star.x = width + 12;
            else if (star.x > width + 12) star.x = -12;
            const shimmer = .5 + .5 * Math.sin(time * .9 + star.phase) ** 2;
            ctx.globalAlpha = Math.min(1, star.alpha * shimmer * palette.gain * opacityAt(star.x, star.y));
            ctx.save();
            ctx.translate(star.x, star.y);
            ctx.rotate(star.spin * time + star.phase);
            ctx.drawImage(art.spark, -star.radius, -star.radius, star.radius * 2, star.radius * 2);
            ctx.restore();
        }

        if (!fireworks) {
            ctx.globalAlpha = 1;
            return;
        }

        untilLaunch -= dt;
        if (untilLaunch <= 0) {
            launch(width, height, opacityAt);
            launch(width, height, opacityAt);
            untilLaunch = 1.4 + Math.random() * 1.4;
        }

        ctx.lineCap = 'round';
        for (let index = shells.length - 1; index >= 0; index -= 1) {
            const shell = shells[index];
            const climb = (shell.y - shell.peak) * Math.min(1, dt * 2.4) + 14 * dt;
            shell.y -= climb;
            shell.x += shell.lean * dt;
            if (shell.y <= shell.peak + 4) {
                explode(shell);
                shells.splice(index, 1);
                continue;
            }
            const tone = palette.shells[shell.tone];
            const tail = Math.min(26, 6 + climb * 9);
            ctx.globalAlpha = .5 * opacityAt(shell.x, shell.y);
            ctx.strokeStyle = tone.trail;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(shell.x, shell.y + tail);
            ctx.lineTo(shell.x, shell.y);
            ctx.stroke();
            ctx.globalAlpha = .9 * opacityAt(shell.x, shell.y);
            ctx.fillStyle = tone.head;
            ctx.beginPath();
            ctx.arc(shell.x, shell.y, 1.3, 0, Math.PI * 2);
            ctx.fill();
        }

        for (let index = flashes.length - 1; index >= 0; index -= 1) {
            const flash = flashes[index];
            flash.age += dt;
            const progress = flash.age / .5;
            if (progress >= 1) {
                flashes.splice(index, 1);
                continue;
            }
            const size = 36 + 70 * progress;
            ctx.globalAlpha = .6 * (1 - progress) ** 2 * opacityAt(flash.x, flash.y);
            ctx.drawImage(art.flash, flash.x - size / 2, flash.y - size / 2, size, size);
        }

        const drag = Math.exp(-1.9 * dt);
        for (let index = sparks.length - 1; index >= 0; index -= 1) {
            const spark = sparks[index];
            spark.age += dt;
            const progress = spark.age / spark.life;
            if (progress >= 1) {
                sparks.splice(index, 1);
                continue;
            }
            spark.vx *= drag;
            spark.vy = spark.vy * drag + 24 * dt;
            spark.x += spark.vx * dt;
            spark.y += spark.vy * dt;

            const tone = palette.shells[spark.tone];
            const flicker = progress > .55 ? .55 + .45 * Math.sin(time * 26 + spark.phase) : 1;
            const alpha = (1 - progress) ** 1.3 * flicker * opacityAt(spark.x, spark.y);
            ctx.globalAlpha = alpha * .75;
            ctx.strokeStyle = tone.trail;
            ctx.lineWidth = spark.size;
            ctx.beginPath();
            ctx.moveTo(spark.x - spark.vx * .11, spark.y - spark.vy * .11);
            ctx.lineTo(spark.x, spark.y);
            ctx.stroke();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = tone.head;
            ctx.beginPath();
            ctx.arc(spark.x, spark.y, spark.size * 1.2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }

    return { resize, draw };
}

mountScene('newyear', createRevelry);
