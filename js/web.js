(function () {
    'use strict';

    const TOTAL_CARDS = 78;
    const VIDEO_PAGE_SIZE = 6;
    const GUEST_VIDEO_PREVIEW = 4;

    const params = new URLSearchParams(window.location.search);
    const MODE = params.get('mode') === 'user' ? 'user' : 'guest';
    const IS_USER = MODE === 'user';

    // Безопасное хранилище (iOS Safari может блокировать localStorage в cross-origin iframe)
    const memoryStore = Object.create(null);
    function safeGet(key) {
        try {
            return window.localStorage.getItem(key);
        } catch (_) {
            return memoryStore[key] || null;
        }
    }
    function safeSet(key, val) {
        try {
            window.localStorage.setItem(key, val);
        } catch (_) {
            memoryStore[key] = String(val);
        }
    }

    function getMskDateInfo() {
        const now = new Date();
        const formatter = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Europe/Moscow',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
        const dateKey = formatter.format(now);
        const label = new Intl.DateTimeFormat('ru-RU', {
            timeZone: 'Europe/Moscow',
            day: 'numeric',
            month: 'long'
        }).format(now);
        return { dateKey, label };
    }

    let lastSentHeight = 0;
    function notifyParentHeight() {
        if (!window.parent || window.parent === window) return;
        const shell = document.querySelector('.web-shell');
        const height = shell
            ? Math.ceil(shell.getBoundingClientRect().height)
            : document.body.scrollHeight;
        if (!height || Math.abs(height - lastSentHeight) <= 2) return;
        lastSentHeight = height;
        try {
            window.parent.postMessage({ type: 'dmini-web-height', height }, '*');
        } catch (_) {}
    }

    function requestParentScrollToRegister() {
        if (window.parent && window.parent !== window) {
            try {
                window.parent.postMessage({ type: 'dmini-web-register' }, '*');
                return;
            } catch (_) {}
        }
        window.open('https://djamiliakha.ru/poslanie#register', '_top');
    }

    // 1. Конфиг событий и ссылок
    function initConfigBlocks() {
        const cfg = typeof EVENT_CONFIG !== 'undefined' ? EVENT_CONFIG : null;
        const donationBtn = document.getElementById('webDonationBtn');
        const tgBtn = document.getElementById('webTgBtn');
        const subtitle = document.getElementById('webSubtitle');

        if (subtitle) {
            subtitle.textContent = IS_USER
                ? 'Вы авторизованы: открыты карта дня, гороскоп и полная видеотека'
                : 'Карта дня и энергия Вселенной — открыты сразу';
        }

        if (cfg && cfg.donationLink && donationBtn) {
            donationBtn.href = cfg.donationLink;
        }
        if (cfg && cfg.miniAppLink && tgBtn) {
            tgBtn.href = cfg.miniAppLink;
        }

        if (!cfg || !cfg.isActive || !cfg.date) return;
        const eventTs = new Date(cfg.date).getTime();
        if (!Number.isFinite(eventTs) || eventTs <= Date.now()) return;

        const card = document.getElementById('webEventCard');
        const tag = document.getElementById('webEventTag');
        const title = document.getElementById('webEventTitle');
        const desc = document.getElementById('webEventDesc');
        const link = document.getElementById('webEventLink');
        if (!card || !title || !link) return;

        if (tag) tag.textContent = cfg.widgetEyebrow || 'Анонс';
        title.textContent = cfg.widgetTitle || cfg.title || 'Живая практика';
        if (desc) desc.textContent = cfg.description || '';
        link.href = cfg.registrationLink || 'https://djamiliakha.ru/home';
        link.textContent = cfg.directButtonText || 'Зарегистрироваться';
        card.hidden = false;
    }

    // 2. Карта дня
    function initOracle() {
        const { dateKey, label } = getMskDateInfo();
        const dateEl = document.getElementById('webTodayDate');
        const flipBtn = document.getElementById('webOracleBtn');
        const drawBtn = document.getElementById('webDrawBtn');
        const frontImg = document.getElementById('webOracleFrontImg');
        const statusEl = document.getElementById('webOracleStatus');
        const hintEl = document.getElementById('webOracleHint');

        if (dateEl) dateEl.textContent = label;

        const cardKey = 'web_oracle_card_date';
        const cardNumKey = 'web_oracle_card_num';

        function showCard(cardNumber, isRepeat) {
            if (frontImg) frontImg.src = `images/${cardNumber}.jpeg`;
            if (flipBtn) flipBtn.classList.add('is-revealed');
            if (drawBtn) drawBtn.textContent = isRepeat ? 'Ваша карта на сегодня' : 'Карта открыта';
            if (drawBtn) drawBtn.disabled = true;
            if (drawBtn) drawBtn.style.opacity = '0.78';
            if (hintEl) hintEl.textContent = 'Побудьте с этим образом несколько секунд и прислушайтесь к первому отклику в сердце.';
            if (statusEl) {
                statusEl.textContent = `Карта № ${cardNumber} · следующая откроется завтра по МСК`;
                statusEl.hidden = false;
            }
            notifyParentHeight();
        }

        function drawTodayCard() {
            const savedDate = safeGet(cardKey);
            const savedNum = parseInt(safeGet(cardNumKey) || '', 10);
            if (savedDate === dateKey && savedNum >= 1 && savedNum <= TOTAL_CARDS) {
                showCard(savedNum, true);
                return;
            }
            const nextNum = Math.floor(Math.random() * TOTAL_CARDS) + 1;
            safeSet(cardKey, dateKey);
            safeSet(cardNumKey, String(nextNum));
            showCard(nextNum, false);
        }

        const existingDate = safeGet(cardKey);
        const existingNum = parseInt(safeGet(cardNumKey) || '', 10);
        if (existingDate === dateKey && existingNum >= 1 && existingNum <= TOTAL_CARDS) {
            showCard(existingNum, true);
        }

        if (flipBtn) flipBtn.addEventListener('click', drawTodayCard);
        if (drawBtn) drawBtn.addEventListener('click', drawTodayCard);
    }

    // 3. Фаза Луны и персональный гороскоп
    function getMoonPhaseInfo() {
        const synodicMonth = 29.53058867;
        const knownNewMoon = Date.UTC(2000, 0, 6, 18, 14, 0);
        const daysSince = (Date.now() - knownNewMoon) / 86400000;
        const phase = ((daysSince % synodicMonth) + synodicMonth) % synodicMonth;
        const illum = Math.round((1 - Math.cos((phase / synodicMonth) * 2 * Math.PI)) * 50);

        if (phase < 1.8) return { name: 'Новолуние', glyph: '🌑', illum, note: 'Время тихих намерений и закладки нового цикла.' };
        if (phase < 7.4) return { name: 'Растущая Луна', glyph: '🌒', illum, note: 'Поддерживает шаги к задуманному и приток сил.' };
        if (phase < 9.2) return { name: 'Первая четверть', glyph: '🌓', illum, note: 'Точка выбора: прислушайтесь к тому, что действительно ваше.' };
        if (phase < 14.0) return { name: 'Растущая Луна', glyph: '🌔', illum, note: 'Хорошее время для наполнения и бережного движения вперёд.' };
        if (phase < 16.0) return { name: 'Полнолуние', glyph: '🌕', illum, note: 'Высокая чувствительность, ясность и благодарность за путь.' };
        if (phase < 21.5) return { name: 'Убывающая Луна', glyph: '🌖', illum, note: 'Время мягко отпускать лишнее и замедляться.' };
        if (phase < 23.4) return { name: 'Последняя четверть', glyph: '🌗', illum, note: 'Освободите пространство в мыслях и доме для нового.' };
        return { name: 'Убывающая Луна', glyph: '🌘', illum, note: 'День отдыха, тишины и восстановления внутреннего ресурса.' };
    }

    function initCelestial() {
        const { dateKey } = getMskDateInfo();
        const moon = getMoonPhaseInfo();

        const phasePill = document.getElementById('webMoonPhase');
        const moonGlyph = document.getElementById('webMoonGlyph');
        const moonSummary = document.getElementById('webMoonSummary');
        const moonDetails = document.getElementById('webMoonDetails');
        const gate = document.getElementById('webHoroscopeGate');
        const block = document.getElementById('webHoroscopeBlock');

        if (phasePill) phasePill.textContent = `${moon.name} · ${moon.illum}%`;
        if (moonGlyph) moonGlyph.textContent = moon.glyph;
        if (moonSummary) moonSummary.textContent = moon.name;
        if (moonDetails) moonDetails.textContent = moon.note;

        if (!IS_USER) {
            if (gate) gate.hidden = false;
            return;
        }
        if (block) block.hidden = false;

        const cfg = typeof CELESTIAL_CONFIG_DATA !== 'undefined' ? CELESTIAL_CONFIG_DATA : null;
        const zodiacList = (cfg && Array.isArray(cfg.ZODIAC_HOROSCOPE_DATA)) ? cfg.ZODIAC_HOROSCOPE_DATA : [];
        const grid = document.getElementById('webZodiacGrid');
        const resultBox = document.getElementById('webHoroscopeResult');
        const signTitle = document.getElementById('webHoroscopeSign');
        const signText = document.getElementById('webHoroscopeText');
        const signAff = document.getElementById('webHoroscopeAffirmation');

        if (!grid || !zodiacList.length) return;

        let gasItems = null;
        const cacheKey = `web_gas_horoscope_${dateKey}`;
        try {
            const raw = safeGet(cacheKey);
            if (raw) gasItems = JSON.parse(raw);
        } catch (_) {}

        let activeKey = safeGet('web_zodiac_key') || '';

        function getDailyText(signObj) {
            if (gasItems && gasItems[signObj.key]) {
                const item = gasItems[signObj.key];
                const txt = typeof item === 'object' ? item.text : item;
                if (typeof txt === 'string' && txt.trim()) return txt.trim();
            }
            if (!Array.isArray(signObj.messages) || !signObj.messages.length) {
                return 'Сегодня космический поток бережно поддерживает ваши искренние намерения.';
            }
            const seed = `${dateKey}_${signObj.key}`;
            let hash = 0;
            for (let i = 0; i < seed.length; i++) {
                hash = ((hash << 5) - hash) + seed.charCodeAt(i);
                hash |= 0;
            }
            return signObj.messages[Math.abs(hash) % signObj.messages.length];
        }

        function renderSign(key) {
            const signObj = zodiacList.find(z => z.key === key);
            if (!signObj) return;
            activeKey = key;
            safeSet('web_zodiac_key', key);

            grid.querySelectorAll('.web-zodiac-btn').forEach(btn => {
                const selected = btn.getAttribute('data-sign') === key;
                btn.classList.toggle('is-active', selected);
                btn.setAttribute('aria-checked', selected ? 'true' : 'false');
            });

            if (signTitle) signTitle.textContent = `${signObj.name} · ${signObj.dates}`;
            if (signText) signText.textContent = getDailyText(signObj);
            if (signAff) signAff.textContent = signObj.affirmation || '';
            if (resultBox) resultBox.hidden = false;
            notifyParentHeight();
        }

        zodiacList.forEach(sign => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'web-zodiac-btn';
            btn.setAttribute('role', 'radio');
            btn.setAttribute('aria-checked', 'false');
            btn.setAttribute('data-sign', sign.key);
            btn.innerHTML = `${sign.svg || ''}<span>${sign.name}</span>`;
            btn.addEventListener('click', () => renderSign(sign.key));
            grid.appendChild(btn);
        });

        if (activeKey) {
            renderSign(activeKey);
        }

        // Подтягиваем живой гороскоп из Google Apps Script (работает без Telegram initData)
        const endpoint = (typeof EVENT_CONFIG !== 'undefined' && (EVENT_CONFIG.horoscopeScriptUrl || EVENT_CONFIG.appsScriptUrl)) || '';
        if (endpoint && !gasItems) {
            fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify({ action: 'getHoroscope' })
            })
                .then(res => res.json())
                .then(data => {
                    if (data && data.status === 'success' && data.items && typeof data.items === 'object') {
                        gasItems = data.items;
                        safeSet(cacheKey, JSON.stringify(data.items));
                        if (activeKey) renderSign(activeKey);
                    }
                })
                .catch(() => {});
        }
    }

    // 4. Видеотека YouTube
    function initVideos() {
        const list = typeof YOUTUBE_GALLERY_DATA !== 'undefined' && Array.isArray(YOUTUBE_GALLERY_DATA)
            ? YOUTUBE_GALLERY_DATA
            : [];
        const grid = document.getElementById('webVideoGrid');
        const filters = document.getElementById('webVideoFilters');
        const moreBtn = document.getElementById('webVideoMoreBtn');
        const gate = document.getElementById('webVideoGate');
        if (!grid) return;

        let activeCategory = 'all';
        let visibleCount = IS_USER ? VIDEO_PAGE_SIZE : GUEST_VIDEO_PREVIEW;

        const categoryLabels = {
            meditation: 'Медитация',
            forecast: 'Прогноз',
            message: 'Послание'
        };

        function getFiltered() {
            if (activeCategory === 'all') return list;
            return list.filter(v => v.category === activeCategory);
        }

        function render() {
            const filtered = getFiltered();
            const slice = filtered.slice(0, visibleCount);
            grid.innerHTML = '';

            slice.forEach(video => {
                const thumbUrl = `https://img.youtube.com/vi/${encodeURIComponent(video.id)}/mqdefault.jpg`;
                const meta = [categoryLabels[video.category] || 'Практика', video.dateLabel || video.year].filter(Boolean).join(' · ');

                if (IS_USER) {
                    const a = document.createElement('a');
                    a.className = 'web-video-item';
                    a.href = `https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}`;
                    a.target = '_blank';
                    a.rel = 'noopener';
                    a.innerHTML = `
                        <div class="web-video-thumb">
                            <img src="${thumbUrl}" alt="${escapeHtml(video.title)}" loading="lazy">
                            ${video.duration ? `<span class="web-video-duration">${escapeHtml(video.duration)}</span>` : ''}
                        </div>
                        <div class="web-video-body">
                            <span class="web-video-title">${escapeHtml(video.title)}</span>
                            <span class="web-video-meta">${escapeHtml(meta)}</span>
                        </div>
                    `;
                    grid.appendChild(a);
                } else {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'web-video-item';
                    btn.innerHTML = `
                        <div class="web-video-thumb">
                            <img src="${thumbUrl}" alt="${escapeHtml(video.title)}" loading="lazy">
                            <span class="web-video-lock">Доступно после регистрации</span>
                        </div>
                        <div class="web-video-body">
                            <span class="web-video-title">${escapeHtml(video.title)}</span>
                            <span class="web-video-meta">${escapeHtml(meta)}</span>
                        </div>
                    `;
                    btn.addEventListener('click', requestParentScrollToRegister);
                    grid.appendChild(btn);
                }
            });

            if (IS_USER) {
                if (moreBtn) moreBtn.hidden = visibleCount >= filtered.length;
                if (gate) gate.hidden = true;
            } else {
                if (moreBtn) moreBtn.hidden = true;
                if (gate) gate.hidden = false;
            }
            notifyParentHeight();
        }

        if (filters) {
            filters.querySelectorAll('.web-filter').forEach(btn => {
                btn.addEventListener('click', () => {
                    activeCategory = btn.getAttribute('data-category') || 'all';
                    visibleCount = IS_USER ? VIDEO_PAGE_SIZE : GUEST_VIDEO_PREVIEW;
                    filters.querySelectorAll('.web-filter').forEach(b => b.classList.toggle('is-active', b === btn));
                    render();
                });
            });
        }

        if (moreBtn) {
            moreBtn.addEventListener('click', () => {
                visibleCount += VIDEO_PAGE_SIZE;
                render();
            });
        }

        render();
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function initActions() {
        document.querySelectorAll('[data-action="scroll-register"]').forEach(btn => {
            btn.addEventListener('click', requestParentScrollToRegister);
        });
    }

    function initAutoResize() {
        notifyParentHeight();
        window.addEventListener('resize', notifyParentHeight);
        if (typeof ResizeObserver === 'function') {
            const shell = document.querySelector('.web-shell') || document.body;
            const ro = new ResizeObserver(notifyParentHeight);
            ro.observe(shell);
        }
        setTimeout(notifyParentHeight, 300);
        setTimeout(notifyParentHeight, 1200);
    }

    document.addEventListener('DOMContentLoaded', () => {
        initConfigBlocks();
        initOracle();
        initCelestial();
        initVideos();
        initActions();
        initAutoResize();
    });
})();
