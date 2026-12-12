import { mountScene } from './runtime.js';
import { glow, lazySprites, minAlpha, sparkle, sprite } from './sprites.js';

function createStardust() {
    const palettes = {
        dark: { dust: '214, 224, 255', warm: '255, 218, 150', spark: '238, 244, 255', snow: '246, 249, 255', gain: 1 },
        light: { dust: '74, 96, 176', warm: '190, 130, 36', spark: '120, 142, 210', snow: '132, 154, 214', gain: 1.15 }
    };
    let motes = [];
    let glints = [];
    let embers = [];
    let flakes = [];
    let pops = [];

    function snowStarSprite(color) {
        return sprite(40, (ctx, size) => {
            const centre = size / 2;
            const radius = size * .42;
            ctx.strokeStyle = `rgba(${color}, .95)`;
            ctx.fillStyle = `rgba(${color}, .95)`;
            ctx.lineWidth = size * .05;
            ctx.lineCap = 'round';
            for (let arm = 0; arm < 3; arm += 1) {
                const angle = arm * Math.PI / 3;
                const dx = Math.cos(angle) * radius;
                const dy = Math.sin(angle) * radius;
                ctx.beginPath();
                ctx.moveTo(centre - dx, centre - dy);
                ctx.lineTo(centre + dx, centre + dy);
                ctx.stroke();
            }
            for (let arm = 0; arm < 6; arm += 1) {
                const angle = arm * Math.PI / 3;
                const bx = centre + Math.cos(angle) * radius * .62;
                const by = centre + Math.sin(angle) * radius * .62;
                for (const side of [-.6, .6]) {
                    ctx.beginPath();
                    ctx.moveTo(bx, by);
                    ctx.lineTo(bx - Math.cos(angle + side) * radius * .3, by - Math.sin(angle + side) * radius * .3);
                    ctx.stroke();
                }
            }
            ctx.beginPath();
            ctx.arc(centre, centre, size * .06, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    const sprites = lazySprites(palettes, palette => ({
        dust: sprite(32, (ctx, size) => glow(ctx, size, palette.dust, [[0, 1], [.3, .9], [.62, .28], [1, 0]])),
        warm: sprite(32, (ctx, size) => glow(ctx, size, palette.warm, [[0, 1], [.3, .85], [.65, .22], [1, 0]])),
        flash: sprite(64, (ctx, size) => glow(ctx, size, palette.dust, [[0, .78], [.32, .28], [1, 0]])),
        spark: sparkle(48, palette.spark, [[0, .42], [.45, .12], [1, 0]]),
        snow: sprite(32, (ctx, size) => glow(ctx, size, palette.snow, [[0, .95], [.38, .6], [.72, .16], [1, 0]])),
        snowStar: snowStarSprite(palette.snow)
    }));

    function resetEmber(ember, width, height, initial = false) {
        ember.life = 3 + Math.random() * 4.5;
        ember.x = Math.random() * width;
        ember.y = initial ? Math.random() * height : height + 12;
        ember.vy = 7 + Math.random() * 12;
        ember.drift = (Math.random() - .5) * 10;
        ember.size = 1.6 + Math.random() * 2.2;
        ember.phase = Math.random() * Math.PI * 2;
        ember.age = initial ? Math.random() * ember.life * .9 : 0;
        return ember;
    }

    function resize(width, height) {
        const compact = width < 768;
        const count = Math.min(compact ? 20 : 54, Math.max(compact ? 9 : 26, Math.round(width * height / 30000)));
        motes = Array.from({ length: count }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            radius: .8 + Math.random() * 1.4,
            speed: 5 + Math.random() * 9,
            drift: (Math.random() - .5) * 3,
            phase: Math.random() * Math.PI * 2,
            alpha: .45 + Math.random() * .4
        }));
        glints = Array.from({ length: Math.max(compact ? 3 : 8, Math.round(count / 4)) }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            size: 7 + Math.random() * 11,
            s1: .8 + Math.random() * 2.2,
            s2: 1.2 + Math.random() * 3,
            phase: Math.random() * Math.PI * 2,
            wob: .4 + Math.random() * 1.4,
            base: .35 + Math.random() * .65,
            star: Math.random() < .3
        }));
        embers = Array.from({ length: compact ? 8 : 22 }, () => resetEmber({}, width, height, true));
        const flakeCount = Math.min(compact ? 42 : 84, Math.max(compact ? 20 : 46, Math.round(width * height / 22000)));
        flakes = Array.from({ length: flakeCount }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            size: 1.3 + Math.random() * 2.1,
            vy: 8 + Math.random() * 14,
            sway: 6 + Math.random() * 12,
            swaySpeed: .35 + Math.random() * .55,
            phase: Math.random() * Math.PI * 2,
            alpha: .3 + Math.random() * .35,
            star: Math.random() < .16,
            spin: (Math.random() - .5) * .6
        }));
        pops = [];
    }

    function draw(ctx, { width, height, dt, time, dark, opacityAt, inView }) {
        const mode = dark ? 'dark' : 'light';
        const art = sprites(mode);
        const palette = palettes[mode];
        if (!art.dust || !art.spark || !art.flash || !art.warm || !art.snow || !art.snowStar) return;
        const gust = Math.sin(time * .3) * 22 + Math.sin(time * .11 + 1.7) * 14 + Math.sin(time * .53) * 6;
        const breeze = gust * .3 + Math.sin(time * .13) * 3;

        for (const mote of motes) {
            const flutter = Math.sin(time * (.5 + mote.radius * .3) + mote.phase) * 4;
            mote.x += (breeze + mote.drift + flutter) * dt;
            mote.y += mote.speed * (1 + .25 * Math.sin(time * .8 + mote.phase)) * dt;
            if (mote.y > height + 8) {
                mote.y = -8;
                mote.x = Math.random() * width;
            }
            if (mote.x < -8) mote.x = width + 8;
            else if (mote.x > width + 8) mote.x = -8;
            if (!inView(mote.x, mote.y, mote.radius * 2.1)) continue;
            const a1 = .5 + .5 * Math.sin(time * (.6 + mote.radius * .3) + mote.phase);
            const a2 = .5 + .5 * Math.sin(time * (1.7 + mote.radius) + mote.phase * 2.3);
            const shimmer = Math.pow(Math.max(0, a1 * .6 + a2 * .55 - .08), 2.4);
            const size = mote.radius * 2.8 * (.75 + .5 * shimmer);
            ctx.globalAlpha = Math.min(1, mote.alpha * (.35 + .9 * shimmer) * palette.gain * opacityAt(mote.x, mote.y));
            ctx.drawImage(art.dust, mote.x - size / 2, mote.y - size / 2, size, size);
        }

        for (const g of glints) {
            const a1 = .5 + .5 * Math.sin(time * g.s1 + g.phase);
            const a2 = .5 + .5 * Math.sin(time * g.s2 + g.phase * 2.3);
            const tw = Math.pow(Math.max(0, a1 * .7 + a2 * .5 - .1), 2.4);
            const x = g.x + Math.sin(time * .6 + g.phase) * g.wob;
            const y = g.y + Math.cos(time * .45 + g.phase * 1.7) * g.wob * .8;
            const size = g.size * (.55 + .7 * tw);
            const alpha = Math.min(1, (.06 + .9 * tw) * g.base * opacityAt(x, y));
            if (alpha < minAlpha || !inView(x, y, size * (g.star ? 1.2 * Math.SQRT2 : .5))) continue;
            if (g.star) {
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(g.phase + time * .22);
                ctx.globalAlpha = alpha;
                ctx.drawImage(art.spark, -size * 1.2, -size * 1.2, size * 2.4, size * 2.4);
                ctx.restore();
            } else {
                ctx.globalAlpha = alpha;
                ctx.drawImage(art.flash, x - size / 2, y - size / 2, size, size);
            }
        }

        for (const ember of embers) {
            ember.age += dt;
            if (ember.age >= ember.life || ember.y < -12) resetEmber(ember, width, height);
            ember.x += (Math.sin(time * 1.1 + ember.phase) * 8 + ember.drift) * dt;
            ember.y -= ember.vy * dt;
            if (!inView(ember.x, ember.y, ember.size * 1.5)) continue;
            const progress = ember.age / ember.life;
            const fade = Math.pow(Math.sin(Math.min(1, progress) * Math.PI), 1.2);
            const flicker = .55 + .45 * Math.sin(time * (2.2 + ember.phase % 1.3) + ember.phase * 3);
            const size = ember.size * (.75 + .5 * flicker) * (.8 + .4 * progress);
            const alpha = fade * flicker * .7 * opacityAt(ember.x, ember.y);
            if (alpha < minAlpha) continue;
            ctx.globalAlpha = alpha;
            ctx.drawImage(art.warm, ember.x - size, ember.y - size, size * 2, size * 2);
        }

        if (dt > 0 && pops.length < 20 && Math.random() < dt * 3.2) {
            const x = Math.random() * width;
            const y = Math.random() * height;
            if (opacityAt(x, y) > .25) {
                pops.push({
                    x, y,
                    age: 0,
                    life: .45 + Math.random() * .4,
                    size: 9 + Math.random() * 12,
                    rot: Math.random() * Math.PI * 2,
                    dir: Math.random() < .5 ? -1 : 1
                });
            }
        }

        for (let index = pops.length - 1; index >= 0; index -= 1) {
            const pop = pops[index];
            pop.age += dt;
            if (pop.age >= pop.life) {
                pops.splice(index, 1);
                continue;
            }
            const progress = pop.age / pop.life;
            const burst = Math.sin(progress * Math.PI);
            const flashSize = pop.size * burst;
            const opacity = opacityAt(pop.x, pop.y);
            const flashAlpha = Math.pow(burst, 1.3) * .85 * opacity;
            const sparkAlpha = Math.pow(burst, 1.6) * .9 * opacity;
            if (flashAlpha >= minAlpha) {
                ctx.globalAlpha = flashAlpha;
                ctx.drawImage(art.flash, pop.x - flashSize / 2, pop.y - flashSize / 2, flashSize, flashSize);
            }
            if (sparkAlpha < minAlpha) continue;
            ctx.save();
            ctx.translate(pop.x, pop.y);
            ctx.rotate(pop.rot + pop.dir * progress * .8);
            const size = pop.size * burst * 2.2;
            ctx.globalAlpha = sparkAlpha;
            ctx.drawImage(art.spark, -size / 2, -size / 2, size, size);
            ctx.restore();
        }

        for (const flake of flakes) {
            flake.x += (Math.sin(time * flake.swaySpeed + flake.phase) * flake.sway + breeze * .35) * dt;
            flake.y += flake.vy * (1 + .18 * Math.sin(time * .7 + flake.phase)) * dt;
            if (flake.y > height + 12) {
                flake.y = -12;
                flake.x = Math.random() * width;
            }
            if (flake.x < -12) flake.x = width + 12;
            else if (flake.x > width + 12) flake.x = -12;
            const size = flake.size * (flake.star ? 5.4 : 3.2);
            if (!inView(flake.x, flake.y, size * (flake.star ? Math.SQRT1_2 : .5))) continue;
            const breathe = .75 + .25 * Math.sin(time * 1.2 + flake.phase * 2);
            const alpha = flake.alpha * breathe * opacityAt(flake.x, flake.y) * (flake.star ? .9 : 1);
            if (alpha < minAlpha) continue;
            if (!flake.star) {
                ctx.globalAlpha = alpha;
                ctx.drawImage(art.snow, flake.x - size / 2, flake.y - size / 2, size, size);
            } else {
                ctx.save();
                ctx.translate(flake.x, flake.y);
                ctx.rotate(flake.phase + time * flake.spin);
                ctx.globalAlpha = alpha;
                ctx.drawImage(art.snowStar, -size / 2, -size / 2, size, size);
                ctx.restore();
            }
        }

        ctx.globalAlpha = 1;
    }

    return { resize, draw };
}

export function mount() {
    mountScene('christmas', createStardust);
}

if (document.body?.dataset.decorationManual === 'christmas') mount();
