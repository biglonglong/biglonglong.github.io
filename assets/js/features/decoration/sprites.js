// Below one 8-bit alpha step, a particle is rarely distinguishable.
export const minAlpha = 1 / 255;

export function glow(ctx, size, color, stops) {
    const half = size / 2;
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
    for (const [offset, alpha] of stops) gradient.addColorStop(offset, `rgba(${color}, ${alpha})`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
}

export function sprite(size, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    paint(ctx, size);
    return canvas;
}

export function sparkle(size, color, stops = [[0, .5], [.4, .14], [1, 0]]) {
    return sprite(size, (ctx, size) => {
        glow(ctx, size, color, stops);
        const centre = size / 2;
        const tip = size * .1;
        const waist = size * .06;
        ctx.fillStyle = `rgb(${color})`;
        ctx.beginPath();
        ctx.moveTo(centre, tip);
        ctx.quadraticCurveTo(centre + waist, centre - waist, size - tip, centre);
        ctx.quadraticCurveTo(centre + waist, centre + waist, centre, size - tip);
        ctx.quadraticCurveTo(centre - waist, centre + waist, tip, centre);
        ctx.quadraticCurveTo(centre - waist, centre - waist, centre, tip);
        ctx.fill();
    });
}

export function lazySprites(palettes, build) {
    const cache = {};
    return mode => (cache[mode] ??= build(palettes[mode]));
}
