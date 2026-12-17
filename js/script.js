/* RIFF — interactions, drop-in photo slots, universal lightbox, portfolio, contact form. */
(() => {
    'use strict';

    const $ = (s, c = document) => c.querySelector(s);
    const $$ = (s, c = document) => [...c.querySelectorAll(s)];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const body = document.body;
    const EMAIL = 'peetzzz.tim@gmail.com';

    /* Contact delivery: Web3Forms / Formspree APIs are CORS-safe for browser fetch.
       Get a free key at web3forms.com with EMAIL and paste it below. */
    const FORM_CONFIG = {
        provider: 'web3forms',
        web3formsKey: '',
        formspreeId: '',
        email: EMAIL
    };
    let formStatus = 'ожидание';
    const formConfigured = () =>
        FORM_CONFIG.provider === 'web3forms' ? FORM_CONFIG.web3formsKey.trim().length > 0
            : FORM_CONFIG.provider === 'formspree' ? FORM_CONFIG.formspreeId.trim().length > 0
                : false;

    /* ---------- Preloader + entrance ---------- */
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

    /* ---------- Header + progress ---------- */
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

    /* ---------- Mobile nav ---------- */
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

    /* ---------- Scrollspy (only sections present on this page) ---------- */
    const navLinks = $$('.main-nav a[href^="#"]');
    const spy = new IntersectionObserver(entries => {
        entries.forEach(en => {
            if (!en.isIntersecting) return;
            navLinks.forEach(a => a.classList.toggle('active', a.hash === '#' + en.target.id));
        });
    }, { rootMargin: '-40% 0px -55% 0px' });
    ['stairs', 'wood', 'production', 'contacts']
        .map(id => document.getElementById(id))
        .filter(Boolean)
        .forEach(el => spy.observe(el));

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

    /* ---------- Photo slots ---------- */
    const slotEls = $$('[data-local]');
    const slotPaths = [...new Set(slotEls.map(el => el.dataset.local))];
    const slotState = new Map(slotPaths.map(p => [p, 'pending']));

    $$('img[data-fallback]').forEach(img => {
        const box = img.closest('.card-visual, .media-main, .media-small, .gallery-item, .hero-photo, .production-media');
        img.dataset.demo = img.src;
        img.addEventListener('load', () => img.classList.add('img-loaded'));
        img.addEventListener('error', () => {
            if (img.dataset.usingLocal === '1') { img.dataset.usingLocal = '0'; img.src = img.dataset.demo; }
            else if (box) box.classList.add('img-failed');
        });
        if (img.complete && img.naturalWidth) img.classList.add('img-loaded');
    });

    const applyLocal = (el, path) => {
        if (el.tagName === 'IMG') { el.dataset.usingLocal = '1'; el.src = path; }
        else el.href = path;
    };
    const probeSlots = (bust = false) => {
        slotPaths.forEach(path => {
            const probe = new Image();
            probe.onload = () => {
                slotEls.filter(el => el.dataset.local === path).forEach(el => applyLocal(el, path));
                slotState.set(path, 'local'); renderDebug();
            };
            probe.onerror = () => { slotState.set(path, 'demo'); renderDebug(); };
            probe.src = bust ? `${path}?v=${Date.now()}` : path;
        });
    };

    /* ---------- Debug panel (?debug) ---------- */
    let debugOn = new URLSearchParams(location.search).has('debug');
    let debugEl = null;
    function renderDebug() {
        if (!debugOn) return;
        if (!debugEl) {
            debugEl = document.createElement('aside');
            debugEl.className = 'photo-debug';
            debugEl.innerHTML =
                '<div class="photo-debug-head"><strong>Отладка RIFF</strong>' +
                '<span class="photo-debug-count"></span>' +
                '<button type="button" class="photo-debug-recheck">Проверить снова</button>' +
                '<button type="button" class="photo-debug-close" aria-label="Закрыть">✕</button></div>' +
                '<ul class="photo-debug-list"></ul><div class="photo-debug-form"></div>';
            body.append(debugEl);
            debugEl.querySelector('.photo-debug-close').addEventListener('click', () => { debugOn = false; debugEl.remove(); debugEl = null; });
            debugEl.querySelector('.photo-debug-recheck').addEventListener('click', () => {
                slotPaths.forEach(p => slotState.set(p, 'pending'));
                renderDebug(); probeSlots(true);
            });
        }
        const local = [...slotState.values()].filter(s => s === 'local').length;
        debugEl.querySelector('.photo-debug-count').textContent = `локальных ${local} / ${slotPaths.length}`;
        debugEl.querySelector('.photo-debug-list').innerHTML = slotPaths.length
            ? slotPaths.map(p => {
                const s = slotState.get(p);
                const name = p.split('/').pop();
                const folder = p.split('/').slice(-2, -1)[0];
                const label = s === 'local' ? 'своё фото' : s === 'demo' ? 'демо' : 'проверка…';
                return `<li class="is-${s}"><i></i><span class="photo-debug-file">${folder}/${name}</span><em>${label}</em></li>`;
            }).join('')
            : '<li class="is-demo"><i></i><span class="photo-debug-file">photo-слотов на этой странице нет</span></li>';
        const target = FORM_CONFIG.provider === 'web3forms'
            ? (formConfigured() ? 'key задан' : 'KEY НЕ ЗАДАН')
            : (formConfigured() ? FORM_CONFIG.formspreeId : 'ID НЕ ЗАДАН');
        debugEl.querySelector('.photo-debug-form').textContent = `Форма: ${FORM_CONFIG.provider} → ${target} · ${formStatus}`;
    }
    probeSlots();
    renderDebug();

    /* ---------- Hero parallax ---------- */
    const hero = $('.hero');
    if (hero && finePointer && !reduced) {
        const layers = $$('[data-depth]', hero);
        let tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
        const loop = () => {
            cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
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
                card.style.transform = `perspective(900px) rotateX(${(-y * 4).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) translateY(-6px)`;
            });
            card.addEventListener('pointerleave', () => { card.style.transform = ''; });
        });
    }

    /* ---------- Magnetic buttons ---------- */
    if (finePointer && !reduced) {
        $$('.magnet').forEach(el => {
            el.addEventListener('pointermove', e => {
                const r = el.getBoundingClientRect();
                el.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1)}px, ${((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1)}px)`;
            });
            el.addEventListener('pointerleave', () => { el.style.transform = ''; });
        });
    }

    /* ---------- Universal lightbox ---------- */
    const dialog = $('#lightbox');
    if (dialog && typeof dialog.showModal === 'function') {
        const lbImg = $('#lightbox-img');
        const lbCap = $('#lightbox-caption');
        const lbCount = $('#lightbox-counter');
        let index = 0;
        let activeGallery = null;
        let activeTitle = '';
        const triggers = () => $$('.lightbox-trigger:not(.is-hidden)');
        const show = i => {
            const list = activeGallery || triggers();
            if (!list.length) return;
            index = (i + list.length) % list.length;
            const item = list[index];
            const el = activeGallery ? null : item;
            lbImg.src = item.src || (el && (el.getAttribute('href') || el.dataset.full || (el.querySelector('img') || {}).src)) || '';
            lbImg.alt = item.alt || (el && el.dataset.caption) || activeTitle;
            lbCap.textContent = item.caption || activeTitle || (el && el.dataset.caption) || '';
            lbCount.textContent = `${index + 1} / ${list.length}`;
            $('.lightbox-prev').hidden = $('.lightbox-next').hidden = list.length < 2;
        };
        document.addEventListener('click', e => {
            const el = e.target.closest('.lightbox-trigger');
            if (!el) return;
            e.preventDefault();
            const list = triggers();
            const i = list.indexOf(el);
            if (i < 0) return;
            activeTitle = el.dataset.title || '';
            try { activeGallery = JSON.parse(el.dataset.gallery || ''); }
            catch { activeGallery = null; }
            if (!Array.isArray(activeGallery) || !activeGallery.length) activeGallery = null;
            show(activeGallery ? 0 : i);
            dialog.showModal();
        });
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
    const copyBtn = $('.copy-email');
    if (copyBtn) copyBtn.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(EMAIL); notify('Email скопирован ✓'); }
        catch {
            const t = document.createElement('textarea');
            t.value = EMAIL; body.append(t); t.select();
            document.execCommand('copy'); t.remove();
            notify('Email скопирован ✓');
        }
    });

    /* ---------- Contact form ---------- */
    const form = $('#contact-form');
    if (form) {
        const successBox = $('#form-success');
        const successEmail = $('#success-email');
        const errorBox = $('#form-error');
        const submitBtn = $('.contact-button', form);
        const btnLabel = $('.btn-label', submitBtn);

        const endpointFor = () =>
            FORM_CONFIG.provider === 'formspree'
                ? `https://formspree.io/f/${FORM_CONFIG.formspreeId.trim()}`
                : 'https://api.web3forms.com/submit';

        const payloadFor = data => {
            const fields = {
                'Имя': data.get('name'),
                'Email': data.get('email'),
                'Телефон': data.get('phone') || '—',
                'Изделие': data.get('direction'),
                'Сообщение': data.get('message')
            };
            const subject = `RIFF — заявка: ${data.get('direction')}`;
            if (FORM_CONFIG.provider === 'formspree') return { ...fields, _subject: subject, _gotcha: data.get('_honey') || '' };
            return { access_key: FORM_CONFIG.web3formsKey.trim(), subject, from_name: 'Сайт RIFF', botcheck: data.get('_honey') || '', ...fields };
        };

        const setSending = on => {
            form.classList.toggle('is-sending', on);
            submitBtn.disabled = on;
            btnLabel.textContent = on ? 'Отправляем…' : 'Отправить заявку';
        };

        const showError = (msg, data) => {
            const bodyText = encodeURIComponent(
                `Имя: ${data.get('name')}\nEmail: ${data.get('email')}\nТелефон: ${data.get('phone') || '—'}\nИзделие: ${data.get('direction')}\n\n${data.get('message')}`
            );
            errorBox.innerHTML = '';
            errorBox.append(document.createTextNode(msg + ' '));
            const a = document.createElement('a');
            a.href = `mailto:${EMAIL}?subject=${encodeURIComponent('RIFF — заявка: ' + data.get('direction'))}&body=${bodyText}`;
            a.textContent = 'Написать напрямую →';
            errorBox.append(a);
            errorBox.hidden = false;
        };

        form.addEventListener('submit', async e => {
            e.preventDefault();
            errorBox.hidden = true;
            if (!form.reportValidity()) return;
            const data = new FormData(form);
            if (data.get('_honey')) { form.reset(); return; }
            if (!formConfigured()) {
                formStatus = 'не настроена (нет ключа)'; renderDebug();
                showError('Форма ещё не подключена к почтовому сервису.', data);
                return;
            }
            if (!navigator.onLine) {
                formStatus = 'ошибка (offline)'; renderDebug();
                showError('Похоже, нет интернета.', data);
                return;
            }
            setSending(true);
            formStatus = 'отправка…'; renderDebug();
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 15000);
            try {
                const res = await fetch(endpointFor(), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                    body: JSON.stringify(payloadFor(data)),
                    signal: ctrl.signal
                });
                const json = await res.json().catch(() => ({}));
                const ok = res.ok && (json.success === true || json.success === 'true' || json.ok === true);
                if (!ok) throw new Error(json.message || `HTTP ${res.status}`);
                formStatus = 'отправлено ✓'; renderDebug();
                successEmail.textContent = data.get('email');
                form.hidden = true;
                successBox.hidden = false;
                $('h3', successBox).focus();
                notify('Заявка отправлена ✓');
                form.reset();
            } catch (err) {
                formStatus = 'ошибка'; renderDebug();
                showError(err.name === 'AbortError' ? 'Сервер не ответил вовремя.' : 'Не удалось отправить заявку.', data);
                notify('Ошибка отправки — попробуйте ещё раз');
            } finally {
                clearTimeout(timer);
                setSending(false);
            }
        });

        $('#form-again').addEventListener('click', () => {
            successBox.hidden = true;
            form.hidden = false;
            errorBox.hidden = true;
            $('input[name="name"]', form).focus();
        });
    }

    /* ---------- Portfolio page ---------- */
    const grid = $('#works-grid');
    if (grid) {
        const empty = $('#works-empty');
        const none = $('#works-none');
        const filters = $$('.works-filter');
        const counts = { all: $('#count-all'), stairs: $('#count-stairs'), wood: $('#count-wood'), furniture: $('#count-furniture') };
        const stats = { total: $('#stat-total'), stairs: $('#stat-stairs'), wood: $('#stat-wood'), furniture: $('#stat-furniture') };
        const LABEL = { stairs: '01 / Лестницы', wood: '02 / Шпон и массив', furniture: 'Встроенная мебель' };
        const requested = new URLSearchParams(location.search).get('filter');
        let currentFilter = filters.some(b => b.dataset.filter === requested) ? requested : 'all';

        const syncNone = () => {
            const visible = $$('.works-card:not(.is-hidden)', grid).length;
            none.hidden = visible !== 0;
        };

        const applyFilter = f => {
            currentFilter = f;
            filters.forEach(b => {
                const on = b.dataset.filter === f;
                b.classList.toggle('is-active', on);
                b.setAttribute('aria-selected', String(on));
            });
            $$('.works-card', grid).forEach(c => c.classList.toggle('is-hidden', f !== 'all' && c.dataset.category !== f));
            syncNone();
        };

        const updateCounts = () => {
            const cards = $$('.works-card', grid);
            const n = { all: cards.length, stairs: 0, wood: 0, furniture: 0 };
            cards.forEach(c => { if (n[c.dataset.category] !== undefined) n[c.dataset.category]++; });
            Object.entries(counts).forEach(([k, el]) => { if (el) el.textContent = n[k]; });
            Object.entries(stats).forEach(([k, el]) => { if (el) el.textContent = n[k === 'total' ? 'all' : k]; });
            syncNone();
        };

        const makeCard = (item, src, i) => {
            const card = document.createElement('a');
            card.className = 'works-card lightbox-trigger';
            card.href = src;
            card.dataset.category = item.category;
            card.dataset.caption = [item.title, item.description, item.product, item.year, item.location].filter(Boolean).join(' · ');
            card.dataset.title = item.title;
            const gallery = item.gallery || [item.file];
            card.dataset.gallery = JSON.stringify(gallery.map(file => ({
                src: `assets/img/works/${file}`,
                alt: item.title
            })));
            card.setAttribute('aria-label', `${item.title}. Открыть фотогалерею проекта, фото: ${gallery.length}`);
            card.style.setProperty('--d', `${(i % 12) * 50}ms`);
            const img = document.createElement('img');
            img.src = src; img.alt = item.title; img.loading = 'lazy'; img.decoding = 'async';
            const cap = document.createElement('span'); cap.className = 'works-card-caption';
            const tag = document.createElement('span'); tag.className = 'works-card-tag';
            tag.textContent = item.product ? `${LABEL[item.category] || item.category} · ${item.product}` : (LABEL[item.category] || item.category);
            const h3 = document.createElement('h3'); h3.className = 'works-card-title'; h3.textContent = item.title;
            const description = document.createElement('span'); description.className = 'works-card-description'; description.textContent = item.description || '';
            const meta = document.createElement('span'); meta.className = 'works-card-meta';
            [item.year, item.location].filter(Boolean).forEach(v => { const s = document.createElement('span'); s.textContent = v; meta.append(s); });
            cap.append(tag, h3, description);
            if (meta.childElementCount) cap.append(meta);
            const zoom = document.createElement('span'); zoom.className = 'works-card-zoom'; zoom.setAttribute('aria-hidden', 'true'); zoom.textContent = '⤢';
            card.append(img, cap);
            if (gallery.length > 1) {
                const count = document.createElement('span'); count.className = 'works-card-count'; count.textContent = `${gallery.length} фото`;
                count.setAttribute('aria-hidden', 'true'); card.append(count);
            }
            card.append(zoom);
            return card;
        };

        filters.forEach(btn => btn.addEventListener('click', () => applyFilter(btn.dataset.filter)));
        applyFilter(currentFilter);

        fetch('data/works.json')
            .then(r => r.ok ? r.json() : [])
            .then(items => {
                if (!Array.isArray(items) || !items.length) { empty.hidden = false; return; }
                let rendered = 0, settled = 0;
                const finish = (item, src) => {
                    if (src) { grid.append(makeCard(item, src, rendered)); rendered++; }
                    settled++;
                    updateCounts();
                    if (settled === items.length) {
                        applyFilter(currentFilter);
                        if (rendered === 0) empty.hidden = false;
                    }
                };
                items.forEach(item => {
                    const path = `assets/img/works/${item.file}`;
                    const probe = new Image();
                    probe.onload = () => finish(item, path);
                    probe.onerror = () => finish(item, item.demo || null);
                    probe.src = path;
                });
            })
            .catch(() => { empty.hidden = false; });
    }

    /* ---------- Footer year ---------- */
    $('#year').textContent = new Date().getFullYear();
})();
