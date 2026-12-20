document.addEventListener('DOMContentLoaded', () => {
    if (typeof EVENT_CONFIG === 'undefined') return;

    // Ключ хранения не зависит от часового пояса в дате («+03:00» отбрасывается), чтобы не сбрасывать старые отметки
    const getEventKey = (baseKey) => `${baseKey}_${String(EVENT_CONFIG.date).replace(/(Z|[+-]\d{2}:\d{2})$/, '')}`;

    const eventDate = new Date(EVENT_CONFIG.date).getTime();
    const nowMs = new Date().getTime();

    // Правая плитка главного экрана: анонс эфира, а если событий нет (или оно прошло) — вход в Telegram-канал
    const eventTile = document.getElementById('cooldownEventWidget');
    const hasUpcomingEvent = Boolean(EVENT_CONFIG.isActive) && !isNaN(eventDate) && eventDate - nowMs >= 0;
    const channelLink = EVENT_CONFIG.channelLink || 'https://t.me/djamiliakha';

    function setEventTileMode(isEvent) {
        if (!eventTile) return;
        eventTile.dataset.mode = isEvent ? 'event' : 'channel';
        if (isEvent) return;
        const eyebrowEl = document.getElementById('cdEventEyebrow');
        const titleEl = document.getElementById('cdEventTitle');
        const subEl = document.getElementById('cdEventSub');
        if (eyebrowEl) eyebrowEl.innerText = EVENT_CONFIG.channelEyebrow || 'Telegram-канал';
        if (titleEl) titleEl.innerText = EVENT_CONFIG.channelTitle || 'Слово Джамили';
        if (subEl) subEl.innerText = EVENT_CONFIG.channelSubtitle || 'Мысли и послания в канале';
    }

    function trackTileGoal(goal) {
        try {
            if (typeof window.trackGoal === 'function') window.trackGoal(goal);
        } catch (_) {}
    }

    function activateEventTile() {
        const tg = window.Telegram?.WebApp;
        tg?.HapticFeedback?.impactOccurred('light');
        if (eventTile.dataset.mode === 'channel') {
            trackTileGoal('channel_tile_click');
            if (tg?.openTelegramLink) tg.openTelegramLink(channelLink);
            else window.open(channelLink, '_blank');
            return;
        }
        trackTileGoal('event_banner_click');
        if (typeof window.openEventPromoModal === 'function') window.openEventPromoModal();
    }

    if (eventTile) {
        setEventTileMode(hasUpcomingEvent);
        eventTile.addEventListener('click', activateEventTile);
        eventTile.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                activateEventTile();
            }
        });
    }

    if (!EVENT_CONFIG.isActive) return;
    if (eventDate - nowMs < 0) return;

    const style = document.createElement('style');
    style.innerHTML = `
        .event-timer-btn {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            width: 100%;
            max-width: 300px;
            margin: 12px auto;
            padding: 12px 15px;
            background: linear-gradient(135deg, #f0e4f7, #e3d3f2);
            border: 1.5px solid #bba0d6;
            border-radius: 12px;
            color: #31223b;
            cursor: pointer;
            box-shadow: 0 4px 15px rgba(187, 160, 214, 0.3);
            transition: all 0.3s ease;
            box-sizing: border-box;
        }
        .event-timer-btn:active {
            transform: scale(0.96);
        }
        .event-timer-title {
            font-family: 'Montserrat', sans-serif;
            font-size: 0.72rem;
            color: #725687;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.8px;
            margin-bottom: 2px;
            text-align: center;
        }
        .event-timer-countdown {
            font-family: 'Cormorant Garamond', serif;
            font-size: 1.25rem;
            color: #4a2868;
            font-weight: 700;
            text-align: center;
        }
        
        /* Модальное окно с учётом Safe Area системных кнопок Telegram */
        .event-modal-overlay {
            position: fixed; 
            top: 0; left: 0; width: 100%; height: 100%;
            height: 100dvh;
            background: rgba(246, 240, 250, 0.95); 
            z-index: 10000;
            display: flex; 
            align-items: flex-start;
            justify-content: center;
            padding-top: calc(var(--tg-safe-top, 0px) + 14px);
            padding-bottom: max(20px, calc(var(--tg-safe-bottom, 0px) + 16px));
            padding-left: max(15px, calc(var(--tg-safe-left, 0px) + 15px));
            padding-right: max(15px, calc(var(--tg-safe-right, 0px) + 15px));
            box-sizing: border-box;
            overflow-y: auto;
            -webkit-overflow-scrolling: touch;
            opacity: 0; visibility: hidden; transition: 0.3s ease;
        }
        .event-modal-overlay.active { opacity: 1; visibility: visible; }
        .event-modal-content {
            background: #fff; width: 100%; max-width: 380px;
            border-radius: 16px; border: 1px solid #d3bce6;
            box-shadow: 0 10px 30px rgba(156, 122, 187, 0.2); 
            position: relative; 
            overflow: hidden; 
            text-align: center;
            margin: auto 0;
            box-sizing: border-box;
        }
        /* Контрастная круглая кнопка закрытия */
        .event-close-btn {
            position: absolute; 
            top: 12px; 
            right: 12px;
            width: 34px;
            height: 34px;
            border-radius: 50%;
            background: rgba(49, 34, 59, 0.55);
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
            color: #fff;
            border: 1px solid rgba(255, 255, 255, 0.4);
            font-size: 22px; 
            cursor: pointer; 
            display: flex;
            align-items: center;
            justify-content: center;
            line-height: 1;
            z-index: 10;
            transition: transform 0.2s, background 0.2s;
        }
        .event-close-btn:active {
            transform: scale(0.92);
            background: rgba(49, 34, 59, 0.75);
        }
        .event-banner-wrap {
            width: 100%;
            padding-top: 100%;
            position: relative;
            overflow: hidden;
            background: #f6f0fa;
        }
        .event-banner-img {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
        }
        .event-body { padding: 20px; }
        .event-title { font-family: 'Cormorant Garamond', serif; font-size: 1.5rem; color: #9c7abb; margin-bottom: 10px; }
        .event-desc { font-size: 0.9rem; color: #4a3b52; line-height: 1.5; margin-bottom: 15px; }
        .event-warning { font-size: 0.78rem; color: #b33939; font-weight: 600; margin-bottom: 12px; display: block; line-height: 1.35; }
        .event-promo-box {
            background: linear-gradient(135deg, rgba(211, 188, 230, 0.3), rgba(240, 228, 247, 0.5));
            border: 2px dashed #9c7abb;
            padding: 12px;
            border-radius: 10px;
            font-family: 'Montserrat', sans-serif;
            font-weight: 700;
            font-size: 1.25rem;
            color: #31223b;
            margin: 15px 0;
            letter-spacing: 2px;
            user-select: all;
        }
        .event-reward-timer-box {
            font-size: 0.85rem;
            color: #b33939;
            font-weight: 600;
            margin-bottom: 15px;
        }
        .event-reward-timer-val {
            font-family: 'Cormorant Garamond', serif;
            font-size: 1.15rem;
            font-weight: 700;
        }
        .event-dismiss-link {
            background: none;
            border: none;
            color: #8a7a94;
            font-family: 'Montserrat', sans-serif;
            font-size: 0.85rem;
            text-decoration: underline;
            text-underline-offset: 3px;
            margin-top: 14px;
            cursor: pointer;
            padding: 8px;
            display: inline-block;
            transition: color 0.2s;
        }
        .event-dismiss-link:active {
            color: #4a3b52;
        }
        @keyframes urgentBlink {
            0%, 100% { opacity: 1; color: #ff4d4d; transform: scale(1); }
            50% { opacity: 0.6; color: #9c7abb; transform: scale(0.98); }
        }
        .timer-urgent {
            animation: urgentBlink 1.5s infinite ease-in-out !important;
            color: #ff4d4d !important;
            font-weight: 700;
        }
        .urgent-text {
            color: #ff4d4d;
            font-weight: bold;
            margin-bottom: 5px;
            font-size: 1.1rem;
        }
    `;
    document.head.appendChild(style);

    let timerBanner = document.getElementById('eventFloatingTimer');
    if (!timerBanner) {
        timerBanner = document.createElement('button');
        timerBanner.className = 'action-btn share-btn event-timer-btn';
        timerBanner.id = 'eventFloatingTimer';
        timerBanner.style.display = 'none';
        timerBanner.innerHTML = `
            <span class="event-timer-title">До медитации осталось:</span>
            <span class="event-timer-countdown" id="eventCountdownText">Считаем...</span>
        `;
        const drawCardBtn = document.getElementById('drawCardBtn');
        if (drawCardBtn && drawCardBtn.parentNode) {
            drawCardBtn.parentNode.insertBefore(timerBanner, drawCardBtn.nextSibling);
        }
    }

    const eventContainer = document.createElement('div');
    eventContainer.innerHTML = `
        <div class="event-modal-overlay" id="eventPromoModal">
            <div class="event-modal-content">
                <button class="event-close-btn" id="closeEventModal" aria-label="Закрыть">&times;</button>
                <div class="event-banner-wrap">
                    <img src="${EVENT_CONFIG.imagePath}" id="eventModalImg" alt="Анонс" class="event-banner-img">
                </div>
                
                <div class="event-body">
                    <!-- Шаг 1: Инвайт -->
                    <div id="eventStep1">
                        <h3 class="event-title">${EVENT_CONFIG.title}</h3>
                        <p class="event-desc">${EVENT_CONFIG.description || 'Поделись приглашением с близкой подругой. Вы обе получите промокод на скидку для участия! ✨'}</p>
                        ${EVENT_CONFIG.warningText ? `<span class="event-warning">${EVENT_CONFIG.warningText}</span>` : ''}
                        <button class="action-btn" id="eventShareBtn">${EVENT_CONFIG.shareButtonText || 'Отправить приглашение 💌'}</button>
                        <button class="action-btn share-btn" id="eventDirectRegisterBtn" style="margin-top: 10px;">${EVENT_CONFIG.directButtonText || 'Подробнее о медитации'}</button>
                        <div>
                            <button class="event-dismiss-link" id="dismissEventModalBtn">Вернуться к посланию дня</button>
                        </div>
                    </div>

                    <!-- Шаг 2: Персональная награда -->
                    <div id="eventStep2" style="display: none;">
                        <h3 class="event-title" style="font-size: 1.35rem;">Твой подарок разблокирован! ✨</h3>
                        <p class="event-desc" id="eventStep2Desc">Твой персональный промокод на скидку:</p>
                        <div class="event-promo-box" id="senderPromoDisplay">...</div>
                        <div class="event-reward-timer-box" id="eventRewardTimerBox">
                            Скидка сгорит через: <span class="event-reward-timer-val" id="rewardTimer">23:59:59</span>
                        </div>
                        <button class="action-btn" id="eventApplyPromoBtn">Скопировать и применить</button>
                        <div>
                            <button class="event-dismiss-link" id="dismissEventStep2Btn">Вернуться к посланию дня</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(eventContainer);

    const countdownText = document.getElementById('eventCountdownText');
    const floatingTitleEl = document.getElementById('eventFloatingTitle');
    const cooldownEventWidget = document.getElementById('cooldownEventWidget');
    const cdEventEyebrow = document.getElementById('cdEventEyebrow');
    const cdEventDateBadge = document.getElementById('cdEventDateBadge');
    const cdEventTitle = document.getElementById('cdEventTitle');
    const cdEventSub = document.getElementById('cdEventSub');
    const modal = document.getElementById('eventPromoModal');
    const closeEventModal = document.getElementById('closeEventModal');
    const dismissEventModalBtn = document.getElementById('dismissEventModalBtn');
    const dismissEventStep2Btn = document.getElementById('dismissEventStep2Btn');
    const step1 = document.getElementById('eventStep1');
    const step2 = document.getElementById('eventStep2');
    const step2Desc = document.getElementById('eventStep2Desc');
    const shareBtn = document.getElementById('eventShareBtn');
    const directRegBtn = document.getElementById('eventDirectRegisterBtn');
    const applyPromoBtn = document.getElementById('eventApplyPromoBtn');
    const promoDisplay = document.getElementById('senderPromoDisplay');
    const rewardTimer = document.getElementById('rewardTimer');
    const rewardTimerBox = document.getElementById('eventRewardTimerBox');

    let currentSenderPromo = localStorage.getItem(getEventKey('event_sender_promo')) || '';
    let fomoInterval = null;

    const dailyTab = document.getElementById('daily');
    const step1Card = document.getElementById('step1-card');
    const cardDrawStage = document.getElementById('cardDrawStage');
    const cooldownDashboard = document.getElementById('cooldownDashboard');
    const mysticCard = document.getElementById('mysticCard');
    const drawCardBtn = document.getElementById('drawCardBtn');
    const openAudioFromCardBtn = document.getElementById('openAudioFromCardBtn');
    const nextToAudioBtn = document.getElementById('nextToAudioBtn');
    const shareCardBtn = document.getElementById('shareCardBtn');
    const videoModal = document.getElementById('videoModal');
    const shareOptionsModal = document.getElementById('shareOptionsModal');

    const monthsGenitive = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
    // Дата события всегда считается по Москве (UTC+3), независимо от часового пояса телефона
    const mskObj = new Date(eventDate + 3 * 60 * 60 * 1000);
    const staticDateStr = !isNaN(mskObj.getTime())
        ? `${mskObj.getUTCDate()} ${monthsGenitive[mskObj.getUTCMonth()]}`
        : '';

    function getDaysWord(n) {
        const abs = Math.abs(n) % 100;
        const last = abs % 10;
        if (abs >= 11 && abs <= 19) return 'дней';
        if (last === 1) return 'день';
        if (last >= 2 && last <= 4) return 'дня';
        return 'дней';
    }

    function isDailyTabActive() {
        return Boolean(dailyTab && dailyTab.classList.contains('active'));
    }

    function isInitialCardState() {
        if (window.isCardDrawing) return false;
        if (!step1Card || step1Card.style.display === 'none') return false;
        if (cooldownDashboard && cooldownDashboard.style.display !== 'none') return false;
        if (cardDrawStage && cardDrawStage.style.display === 'none') return false;
        if (mysticCard && mysticCard.classList.contains('flipped')) return false;
        if (drawCardBtn && drawCardBtn.style.display === 'none') return false;
        if (openAudioFromCardBtn && openAudioFromCardBtn.style.display && openAudioFromCardBtn.style.display !== 'none') return false;
        if (nextToAudioBtn && nextToAudioBtn.style.display && nextToAudioBtn.style.display !== 'none') return false;
        if (shareCardBtn && shareCardBtn.style.display && shareCardBtn.style.display !== 'none') return false;

        const isModalActive = Boolean(
            (videoModal && videoModal.classList.contains('active')) ||
            (shareOptionsModal && shareOptionsModal.classList.contains('active')) ||
            (modal && modal.classList.contains('active'))
        );
        if (isModalActive) return false;

        return true;
    }

    function updateTimer() {
        const distance = eventDate - new Date().getTime();
        if (distance < 0) {
            if (timerBanner) timerBanner.style.display = 'none';
            setEventTileMode(false);
            return;
        }

        const days = Math.floor(distance / (1000 * 60 * 60 * 24));
        const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));

        const isRecording = /^ЗАПИСЬ ЭФИРА/i.test((EVENT_CONFIG.title || '').trim());
        const cleanTitle = (EVENT_CONFIG.title || 'Медитация и практика').replace(/^ЗАПИСЬ ЭФИРА\.?\s*/i, '').trim();

        let conciseRemain = '';
        if (days > 0) {
            conciseRemain = `через ${days} ${getDaysWord(days)}`;
        } else if (hours > 0) {
            conciseRemain = `сегодня через ${hours} ч.`;
        } else {
            conciseRemain = `через ${Math.max(1, minutes)} мин.`;
        }

        const badgeText = staticDateStr ? `${staticDateStr} • ${conciseRemain}` : conciseRemain;

        // 1. Компактная кнопка таймера на экране ритуала карты больше не показывается:
        // анонс эфира всегда доступен на главном экране «Пространство дня» (виджет ниже).
        if (timerBanner) {
            timerBanner.style.display = 'none';
            if (floatingTitleEl) {
                floatingTitleEl.innerText = isRecording ? '✨ Запись открытого эфира' : `✨ Медитация • ${staticDateStr}`;
            }
            if (countdownText) {
                countdownText.innerText = isRecording ? 'Смотреть ➔' : `через ${days > 0 ? `${days} ${getDaysWord(days)}` : `${hours} ч.`} ➔`;
            }
        }

        // 2. Обновление анонса эфира в едином виджете на главном экране (тексты — из eventConfig.js)
        if (cooldownEventWidget) {
            setEventTileMode(true);
            if (cdEventEyebrow) {
                cdEventEyebrow.innerText = EVENT_CONFIG.widgetEyebrow || 'Открытый эфир';
            }
            if (cdEventDateBadge) {
                cdEventDateBadge.style.display = 'none';
            }
            if (cdEventTitle) {
                cdEventTitle.innerText = EVENT_CONFIG.widgetTitle || cleanTitle;
            }
            if (cdEventSub) {
                cdEventSub.innerText = isRecording
                    ? 'Запись эфира доступна'
                    : `${EVENT_CONFIG.widgetDatePrefix || 'Начало'} ${staticDateStr}`;
            }
        }
    }

    window.updateEventTimer = updateTimer;
    window.hideEventTimer = () => {
        if (timerBanner) timerBanner.style.display = 'none';
    };

    updateTimer();
    setInterval(updateTimer, 15000);

    // Управление модальным окном и нативной кнопкой BackButton Telegram
    function openModal() { 
        if (modal) modal.classList.add('active'); 
        if (typeof window.syncTelegramBackButton === 'function') {
            window.syncTelegramBackButton();
            return;
        }
        const tg = window.Telegram?.WebApp;
        if (tg?.BackButton) {
            try {
                tg.BackButton.show();
                tg.BackButton.onClick(closeModal);
            } catch (_) {}
        }
    }
    window.openEventPromoModal = openModal;

    function closeModal() { 
        if (modal) modal.classList.remove('active'); 
        if (typeof window.syncTelegramBackButton === 'function') {
            window.syncTelegramBackButton();
            return;
        }
        const tg = window.Telegram?.WebApp;
        if (tg?.BackButton) {
            try {
                tg.BackButton.offClick(closeModal);
                tg.BackButton.hide();
            } catch (_) {}
        }
    }
    window.closeEventPromoModal = closeModal;

    if (closeEventModal) closeEventModal.addEventListener('click', closeModal);
    if (dismissEventModalBtn) dismissEventModalBtn.addEventListener('click', closeModal);
    if (dismissEventStep2Btn) dismissEventStep2Btn.addEventListener('click', closeModal);

    if (timerBanner) {
        timerBanner.addEventListener('click', () => {
            window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
            trackEventGoal('event_banner_click');
            openModal();
        });
    }
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
    }

    function startFomoTimer(initialRemainingSeconds) {
        if (fomoInterval) clearInterval(fomoInterval);
        let remain = initialRemainingSeconds;
        function tick() {
            if (remain <= 0) {
                clearInterval(fomoInterval);
                if (rewardTimer) rewardTimer.innerText = '00:00:00';
                localStorage.removeItem(getEventKey('event_share_clicked_time'));
                if (timerBanner) timerBanner.style.display = 'none';
                closeModal();
                return;
            }
            const h = Math.floor(remain / 3600).toString().padStart(2, '0');
            const m = Math.floor((remain % 3600) / 60).toString().padStart(2, '0');
            const s = (remain % 60).toString().padStart(2, '0');
            if (rewardTimer) rewardTimer.innerText = `${h}:${m}:${s}`;
            remain--;
        }
        tick();
        fomoInterval = setInterval(tick, 1000);
    }

    function showStep2(promoCode, remainingSeconds = null) {
        currentSenderPromo = promoCode;
        const desc = step2Desc;
        const timerBox = rewardTimerBox;
        if (step1) step1.style.display = 'none';
        if (step2) step2.style.display = 'block';
        if (step2Desc) step2Desc.innerText = 'Твой персональный промокод на скидку:';
        if (promoDisplay) {
            promoDisplay.style.display = 'block';
            promoDisplay.innerText = currentSenderPromo;
        }
        if (rewardTimerBox) rewardTimerBox.style.display = 'block';
        if (applyPromoBtn) applyPromoBtn.style.display = 'block';

        const clickedTimeVal = localStorage.getItem(getEventKey('event_share_clicked_time')) || localStorage.getItem('event_share_clicked_time');
        const currentRemaining = remainingSeconds !== null ? remainingSeconds : ((24 * 3600) - Math.floor((new Date().getTime() - (parseInt(clickedTimeVal) || new Date().getTime())) / 1000));
        
        if (currentRemaining > 0 && currentRemaining <= (3 * 3600) && timerBox) {
            if (desc) desc.innerHTML = '<div class="urgent-text">Осталось совсем мало времени! Применяй промокод!</div>Твой персональный промокод на скидку 15%:';
            timerBox.classList.add('timer-urgent');
        } else if (timerBox) {
            timerBox.classList.remove('timer-urgent');
        }

        if (currentRemaining > 0) {
            startFomoTimer(currentRemaining);
        } else {
            localStorage.removeItem(getEventKey('event_share_clicked_time'));
            localStorage.removeItem('event_share_clicked_time');
            if (step1) step1.style.display = 'block';
            if (step2) step2.style.display = 'none';
        }
    }

    function showStep2Error() {
        if (fomoInterval) clearInterval(fomoInterval);
        if (step1) step1.style.display = 'none';
        if (step2) step2.style.display = 'block';
        if (step2Desc) step2Desc.innerText = 'Извините, сервис временно недоступен, обратитесь позже.';
        if (promoDisplay) promoDisplay.style.display = 'none';
        if (rewardTimerBox) rewardTimerBox.style.display = 'none';
        if (applyPromoBtn) applyPromoBtn.style.display = 'none';
        
        localStorage.removeItem(getEventKey('event_share_clicked_time'));
        localStorage.removeItem('event_share_clicked_time');
        localStorage.removeItem(getEventKey('event_sender_promo'));
        localStorage.removeItem('event_sender_promo');
    }

    // Восстановление состояния при загрузке страницы
    const savedShareTime = localStorage.getItem(getEventKey('event_share_clicked_time')) || localStorage.getItem('event_share_clicked_time');
    const isPromoClaimed = (localStorage.getItem(getEventKey('event_promo_claimed')) || localStorage.getItem('event_promo_claimed')) === 'true';
    const savedPromo = localStorage.getItem(getEventKey('event_sender_promo')) || localStorage.getItem('event_sender_promo');

    if (EVENT_CONFIG.isPromoActive && savedShareTime && savedPromo) {
        const secondsPassed = Math.floor((nowMs - parseInt(savedShareTime)) / 1000);
        const remainingSeconds = (24 * 3600) - secondsPassed;

        if (remainingSeconds > 0) {
            if (!isPromoClaimed) {
                let showCount = parseInt(localStorage.getItem(getEventKey('event_promo_auto_shown_count')) || localStorage.getItem('event_promo_auto_shown_count') || '0');
                
                if (showCount === 0) {
                    if (window.Telegram?.WebApp?.expand) window.Telegram.WebApp.expand();
                    setTimeout(openModal, 500);
                    localStorage.setItem(getEventKey('event_promo_auto_shown_count'), '1');
                    localStorage.setItem('event_promo_auto_shown_count', '1');
                } else if (showCount === 1 && remainingSeconds <= (3 * 3600)) {
                    if (window.Telegram?.WebApp?.expand) window.Telegram.WebApp.expand();
                    setTimeout(openModal, 500);
                    localStorage.setItem(getEventKey('event_promo_auto_shown_count'), '2');
                    localStorage.setItem('event_promo_auto_shown_count', '2');
                }
            }
            
            showStep2(savedPromo, remainingSeconds);
        } else {
            localStorage.removeItem(getEventKey('event_share_clicked_time'));
            localStorage.removeItem('event_share_clicked_time');
            localStorage.removeItem(getEventKey('event_promo_auto_shown_count'));
            localStorage.removeItem('event_promo_auto_shown_count');
            localStorage.removeItem(getEventKey('event_sender_promo'));
            localStorage.removeItem('event_sender_promo');
        }
    } else if (savedShareTime && !savedPromo) {
        localStorage.removeItem(getEventKey('event_share_clicked_time'));
        localStorage.removeItem('event_share_clicked_time');
        localStorage.removeItem(getEventKey('event_promo_auto_shown_count'));
        localStorage.removeItem('event_promo_auto_shown_count');
    }

    if (!EVENT_CONFIG.isPromoActive || (!isPromoClaimed && !savedShareTime)) {
        // Окно открывается само два раза: накануне и в день события (по московскому календарю).
        // Показываем строго в очередь: если уже открыт подарок на ёлку, другое модальное окно или идёт практика — ждём.
        const mskDayNumber = (ms) => Math.floor((ms + 3 * 60 * 60 * 1000) / 86400000);
        const daysLeft = mskDayNumber(eventDate) - mskDayNumber(nowMs);
        const eveKey = getEventKey('event_popup_eve');
        const dayKey = getEventKey('event_popup_day');

        const isBusyForAutoPopup = () => {
            if (window.isCardDrawing) return true;
            if (document.querySelector('#holidayGreetingModal.is-open, #holidayGreetingModal.is-hanging, .modal.active, #mrichOverlay')) return true;
            const sheet = document.getElementById('sacredBottomSheet');
            if (sheet && !sheet.classList.contains('hidden')) return true;
            const stage = document.getElementById('cardDrawStage');
            if (stage && window.getComputedStyle(stage).display !== 'none') return true;
            const step2El = document.getElementById('step2-audio');
            if (step2El && window.getComputedStyle(step2El).display !== 'none') return true;
            const step3El = document.getElementById('step3-video');
            if (step3El && window.getComputedStyle(step3El).display !== 'none') return true;
            return false;
        };

        const scheduleAutoPopup = (flagKey, delayMs) => {
            const tryOpen = () => {
                if (localStorage.getItem(flagKey)) return;
                if (isBusyForAutoPopup()) {
                    setTimeout(tryOpen, 1500);
                    return;
                }
                localStorage.setItem(flagKey, 'true');
                openModal();
            };
            setTimeout(tryOpen, delayMs);
        };

        if (daysLeft === 1 && !localStorage.getItem(eveKey)) {
            scheduleAutoPopup(eveKey, 2000);
        } else if (daysLeft === 0 && !localStorage.getItem(dayKey)) {
            scheduleAutoPopup(dayKey, 2000);
        }
    }

    let activeSenderId = null;

    function getSenderId() {
        const tgId = window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
        if (tgId) return String(tgId);
        if (!activeSenderId) {
            activeSenderId = String(Math.floor(Math.random() * 1000000000));
        }
        return activeSenderId;
    }

    if (directRegBtn) {
        directRegBtn.addEventListener('click', () => {
            window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
            trackEventGoal('event_watch_click');
            openLinkSafe(EVENT_CONFIG.registrationLink);
        });
    }

    if (shareBtn) {
        shareBtn.addEventListener('click', () => {
            window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('medium');
            trackEventGoal('event_share_click');
            trackEventGoal('share_any', { method: 'event' });
            const senderId = getSenderId();
            const directLinkWithPromo = (EVENT_CONFIG.isPromoActive && EVENT_CONFIG.promoReceiver)
                ? `${EVENT_CONFIG.registrationLink}?promo=${EVENT_CONFIG.promoReceiver}`
                : EVENT_CONFIG.registrationLink;
            
            let shareText = '';
            if (EVENT_CONFIG.shareMessage) {
                shareText = EVENT_CONFIG.shareMessage
                    .replace(/\{title\}/g, EVENT_CONFIG.title || '')
                    .replace(/\{promo\}/g, EVENT_CONFIG.promoReceiver || '');

                if (shareText.includes('{link}')) {
                    shareText = shareText.replace(/\{link\}/g, directLinkWithPromo);
                } else {
                    shareText = `${shareText}\n\nСсылка для участия: ${directLinkWithPromo}`;
                }
            } else {
                shareText = `Привет! Увидела анонс медитации «${EVENT_CONFIG.title}» и сразу подумала о тебе ✨\nДержи от меня тёплый подарок — промокод на скидку ${EVENT_CONFIG.promoReceiver} на первое участие.\nСсылка для участия: ${directLinkWithPromo}\n\nЕсли сейчас откликается — присоединяйся, пойдём вместе! А если знаешь, кому это тоже принесёт ресурс, смело делись с ними. 💫`;
            }
            
            const shareUrl = `https://t.me/share/url?url=&text=${encodeURIComponent(shareText)}`;
            
            openLinkSafe(shareUrl, true);
            if (window.Telegram?.WebApp?.expand) {
                window.Telegram.WebApp.expand();
            }

            if (!EVENT_CONFIG.isPromoActive) {
                // Промокоды отключены: закрываем модальное окно и не делаем запрос к таблице
                closeModal();
                return;
            }

            if (step1) step1.style.display = 'none';
            if (step2) step2.style.display = 'block';
            if (step2Desc) step2Desc.innerText = 'Получаем твой персональный промокод...';
            if (promoDisplay) {
                promoDisplay.style.display = 'block';
                promoDisplay.innerText = '...';
            }
            if (rewardTimerBox) rewardTimerBox.style.display = 'none';
            if (applyPromoBtn) applyPromoBtn.style.display = 'none';

            if (EVENT_CONFIG.appsScriptUrl) {
                fetch(EVENT_CONFIG.appsScriptUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: JSON.stringify({ userId: senderId })
                })
                .then(res => res.json())
                .then(data => {
                    if (data && data.status === 'success' && data.promo) {
                        localStorage.setItem(getEventKey('event_share_clicked_time'), new Date().getTime().toString());
                        localStorage.setItem(getEventKey('event_sender_promo'), data.promo);
                        showStep2(data.promo);
                    } else {
                        showStep2Error();
                    }
                })
                .catch(err => {
                    console.warn('Google Apps Script fetch error:', err);
                    showStep2Error();
                });
            } else {
                showStep2Error();
            }
        });
    }

    if (applyPromoBtn) {
        applyPromoBtn.addEventListener('click', () => {
            const promoToApply = currentSenderPromo || localStorage.getItem(getEventKey('event_sender_promo')) || '';
            if (!promoToApply) return;
            localStorage.setItem(getEventKey('event_promo_claimed'), 'true');

            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(promoToApply)
                    .then(() => {
                        window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
                    })
                    .catch(err => console.log('Clipboard error:', err));
            }

            const applyUrl = `${EVENT_CONFIG.registrationLink}?promo=${encodeURIComponent(promoToApply)}`;
            openLinkSafe(applyUrl);
        });
    }

    // Цели Метрики для анонса события. К каждой цели добавляется название события,
    // чтобы в отчётах разделять разные эфиры и практики.
    function trackEventGoal(goal, extra) {
        try {
            if (typeof window.trackGoal === 'function') {
                const eventTitle = (typeof EVENT_CONFIG !== 'undefined' && EVENT_CONFIG.title) ? EVENT_CONFIG.title : '';
                const params = Object.assign({}, eventTitle ? { event: eventTitle } : null, extra || null);
                window.trackGoal(goal, Object.keys(params).length ? params : undefined);
            }
        } catch (_) {}
    }

    function openLinkSafe(url, isTelegramShare = false) {
        if (window.Telegram && window.Telegram.WebApp) {
            if (isTelegramShare && window.Telegram.WebApp.openTelegramLink) {
                window.Telegram.WebApp.openTelegramLink(url);
            } else if (window.Telegram.WebApp.openLink) {
                window.Telegram.WebApp.openLink(url);
            } else {
                window.open(url, '_blank');
            }
        } else {
            window.open(url, '_blank');
        }
    }
});