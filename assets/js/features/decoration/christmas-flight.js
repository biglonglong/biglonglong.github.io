const duration = 3550;
const releaseAt = 1620;
const freeFall = 690;
const bounce = 360;
const clamp = t => Math.max(0, Math.min(1, t));
const lerp = (a, b, t) => a + (b - a) * t;
const px = n => n.toFixed(2);

function bezier(a, b, c, d, t) {
    const u = 1 - t;
    return u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d;
}

// The sleigh, the cargo and the wake all sample the same route in viewport coordinates.
function route(time, width, height, size) {
    if (time <= releaseAt) {
        const t = clamp(time / releaseAt);
        return [bezier(-205 * size, -.03 * width, .27 * width, .43 * width, t),
            bezier(.76 * height, .73 * height, .39 * height, .365 * height, t)];
    }
    const t = clamp((time - releaseAt) / (duration - releaseAt));
    return [bezier(.43 * width, .62 * width, .83 * width, width + 135 * size, t),
        bezier(.365 * height, .337 * height, .34 * height, .13 * height, t)];
}

export function deliverChristmasGift(root, gift, onLand) {
    const sky = root.querySelector('.xm-flight');
    const sleigh = sky?.querySelector('.xm-sleigh');
    if (!sleigh) {
        onLand();
        return null;
    }
    const carriage = sky.querySelector('.xm-sleigh-carriage');
    const gradient = sky.querySelector('#xm-wake-gold');
    const ribbons = [...sky.querySelectorAll('.xm-wake__ribbon')];
    const snow = [...sky.querySelectorAll('.xm-wake__snow')];
    const stage = gift.parentElement;
    const lifecycle = new AbortController();
    let width, height, size, targetX, targetY;
    let time = 0;
    let frame = null;
    let previous = null;
    let stopped = false;

    function resize() {
        const rect = root.getBoundingClientRect();
        const box = stage.getBoundingClientRect();
        width = Math.max(1, rect.width);
        height = Math.max(1, rect.height);
        size = Math.min(1.55, width * .84 / 320, height / 245);
        targetX = box.left - rect.left + box.width / 2;
        targetY = box.top - rect.top + box.height / 2 + gift.offsetHeight * .03;
        sky.setAttribute('viewBox', `0 0 ${width} ${height}`);
    }

    const point = t => route(t, width, height, size);

    function pose(t) {
        const [x, y] = point(t);
        const [ax, ay] = point(t - 22);
        const [bx, by] = point(t + 22);
        const angle = Math.atan2(by - ay, bx - ax);
        const scale = size * (.78 + .22 * Math.sin(Math.PI * clamp(t / duration)));
        return { x, y, angle, scale };
    }

    function suspension(t) {
        const stride = t * Math.PI * 2 / 840;
        const recoil = clamp((t - releaseAt) / 380);
        return {
            lift: Math.sin(stride - .75) * 2.45 - Math.sin(Math.PI * recoil) * 3,
            pitch: Math.sin(stride - 1.1) * .036,
        };
    }

    function anchor(t, localX, localY) {
        const { x, y, angle, scale } = pose(t);
        const { lift, pitch } = suspension(t);
        const jointX = localX * Math.cos(pitch) - localY * Math.sin(pitch);
        const jointY = localX * Math.sin(pitch) + localY * Math.cos(pitch) + lift;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        return [x + scale * (jointX * cos - jointY * sin), y + scale * (jointX * sin + jointY * cos)];
    }

    function wake() {
        const start = Math.max(0, time - 915);
        const samples = Math.max(1, Math.ceil((time - start) / 27));
        const leading = [[], []];
        const trailing = [[], []];
        for (let i = 0; i <= samples; i++) {
            const fresh = i / samples;
            const t = lerp(start, time, fresh);
            const [x, y] = anchor(t, -22, 37);
            const [nx, ny] = anchor(Math.min(time, t + 12), -22, 37);
            const [ax, ay] = anchor(Math.max(0, t - 12), -22, 37);
            const length = Math.hypot(nx - ax, ny - ay) || 1;
            const dx = (ay - ny) / length;
            const dy = (nx - ax) / length;
            for (let j = 0; j < ribbons.length; j++) {
                const offset = j * (3 + (1 - fresh) * 13);
                const half = (j ? 1.6 : 3.5) * fresh ** .85 * Math.min(1, size);
                leading[j].push(`${px(x + dx * (offset + half))} ${px(y + dy * (offset + half))}`);
                trailing[j].push(`${px(x + dx * (offset - half))} ${px(y + dy * (offset - half))}`);
            }
        }
        const [x1, y1] = anchor(start, -22, 37);
        const [x2, y2] = anchor(time, -22, 37);
        for (const [key, value] of Object.entries({ x1, y1, x2, y2 })) gradient.setAttribute(key, px(value));
        for (const [i, ribbon] of ribbons.entries()) {
            ribbon.setAttribute('d', `M${leading[i].join('L')}L${trailing[i].reverse().join('L')}Z`);
        }
        for (const [i, flake] of snow.entries()) {
            const phase = i * 48;
            const age = (time - phase + 960) % 960;
            const birth = time - age;
            if (birth < 0 || age > 900) {
                flake.style.opacity = 0;
                continue;
            }
            const [x, y] = anchor(birth, -22, 37);
            const spread = age / 900;
            const lift = 18 + (i * 17 % 45);
            flake.setAttribute('cx', px(x - spread * (14 + i % 5 * 5)));
            flake.setAttribute('cy', px(y + spread * lift * (i % 3 ? 1 : -.72)));
            flake.style.opacity = Math.min(1, age / 70) * (1 - spread) * .87;
        }
    }

    function carryGift() {
        if (time >= releaseAt + freeFall + bounce) {
            gift.style.transform = '';
            gift.style.opacity = '1';
            return;
        }
        const attached = time < releaseAt;
        const t = attached ? time : releaseAt;
        const [x, y] = anchor(t, -4, -23);
        const carried = pose(t);
        let dx = x - targetX;
        let dy = y - targetY;
        let tilt = carried.angle * 180 / Math.PI - 9;
        let scale = carried.scale * .2;
        if (!attached) {
            const drop = clamp((time - releaseAt) / freeFall);
            // Start with the horizontal momentum of the sleigh; settle at the stage center.
            dx *= 1 - drop;
            dy *= 1 - drop ** 1.8;
            tilt = lerp(tilt, 4, drop);
            scale = lerp(scale, 1, drop);
            const settle = clamp((time - releaseAt - freeFall) / bounce);
            if (settle > 0) {
                dy = -Math.sin(Math.PI * settle) * Math.min(16, height * .025);
                tilt *= 1 - settle;
                scale -= Math.sin(Math.PI * settle) * .025;
            }
        }
        gift.style.opacity = String(clamp(time / 280));
        gift.style.transform = `translate(${px(dx)}px,${px(dy)}px) rotate(${px(tilt)}deg) scale(${px(scale)})`;
    }

    function render() {
        const { x, y, angle, scale } = pose(time);
        sleigh.setAttribute('transform', `translate(${px(x)} ${px(y)}) rotate(${px(angle * 180 / Math.PI)}) scale(${px(scale)})`);
        sleigh.style.opacity = String(clamp(time / 260) * clamp((duration - time) / 390));
        const { lift, pitch } = suspension(time);
        carriage.setAttribute('transform', `translate(98 ${px(111 + lift)}) rotate(${px(pitch * 180 / Math.PI)}) translate(-98 -111)`);
        wake();
        carryGift();
    }

    function stop() {
        if (stopped) return;
        stopped = true;
        lifecycle.abort();
        if (frame !== null) cancelAnimationFrame(frame);
        sky.setAttribute('hidden', '');
        gift.style.transform = '';
        gift.style.opacity = '';
        root.classList.remove('xm-delivering');
    }

    function tick(now) {
        const elapsed = previous === null ? 0 : Math.min(65, now - previous);
        previous = now;
        time = Math.min(duration, time + elapsed);
        render();
        if (time >= duration) {
            stop();
            onLand();
        } else {
            frame = requestAnimationFrame(tick);
        }
    }

    function sync() {
        if (frame !== null) cancelAnimationFrame(frame);
        previous = frame = null;
        if (!stopped && !document.hidden) frame = requestAnimationFrame(tick);
    }

    root.classList.add('xm-delivering');
    resize();
    render();
    sky.removeAttribute('hidden');
    document.addEventListener('visibilitychange', sync, { signal: lifecycle.signal });
    window.addEventListener('resize', () => { resize(); render(); }, { signal: lifecycle.signal });
    sync();
    return stop;
}
