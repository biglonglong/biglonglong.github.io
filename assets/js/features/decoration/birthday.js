import { mountScene } from './runtime.js';
import { glow, lazySprites, minAlpha, sparkle, sprite } from './sprites.js';

function createFestivity() {
    const palettes = {
        dark: {
            mote: '255, 214, 222',
            spark: '255, 220, 168',
            bits: ['247, 148, 176', '242, 198, 128', '168, 216, 192'],
            gain: 1
        },
        light: {
            mote: '208, 128, 148',
            spark: '214, 138, 96',
            bits: ['224, 112, 144', '222, 168, 106', '150, 194, 172'],
            gain: 1.12
        }
    };
    for (const palette of Object.values(palettes)) {
        palette.confetti = palette.bits.map(color => `rgba(${color}, .9)`);
        palette.paper = palette.bits.map(color => `rgba(${color}, .92)`);
        palette.ribbon = palette.bits.map(color => `rgba(${color}, .95)`);
    }
    let motes = [];
    let glints = [];
    let bits = [];
    let pops = [];
    let bursts = [];
    let untilBurst = .8;
    let side = Math.random() < .5 ? -1 : 1;

    const sprites = lazySprites(palettes, palette => ({
        mote: sprite(32, (ctx, size) => glow(ctx, size, palette.mote, [[0, 1], [.3, .9], [.62, .28], [1, 0]])),
        flash: sprite(64, (ctx, size) => glow(ctx, size, palette.spark, [[0, .8], [.3, .32], [1, 0]])),
        spark: sparkle(44, palette.spark)
    }));

    function resize(width, height) {
        const compact = width < 768;
        const count = Math.min(compact ? 20 : 48, Math.max(compact ? 8 : 22, Math.round(width * height / 34000)));
        motes = Array.from({ length: count }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            radius: .8 + Math.random() * 1.4,
            speed: 4 + Math.random() * 8,
            drift: (Math.random() - .5) * 3,
            phase: Math.random() * Math.PI * 2,
            alpha: .4 + Math.random() * .4
        }));
        glints = Array.from({ length: compact ? 3 : 6 }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            radius: 4 + Math.random() * 4,
            speed: 5 + Math.random() * 7,
            drift: (Math.random() - .5) * 5,
            rot: Math.random() * Math.PI * 2,
            spin: (Math.random() < .5 ? -1 : 1) * (.1 + Math.random() * .18),
            phase: Math.random() * Math.PI * 2,
            alpha: .5 + Math.random() * .4
        }));
        bits = Array.from({ length: compact ? 8 : 14 }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            fall: 15 + Math.random() * 20,
            drift: (Math.random() - .5) * 9,
            phase: Math.random() * Math.PI * 2,
            rot: Math.random() * Math.PI * 2,
            spin: (Math.random() - .5) * 4,
            width: 3 + Math.random() * 2.6,
            height: 1.4 + Math.random() * 1.2,
            tone: Math.floor(Math.random() * 3),
            alpha: .3 + Math.random() * .4
        }));
        pops = [];
        bursts = [];
        untilBurst = .8;
    }

    function fire(width, height) {
        side *= -1;
        const ox = side < 0 ? width * (.045 + Math.random() * .05) : width * (1 - (.045 + Math.random() * .05));
        const oy = height * (.95 + Math.random() * .03);
        const aim = side < 0 ? -Math.PI * .3 : -Math.PI * .7;
        const compact = width < 768;
        const total = (compact ? 40 : 70) + Math.floor(Math.random() * (compact ? 20 : 34));
        for (let index = 0; index < total; index += 1) {
            const ribbon = index % 3 === 0;
            const angle = aim + (Math.random() - .5) * Math.PI * .46;
            const speed = 420 + Math.random() * 520;
            bursts.push({
                ribbon,
                x: ox,
                y: oy,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 40,
                rot: angle + Math.PI / 2 + (Math.random() - .5) * .6,
                spin: (Math.random() - .5) * 10,
                width: ribbon ? 1.6 + Math.random() * 1.4 : 3 + Math.random() * 2.6,
                height: 1.5 + Math.random() * 1.3,
                length: 22 + Math.random() * 26,
                phase: Math.random() * Math.PI * 2,
                tone: Math.floor(Math.random() * 3),
                age: 0,
                life: 1.8 + Math.random() * 1.2,
                alpha: .65 + Math.random() * .35
            });
        }
        const limit = compact ? 120 : 360;
        if (bursts.length > limit) bursts.splice(0, bursts.length - limit);
        pops.push({ x: ox, y: oy - 6, age: 0, turn: Math.random() * Math.PI * 2 });
    }

    function draw(ctx, { width, height, dt, time, dark, opacityAt, inView }) {
        const mode = dark ? 'dark' : 'light';
        const palette = palettes[mode];
        const art = sprites(mode);
        if (!art.mote || !art.spark || !art.flash) return;
        const gust = Math.sin(time * .16) * 6 + Math.sin(time * .053 + 1.4) * 3;

        for (const mote of motes) {
            mote.x += (gust * .35 + mote.drift + Math.sin(time * .6 + mote.phase) * 2.4) * dt;
            mote.y -= mote.speed * dt;
            if (mote.y < -8) {
                mote.y = height + 8;
                mote.x = Math.random() * width;
            }
            if (mote.x < -8) mote.x = width + 8;
            else if (mote.x > width + 8) mote.x = -8;
            const size = mote.radius * 2.8;
            if (!inView(mote.x, mote.y, size / 2)) continue;
            const shimmer = .55 + .45 * Math.sin(time * (.6 + mote.radius * .3) + mote.phase) ** 2;
            ctx.globalAlpha = Math.min(1, mote.alpha * shimmer * palette.gain * opacityAt(mote.x, mote.y));
            ctx.drawImage(art.mote, mote.x - size / 2, mote.y - size / 2, size, size);
        }

        for (const glint of glints) {
            glint.x += (gust * .5 + glint.drift + Math.sin(time * .8 + glint.phase) * 4) * dt;
            glint.y -= glint.speed * dt;
            if (glint.y < -12) {
                glint.y = height + 12;
                glint.x = Math.random() * width;
            }
            if (glint.x < -12) glint.x = width + 12;
            else if (glint.x > width + 12) glint.x = -12;
            if (!inView(glint.x, glint.y, glint.radius * Math.SQRT2)) continue;
            const a1 = .5 + .5 * Math.sin(time * .85 + glint.phase);
            const a2 = .5 + .5 * Math.sin(time * 2.3 + glint.phase * 2.1);
            const shimmer = Math.pow(Math.max(0, a1 * .64 + a2 * .52 - .12), 2.3);
            const alpha = Math.min(1, glint.alpha * shimmer * palette.gain * opacityAt(glint.x, glint.y));
            if (alpha < minAlpha) continue;
            ctx.globalAlpha = alpha;
            ctx.save();
            ctx.translate(glint.x, glint.y);
            ctx.rotate(glint.spin * time + glint.phase);
            ctx.drawImage(art.spark, -glint.radius, -glint.radius, glint.radius * 2, glint.radius * 2);
            ctx.restore();
        }

        for (const bit of bits) {
            bit.y += bit.fall * dt;
            bit.x += (gust * .25 + bit.drift + Math.sin(time * 1.4 + bit.phase) * 9) * dt;
            bit.rot += bit.spin * dt;
            if (bit.y > height + 14) {
                bit.y = -14;
                bit.x = Math.random() * width;
            }
            if (bit.x < -14) bit.x = width + 14;
            else if (bit.x > width + 14) bit.x = -14;
            if (!inView(bit.x, bit.y, (bit.width + bit.height) / 2)) continue;
            ctx.globalAlpha = bit.alpha * opacityAt(bit.x, bit.y);
            ctx.save();
            ctx.translate(bit.x, bit.y);
            ctx.rotate(bit.rot);
            ctx.fillStyle = palette.confetti[bit.tone];
            ctx.fillRect(-bit.width / 2, -bit.height / 2, bit.width, bit.height);
            ctx.restore();
        }

        untilBurst -= dt;
        if (untilBurst <= 0) {
            fire(width, height);
            if (Math.random() < .5) fire(width, height);
            untilBurst = 2.6 + Math.random() * 2;
        }
        for (let index = bursts.length - 1; index >= 0; index -= 1) {
            const piece = bursts[index];
            piece.age += dt;
            if (piece.age >= piece.life) {
                bursts.splice(index, 1);
                continue;
            }
            const drag = Math.exp(-(.85 + piece.width * .06) * dt);
            piece.vx *= drag;
            piece.vy = piece.vy * drag + 430 * dt;
            piece.x += piece.vx * dt;
            piece.y += piece.vy * dt;
            piece.rot += piece.spin * dt;
            const reach = piece.ribbon ? piece.length + 6 : (piece.width + piece.height) / 2;
            if (!inView(piece.x, piece.y, reach)) continue;
            const progress = piece.age / piece.life;
            const fade = progress > .6 ? 1 - (progress - .6) / .4 : 1;
            const alpha = Math.min(1, piece.alpha * fade * (.35 + .65 * opacityAt(piece.x, piece.y)));
            if (alpha < minAlpha) continue;
            if (piece.ribbon) {
                ctx.globalAlpha = Math.min(1, alpha * .95);
                ctx.strokeStyle = palette.ribbon[piece.tone];
                ctx.lineWidth = piece.width;
                ctx.lineCap = 'round';
                ctx.save();
                ctx.translate(piece.x, piece.y);
                ctx.rotate(piece.rot);
                ctx.beginPath();
                for (let seg = 0; seg <= 5; seg += 1) {
                    const t = seg / 5;
                    const xx = Math.sin(time * 7 + piece.phase + t * 3.6) * (1.2 + t * 2.6);
                    const yy = -piece.length * t;
                    if (seg === 0) ctx.moveTo(xx, yy);
                    else ctx.lineTo(xx, yy);
                }
                ctx.stroke();
                ctx.restore();
            } else {
                ctx.globalAlpha = alpha;
                ctx.save();
                ctx.translate(piece.x, piece.y);
                ctx.rotate(piece.rot);
                ctx.fillStyle = palette.paper[piece.tone];
                ctx.fillRect(-piece.width / 2, -piece.height / 2, piece.width, piece.height);
                ctx.restore();
            }
        }

        if (Math.random() < dt * .35) {
            const x = width * (.15 + Math.random() * .7);
            const y = height * (.2 + Math.random() * .55);
            if (opacityAt(x, y) > .5) pops.push({ x, y, age: 0, turn: Math.random() * Math.PI * 2 });
        }
        for (let index = pops.length - 1; index >= 0; index -= 1) {
            const pop = pops[index];
            pop.age += dt;
            const progress = pop.age / .8;
            if (progress >= 1) {
                pops.splice(index, 1);
                continue;
            }
            const size = 12 + 30 * progress;
            const opacity = opacityAt(pop.x, pop.y);
            const flashAlpha = .5 * (1 - progress) ** 2 * opacity;
            if (flashAlpha >= minAlpha) {
                ctx.globalAlpha = flashAlpha;
                ctx.drawImage(art.flash, pop.x - size / 2, pop.y - size / 2, size, size);
            }
            const sparkAlpha = .55 * (1 - progress) * opacity;
            if (sparkAlpha < minAlpha) continue;
            ctx.globalAlpha = sparkAlpha;
            const radius = 6 + 24 * progress;
            for (let spark = 0; spark < 6; spark += 1) {
                const angle = pop.turn + spark / 6 * Math.PI * 2;
                ctx.drawImage(art.spark, pop.x + Math.cos(angle) * radius - 2, pop.y + Math.sin(angle) * radius - 2, 4, 4);
            }
        }
        ctx.globalAlpha = 1;
    }

    return { resize, draw };
}

export function mount() {
    mountScene('birthday', createFestivity);
}

if (document.body?.dataset.decorationManual === 'birthday') mount();
