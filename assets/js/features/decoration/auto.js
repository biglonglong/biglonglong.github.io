import { packs, rules, lunarYears } from '@params';
import { selectScene } from './calendar.js';

function loadStyle({ url, integrity }, link) {
    link.rel = 'stylesheet';
    link.href = url;
    if (integrity) {
        link.integrity = integrity;
        link.crossOrigin = 'anonymous';
    }
    return new Promise((resolve, reject) => {
        link.addEventListener('load', resolve, { once: true });
        link.addEventListener('error', () => reject(new Error(`Could not load ${url}`)), { once: true });
        document.head.append(link);
    });
}

async function loadFragments({ url, integrity }, signal) {
    const response = await fetch(url, { integrity: integrity ?? '', signal });
    if (!response.ok) throw new Error(`Could not load ${url} (${response.status})`);
    const fragment = document.createElement('template');
    fragment.innerHTML = await response.text();
    return fragment.content;
}

async function mountPack(pack, slots, { activate, after } = {}) {
    const style = document.createElement('link');
    const request = new AbortController();
    const inserted = [];
    try {
        const [, fragments, { mount }, ready] = await Promise.all([
            loadStyle(pack.css, style),
            loadFragments(pack.html, request.signal),
            import(pack.js),
            after,
        ]);
        if (ready === false) {
            style.remove();
            return false;
        }
        if (typeof mount !== 'function') throw new Error(`Invalid decoration module: ${pack.js}`);
        const entries = slots.map(slot => {
            const key = slot.dataset.decorationSlot;
            const template = fragments.querySelector(`template[data-decoration-fragment="${key}"]`);
            if (!template) throw new Error(`Missing decoration fragment: ${key}`);
            return [slot, template.content];
        });
        for (const [slot, content] of entries) {
            inserted.push(...content.childNodes);
            slot.before(content);
        }
        activate?.();
        mount();
        return true;
    } catch (error) {
        request.abort();
        style.remove();
        for (const node of inserted) node.remove();
        console.warn('Decoration could not be loaded:', error);
        return false;
    }
}

async function start() {
    const scene = selectScene(rules, new Date(), lunarYears);
    if (!scene) return;

    const pack = packs[scene];
    const slots = [...document.querySelectorAll('template[data-decoration-slot]')];
    const page = slots.filter(slot => ['header', 'corners'].includes(slot.dataset.decorationSlot));
    const home = slots.filter(slot => ['avatar', 'entrance'].includes(slot.dataset.decorationSlot));
    const sceneClass = `decoration-${scene}`;
    const pageReady = mountPack(pack.page, page, {
        activate: () => document.body.classList.add(sceneClass),
    }).then(mounted => {
        if (!mounted) document.body.classList.remove(sceneClass);
        return mounted;
    });
    // Download the homepage pack in parallel, but mount it only after the base scene.
    if (pack.home && home.length) await mountPack(pack.home, home, { after: pageReady });
    await pageReady;
}

start();
