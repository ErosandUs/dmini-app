/* =========================================================
   Новогодне-рождественский сезонный модуль v3 для dmini-app
   Активен: 22.12.2026 00:00 — 14.01.2027 23:59 (МСК +03:00)
   Механика: за каждый заход (до 3 раз) открывается новый шарик на ветке
             и его персональное послание (1: Тепло зимы, 2: С Новым годом, 3: С Рождеством).
   Тест: ?holiday=1 (вкл), ?holiday=0 (выкл),
         ?holiday_reset=1 (сбросить шарики), ?holiday_step=1..3 (показать N шариков).
   ========================================================= */
(function () {
    'use strict';

    const HOLIDAY_START = Date.parse('2026-12-22T00:00:00+03:00');
    const HOLIDAY_END = Date.parse('2027-01-14T23:59:59+03:00');
    const NEXT_VISIT_COOLDOWN_MS = 60 * 60 * 1000; // 1 час между открытиями (чтобы перезагрузка не открыла всё сразу)

    let urlParams;
    try {
        urlParams = new URLSearchParams(window.location.search);
    } catch (e) {
        urlParams = null;
    }

    function isHolidayActive() {
        const override = urlParams ? urlParams.get('holiday') : null;
        if (override === '1' || override === 'true') return true;
        if (override === '0' || override === 'false') return false;
        const now = Date.now();
        return now >= HOLIDAY_START && now <= HOLIDAY_END;
    }

    if (!isHolidayActive()) return;

    function getUserId() {
        try {
            const tg = window.Telegram && window.Telegram.WebApp;
            const uid = tg && tg.initDataUnsafe && tg.initDataUnsafe.user && tg.initDataUnsafe.user.id;
            return uid ? String(uid) : 'anon';
        } catch (e) {
            return 'anon';
        }
    }

    const STORAGE_KEY = `holiday_ornaments_2026_v1_${getUserId()}`;

    function readProgress() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return { count: 0, lastAt: 0 };
            const parsed = JSON.parse(raw);
            return {
                count: Math.max(0, Math.min(3, Number(parsed.count) || 0)),
                lastAt: Number(parsed.lastAt) || 0
            };
        } catch (e) {
            return { count: 0, lastAt: 0 };
        }
    }

    function saveProgress(progress) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
        } catch (e) { /* ignore storage errors */ }
    }

    function getMskDayKey(ts) {
        return new Date(ts + 3 * 3600 * 1000).toISOString().slice(0, 10);
    }

    const prefersReduced = () => {
        try {
            return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        } catch (e) {
            return false;
        }
    };

    const SVG_NS = 'http://www.w3.org/2000/svg';
    function svgEl(tag, attrs, parent) {
        const node = document.createElementNS(SVG_NS, tag);
        if (attrs) {
            for (const key of Object.keys(attrs)) {
                node.setAttribute(key, String(attrs[key]));
            }
        }
        if (parent) parent.appendChild(node);
        return node;
    }

    const ASSETS_VER = 'v=2';
    const BRANCH_IMG = `images/holiday/branch.webp?${ASSETS_VER}`;
    const SNOWMAN_IMG = 'images/holiday/snowman.webp?v=1';
    const GIFT_LEFT_IMG = 'images/holiday/gift_left.webp?v=1';
    const GIFT_RIGHT_IMG = 'images/holiday/gift_right.webp?v=1';
    const GIFT_CHALICE_IMG = 'images/holiday/gift_chalice.webp?v=1';

    /* Порядок открытия: 1) Тепло зимы, 2) С Новым годом, 3) С Рождеством.
       Тексты в фирменном стиле Джамили Ха (скилл djamilia-style), без повтора заголовков. */
    const ORNAMENTS = [
        {
            id: 'winter',
            modifier: 'holiday-ornament-btn--winter',
            img: `images/holiday/bauble_rose.webp?${ASSETS_VER}`,
            ariaLabel: 'Открыть послание 1: Тепло зимы',
            eyebrow: '✦ ПОСЛАНИЕ 1 ИЗ 3 ✦',
            title: 'Тепло зимы',
            blocks: [
                { cls: 'holiday-modal-lead', text: '💫💫💫' },
                { text: 'Зима даёт нам редкий дар - остановиться и выдохнуть.' },
                { text: 'Река отдыхает подо льдом, чтобы весной пойти ещё шире и свободнее. Так и мы: шаг за шагом, без спешки, в согласии со своим ритмом.' },
                { text: 'Благодарю вас за то, что вы с нами в этом световом пространстве 🙏' },
                { text: 'Желаю вам мягкой зимы и тихой радости каждого дня.' },
                { cls: 'holiday-modal-mantra', text: 'Я ДОВЕРЯЮ СВОЕМУ ПУТИ.' },
                { cls: 'holiday-modal-sign', text: 'Джамиля Ха' }
            ]
        },
        {
            id: 'newyear',
            modifier: 'holiday-ornament-btn--newyear',
            img: `images/holiday/bauble_amethyst.webp?${ASSETS_VER}`,
            ariaLabel: 'Открыть послание 2: С Новым годом',
            eyebrow: '✦ ПОСЛАНИЕ 2 ИЗ 3 ✦',
            title: 'С Новым годом',
            blocks: [
                { cls: 'holiday-modal-lead', text: '✨✨✨' },
                { text: 'Старое мягко завершается, оставляя нам самое ценное - опыт, тепло и благодарность за пройденный путь.' },
                { text: 'Впереди чистая страница. На ней ещё нет строчек, только ваш свет, ваши мечты и тихая уверенность сердца.' },
                { text: 'Какой вы хотите встретить этот год?' },
                { text: 'Пусть новый цикл принесёт ясность, живые встречи и радость простых мгновений здесь на Земле 💫' },
                { cls: 'holiday-modal-mantra', text: 'Я ОТКРЫВАЮСЬ НОВОМУ ГОДУ В ЛЮБВИ.' },
                { cls: 'holiday-modal-sign', text: 'Джамиля Ха' }
            ]
        },
        {
            id: 'christmas',
            modifier: 'holiday-ornament-btn--christmas',
            img: `images/holiday/bauble_gold.webp?${ASSETS_VER}`,
            ariaLabel: 'Открыть послание 3: С Рождеством',
            eyebrow: '✦ ПОСЛАНИЕ 3 ИЗ 3 ✦',
            title: 'С Рождеством',
            blocks: [
                { cls: 'holiday-modal-lead', text: '🌟🌟🌟' },
                { text: 'Рождество всегда напоминает нам о простом чуде: самый тёплый огонь горит внутри.' },
                { text: 'Когда за окном зима, мы особенно ясно слышим тишину и чувствуем близость тех, кто дорог. Дом начинается там, где есть принятие и любовь.' },
                { text: 'Пусть в вашем доме будет светло, мирно и красиво, а рядом звучит живой смех и поддержка Души 🪷' },
                { cls: 'holiday-modal-mantra', text: 'Я СВЕЧУ ИЗ САМОГО СЕРДЦА.' },
                { cls: 'holiday-modal-sign', text: 'Джамиля Ха' }
            ]
        }
    ];

    /* Благородная палитра лампочек для светлых карточек */
    const BULB_PALETTE = [
        { id: 'amber', core: '#f7b928', rim: '#c4830e', halo0: '#ffd35a', halo1: 'rgba(255, 204, 70, 0)' },
        { id: 'ruby', core: '#e35c7e', rim: '#a53150', halo0: '#f58ca7', halo1: 'rgba(242, 128, 158, 0)' },
        { id: 'emerald', core: '#3aa880', rim: '#1d6f52', halo0: '#74d6b1', halo1: 'rgba(98, 206, 166, 0)' },
        { id: 'sapphire', core: '#647ee0', rim: '#3b4fa8', halo0: '#9ab0f8', halo1: 'rgba(138, 162, 246, 0)' }
    ];

    /* Только 5 основных виджетов-баннеров (сугроб с кнопок убран) */
    const GARLAND_TARGETS = [
        { id: 'cooldownCelestialFullCard', garland: true, snow: true, bulbStep: 36 },
        { id: 'cooldownTodayCardWidget', garland: true, snow: true, bulbStep: 38 },
        { id: 'cooldownVideoWidget', garland: true, snow: true, bulbStep: 34 },
        { id: 'cooldownEventWidget', garland: true, snow: true, bulbStep: 34 },
        { id: 'cooldownGratitudeWidget', garland: true, snow: true, bulbStep: 36 }
    ];

    function createGreetingModal() {
        const modal = document.createElement('div');
        modal.id = 'holidayGreetingModal';
        modal.className = 'holiday-modal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-labelledby', 'holidayModalTitle');
        modal.setAttribute('aria-hidden', 'true');

        const card = document.createElement('div');
        card.className = 'holiday-modal-card';

        const sparks = document.createElement('div');
        sparks.className = 'holiday-modal-sparks';
        sparks.setAttribute('aria-hidden', 'true');
        [
            [-64, -18], [-48, -42], [-24, -52], [0, -56], [26, -48],
            [50, -38], [64, -14], [-54, 14], [56, 12], [-30, 30], [32, 28]
        ].forEach(([sx, sy], idx) => {
            const dot = document.createElement('span');
            dot.className = 'holiday-spark-dot';
            dot.style.setProperty('--sx', `${sx}px`);
            dot.style.setProperty('--sy', `${sy}px`);
            dot.style.animationDelay = `${idx * 26}ms`;
            dot.style.background = idx % 3 === 0 ? '#f6cf65' : (idx % 3 === 1 ? '#fff7dc' : '#f1a8c2');
            sparks.appendChild(dot);
        });
        card.appendChild(sparks);

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'holiday-modal-close';
        closeBtn.setAttribute('aria-label', 'Закрыть открытку');
        closeBtn.innerHTML = '&times;';
        card.appendChild(closeBtn);

        const badge = document.createElement('div');
        badge.className = 'holiday-modal-badge';
        badge.setAttribute('aria-hidden', 'true');
        const badgeImg = document.createElement('img');
        badgeImg.alt = '';
        badgeImg.decoding = 'async';
        badge.appendChild(badgeImg);
        card.appendChild(badge);

        const eyebrow = document.createElement('div');
        eyebrow.className = 'holiday-modal-eyebrow';
        card.appendChild(eyebrow);

        const title = document.createElement('h3');
        title.id = 'holidayModalTitle';
        title.className = 'holiday-modal-title';
        card.appendChild(title);

        const body = document.createElement('div');
        body.className = 'holiday-modal-body';
        card.appendChild(body);

        const okBtn = document.createElement('button');
        okBtn.type = 'button';
        okBtn.className = 'cd-btn cd-btn--primary cd-btn--block';
        okBtn.textContent = 'Принять с теплом';
        card.appendChild(okBtn);

        modal.appendChild(card);
        document.body.appendChild(modal);

        let currentOrn = null;
        let currentIsNew = false;
        let onHangCallback = null;
        let isHanging = false;

        function spawnLandSparks(cx, cy) {
            const box = document.createElement('div');
            box.className = 'holiday-land-sparks';
            box.style.left = `${cx}px`;
            box.style.top = `${cy}px`;
            [
                [-24, -14], [-12, -24], [8, -24], [24, -12],
                [26, 8], [10, 22], [-14, 20], [-26, 6]
            ].forEach(([lx, ly], idx) => {
                const s = document.createElement('span');
                s.style.setProperty('--lx', `${lx}px`);
                s.style.setProperty('--ly', `${ly}px`);
                s.style.animationDelay = `${idx * 18}ms`;
                s.style.background = idx % 2 === 0 ? '#f8d774' : '#fff7dc';
                box.appendChild(s);
            });
            document.body.appendChild(box);
            setTimeout(() => box.remove(), 820);
        }

        function close(triggerHang) {
            if (isHanging) return;
            const shouldHang = Boolean(triggerHang && currentIsNew && typeof onHangCallback === 'function');
            const hangFn = shouldHang ? onHangCallback : null;
            const ornSnapshot = currentOrn;

            if (!shouldHang || prefersReduced()) {
                modal.classList.remove('is-open', 'is-hanging');
                modal.setAttribute('aria-hidden', 'true');
                currentIsNew = false;
                onHangCallback = null;
                if (typeof window.syncTelegramBackButton === 'function') window.syncTelegramBackButton();
                if (hangFn) hangFn(true);
                return;
            }

            isHanging = true;
            const fromRect = badgeImg.getBoundingClientRect();
            const targetRect = hangFn('measure');

            if (!targetRect || fromRect.width < 10) {
                modal.classList.remove('is-open', 'is-hanging');
                modal.setAttribute('aria-hidden', 'true');
                isHanging = false;
                currentIsNew = false;
                onHangCallback = null;
                if (typeof window.syncTelegramBackButton === 'function') window.syncTelegramBackButton();
                hangFn(true);
                return;
            }

            // Создаём летящую копию шарика точно на месте шарика в открытке
            const flyer = document.createElement('div');
            flyer.className = 'holiday-flying-bauble';
            flyer.style.left = `${fromRect.left}px`;
            flyer.style.top = `${fromRect.top}px`;
            flyer.style.width = `${fromRect.width}px`;
            const fImg = document.createElement('img');
            fImg.src = ornSnapshot ? ornSnapshot.img : badgeImg.src;
            fImg.alt = '';
            flyer.appendChild(fImg);
            document.body.appendChild(flyer);

            // Карточка мягко сжимается и исчезает (как будто превращается в шарик)
            modal.classList.add('is-hanging');
            modal.classList.remove('is-open');
            modal.setAttribute('aria-hidden', 'true');

            const fromCx = fromRect.left + fromRect.width / 2;
            const fromCy = fromRect.top + fromRect.height / 2;
            const toCx = targetRect.left + targetRect.width / 2;
            const toCy = targetRect.top + targetRect.height / 2;
            const dx = toCx - fromCx;
            const dy = toCy - fromCy;
            const endScale = Math.max(0.3, targetRect.width / fromRect.width);
            const midDx = dx * 0.52 + (dx < 0 ? -18 : 18);
            const midDy = dy * 0.45 - 32;

            // Плавный полёт по дуге на Web Animations API (фолбэк на CSS transition)
            const finish = () => {
                flyer.remove();
                modal.classList.remove('is-hanging');
                isHanging = false;
                currentIsNew = false;
                onHangCallback = null;
                hangFn(true);
                spawnLandSparks(toCx, toCy);
                try {
                    if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.HapticFeedback) {
                        window.Telegram.WebApp.HapticFeedback.impactOccurred('light');
                    }
                } catch (e) { /* ignore */ }
            };

            if (typeof flyer.animate === 'function') {
                const anim = flyer.animate([
                    { transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)', offset: 0 },
                    { transform: `translate3d(${midDx.toFixed(1)}px, ${midDy.toFixed(1)}px, 0) scale(${((1 + endScale) * 0.56).toFixed(3)}) rotate(-10deg)`, offset: 0.52 },
                    { transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${endScale.toFixed(3)}) rotate(4deg)`, offset: 0.9 },
                    { transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${endScale.toFixed(3)}) rotate(0deg)`, offset: 1 }
                ], {
                    duration: 760,
                    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                    fill: 'forwards'
                });
                anim.onfinish = finish;
                anim.oncancel = finish;
            } else {
                flyer.style.transition = 'transform 680ms cubic-bezier(0.22, 1, 0.36, 1)';
                requestAnimationFrame(() => {
                    flyer.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${endScale})`;
                });
                setTimeout(finish, 720);
            }
        }

        function open(orn, isNewUnlock, hangCallback) {
            currentOrn = orn;
            currentIsNew = Boolean(isNewUnlock);
            onHangCallback = hangCallback || null;
            badgeImg.src = orn.img;
            eyebrow.textContent = orn.eyebrow;
            title.textContent = orn.title;
            okBtn.textContent = currentIsNew ? 'Повесить на ёлочку' : 'Принять с теплом';
            body.innerHTML = '';
            orn.blocks.forEach((block) => {
                const p = document.createElement('p');
                if (block.cls) p.className = block.cls;
                p.textContent = block.text;
                body.appendChild(p);
            });
            sparks.querySelectorAll('.holiday-spark-dot').forEach((dot) => {
                dot.style.animation = 'none';
                void dot.offsetWidth;
                dot.style.animation = '';
            });
            modal.classList.remove('is-hanging');
            modal.classList.add('is-open');
            modal.setAttribute('aria-hidden', 'false');
            if (typeof window.syncTelegramBackButton === 'function') window.syncTelegramBackButton();
            okBtn.focus({ preventScroll: true });
        }

        closeBtn.addEventListener('click', () => close(true));
        okBtn.addEventListener('click', () => close(true));
        modal.addEventListener('click', (e) => { if (e.target === modal) close(true); });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal.classList.contains('is-open')) close(true);
        });

        return { open, close };
    }

    function hasAnyOtherModalOpen() {
        const candidates = document.querySelectorAll('.modal, .popup, .event-modal, .zodiac-picker-modal, .notify-prompt-modal, .share-modal-overlay, [role="dialog"]');
        for (const el of candidates) {
            if (el.id === 'holidayGreetingModal') continue;
            if (el.hidden) continue;
            const cs = window.getComputedStyle(el);
            if (cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.1) {
                return true;
            }
        }
        return false;
    }

    function buildBranch(dashboard, modalApi) {
        const wrap = document.createElement('div');
        wrap.className = 'holiday-branch-wrap';
        wrap.id = 'holidayBranchWrap';

        const img = document.createElement('img');
        img.src = BRANCH_IMG;
        img.alt = '';
        img.className = 'holiday-branch-img';
        img.setAttribute('aria-hidden', 'true');
        img.decoding = 'async';
        wrap.appendChild(img);

        const buttons = [];

        ORNAMENTS.forEach((orn, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `holiday-ornament-btn ${orn.modifier} is-locked`;
            btn.setAttribute('aria-label', orn.ariaLabel);

            const str = document.createElement('span');
            str.className = 'holiday-ornament-string';
            str.setAttribute('aria-hidden', 'true');
            btn.appendChild(str);

            const oImg = document.createElement('img');
            oImg.src = orn.img;
            oImg.alt = '';
            oImg.className = 'holiday-ornament-img';
            oImg.setAttribute('aria-hidden', 'true');
            oImg.decoding = 'async';
            btn.appendChild(oImg);

            const spark = document.createElement('span');
            spark.className = 'holiday-ornament-spark';
            spark.setAttribute('aria-hidden', 'true');
            btn.appendChild(spark);

            btn.addEventListener('click', () => {
                btn.classList.remove('is-tapped');
                void btn.offsetWidth;
                btn.classList.add('is-tapped');
                setTimeout(() => btn.classList.remove('is-tapped'), 760);
                modalApi.open(orn, false);
                try {
                    if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.HapticFeedback) {
                        window.Telegram.WebApp.HapticFeedback.impactOccurred('light');
                    }
                } catch (e) { /* ignore */ }
            });

            buttons[idx] = btn;
            wrap.appendChild(btn);
        });

        dashboard.appendChild(wrap);

        // Управление прогрессом открытия шариков (1 заход = 1 шарик, до 3)
        if (urlParams && urlParams.get('holiday_reset') === '1') {
            try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
        }

        let progress = readProgress();
        const forcedStep = urlParams ? urlParams.get('holiday_step') : null;
        let newlyUnlockedIdx = -1;

        if (forcedStep && ['1', '2', '3'].includes(forcedStep)) {
            progress = { count: Number(forcedStep), lastAt: Date.now() };
            saveProgress(progress);
            newlyUnlockedIdx = progress.count - 1;
        } else if (progress.count < ORNAMENTS.length) {
            const now = Date.now();
            const isFirst = progress.count === 0;
            const isNewDay = progress.lastAt > 0 && getMskDayKey(now) !== getMskDayKey(progress.lastAt);
            const cooldownPassed = (now - progress.lastAt) >= NEXT_VISIT_COOLDOWN_MS;
            if (isFirst || isNewDay || cooldownPassed) {
                newlyUnlockedIdx = progress.count;
                progress = { count: progress.count + 1, lastAt: now };
                saveProgress(progress);
            }
        }

        // Показываем уже открытые шарики сразу
        for (let i = 0; i < progress.count; i++) {
            if (i === newlyUnlockedIdx) continue;
            buttons[i].classList.remove('is-locked');
        }

        // Новый шарик НЕ висит на ветке, пока человек не нажмёт «Повесить на ёлочку»
        if (newlyUnlockedIdx >= 0) {
            const revealBtn = buttons[newlyUnlockedIdx];
            const revealOrn = ORNAMENTS[newlyUnlockedIdx];
            const revealImg = revealBtn.querySelector('.holiday-ornament-img');

            const hangNow = (action) => {
                if (action === 'measure') {
                    revealBtn.classList.remove('is-locked');
                    revealBtn.classList.add('is-measuring');
                    const rect = revealImg ? revealImg.getBoundingClientRect() : revealBtn.getBoundingClientRect();
                    revealBtn.classList.remove('is-measuring');
                    revealBtn.classList.add('is-locked');
                    return rect;
                }
                revealBtn.classList.remove('is-locked', 'is-measuring');
                revealBtn.classList.add('is-tapped');
                setTimeout(() => revealBtn.classList.remove('is-tapped'), 760);
                return null;
            };

            setTimeout(() => {
                const dailyTab = document.getElementById('daily');
                const isHub = dailyTab && dailyTab.classList.contains('active') && isShown('cooldownDashboard');
                if (isHub && !hasAnyOtherModalOpen()) {
                    modalApi.open(revealOrn, true, hangNow);
                } else {
                    // Если открыта другая модалка — не мешаем, просто тихо вешаем шарик на ветку
                    revealBtn.classList.remove('is-locked');
                    revealBtn.classList.add('is-appearing');
                    setTimeout(() => revealBtn.classList.remove('is-appearing'), 900);
                }
            }, 620);
        }
    }

    /* Объёмный сугроб с сиренево-серебристым основанием и мягким градиентом */
    function buildSnowcapSvg(width, uid) {
        const w = Math.max(80, Math.round(width));
        const h = 15;
        const gradId = `hSnowGrad_${uid}`;
        const svg = svgEl('svg', {
            viewBox: `0 0 ${w} ${h}`,
            preserveAspectRatio: 'none',
            class: 'holiday-snowcap-svg',
            'aria-hidden': 'true'
        });

        const defs = svgEl('defs', null, svg);
        const lg = svgEl('linearGradient', { id: gradId, x1: '0%', y1: '0%', x2: '0%', y2: '100%' }, defs);
        svgEl('stop', { offset: '0%', 'stop-color': '#ffffff' }, lg);
        svgEl('stop', { offset: '62%', 'stop-color': '#f5f2fc' }, lg);
        svgEl('stop', { offset: '100%', 'stop-color': '#dfd8ee' }, lg);

        const segments = Math.max(7, Math.min(11, Math.round(w / 32)));
        const step = w / segments;
        let d = `M 0 ${h} L 0 ${(h * 0.72).toFixed(1)}`;
        for (let i = 0; i < segments; i++) {
            const x1 = i * step;
            const x2 = x1 + step;
            const wave = (i % 3 === 0) ? 0.14 : (i % 3 === 1 ? 0.34 : 0.2);
            const peak = h * wave;
            const cx = x1 + step * 0.5;
            const endY = h * (i === segments - 1 ? 0.72 : (i % 2 === 0 ? 0.56 : 0.64));
            d += ` Q ${cx.toFixed(1)} ${peak.toFixed(1)} ${x2.toFixed(1)} ${endY.toFixed(1)}`;
        }
        d += ` L ${w} ${h} Z`;

        svgEl('path', { d, fill: `url(#${gradId})`, stroke: 'rgba(176, 162, 206, 0.52)', 'stroke-width': 0.85 }, svg);
        svgEl('path', {
            d: d.replace(`L ${w} ${h} Z`, ''),
            fill: 'none',
            stroke: 'rgba(255, 255, 255, 0.95)',
            'stroke-width': 1.25,
            'stroke-linecap': 'round'
        }, svg);

        return svg;
    }

    /* Замкнутая гирлянда по всему периметру виджета с точным border-radius */
    function buildPerimeterGarlandSvg(width, height, radius, bulbStep, seedIdx) {
        const pad = 8;
        const svgW = Math.round(width + pad * 2);
        const svgH = Math.round(height + pad * 2);
        const r = Math.max(8, Math.min(radius, Math.min(width, height) / 2 - 2));

        const svg = svgEl('svg', {
            width: svgW,
            height: svgH,
            viewBox: `0 0 ${svgW} ${svgH}`,
            class: 'holiday-garland-svg',
            'aria-hidden': 'true'
        });

        const defs = svgEl('defs', null, svg);
        BULB_PALETTE.forEach((b) => {
            const gid = `hBulbHalo_${b.id}_${seedIdx}`;
            const rg = svgEl('radialGradient', { id: gid, cx: '50%', cy: '50%', r: '50%' }, defs);
            svgEl('stop', { offset: '0%', 'stop-color': b.halo0, 'stop-opacity': 0.92 }, rg);
            svgEl('stop', { offset: '45%', 'stop-color': b.halo0, 'stop-opacity': 0.42 }, rg);
            svgEl('stop', { offset: '100%', 'stop-color': b.halo1, 'stop-opacity': 0 }, rg);
        });

        const x0 = pad;
        const y0 = pad;
        const x1 = pad + width;
        const y1 = pad + height;

        const d = [
            `M ${(x0 + r).toFixed(1)} ${y0.toFixed(1)}`,
            `L ${(x1 - r).toFixed(1)} ${y0.toFixed(1)}`,
            `A ${r} ${r} 0 0 1 ${x1.toFixed(1)} ${(y0 + r).toFixed(1)}`,
            `L ${x1.toFixed(1)} ${(y1 - r).toFixed(1)}`,
            `A ${r} ${r} 0 0 1 ${(x1 - r).toFixed(1)} ${y1.toFixed(1)}`,
            `L ${(x0 + r).toFixed(1)} ${y1.toFixed(1)}`,
            `A ${r} ${r} 0 0 1 ${x0.toFixed(1)} ${(y1 - r).toFixed(1)}`,
            `L ${x0.toFixed(1)} ${(y0 + r).toFixed(1)}`,
            `A ${r} ${r} 0 0 1 ${(x0 + r).toFixed(1)} ${y0.toFixed(1)}`,
            'Z'
        ].join(' ');

        svgEl('path', {
            d,
            fill: 'none',
            stroke: 'rgba(116, 90, 128, 0.34)',
            'stroke-width': 1.15,
            'stroke-linecap': 'round'
        }, svg);

        const approxPerim = 2 * (width + height) - (8 - 2 * Math.PI) * r;
        const count = Math.max(12, Math.round(approxPerim / bulbStep));
        const stepLen = approxPerim / count;

        function pointOnRoundedRect(dist) {
            const topLen = width - 2 * r;
            const sideLen = height - 2 * r;
            const arcLen = Math.PI * r / 2;
            let s = ((dist % approxPerim) + approxPerim) % approxPerim;

            if (s < topLen) return { x: x0 + r + s, y: y0, nx: 0, ny: -1 };
            s -= topLen;
            if (s < arcLen) {
                const a = -Math.PI / 2 + s / r;
                return { x: x1 - r + Math.cos(a) * r, y: y0 + r + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) };
            }
            s -= arcLen;
            if (s < sideLen) return { x: x1, y: y0 + r + s, nx: 1, ny: 0 };
            s -= sideLen;
            if (s < arcLen) {
                const a = s / r;
                return { x: x1 - r + Math.cos(a) * r, y: y1 - r + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) };
            }
            s -= arcLen;
            if (s < topLen) return { x: x1 - r - s, y: y1, nx: 0, ny: 1 };
            s -= topLen;
            if (s < arcLen) {
                const a = Math.PI / 2 + s / r;
                return { x: x0 + r + Math.cos(a) * r, y: y1 - r + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) };
            }
            s -= arcLen;
            if (s < sideLen) return { x: x0, y: y1 - r - s, nx: -1, ny: 0 };
            s -= sideLen;
            const a = Math.PI + s / r;
            return { x: x0 + r + Math.cos(a) * r, y: y0 + r + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) };
        }

        const groups = [0, 1, 2, 3].map((g) => {
            const grp = svgEl('g', { class: 'holiday-bulb-group' }, svg);
            grp.style.animationDuration = `${(3.2 + g * 0.45).toFixed(2)}s`;
            grp.style.animationDelay = `${(-g * 0.95).toFixed(2)}s`;
            return grp;
        });

        for (let i = 0; i < count; i++) {
            const pt = pointOnRoundedRect(i * stepLen + stepLen * 0.35);
            const b = BULB_PALETTE[(i + seedIdx) % BULB_PALETTE.length];
            const out = (i % 2 === 0) ? 1.5 : -1.0;
            const bx = pt.x + pt.nx * out;
            const by = pt.y + pt.ny * out;
            const grp = groups[(i + seedIdx) % 4];

            svgEl('circle', {
                cx: bx.toFixed(1),
                cy: by.toFixed(1),
                r: 7.4,
                fill: `url(#hBulbHalo_${b.id}_${seedIdx})`
            }, grp);

            svgEl('circle', {
                cx: bx.toFixed(1),
                cy: by.toFixed(1),
                r: 2.75,
                fill: b.core,
                stroke: b.rim,
                'stroke-width': 0.55,
                'stroke-opacity': 0.65
            }, grp);

            svgEl('circle', {
                cx: (bx - 0.75).toFixed(1),
                cy: (by - 0.75).toFixed(1),
                r: 0.9,
                fill: '#ffffff',
                opacity: 0.92
            }, grp);
        }

        return svg;
    }

    function buildSnowman(dashboard) {
        const wrap = document.createElement('div');
        wrap.className = 'holiday-snowman-wrap';
        wrap.id = 'holidaySnowmanWrap';
        wrap.setAttribute('aria-hidden', 'true');

        const img = document.createElement('img');
        img.src = SNOWMAN_IMG;
        img.alt = '';
        img.className = 'holiday-snowman-img';
        img.decoding = 'async';
        img.width = 118;
        img.height = 240;
        wrap.appendChild(img);

        dashboard.appendChild(wrap);
        return wrap;
    }

    function positionSnowman(wrap, measurements, dashRect) {
        if (!wrap) return;
        const celestial = measurements.find((m) => m.cfg.id === 'cooldownCelestialFullCard');
        if (!celestial) {
            wrap.classList.remove('is-ready');
            return;
        }

        const isNarrow = window.innerWidth <= 350;
        const mandalaDisc = document.querySelector('#mandalaCrownBtn .cd-mandala-disc') || document.getElementById('mandalaCrownBtn');
        const bellBtn = document.getElementById('notifyBellBtn');
        const bellRow = document.getElementById('notifyBellRow');

        let gapLeft = dashRect.width / 2 + 46;
        let mandalaTop = celestial.top - 102;
        if (mandalaDisc && mandalaDisc.offsetParent !== null) {
            const mr = mandalaDisc.getBoundingClientRect();
            if (mr.width > 10) {
                gapLeft = mr.right - dashRect.left;
                mandalaTop = mr.top - dashRect.top;
            }
        }

        let gapRight = celestial.left + celestial.width - 10;
        const bellVisible = Boolean(bellBtn && bellRow && !bellRow.hidden && bellBtn.offsetParent !== null);
        if (bellVisible) {
            const br = bellBtn.getBoundingClientRect();
            if (br.width > 10) gapRight = br.left - dashRect.left;
        }

        // Высота снеговика: от сугроба на виджете вверх почти до верхнего края мандалы
        const desiredH = Math.round((celestial.top + 5) - (mandalaTop + 10));
        let sH = Math.max(isNarrow ? 68 : 74, Math.min(isNarrow ? 86 : 104, desiredH));
        const maxGapW = Math.max(30, gapRight - gapLeft - 12);
        let sW = Math.round(sH * (118 / 240));
        if (sW > maxGapW) {
            sW = maxGapW;
            sH = Math.round(sW * (240 / 118));
        }

        const centerX = (gapLeft + gapRight) / 2;
        const left = Math.round(centerX - sW / 2);
        const maxLeft = Math.round(celestial.left + celestial.width - sW - 6);
        const minLeft = Math.round(gapLeft + 4);
        const clampedLeft = Math.max(minLeft, Math.min(maxLeft, left));
        const top = Math.round(celestial.top - sH + 5);

        wrap.style.height = `${sH}px`;
        wrap.style.left = `${clampedLeft}px`;
        wrap.style.top = `${top}px`;
        wrap.classList.add('is-ready');
    }

    function appendGiftImg(parent, src, modifier, widthPx, leftPx) {
        const img = document.createElement('img');
        img.src = src;
        img.alt = '';
        img.className = `holiday-gift-img ${modifier}`;
        img.decoding = 'async';
        img.setAttribute('aria-hidden', 'true');
        if (typeof widthPx === 'number') img.style.width = `${widthPx}px`;
        if (typeof leftPx === 'number') img.style.left = `${leftPx}px`;
        parent.appendChild(img);
        return img;
    }

    function initWidgetOverlay(dashboard, snowmanWrap) {
        const layer = document.createElement('div');
        layer.className = 'holiday-widget-layer';
        layer.id = 'holidayWidgetLayer';
        layer.setAttribute('aria-hidden', 'true');
        dashboard.appendChild(layer);

        let rafScheduled = false;
        let lastSignature = '';

        function render() {
            rafScheduled = false;
            const dashRect = dashboard.getBoundingClientRect();
            if (dashRect.width < 10 || dashRect.height < 10) return;

            const measurements = [];
            let sig = `${Math.round(dashRect.width)}x${Math.round(dashRect.height)}`;

            const bellRow = document.getElementById('notifyBellRow');
            const bellBtn = document.getElementById('notifyBellBtn');
            const bellVisible = Boolean(bellBtn && bellRow && !bellRow.hidden && bellBtn.offsetParent !== null);
            const bellLeft = bellVisible ? Math.round(bellBtn.getBoundingClientRect().left - dashRect.left) : -1;
            const mandalaDisc = document.querySelector('#mandalaCrownBtn .cd-mandala-disc');
            const mandalaRight = (mandalaDisc && mandalaDisc.offsetParent !== null) ? Math.round(mandalaDisc.getBoundingClientRect().right - dashRect.left) : -1;
            sig += `|sm:${bellLeft},${mandalaRight}`;

            GARLAND_TARGETS.forEach((cfg, idx) => {
                const el = document.getElementById(cfg.id);
                if (!el || el.offsetParent === null) return;
                const r = el.getBoundingClientRect();
                if (r.width < 20 || r.height < 16) return;
                const cs = window.getComputedStyle(el);
                const radius = parseFloat(cs.borderTopLeftRadius) || 18;
                const left = Math.round(r.left - dashRect.left);
                const top = Math.round(r.top - dashRect.top);
                const width = Math.round(r.width);
                const height = Math.round(r.height);
                sig += `|${cfg.id}:${left},${top},${width},${height},${Math.round(radius)}`;
                measurements.push({ cfg, idx, left, top, width, height, radius });
            });

            if (sig === lastSignature) return;
            lastSignature = sig;
            layer.innerHTML = '';

            measurements.forEach(({ cfg, idx, left, top, width, height, radius }) => {
                const box = document.createElement('div');
                box.className = 'holiday-widget-deco';
                box.style.left = `${left}px`;
                box.style.top = `${top}px`;
                box.style.width = `${width}px`;
                box.style.height = `${height}px`;

                if (cfg.garland) {
                    box.appendChild(buildPerimeterGarlandSvg(width, height, radius, cfg.bulbStep || 36, idx));
                }
                if (cfg.snow) {
                    box.appendChild(buildSnowcapSvg(width - 20, `${cfg.id}_${idx}`));
                }

                // Небольшие подарочные коробочки в свободных нижних зонах
                if (cfg.id === 'cooldownTodayCardWidget') {
                    appendGiftImg(box, GIFT_LEFT_IMG, 'holiday-gift-img--left');
                    appendGiftImg(box, GIFT_RIGHT_IMG, 'holiday-gift-img--right');
                } else if (cfg.id === 'cooldownGratitudeWidget') {
                    const cardEl = document.getElementById('cooldownGratitudeWidget');
                    const btnEl = document.getElementById('cdGratitudeBtn');
                    const artEl = cardEl ? cardEl.querySelector('.cd-gratitude-art-wrap') : null;
                    if (cardEl && btnEl && artEl) {
                        const cr = cardEl.getBoundingClientRect();
                        const br = btnEl.getBoundingClientRect();
                        const ar = artEl.getBoundingClientRect();
                        const gapL = br.right - cr.left + 4;
                        const gapR = ar.left - cr.left + 16; // чаша имеет мягкий прозрачный ореол слева
                        const avail = Math.max(48, gapR - gapL);
                        const gw = Math.round(Math.min(window.innerWidth <= 350 ? 64 : 84, avail - 4));
                        const gLeft = Math.round(gapL + (avail - gw) / 2);
                        appendGiftImg(box, GIFT_CHALICE_IMG, 'holiday-gift-img--chalice', gw, gLeft);
                    }
                }

                layer.appendChild(box);
            });

            positionSnowman(snowmanWrap, measurements, dashRect);
        }

        function scheduleRender() {
            if (rafScheduled) return;
            rafScheduled = true;
            requestAnimationFrame(render);
        }

        scheduleRender();
        setTimeout(() => { layer.classList.add('is-grown'); }, 350);

        if (typeof ResizeObserver === 'function') {
            const ro = new ResizeObserver(scheduleRender);
            ro.observe(dashboard);
        }
        window.addEventListener('resize', scheduleRender, { passive: true });
        if (typeof MutationObserver === 'function') {
            const mo = new MutationObserver(scheduleRender);
            mo.observe(dashboard, { attributes: true, attributeFilter: ['class', 'style'] });
            const bellRowEl = document.getElementById('notifyBellRow');
            if (bellRowEl) mo.observe(bellRowEl, { attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
        }
        window.addEventListener('load', scheduleRender, { once: true });
    }

    function isShown(id) {
        const el = document.getElementById(id);
        return Boolean(el && el.offsetParent !== null);
    }

    function getSnowMode() {
        if (document.hidden) return 'paused';
        const pathTab = document.getElementById('path');
        const videoTab = document.getElementById('video');
        if (pathTab && pathTab.classList.contains('active')) return 'paused';
        if (videoTab && videoTab.classList.contains('active')) return 'paused';
        if (isShown('step3-video')) return 'paused';

        const dailyTab = document.getElementById('daily');
        if (dailyTab && dailyTab.classList.contains('active') && isShown('cooldownDashboard')) {
            return 'hub';
        }
        return 'bg';
    }

    /* Предварительно отрисованные спрайты резных снежинок (усилена читаемость на светлом фоне) */
    function buildSnowSprites() {
        const sprites = [];

        // 0: Классическая резная 6-лучевая дендритная снежинка
        {
            const c = document.createElement('canvas');
            c.width = 64; c.height = 64;
            const g = c.getContext('2d');
            g.translate(32, 32);
            g.shadowColor = 'rgba(116, 92, 162, 0.5)';
            g.shadowBlur = 4.5;
            g.strokeStyle = 'rgba(255, 255, 255, 0.98)';
            g.lineCap = 'round';
            for (let i = 0; i < 6; i++) {
                g.save();
                g.rotate((Math.PI / 3) * i);
                g.lineWidth = 2.25;
                g.beginPath();
                g.moveTo(0, 0);
                g.lineTo(0, -25);
                g.stroke();

                g.lineWidth = 1.7;
                [[-10, 5.5], [-16, 7.5], [-21, 4]].forEach(([y, len]) => {
                    g.beginPath();
                    g.moveTo(0, y);
                    g.lineTo(-len, y - len * 0.65);
                    g.moveTo(0, y);
                    g.lineTo(len, y - len * 0.65);
                    g.stroke();
                });
                g.restore();
            }
            g.fillStyle = '#ffffff';
            g.beginPath();
            g.arc(0, 0, 2.3, 0, Math.PI * 2);
            g.fill();
            sprites.push(c);
        }

        // 1: Ажурная тонкая снежинка-звезда
        {
            const c = document.createElement('canvas');
            c.width = 64; c.height = 64;
            const g = c.getContext('2d');
            g.translate(32, 32);
            g.shadowColor = 'rgba(126, 102, 174, 0.48)';
            g.shadowBlur = 4.5;
            g.strokeStyle = 'rgba(255, 253, 255, 0.97)';
            g.lineCap = 'round';
            for (let i = 0; i < 6; i++) {
                g.save();
                g.rotate((Math.PI / 3) * i);
                g.lineWidth = 1.85;
                g.beginPath();
                g.moveTo(0, -4);
                g.lineTo(0, -24);
                g.stroke();

                g.lineWidth = 1.4;
                g.beginPath();
                g.moveTo(0, -14);
                g.lineTo(-6, -19);
                g.moveTo(0, -14);
                g.lineTo(6, -19);
                g.stroke();
                g.restore();
            }
            g.lineWidth = 1.35;
            g.beginPath();
            for (let i = 0; i < 6; i++) {
                const a = (Math.PI / 3) * i;
                const px = Math.sin(a) * 8.5;
                const py = -Math.cos(a) * 8.5;
                if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
            }
            g.closePath();
            g.stroke();
            sprites.push(c);
        }

        // 2: Мягкая расфокусированная пушистая снежинка (глубина)
        {
            const c = document.createElement('canvas');
            c.width = 48; c.height = 48;
            const g = c.getContext('2d');
            const rg = g.createRadialGradient(24, 24, 1, 24, 24, 22);
            rg.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
            rg.addColorStop(0.38, 'rgba(246, 241, 255, 0.62)');
            rg.addColorStop(0.72, 'rgba(222, 210, 242, 0.24)');
            rg.addColorStop(1, 'rgba(222, 210, 242, 0)');
            g.fillStyle = rg;
            g.beginPath();
            g.arc(24, 24, 22, 0, Math.PI * 2);
            g.fill();
            sprites.push(c);
        }

        // 3: Нежная золотистая четырёхлучевая звёздочка-искра
        {
            const c = document.createElement('canvas');
            c.width = 48; c.height = 48;
            const g = c.getContext('2d');
            const rg = g.createRadialGradient(24, 24, 1, 24, 24, 18);
            rg.addColorStop(0, 'rgba(255, 244, 196, 0.96)');
            rg.addColorStop(0.5, 'rgba(242, 196, 86, 0.42)');
            rg.addColorStop(1, 'rgba(242, 196, 86, 0)');
            g.fillStyle = rg;
            g.beginPath();
            g.arc(24, 24, 18, 0, Math.PI * 2);
            g.fill();

            g.fillStyle = '#fff9df';
            g.beginPath();
            g.moveTo(24, 9);
            g.quadraticCurveTo(25.2, 22.8, 39, 24);
            g.quadraticCurveTo(25.2, 25.2, 24, 39);
            g.quadraticCurveTo(22.8, 25.2, 9, 24);
            g.quadraticCurveTo(22.8, 22.8, 24, 9);
            g.fill();
            sprites.push(c);
        }

        return sprites;
    }

    function initSnowCanvas() {
        if (prefersReduced()) return;

        const canvas = document.createElement('canvas');
        canvas.id = 'holidaySnowCanvas';
        canvas.className = 'holiday-snow-canvas is-hub';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.appendChild(canvas);

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const sprites = buildSnowSprites();
        let width = 0;
        let height = 0;
        let dpr = 1;
        let rafId = 0;
        let mode = getSnowMode();
        const MAX_FLAKES = 40;
        const BG_FLAKES = 25;
        const flakes = [];

        function createFlake(randomY) {
            const roll = Math.random();
            let spriteIdx = 0;
            let size = 12;
            let vy = 0.42;
            let alpha = 0.88;

            if (roll < 0.38) {
                spriteIdx = 0;
                size = 11.5 + Math.random() * 11.5;
                vy = 0.34 + Math.random() * 0.42;
                alpha = 0.72 + Math.random() * 0.26;
            } else if (roll < 0.68) {
                spriteIdx = 1;
                size = 10.5 + Math.random() * 10.5;
                vy = 0.28 + Math.random() * 0.36;
                alpha = 0.68 + Math.random() * 0.28;
            } else if (roll < 0.88) {
                spriteIdx = 2;
                size = 12 + Math.random() * 14;
                vy = 0.2 + Math.random() * 0.24;
                alpha = 0.48 + Math.random() * 0.34;
            } else {
                spriteIdx = 3;
                size = 10.5 + Math.random() * 7.5;
                vy = 0.24 + Math.random() * 0.26;
                alpha = 0.62 + Math.random() * 0.34;
            }

            return {
                x: Math.random() * width,
                y: randomY ? Math.random() * height : -size - Math.random() * 40,
                size,
                vy,
                swayAmp: 0.25 + Math.random() * 0.55,
                swayFreq: 0.009 + Math.random() * 0.012,
                phase: Math.random() * Math.PI * 2,
                angle: Math.random() * Math.PI * 2,
                spin: (Math.random() - 0.5) * (spriteIdx <= 1 ? 0.016 : 0.004),
                alpha,
                spriteIdx
            };
        }

        function resize() {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            if (!flakes.length) {
                for (let i = 0; i < MAX_FLAKES; i++) flakes.push(createFlake(true));
            }
        }

        function syncMode() {
            const next = getSnowMode();
            if (next === mode && rafId) return;
            mode = next;
            canvas.classList.toggle('is-hub', mode === 'hub');
            canvas.classList.toggle('is-paused', mode === 'paused');

            if (mode === 'paused') {
                if (rafId) {
                    cancelAnimationFrame(rafId);
                    rafId = 0;
                }
                ctx.clearRect(0, 0, width, height);
            } else if (!rafId) {
                rafId = requestAnimationFrame(tick);
            }
        }

        let tickCount = 0;
        function tick() {
            rafId = 0;
            if (mode === 'paused') return;
            tickCount += 1;

            ctx.clearRect(0, 0, width, height);
            const activeCount = mode === 'hub' ? MAX_FLAKES : BG_FLAKES;
            const alphaMul = mode === 'hub' ? 1 : 0.78;

            for (let i = 0; i < activeCount; i++) {
                const f = flakes[i];
                f.y += f.vy;
                f.x += Math.sin(tickCount * f.swayFreq + f.phase) * f.swayAmp;
                f.angle += f.spin;

                if (f.y > height + f.size) {
                    f.y = -f.size;
                    f.x = Math.random() * width;
                }
                if (f.x < -f.size) f.x = width + f.size;
                if (f.x > width + f.size) f.x = -f.size;

                ctx.save();
                ctx.globalAlpha = f.alpha * alphaMul;
                ctx.translate(f.x, f.y);
                if (f.spriteIdx <= 1) ctx.rotate(f.angle);
                const half = f.size * 0.5;
                ctx.drawImage(sprites[f.spriteIdx], -half, -half, f.size, f.size);
                ctx.restore();
            }

            rafId = requestAnimationFrame(tick);
        }

        resize();
        window.addEventListener('resize', resize, { passive: true });
        document.addEventListener('visibilitychange', syncMode);

        if (typeof MutationObserver === 'function') {
            const mo = new MutationObserver(syncMode);
            ['daily', 'collection', 'path', 'video', 'cooldownDashboard', 'step3-video', 'step2-audio', 'step1_5-celestial', 'cardDrawStage']
                .forEach((id) => {
                    const el = document.getElementById(id);
                    if (el) mo.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
                });
        }
        document.addEventListener('click', () => setTimeout(syncMode, 60), { passive: true });

        syncMode();
        if (mode !== 'paused' && !rafId) {
            rafId = requestAnimationFrame(tick);
        }
    }

    function boot() {
        const dashboard = document.getElementById('cooldownDashboard');
        if (dashboard) {
            const modalApi = createGreetingModal();
            buildBranch(dashboard, modalApi);
            const snowmanWrap = buildSnowman(dashboard);
            initWidgetOverlay(dashboard, snowmanWrap);
        }
        initSnowCanvas();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
        boot();
    }
})();
