/* RIFF landing — interactions + drop-in photo slots. No dependencies. */
(() => {
    'use strict';

    const $ = (s, c = document) => c.querySelector(s);
    const $$ = (s, c = document) => [...c.querySelectorAll(s)];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const body = document.body;
    const EMAIL = 'peetzzz.tim@gmail.com';

    /* ---------- Preloader + hero entrance ---------- */
    const preloader = $('.preloader');
    if (reduced) {
        preloader.remove();
        body.classList.add('is-ready');
    } else {
        body.classList.add('is-loading');
        const t0 = performance.now();
        const finish = () => {
            if (body.classList.contains('is-ready')) return;
            const wait = Math.max(0, 700 - (performance.now() - t0));
            setTimeout(() => {
                preloader.classList.add('is-done');
                body.classList.remove('is-loading');
                body.classList.add('is-ready');
                setTimeout(() => preloader.remove(), 900);
            }, wait);
        };
        addEventListener('load', finish, { once: true });
        setTimeout(finish, 2400);
    }

    /* ---------- Header state + scroll progress ---------- */
    const header = $('.site-header');
    const progress = $('.scroll-progress');
    let ticking = false;
    const onScroll = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            header.classList.toggle('is-scrolled', scrollY > 10);
            const max = document.documentElement.scrollHeight - innerHeight;
            progress.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
            ticking = false;
        });
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ---------- Mobile navigation ---------- */
    const burger = $('.burger');
    const setNav = open => {
        body.classList.toggle('nav-open', open);
        burger.setAttribute('aria-expanded', String(open));
        burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    };
    burger.addEventListener('click', () => setNav(!body.classList.contains('nav-open')));
    $$('.main-nav a').forEach(a => a.addEventListener('click', () => setNav(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') setNav(false); });
    addEventListener('resize', () => { if (innerWidth > 850) setNav(false); });

    /* ---------- Scrollspy ---------- */
    const navLinks = $$('.main-nav a[href^="#"]');
    const spy = new IntersectionObserver(entries => {
        entries.forEach(en => {
            if (!en.isIntersecting) return;
            navLinks.forEach(a => a.classList.toggle('active', a.hash === '#' + en.target.id));
        });
    }, { rootMargin: '-40% 0px -55% 0px' });
    ['stairs', 'veneer', 'facades', 'contacts'].forEach(id => spy.observe(document.getElementById(id)));

    /* ---------- Scroll reveal ---------- */
    const reveal = new IntersectionObserver(entries => {
        entries.forEach(en => {
            if (!en.isIntersecting) return;
            en.target.classList.add('is-in');
            reveal.unobserve(en.target);
            const d = Number(en.target.dataset.delay || 0);
            setTimeout(() => { en.target.style.transitionDelay = ''; }, d + 900);
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    $$('[data-reveal]').forEach(el => {
        if (el.dataset.delay) el.style.transitionDelay = el.dataset.delay + 'ms';
        reveal.observe(el);
    });

    /* ---------- Photo slots: local file wins, demo stays as fallback ---------- */
    const slotEls = $$('[data-local]');
    const slotPaths = [...new Set(slotEls.map(el => el.dataset.local))];
    const slotState = new Map(slotPaths.map(p => [p, 'pending']));

    $$('img[data-fallback]').forEach(img => {
        const box = img.closest('.card-visual, .media-main, .media-small, .gallery-item, .hero-photo');
        img.dataset.demo = img.src;
        img.addEventListener('load', () => img.classList.add('img-loaded'));
        img.addEventListener('error', () => {
            if (img.dataset.usingLocal === '1') {          // local file vanished → back to demo
                img.dataset.usingLocal = '0';
                img.src = img.dataset.demo;
            } else if (box) {
                box.classList.add('img-failed');             // demo also failed → CSS-art fallback
            }
        });
        if (img.complete && img.naturalWidth) img.classList.add('img-loaded');
    });

    const applyLocal = (el, path) => {
        if (el.tagName === 'IMG') { el.dataset.usingLocal = '1'; el.src = path; }
        else el.href = path;                             // gallery full-size link
    };

    const probeSlots = (bust = false) => {
        slotPaths.forEach(path => {
            const probe = new Image();
            probe.onload = () => {
                slotEls.filter(el => el.dataset.local === path).forEach(el => applyLocal(el, path));
                slotState.set(path, 'local');
                renderDebug();
            };
            probe.onerror = () => { slotState.set(path, 'demo'); renderDebug(); };
            probe.src = bust ? `${path}?v=${Date.now()}` : path;
        });
    };

    /* ---------- Debug panel (?debug) — see which slots are still demo ---------- */
    let debugOn = new URLSearchParams(location.search).has('debug');
    let debugEl = null;
    function renderDebug() {
        if (!debugOn) return;
        if (!debugEl) {
            debugEl = document.createElement('aside');
            debugEl.className = 'photo-debug';
            debugEl.innerHTML =
                '<div class="photo-debug-head"><strong>Фото-слоты RIFF</strong>' +
                '<span class="photo-debug-count"></span>' +
                '<button type="button" class="photo-debug-recheck">Проверить снова</button>' +
                '<button type="button" class="photo-debug-close" aria-label="Закрыть">✕</button></div>' +
                '<ul class="photo-debug-list"></ul>';
            body.append(debugEl);
            debugEl.querySelector('.photo-debug-close').addEventListener('click', () => { debugOn = false; debugEl.remove(); debugEl = null; });
            debugEl.querySelector('.photo-debug-recheck').addEventListener('click', () => {
                slotPaths.forEach(p => slotState.set(p, 'pending'));
                renderDebug();
                probeSlots(true);
            });
        }
        const local = [...slotState.values()].filter(s => s === 'local').length;
        debugEl.querySelector('.photo-debug-count').textContent = `локальных ${local} / ${slotPaths.length}`;
        debugEl.querySelector('.photo-debug-list').innerHTML = slotPaths.map(p => {
            const s = slotState.get(p);
            const name = p.split('/').pop();
            const folder = p.split('/').slice(-2, -1)[0];
            const label = s === 'local' ? 'своё фото' : s === 'demo' ? 'демо' : 'проверка…';
            return `<li class="is-${s}"><i></i><span class="photo-debug-file">${folder}/${name}</span><em>${label}</em></li>`;
        }).join('');
    }

    probeSlots();
    renderDebug();

    /* ---------- Hero parallax ---------- */
    const hero = $('.hero');
    const layers = $$('[data-depth]', hero);
    if (finePointer && !reduced) {
        let tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
        const loop = () => {
            cx += (tx - cx) * 0.08;
            cy += (ty - cy) * 0.08;
            layers.forEach(l => {
                const d = parseFloat(l.dataset.depth);
                l.style.transform = `translate3d(${(cx * d).toFixed(2)}px, ${(cy * d).toFixed(2)}px, 0)`;
            });
            raf = (Math.abs(tx - cx) > 0.1 || Math.abs(ty - cy) > 0.1) ? requestAnimationFrame(loop) : null;
        };
        const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
        hero.addEventListener('pointermove', e => {
            const r = hero.getBoundingClientRect();
            tx = (e.clientX - r.left - r.width / 2) / 8;
            ty = (e.clientY - r.top - r.height / 2) / 8;
            kick();
        });
        hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; kick(); });
    }

    /* ---------- Card tilt ---------- */
    if (finePointer && !reduced) {
        $$('.direction-card').forEach(card => {
            card.addEventListener('pointermove', e => {
                if (!card.classList.contains('is-in')) return;
                const r = card.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width - 0.5;
                const y = (e.clientY - r.top) / r.height - 0.5;
                card.style.transform =
                    `perspective(900px) rotateX(${(-y * 4).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) translateY(-6px)`;
            });
            card.addEventListener('pointerleave', () => { card.style.transform = ''; });
        });
    }

    /* ---------- Magnetic buttons ---------- */
    if (finePointer && !reduced) {
        $$('.magnet').forEach(el => {
            el.addEventListener('pointermove', e => {
                const r = el.getBoundingClientRect();
                const x = (e.clientX - r.left - r.width / 2) * 0.18;
                const y = (e.clientY - r.top - r.height / 2) * 0.3;
                el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
            });
            el.addEventListener('pointerleave', () => { el.style.transform = ''; });
        });
    }

    /* ---------- Gallery lightbox ---------- */
    const dialog = $('#lightbox');
    if (typeof dialog.showModal === 'function') {
        const lbImg = $('#lightbox-img');
        const lbCap = $('#lightbox-caption');
        const lbCount = $('#lightbox-counter');
        const items = $$('.gallery-item');
        let index = 0;
        const show = i => {
            index = (i + items.length) % items.length;
            const a = items[index];
            lbImg.src = a.href;
            lbImg.alt = a.dataset.caption;
            lbCap.textContent = a.dataset.caption;
            lbCount.textContent = `${index + 1} / ${items.length}`;
        };
        items.forEach((a, i) => a.addEventListener('click', e => {
            e.preventDefault();
            show(i);
            dialog.showModal();
        }));
        $('.lightbox-prev').addEventListener('click', () => show(index - 1));
        $('.lightbox-next').addEventListener('click', () => show(index + 1));
        $('.lightbox-close').addEventListener('click', () => dialog.close());
        dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
        dialog.addEventListener('keydown', e => {
            if (e.key === 'ArrowLeft') show(index - 1);
            if (e.key === 'ArrowRight') show(index + 1);
        });
        let swipeX = 0;
        dialog.addEventListener('touchstart', e => { swipeX = e.touches[0].clientX; }, { passive: true });
        dialog.addEventListener('touchend', e => {
            const dx = e.changedTouches[0].clientX - swipeX;
            if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
        }, { passive: true });
    }

    /* ---------- Toast ---------- */
    const toast = $('#toast');
    let toastTimer;
    const notify = msg => {
        toast.textContent = msg;
        toast.classList.add('is-visible');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
    };

    /* ---------- Copy email ---------- */
    $('.copy-email').addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(EMAIL);
            notify('Email скопирован ✓');
        } catch {
            const t = document.createElement('textarea');
            t.value = EMAIL;
            body.append(t);
            t.select();
            document.execCommand('copy');
            t.remove();
            notify('Email скопирован ✓');
        }
    });

    /* ---------- Form → pre-filled mailto ---------- */
    $('.contact-form').addEventListener('submit', e => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const direction = data.get('direction');
        const subject = encodeURIComponent(`RIFF — ${direction}`);
        const text = encodeURIComponent(
            `Имя: ${data.get('name')}\nНаправление: ${direction}\n\n${data.get('message')}`
        );
        location.href = `mailto:${EMAIL}?subject=${subject}&body=${text}`;
        notify('Открываем почтовый клиент…');
    });

    /* ---------- Footer year ---------- */
    $('#year').textContent = new Date().getFullYear();
})();
