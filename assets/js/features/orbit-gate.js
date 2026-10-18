const ring = document.querySelector('.orbit-ring');
const dialog = document.querySelector('.orbit-gate');

if (ring && dialog) {
    const form = dialog.querySelector('form');
    const input = dialog.querySelector('input');
    const status = dialog.querySelector('.orbit-gate-status');
    let selected;
    let verifying = false;

    const clearError = () => {
        input.removeAttribute('aria-invalid');
        status.textContent = '';
        status.classList.remove('is-visible');
    };

    ring.addEventListener('click', event => {
        const satellite = event.target.closest('.orbit-satellite[data-locked="true"]');
        if (!satellite) return;
        event.preventDefault();
        selected = satellite;
        dialog.dataset.orbitBrand = satellite.dataset.orbitBrand || '';
        form.reset();
        clearError();
        dialog.showModal();
        input.focus();
    });

    input.addEventListener('input', clearError);

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (!selected || !input.value || verifying) return;
        const satellite = selected;
        verifying = true;
        try {
            const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input.value));
            const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
            if (!dialog.open || selected !== satellite) return;
            if (hash !== dialog.dataset.passphraseHash) {
                status.textContent = '密钥不符';
                input.removeAttribute('aria-invalid');
                void input.offsetWidth;
                input.setAttribute('aria-invalid', 'true');
                input.select();
                return;
            }
            const destinationWindow = window.open(satellite.href, '_blank');
            if (!destinationWindow) {
                status.textContent = '请允许打开新窗口';
                status.classList.add('is-visible');
                return;
            }
            destinationWindow.opener = null;
            selected = undefined;
            dialog.close();
            satellite.blur();
        } catch {
            status.textContent = '暂时无法跃迁';
            status.classList.add('is-visible');
        } finally {
            verifying = false;
        }
    });

    dialog.querySelector('.orbit-gate-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => { selected = undefined; });
}
