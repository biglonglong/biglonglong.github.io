const assembleMs = 2550;
const burstMs = 690;
const turnMs = 5400;
const frameMs = 1000 / 30;
const pixelBudget = 2_000_000;
const tau = 2 * Math.PI;
const width = 480;
const height = 370;

// A closed outline, with two domed surfaces meeting at its perimeter.
function outline() {
    const curves = [
        [[0, -59], [32, -116], [107, -119], [131, -64]],
        [[131, -64], [167, 7], [72, 72], [0, 112]],
        [[0, 112], [-72, 72], [-167, 7], [-131, -64]],
        [[-131, -64], [-107, -119], [-32, -116], [0, -59]],
    ];
    return curves.flatMap(([a, b, c, d]) => Array.from({ length: 32 }, (_, i) => {
        const t = i / 32;
        const u = 1 - t;
        return a.map((v, axis) => u ** 3 * v + 3 * u * u * t * b[axis] + 3 * u * t * t * c[axis] + t ** 3 * d[axis]);
    }));
}

function radiusAt(path, dx, dy) {
    for (let i = 0; i < path.length; i++) {
        const [ax, ay] = path[i];
        const [bx, by] = path[(i + 1) % path.length];
        const ex = bx - ax;
        const ey = by - ay;
        const cross = dx * ey - dy * ex;
        if (Math.abs(cross) < 1e-8) continue;
        const alongEdge = (ax * dy - ay * dx) / cross;
        const distance = (ax * ey - ay * ex) / cross;
        if (alongEdge >= 0 && alongEdge <= 1 && distance > 0) return distance;
    }
    return 0;
}

function makePetals(perFace, seamCount) {
    const path = outline();
    let seed = 312;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    function petal(angle, r, side) {
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        const edge = radiusAt(path, dx, dy);
        const x = dx * edge * r;
        const y = dy * edge * r;
        const dome = Math.sqrt(1 - r * r);
        const z = side * dome * (60 - 11 * Math.abs(dy)) + (random() - .5) * 7;
        const above = random() < .76;
        const radius = Math.hypot(x, z);
        return {
            x, y, z,
            radialReach: (170 + 125 * random()) / Math.max(1, radius),
            driftY: (above ? -135 : -65) + 190 * random(),
            driftZ: (random() - .5) * 240,
            entryLag: .9 + .95 * random(),
            tilt: angle + (random() - .5) * 2.85,
            flips: (1.2 + random() * 2.1) * Math.PI,
            spin: (1 + random() * 1.2) * tau * (random() < .5 ? 1 : -1),
            phase: random() * tau,
            facing: (random() - .5) * 1.28 + (1 - dome) * .65,
            size: 19 + 14 * random() - (side === 0 ? 3 : 0),
            tone: Math.floor(random() ** 1.12 * 5),
            delay: 70 + (x + 150) * 1.35 + 435 * random(),
            duration: 1250 + 490 * random(),
        };
    }
    const petals = [];
    for (const side of [-1, 1]) {
        for (let i = 0; i < perFace; i++) {
            const angle = i * 2.39996323 + side * .52 + (random() - .5) * .09;
            const r = Math.sqrt((i + .25 + random() * .65) / perFace);
            petals.push(petal(angle, r, side));
        }
    }
    for (let i = 0; i < seamCount; i++) petals.push(petal((i + random()) / seamCount * tau, .998, 0));
    return petals;
}

function paintPetal(ctx, tip, middle, base) {
    const fill = ctx.createLinearGradient(15, 3, 42, 66);
    fill.addColorStop(0, tip);
    fill.addColorStop(.57, middle);
    fill.addColorStop(1, base);
    ctx.beginPath();
    ctx.moveTo(30, 69);
    ctx.bezierCurveTo(22, 61, 4, 41, 5, 24);
    ctx.bezierCurveTo(3, 12, 12, 5, 22, 5);
    ctx.quadraticCurveTo(29, 5, 33, 11);
    ctx.quadraticCurveTo(38, 4, 45, 8);
    ctx.bezierCurveTo(60, 13, 60, 42, 39, 62);
    ctx.quadraticCurveTo(35, 66, 30, 69);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.save();
    ctx.clip();
    const silk = ctx.createRadialGradient(18, 18, 1, 18, 18, 32);
    silk.addColorStop(0, 'rgba(255, 247, 237, .55)');
    silk.addColorStop(1, 'rgba(255, 247, 237, 0)');
    ctx.fillStyle = silk;
    ctx.fillRect(0, 0, 64, 74);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(118, 39, 65, .24)';
    for (const bend of [-1, 0, 1]) {
        ctx.beginPath();
        ctx.moveTo(31, 64);
        ctx.quadraticCurveTo(33 + 12 * bend, 40, 32 + 19 * bend, 19 + 4 * Math.abs(bend));
        ctx.stroke();
    }
    ctx.restore();
}

function makeAtlas() {
    const atlas = document.createElement('canvas');
    const palette = [
        ['#fff3df', '#f3c6b9', '#b65e77'],
        ['#fee0d5', '#e9a4a8', '#9a4565'],
        ['#f9d1d4', '#d98aa5', '#8b4164'],
        ['#f1b8c5', '#bc6e91', '#793e5c'],
        ['#fbdec2', '#d9a195', '#9b546c'],
    ];
    atlas.width = 64 * palette.length;
    atlas.height = 74;
    const ctx = atlas.getContext('2d');
    if (!ctx) return null;
    for (const colors of palette) {
        paintPetal(ctx, ...colors);
        ctx.translate(64, 0);
    }
    return atlas;
}

export function createPetalHeart(canvas, motion, onReady) {
    const ctx = canvas?.getContext('2d');
    if (!ctx) return null;
    const atlas = makeAtlas();
    if (!atlas) return null;
    const compact = matchMedia('(max-width: 560px)').matches;
    const petals = compact ? makePetals(368, 72) : makePetals(526, 96);
    const depthOrder = [...petals];
    let frame = null;
    let lastDraw = null;
    let elapsed = 0;
    let maxScale = Infinity;
    let exit = null;
    let ready = false;

    function resize() {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(1.75, window.devicePixelRatio || 1, Math.sqrt(pixelBudget / Math.max(1, rect.width * rect.height)));
        const w = Math.max(1, Math.floor(rect.width * dpr));
        const h = Math.max(1, Math.floor(rect.height * dpr));
        maxScale = 640 / width * dpr;
        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;
    }

    function complete() {
        if (ready) return;
        ready = true;
        onReady();
    }

    function render() {
        const reduced = motion.matches;
        const exiting = exit !== null;
        const fraction = exiting ? (reduced ? 1 : Math.min(1, (elapsed - exit) / burstMs)) : 0;
        const yaw = reduced ? 0 : tau * (elapsed % turnMs) / turnMs;
        const cy = Math.cos(yaw);
        const sy = Math.sin(yaw);
        const pitch = reduced ? -.09 : -.14;
        const cp = Math.cos(pitch);
        const sp = Math.sin(pitch);
        const roll = -.065;
        const cr = Math.cos(roll);
        const sr = Math.sin(roll);
        const scale = Math.min(canvas.width * .94 / width, canvas.height * .92 / width, canvas.height / height, maxScale);
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const gust = exiting && !reduced ? 1 - (1 - fraction) ** 2 : 0;
        const fade = 1 - fraction ** 1.45;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        for (const p of petals) {
            const t = reduced ? 1 : Math.max(0, Math.min(1, (elapsed - p.delay) / p.duration));
            if (!t) { p.alpha = 0; continue; }
            const remaining = 1 - t;
            const settling = remaining ** 2.35;
            // Approach from behind the landing point in the co-rotating frame.
            // Both the radius and the angular lag settle with zero velocity at contact.
            const lag = p.entryLag * settling;
            let x = p.x;
            let z = p.z;
            if (settling > 0) {
                const reach = 1 + p.radialReach * settling;
                const c = Math.cos(lag) * reach;
                const s = Math.sin(lag) * reach;
                x = p.x * c - p.z * s;
                z = p.z * c + p.x * s;
            }
            const y = p.y + (p.driftY - 95 * t) * settling + (p.driftY * .66 - 55) * gust;
            x += (96 + p.x * .58) * gust;
            z += (p.driftZ * .55 + 29) * gust;
            const turnedX = x * cy + z * sy;
            const turnedZ = z * cy - x * sy;
            const screenY = y * cp - turnedZ * sp;
            p.depth = y * sp + turnedZ * cp;
            const perspective = 610 / (610 - p.depth);
            p.left = (turnedX * cr - screenY * sr) * perspective;
            p.top = (turnedX * sr + screenY * cr) * perspective;
            p.alpha = Math.min(1, t * 5.5) * Math.min(1, .94 + p.depth * .002 - p.left * .00035) * fade;
            const flutter = remaining > 0 ? Math.sin(elapsed * .0015 + p.phase) * .12 * remaining : 0;
            p.angle = p.tilt + roll + sy * .31 + p.spin * (settling - gust * .32) + flutter;
            p.sizeOnScreen = p.size * perspective;
            p.fold = Math.cos(p.facing + yaw - lag + p.flips * (remaining + gust) + flutter);
        }
        depthOrder.sort((a, b) => (a.depth ?? 0) - (b.depth ?? 0));
        for (const p of depthOrder) {
            if (p.alpha < .015) continue;
            const x = centerX + p.left * scale;
            const y = centerY + p.top * scale;
            const size = p.sizeOnScreen;
            const reach = size * scale;
            if (x < -reach || x > canvas.width + reach || y < -reach || y > canvas.height + reach) continue;
            const cos = Math.cos(p.angle) * scale;
            const sin = Math.sin(p.angle) * scale;
            const fold = Math.sign(p.fold) * (.22 + .78 * Math.abs(p.fold));
            ctx.setTransform(cos * fold, sin * fold, -sin, cos, x, y);
            ctx.globalAlpha = p.alpha;
            ctx.drawImage(atlas, 64 * p.tone, 0, 64, 74, -.43 * size, -.5 * size, .86 * size, size);
        }
        if (elapsed >= assembleMs || reduced) complete();
    }

    function sync() {
        if (frame !== null) cancelAnimationFrame(frame);
        frame = lastDraw = null;
        if (document.hidden) return;
        if (motion.matches) {
            elapsed = exit === null ? Math.max(elapsed, assembleMs) : exit + burstMs;
            render();
        } else if (exit === null || elapsed < exit + burstMs) {
            frame = requestAnimationFrame(step);
        }
    }

    function step(now) {
        const delta = lastDraw === null ? 0 : now - lastDraw;
        if (lastDraw === null || delta >= frameMs - 2) {
            lastDraw = now;
            elapsed += Math.min(67, delta);
            render();
        }
        frame = exit !== null && elapsed >= exit + burstMs ? null : requestAnimationFrame(step);
    }

    function fit() {
        resize();
        if (!document.hidden) render();
    }

    const observer = new ResizeObserver(fit);
    observer.observe(canvas);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    resize();
    sync();

    return {
        release() {
            if (exit !== null) return;
            exit = elapsed;
            if (frame === null) sync();
        },
        stop() {
            if (frame !== null) cancelAnimationFrame(frame);
            observer.disconnect();
            document.removeEventListener('visibilitychange', sync);
            motion.removeEventListener('change', sync);
            canvas.width = canvas.height = 1;
        },
    };
}
