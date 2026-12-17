/* RIFF — floating contact button. Self-contained; works on every page. */
(() => {
    'use strict';

    const fab = document.getElementById('fab');
    if (!fab) return;
    const toggle = fab.querySelector('.fab-toggle');
    const menu = document.getElementById('fab-menu');

    let seen = false;
    try { seen = sessionStorage.getItem('riff-fab-seen') === '1'; } catch { /* private mode */ }
    if (seen) fab.classList.add('is-seen');

    let peekTimer = null;
    let peekHide = null;
    const stopPeek = () => {
        clearTimeout(peekTimer);
        clearTimeout(peekHide);
        fab.classList.remove('is-peek');
    };

    const setOpen = open => {
        fab.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Закрыть меню связи' : 'Связаться с RIFF');
        menu.hidden = !open;
        if (open) {
            stopPeek();
            fab.classList.add('is-seen');
            try { sessionStorage.setItem('riff-fab-seen', '1'); } catch { /* private mode */ }
        }
    };

    toggle.addEventListener('click', e => {
        e.preventDefault();
        setOpen(!fab.classList.contains('is-open'));
    });
    document.addEventListener('click', e => { if (!fab.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
    menu.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });

    /* One gentle attention nudge if the visitor never opened the menu */
    if (!seen) {
        peekTimer = setTimeout(() => {
            fab.classList.add('is-peek');
            peekHide = setTimeout(() => fab.classList.remove('is-peek'), 3400);
        }, 5000);
    }

    /* Hide while the contact form itself is on screen */
    const contacts = document.getElementById('contacts');
    if (contacts && 'IntersectionObserver' in window) {
        new IntersectionObserver(
            ([entry]) => fab.classList.toggle('is-hidden', entry.isIntersecting),
            { threshold: 0.15 }
        ).observe(contacts);
    }
})();
