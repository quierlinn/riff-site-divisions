/* RIFF — floating contact button. Self-contained; works on every page. */
(() => {
    'use strict';

    const fab = document.getElementById('fab');
    if (!fab) return;
    const toggle = fab.querySelector('.fab-toggle');
    const menu = document.getElementById('fab-menu');

    const setOpen = open => {
        fab.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        menu.hidden = !open;
    };

    toggle.addEventListener('click', e => {
        e.preventDefault();
        setOpen(!fab.classList.contains('is-open'));
    });
    document.addEventListener('click', e => { if (!fab.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
    menu.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });

    /* Hide while the contact form itself is on screen */
    const contacts = document.getElementById('contacts');
    if (contacts && 'IntersectionObserver' in window) {
        new IntersectionObserver(
            ([entry]) => fab.classList.toggle('is-hidden', entry.isIntersecting),
            { threshold: 0.15 }
        ).observe(contacts);
    }
})();
