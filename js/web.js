(function () {
    'use strict';

    const params = new URLSearchParams(window.location.search);
    const MODE = params.get('mode') === 'user' ? 'user' : 'guest';
    const IS_GUEST = MODE === 'guest';

    let lastSentHeight = 0;
    let lastSentIsHome = null;

    function isHomeScreen() {
        const daily = document.getElementById('daily');
        if (!daily || !daily.classList.contains('active')) return false;
        const isVisible = (id) => {
            const el = document.getElementById(id);
            return Boolean(el && window.getComputedStyle(el).display !== 'none');
        };
        if (isVisible('cardDrawStage')) return false;
        if (isVisible('step1_5-celestial')) return false;
        return isVisible('cooldownDashboard');
    }

    function notifyParentScreen(force) {
        if (!window.parent || window.parent === window) return;
        const isHome = isHomeScreen();
        if (!force && isHome === lastSentIsHome) return;
        lastSentIsHome = isHome;
        try {
            window.parent.postMessage({ type: 'dmini-web-screen', isHome }, '*');
        } catch (_) {}
    }

    function notifyParentHeight() {
        notifyParentScreen(false);
        if (!window.parent || window.parent === window) return;
        const container = document.querySelector('section.tab-content.active')
            || document.getElementById('daily')
            || document.getElementById('cooldownDashboard')
            || document.body;
        const rect = container.getBoundingClientRect();
        const height = Math.max(Math.ceil(rect.height + 40), 680);
        if (Math.abs(height - lastSentHeight) <= 4) return;
        lastSentHeight = height;
        try {
            window.parent.postMessage({ type: 'dmini-web-height', height }, '*');
        } catch (_) {}
    }

    function requestRegister() {
        if (window.parent && window.parent !== window) {
            try {
                window.parent.postMessage({ type: 'dmini-web-register' }, '*');
                return;
            } catch (_) {}
        }
        window.open('https://djamiliakha.ru/poslanie#register', '_top');
    }

    function getBotUrl() {
        const raw = (typeof EVENT_CONFIG !== 'undefined' && EVENT_CONFIG.miniAppLink)
            ? EVENT_CONFIG.miniAppLink
            : 'https://t.me/Djamiliakha_bot';
        return raw.split('?')[0] + '?start=go';
    }

    const SITE_COUNTER_ID = 116264930;

    function trackTgClick(goal, params) {
        try {
            if (window.parent && window.parent !== window) {
                window.parent.postMessage({
                    type: 'dmini-web-goal',
                    goal: String(goal),
                    params: params && typeof params === 'object' ? params : undefined
                }, '*');
                return;
            }
            if (typeof ym === 'function') {
                if (params && typeof params === 'object') {
                    ym(SITE_COUNTER_ID, 'reachGoal', goal, params);
                } else {
                    ym(SITE_COUNTER_ID, 'reachGoal', goal);
                }
            }
        } catch (_) {}
    }

    // Перехватываем trackGoal из app.js, чтобы все цели веб-версии шли в счётчик сайта (116264930), а не в 110909428
    window.trackGoal = function (goal, params) {
        trackTgClick(goal, params);
    };

    // Ставим «Полную версию в Telegram» сразу после «Чаши благодарности», до блока «женщин в потоке»
    function mountTelegramBridge() {
        const dash = document.getElementById('cooldownDashboard');
        if (!dash || document.getElementById('webTgBridgeCard')) return;

        const botUrl = getBotUrl();

        const card = document.createElement('div');
        card.id = 'webTgBridgeCard';
        card.className = 'web-tg-bridge-card';
        card.innerHTML = `
            <p class="web-tg-bridge-title">Полная версия в Telegram</p>
            <p class="web-tg-bridge-text">Мандалы, аудио- и видеопослания, личная коллекция карт и утренние напоминания.</p>
            <a class="cd-btn cd-btn--primary cd-btn--block" href="${botUrl}" target="_blank" rel="noopener">Открыть в Telegram</a>
        `;
        const link = card.querySelector('a');
        if (link) link.addEventListener('click', () => trackTgClick('web_tg_bridge_click'));

        const fieldWrap = dash.querySelector('.cd-bottom-field-wrap');
        if (fieldWrap && fieldWrap.parentNode === dash) {
            dash.insertBefore(card, fieldWrap);
        } else {
            dash.appendChild(card);
        }
    }

    // При получении карты на экране ритуала показываем следующий шаг — продолжение практики в Telegram
    function initRitualTelegramCta() {
        const stage = document.getElementById('cardDrawStage');
        const actions = stage ? stage.querySelector('.ritual-actions') : null;
        const audioBtn = document.getElementById('openAudioFromCardBtn');
        if (!stage || !actions || !audioBtn) return;

        let ctaCard = document.getElementById('webRitualTgCard');
        if (!ctaCard) {
            ctaCard = document.createElement('div');
            ctaCard.id = 'webRitualTgCard';
            ctaCard.className = 'web-tg-bridge-card web-tg-bridge-card--ritual';
            ctaCard.style.display = 'none';
            ctaCard.innerHTML = `
                <p class="web-tg-bridge-title">Продолжить практику в Telegram</p>
                <p class="web-tg-bridge-text">Карта — это первый шаг. Аудиопослание к ней, мандалы и личная коллекция ждут вас в Telegram.</p>
                <a class="cd-btn cd-btn--primary cd-btn--block" href="${getBotUrl()}" target="_blank" rel="noopener">Получить аудиопослание в Telegram</a>
            `;
            const link = ctaCard.querySelector('a');
            if (link) link.addEventListener('click', () => trackTgClick('web_ritual_tg_click'));
            actions.appendChild(ctaCard);
        }

        const syncVisibility = () => {
            const audioShown = audioBtn.style.display && audioBtn.style.display !== 'none';
            const ritualOpen = stage.style.display !== 'none';
            ctaCard.style.display = (audioShown && ritualOpen) ? 'block' : 'none';
            notifyParentHeight();
        };

        if (typeof MutationObserver === 'function') {
            const mo = new MutationObserver(syncVisibility);
            mo.observe(audioBtn, { attributes: true, attributeFilter: ['style'] });
            mo.observe(stage, { attributes: true, attributeFilter: ['style'] });
        }
        syncVisibility();
    }

    // Страховка открытия карты внутри iframe: убираем залипание opacity:0 / visibility:hidden от WAAPI proxy
    function initCardRitualGuard() {
        const stage = document.getElementById('cardDrawStage');
        const card = document.getElementById('mysticCard');
        if (!stage) return;

        let guardTimer = null;
        const scheduleEnsure = () => {
            if (stage.style.display === 'none') return;
            clearTimeout(guardTimer);
            guardTimer = setTimeout(() => {
                if (stage.style.display === 'none') return;
                stage.style.opacity = '1';
                if (card) card.style.visibility = 'visible';
                document.querySelectorAll('.cd-card-zoom-proxy').forEach(el => el.remove());
                notifyParentHeight();
            }, 560);
        };

        if (typeof MutationObserver === 'function') {
            const mo = new MutationObserver(scheduleEnsure);
            mo.observe(stage, { attributes: true, attributeFilter: ['style'] });
        }
    }

    // Просмотр уже открытой карты дня (вместо перехода в отключённую коллекцию / аудио)
    function initAwakeCardViewer() {
        const deck = document.getElementById('cdTodayAwakeDeck');
        const thumb = document.getElementById('cdTodayCardThumb');
        const actions = document.querySelector('#cdTodayAwakeState .cd-today-card-actions');
        if (!deck || !thumb) return;

        let lightbox = document.getElementById('webCardLightbox');
        if (!lightbox) {
            lightbox = document.createElement('div');
            lightbox.id = 'webCardLightbox';
            lightbox.className = 'web-card-lightbox';
            lightbox.setAttribute('role', 'dialog');
            lightbox.setAttribute('aria-modal', 'true');
            lightbox.innerHTML = `
                <div class="web-card-lightbox-inner">
                    <img id="webCardLightboxImg" class="web-card-lightbox-img" src="" alt="Ваша карта дня">
                    <div class="web-tg-bridge-card web-card-lightbox-tg">
                        <p class="web-tg-bridge-title">Продолжить практику в Telegram</p>
                        <p class="web-tg-bridge-text">Карта — это первый шаг. Аудиопослание к ней и полная практика ждут вас в Telegram.</p>
                        <a class="cd-btn cd-btn--primary cd-btn--block" href="${getBotUrl()}" target="_blank" rel="noopener">Получить аудиопослание в Telegram</a>
                    </div>
                    <button type="button" class="cd-btn cd-btn--secondary cd-btn--block" id="webCardLightboxClose">Закрыть</button>
                </div>
            `;
            const lightboxTgLink = lightbox.querySelector('a');
            if (lightboxTgLink) lightboxTgLink.addEventListener('click', () => trackTgClick('web_lightbox_tg_click'));
            document.body.appendChild(lightbox);
            lightbox.addEventListener('click', (e) => {
                if (e.target === lightbox || e.target.id === 'webCardLightboxClose') {
                    lightbox.classList.remove('is-open');
                }
            });
        }

        const openLightbox = (e) => {
            if (e) {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
            }
            const img = document.getElementById('webCardLightboxImg');
            if (img && thumb.getAttribute('src')) {
                img.src = thumb.getAttribute('src');
            }
            lightbox.classList.add('is-open');
        };

        deck.addEventListener('click', openLightbox, true);

        if (actions && !document.getElementById('webViewTodayCardBtn')) {
            const viewBtn = document.createElement('button');
            viewBtn.type = 'button';
            viewBtn.id = 'webViewTodayCardBtn';
            viewBtn.className = 'cd-btn cd-btn--primary cd-btn--block';
            viewBtn.textContent = 'Открыть карту';
            viewBtn.addEventListener('click', openLightbox);
            actions.prepend(viewBtn);
        }

        if (actions && !document.getElementById('webTodayTgAudioBtn')) {
            const tgAudioBtn = document.createElement('a');
            tgAudioBtn.id = 'webTodayTgAudioBtn';
            tgAudioBtn.className = 'cd-btn cd-btn--secondary cd-btn--block web-tg-action-btn';
            tgAudioBtn.href = getBotUrl();
            tgAudioBtn.target = '_blank';
            tgAudioBtn.rel = 'noopener';
            tgAudioBtn.textContent = 'Аудиопослание в Telegram';
            tgAudioBtn.addEventListener('click', () => trackTgClick('web_today_tg_click'));
            const viewBtn = document.getElementById('webViewTodayCardBtn');
            if (viewBtn && viewBtn.parentNode === actions) {
                viewBtn.insertAdjacentElement('afterend', tgAudioBtn);
            } else {
                actions.appendChild(tgAudioBtn);
            }
        }
    }

    // Виджет «Слово Джамили» / анонс события (в вебе eventPopup.js не подключён)
    function initEventTile() {
        const tile = document.getElementById('cooldownEventWidget');
        if (!tile) return;

        const cfg = typeof EVENT_CONFIG !== 'undefined' ? EVENT_CONFIG : {};
        const eventTs = cfg.date ? new Date(cfg.date).getTime() : NaN;
        const hasEvent = Boolean(cfg.isActive) && Number.isFinite(eventTs) && eventTs >= Date.now();
        const targetUrl = hasEvent
            ? (cfg.registrationLink || cfg.channelLink || 'https://t.me/djamiliakha')
            : (cfg.channelLink || 'https://t.me/djamiliakha');

        tile.dataset.mode = hasEvent ? 'event' : 'channel';
        const eyebrowEl = document.getElementById('cdEventEyebrow');
        const titleEl = document.getElementById('cdEventTitle');
        const subEl = document.getElementById('cdEventSub');
        if (hasEvent) {
            if (eyebrowEl) eyebrowEl.textContent = cfg.widgetEyebrow || 'Анонс';
            if (titleEl) titleEl.textContent = cfg.widgetTitle || cfg.title || 'Событие';
            if (subEl && cfg.widgetDatePrefix) {
                const dateLabel = new Intl.DateTimeFormat('ru-RU', {
                    timeZone: 'Europe/Moscow',
                    day: 'numeric',
                    month: 'long'
                }).format(new Date(eventTs));
                subEl.textContent = `${cfg.widgetDatePrefix} ${dateLabel}`;
            }
        } else {
            if (eyebrowEl) eyebrowEl.textContent = cfg.channelEyebrow || 'Telegram-канал';
            if (titleEl) titleEl.textContent = cfg.channelTitle || 'Слово Джамили';
            if (subEl) subEl.textContent = cfg.channelSubtitle || 'Мысли и послания в канале';
        }

        const openTile = (e) => {
            if (e) e.preventDefault();
            try {
                if (typeof window.trackGoal === 'function') {
                    window.trackGoal(hasEvent ? 'event_tile_click' : 'channel_tile_click');
                }
            } catch (_) {}
            window.open(targetUrl, '_blank', 'noopener');
        };

        tile.addEventListener('click', openTile);
        tile.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                openTile(e);
            }
        });
    }

    function initGuestGates() {
        if (!IS_GUEST) return;
        const gatedIds = [
            'cooldownCelestialFullCard',
            'cooldownMoonWidget',
            'cooldownHoroscopeWidget',
            'cooldownVideoWidget'
        ];
        gatedIds.forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                requestRegister();
            }, true);
        });
    }

    function initHeightSync() {
        notifyParentScreen(true);
        notifyParentHeight();
        window.addEventListener('resize', notifyParentHeight);
        const target = document.body;
        if (typeof MutationObserver === 'function') {
            const mo = new MutationObserver(() => setTimeout(notifyParentHeight, 60));
            mo.observe(target, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
        }
        setTimeout(notifyParentHeight, 400);
        setTimeout(notifyParentHeight, 1200);
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.body.classList.add(IS_GUEST ? 'web-mode-guest' : 'web-mode-user');
        mountTelegramBridge();
        initRitualTelegramCta();
        initEventTile();
        initCardRitualGuard();
        initAwakeCardViewer();
        initGuestGates();
        initHeightSync();
    });
})();
