// --- ЛИЧНАЯ МАНДАЛА-РАСКРАСКА (этап 2, 14.11.2026; экономика 24.11.2026) ---
// Практика даёт серебряные талисманы: карта (+1), аудио до конца (+1), видео до конца (+1), полный цикл дня (+1).
// Задание мандалы «Поделиться светом» (5 шагов на мандалу): +3 серебряных за шаг и +6 за завершение 5/5.
// 3 серебряных талисмана можно превратить в 1 золотой; «Подарки от Джамили» дают редкие золотые талисманы.
// Хранение: localStorage + Telegram CloudStorage + серверный учёт в Google Apps Script (Economy.js).
(function () {
    'use strict';

    const STATE_KEY = 'mandala_state_v1';
    const CLOUD_KEY = 'mandala_state_v1';
    const VIP_ONLY = true;                              // 24.11.2026: полный режим для VIP
    const LITE_ALPHA_MODE = true;                       // 02.12.2026: открытый Альфа-тест 1-й мандалы для всех (VIP остаётся в полном режиме)
    const ALPHA_RESET_AT = Date.UTC(2026, 11, 2, 15, 0, 0); // 2026-12-02 15:00:00 UTC — единая точка сброса для не-VIP
    const ALPHA_RESET_FLAG = 'alpha_p1_v2';             // флаг одноразового альфа-сброса
    const ALPHA_WELCOME_FLAG = 'alpha_welcome_v1';      // флаг полученного подарка от мастера Джамили
    const WHISPER_KEY_PREFIX = 'mandala_whisper_v1';    // локальный флаг разового «приветственного шёпота» под медальоном
    const ALPHA_WELCOME_SILVER = 6;                     // стартовый подарок: +6 серебряных талисманов
    const ALPHA_WELCOME_GOLD = 2;                       // стартовый подарок: +2 золотых талисмана
    const STATE_V = 3;                                  // 3 — живописные мандалы (области другие, раскраска с нуля)
    const ART_KEYS = ['p1', 'p2', 'p3', 'p4', 'p5'];    // мандала 1..5 → данные window.MANDALA_RICH[ключ]
    const LEVEL_COUNT = ART_KEYS.length;
    const BOT_LINK = 'https://t.me/Djamiliakha_bot?start=go';
    const CONVERT_RATE = 3;                             // 3 серебряных -> 1 золотой
    const EFFECT_COST = 3;                              // 3 золотых за один процедурный эффект на мандалу
    const REPAINT_COST = 9;                             // 9 золотых за полную перерисовку мандалы (без возврата талисманов)
    const EFFECT_PREVIEW_MS = 5000;                     // бесплатная примерка на 5 секунд (1 раз на эффект на мандалу)
    const QUEST_TARGET = 5;                             // шагов задания на каждую мандалу
    const QUEST_STEP_SILVER = 1;                        // +1 серебряный за шаг задания (с кулдауном 24ч ЛС / 48ч сторис)
    const QUEST_BONUS_SILVER = 0;                       // без бонуса за 5/5 (основная награда — в «Круге света» +2 ☀️)
    const GIFT_COOLDOWN_MS = 24 * 3600 * 1000;          // серверный кулдаун 24 ч на подарок в ЛС
    const STORY_COOLDOWN_MS = 48 * 3600 * 1000;         // серверный кулдаун 48 ч на сторис
    const REF_CAP = 30;                                 // потолок оплачиваемых подруг на аккаунт
    const TEST_PACK_SILVER = 30;
    const TEST_PACK_GOLD = 10;
    const LAYER_NAMES = { center: 'Сердце', petals: 'Лепестки', leaves: 'Листья', outer: 'Внешние лепестки', gold: 'Золотые лепестки' };
    const EFFECTS = [
        {
            id: 'goldWave',
            name: 'Живое золото',
            desc: 'Периодическая мягкая световая волна по золотым контурам',
            icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 13c2.5-4 5.5-4 8 0s5.5 4 8 0 2.5-2 2-3"/><path d="M5 7l1.2 2.2L8.5 10 6.2 10.8 5 13l-1.2-2.2L1.5 10l2.3-.8z" fill="currentColor" stroke="none"/></svg>'
        },
        {
            id: 'lightBreath',
            name: 'Дыхание света',
            desc: 'Тёплая сияющая аура в центре в спокойном дыхательном ритме',
            icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor" fill-opacity="0.28"/><circle cx="12" cy="12" r="8.2" stroke-dasharray="2.5 2.5"/></svg>'
        },
        {
            id: 'stardust',
            name: 'Звёздная пыль',
            desc: 'Парящие золотые искры и звёздочки-светлячки вокруг мандалы',
            icon: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l1.3 4.2L17.5 8l-4.2 1.3L12 13.5l-1.3-4.2L6.5 8l4.2-1.3z"/><circle cx="6.2" cy="16.8" r="1.6"/><circle cx="17.5" cy="16.5" r="1.3"/><circle cx="12" cy="19.8" r="1.1"/></svg>'
        },
        {
            id: 'touchTrail',
            name: 'Отклик на касание',
            desc: 'Шлейф золотых искр и мягкая подсветка при ведении пальцем',
            icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M12 12.5v6.5"/><circle cx="12" cy="9.5" r="3" fill="currentColor" fill-opacity="0.22"/><path d="M6.5 9.5a5.5 5.5 0 0 1 11 0"/><path d="M4 9.5a8 8 0 0 1 16 0" opacity="0.55"/></svg>'
        },
        {
            id: 'royalCrown',
            name: 'Королевский венец',
            desc: 'Тонкие медленно вращающиеся золотые кольца и лучи вокруг мандалы',
            icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5.3" stroke-dasharray="2.2 2.2"/><path d="M12 1.5v2.2M12 20.3v2.2M1.5 12h2.2M20.3 12h2.2" stroke-linecap="round"/></svg>'
        }
    ];
    const EFFECT_IDS = EFFECTS.map(e => e.id);
    const effectById = id => EFFECTS.find(e => e.id === id) || null;
    const artKeyOf = level => ART_KEYS[Math.max(1, Math.min(LEVEL_COUNT, level || 1)) - 1] || 'p1';
    // Послание Джамили при завершении мандалы (черновики — на утверждении у Валентина)
    const FINISH_TEXT = {
        p1: '✨✨✨\nВаш лотос раскрылся.\n\n' +
            'Каждый талисман на этом пути - день, когда вы выбирали себя: карту, тишину, свой внутренний голос. ' +
            'А золотые лепестки - свет, которым вы поделились с подругами.\n\n' +
            'Так растёт наш внутренний сад: шаг за шагом, с любовью.\n\n' +
            'Я РАСКРЫВАЮСЬ, КАК ЛОТОС НА РАССВЕТЕ.\n\nДжамиля Ха',
        // 19.11.2026: черновик, ждёт утверждения Валентина (sessions/2026-11-14_mandala-rich-integration/texts-djamilia.md)
        p2: '🌝🌝🌝\nВаша Хранительница проснулась.\n\n' +
            'Она держит у сердца Цветок жизни - так и мы храним в себе то, что по-настоящему ценно. ' +
            'Луна над ней и полумесяц под ней напоминают: всё живое растёт по своим циклам, шаг за шагом.\n\n' +
            'Каждый талисман здесь - ваш день, ваш выбор, ваше присутствие. А золотой свет вы собрали, делясь им с подругами.\n\n' +
            'Разве это не красиво - видеть, как ваш свет складывается в целый образ?\n\n' +
            'Я ХРАНЮ СВЕТ В СВОЁМ СЕРДЦЕ.\n\nДжамиля Ха'
    };

    function artOf(level) {
        const key = ART_KEYS[level - 1];
        return (key && window.MANDALA_RICH && window.MANDALA_RICH[key]) || null;
    }

    function capsOf(art) {
        if (!art) return { practice: 0, gold: 0 };
        let practice = 0, gold = 0;
        art.regions.forEach(r => {
            if (r.layer === 'gold') gold++;
            else if (r.layer !== 'decor') practice++;
        });
        return { practice, gold };
    }

    // ---------- Состояние ----------
    function emptyState() {
        return {
            v: STATE_V,
            practiceAll: 0,     // заработано серебряных талисманов за всё время
            goldAll: 0,         // заработано золотых талисманов за всё время
            boughtP: 0,         // куплено серебряных талисманов (авторитет — сервер)
            boughtG: 0,         // куплено золотых талисманов (авторитет — сервер)
            refGold: 0,         // золото за приведённых подруг и приветственный +1 ☀️ (авторитет — сервер)
            refCount: 0,        // сколько уникальных подруг активировалось (авторитет — сервер, до 30)
            refNotifiedCount: 0,// сколько активаций подруг уже показано тостом на клиенте
            lastGiftAt: 0,      // время последнего оплаченного подарка в ЛС (авторитет — сервер)
            lastStoryAt: 0,     // время последней оплаченной сторис (авторитет — сервер)
            practiceSpent: 0,   // потрачено серебряных (раскраска + конвертация)
            goldSpent: 0,       // потрачено золотых на раскраску
            level: 1,           // текущая мандала 1..5 (дальше — когда готова её картина)
            done: false,        // все пять раскрашены
            paint: {},          // раскраска текущей мандалы (синхронна с paints[artKeyOf(level)])
            paints: {},         // раскраски всех мандал: { p1: {...}, p2: {...} }
            paintRev: {},       // счётчики платных перерисовок по мандалам: { p1: 0, ... }
            effects: {},        // купленные эффекты по мандалам: { p1: ['goldWave', ...], ... }
            disabledEffects: {},// выключенные тумблером купленные эффекты: { p1: [...], ... }
            effectTrials: {},   // использованные 5-секундные примерки по мандалам: { p1: [...], ... }
            flags: {},          // одноразовые поводы: welcome, migrated, finished_p1, day30, moon_YYYY-MM-DD …
            quests: {},         // задания по уровням: { '1': { shares: 0..5, done: false } }
            cycle: { key: '', card: false, audio: false, video: false, fullBonus: false },
            storyDay: '',
            firstSeen: 0,
            lastVisit: 0,
            hintSeen: false,
            resetAt: 0,         // 15.11.2026: время сброса раскраски тестером (при слиянии с облаком побеждает более поздний)
            active: false       // было ли хоть одно действие
        };
    }

    function normalizeQuests(rawQuests) {
        const out = {};
        if (!rawQuests || typeof rawQuests !== 'object') return out;
        Object.keys(rawQuests).forEach(k => {
            const q = rawQuests[k];
            if (!q || typeof q !== 'object') return;
            const shares = Math.max(0, Math.min(QUEST_TARGET, parseInt(q.shares, 10) || 0));
            out[k] = { shares, done: !!q.done || shares >= QUEST_TARGET };
        });
        return out;
    }

    function normalizePaintObj(rawPaint) {
        const out = {};
        if (!rawPaint || typeof rawPaint !== 'object') return out;
        Object.keys(rawPaint).forEach(k => {
            const e = rawPaint[k];
            if (!e || typeof e !== 'object') return;
            const c = parseInt(e.c, 10);
            if (c !== 0 && c !== 1 && c !== 2) return;
            out[String(k)] = { l: e.l === 'gold' ? 'gold' : 'p', c };
        });
        return out;
    }

    function normalizePaintsMap(raw) {
        const out = {};
        if (!raw || typeof raw !== 'object') return out;
        ART_KEYS.forEach(k => {
            if (raw[k] && typeof raw[k] === 'object') out[k] = normalizePaintObj(raw[k]);
        });
        return out;
    }

    function normalizePaintRev(raw) {
        const out = {};
        if (!raw || typeof raw !== 'object') return out;
        ART_KEYS.forEach(k => {
            const n = Math.max(0, parseInt(raw[k], 10) || 0);
            if (n > 0) out[k] = n;
        });
        return out;
    }

    function normalizeEffectsMap(raw) {
        const out = {};
        if (!raw || typeof raw !== 'object') return out;
        ART_KEYS.forEach(k => {
            const arr = Array.isArray(raw[k]) ? raw[k] : [];
            const clean = [];
            arr.forEach(id => {
                const s = String(id || '');
                if (EFFECT_IDS.indexOf(s) !== -1 && clean.indexOf(s) === -1) clean.push(s);
            });
            if (clean.length) out[k] = clean;
        });
        return out;
    }

    function mergeEffectsMap(left, right) {
        const l = normalizeEffectsMap(left);
        const r = normalizeEffectsMap(right);
        const out = {};
        ART_KEYS.forEach(k => {
            const merged = (l[k] || []).slice();
            (r[k] || []).forEach(id => { if (merged.indexOf(id) === -1) merged.push(id); });
            if (merged.length) out[k] = merged;
        });
        return out;
    }

    function filterDisabledByOwned(disabledMap, ownedMap) {
        const d = normalizeEffectsMap(disabledMap);
        const o = normalizeEffectsMap(ownedMap);
        const out = {};
        ART_KEYS.forEach(k => {
            const owned = o[k] || [];
            const kept = (d[k] || []).filter(id => owned.indexOf(id) !== -1);
            if (kept.length) out[k] = kept;
        });
        return out;
    }

    function ensureCompletedMandalaPaint(targetState, level) {
        const art = artOf(level);
        if (!art) return;
        const k = art.key;
        if ((targetState.paintRev && targetState.paintRev[k]) > 0) return;
        const cur = targetState.paints[k];
        if (cur && Object.keys(cur).length > 0) return;
        const filled = {};
        art.regions.forEach(r => {
            if (r.layer === 'decor') return;
            filled[String(r.id)] = { l: r.layer === 'gold' ? 'gold' : 'p', c: 0 };
        });
        targetState.paints[k] = filled;
    }

    function syncCurrentPaintAlias() {
        const k = artKeyOf(state.level);
        if (!state.paints || typeof state.paints !== 'object') state.paints = {};
        state.paint = state.paints[k] ? state.paints[k] : (state.paints[k] = {});
    }

    function paintMapOf(level) {
        const k = artKeyOf(level);
        if (!state.paints || typeof state.paints !== 'object') state.paints = {};
        return state.paints[k] || {};
    }

    function ownedEffectsOf(level) {
        const k = artKeyOf(level);
        return (state.effects && state.effects[k]) || [];
    }

    function disabledEffectsOf(level) {
        const k = artKeyOf(level);
        return (state.disabledEffects && state.disabledEffects[k]) || [];
    }

    function activeEffectsOf(level) {
        const disabled = disabledEffectsOf(level);
        return ownedEffectsOf(level).filter(id => disabled.indexOf(id) === -1);
    }

    function hasOwnedEffect(level, id) {
        return ownedEffectsOf(level).indexOf(id) !== -1;
    }

    function hasUsedTrial(level, id) {
        const k = artKeyOf(level);
        return ((state.effectTrials && state.effectTrials[k]) || []).indexOf(id) !== -1;
    }

    function currentUserId() {
        try {
            const u = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe && window.Telegram.WebApp.initDataUnsafe.user;
            return u && u.id ? String(u.id).replace(/\D+/g, '') : '';
        } catch (_) {
            return '';
        }
    }

    function stateStorageKey() {
        const uid = currentUserId();
        return uid ? `${STATE_KEY}_${uid}` : STATE_KEY;
    }

    function loadState() {
        try {
            const raw = JSON.parse(localStorage.getItem(stateStorageKey()) || 'null');
            if (raw && typeof raw === 'object') {
                const s = Object.assign(emptyState(), raw);
                s.cycle = Object.assign({ key: '', card: false, audio: false, video: false, fullBonus: false }, raw.cycle || {});
                s.quests = normalizeQuests(raw.quests);
                s.boughtP = Math.max(0, parseInt(s.boughtP, 10) || 0);
                s.boughtG = Math.max(0, parseInt(s.boughtG, 10) || 0);
                s.refGold = Math.max(0, parseInt(s.refGold, 10) || 0);
                s.refCount = Math.max(0, parseInt(s.refCount, 10) || 0);
                s.refNotifiedCount = Math.max(0, parseInt(s.refNotifiedCount, 10) || 0);
                s.lastGiftAt = Math.max(0, parseInt(s.lastGiftAt, 10) || 0);
                s.lastStoryAt = Math.max(0, parseInt(s.lastStoryAt, 10) || 0);
                s.paints = normalizePaintsMap(raw.paints);
                s.paintRev = normalizePaintRev(raw.paintRev);
                s.effects = normalizeEffectsMap(raw.effects);
                s.disabledEffects = filterDisabledByOwned(raw.disabledEffects, s.effects);
                s.effectTrials = normalizeEffectsMap(raw.effectTrials);
                if (raw.v !== STATE_V) {
                    // Прежние версии (плоские мандалы): раскраска заново, все заработанные капли возвращаются
                    s.v = STATE_V;
                    s.level = 1;
                    s.done = false;
                    s.paint = {};
                    s.paints = {};
                    s.paintRev = {};
                    s.practiceSpent = 0;
                    s.goldSpent = 0;
                    delete s.seen;
                } else {
                    const curKey = artKeyOf(s.level);
                    const legacyPaint = normalizePaintObj(raw.paint);
                    if ((!s.paints[curKey] || !Object.keys(s.paints[curKey]).length) && Object.keys(legacyPaint).length) {
                        s.paints[curKey] = legacyPaint;
                    }
                    for (let l = 1; l < s.level; l++) ensureCompletedMandalaPaint(s, l);
                    if (s.done) ensureCompletedMandalaPaint(s, s.level);
                    s.paint = s.paints[curKey] || {};
                }
                return s;
            }
        } catch (_) {}
        return emptyState();
    }

    let state = loadState();
    let disabledTouched = false;
    let activeViewLevel = Math.max(1, Math.min(LEVEL_COUNT, state.level || 1));
    let initialSyncPromise = null;
    let serverSynced = false;

    function hasServer() {
        const tg = window.Telegram && window.Telegram.WebApp;
        return !!(typeof EVENT_CONFIG !== 'undefined' && EVENT_CONFIG.notifyScriptUrl && tg && tg.initData);
    }

    function saveState(skipCloud) {
        try { localStorage.setItem(stateStorageKey(), JSON.stringify(state)); } catch (_) {}
        if (!skipCloud && !hasServer()) pushCloud();
    }

    function getCloud() {
        const tg = window.Telegram && window.Telegram.WebApp;
        try {
            if (tg && tg.CloudStorage && typeof tg.isVersionAtLeast === 'function' && tg.isVersionAtLeast('6.9')) {
                return tg.CloudStorage;
            }
        } catch (_) {}
        return null;
    }

    let cloudTimer = null;
    function pushCloud() {
        if (hasServer()) return;
        const cloud = getCloud();
        if (!cloud) return;
        clearTimeout(cloudTimer);
        cloudTimer = setTimeout(() => {
            try { cloud.setItem(CLOUD_KEY, JSON.stringify(state), () => {}); } catch (_) {}
        }, 400);
    }

    // Слияние с облаком (только вне Telegram / без сервера): счётчики — максимум, раскраска — от более продвинутой мандалы
    function pullCloud() {
        if (hasServer()) return;
        const cloud = getCloud();
        if (!cloud) return;
        try {
            cloud.getItem(CLOUD_KEY, (err, value) => {
                if (err || !value) { pushCloud(); return; }
                let remote = null;
                try { remote = JSON.parse(value); } catch (_) {}
                if (!remote || typeof remote !== 'object' || remote.v !== STATE_V) { pushCloud(); return; }
                const before = JSON.stringify(state);
                const rReset = remote.resetAt || 0, lReset = state.resetAt || 0;
                if (lReset > rReset) {
                    // Локальный сброс (в т.ч. альфа-сброс) новее облака: не воскрешаем старый баланс, перезаписываем облако
                    ['boughtP', 'boughtG'].forEach(k => {
                        state[k] = Math.max(state[k] || 0, remote[k] || 0);
                    });
                    pushCloud();
                    return;
                }
                ['practiceAll', 'goldAll', 'boughtP', 'boughtG'].forEach(k => {
                    state[k] = Math.max(state[k] || 0, remote[k] || 0);
                });
                if (rReset !== lReset) {
                    // Был сброс раскраски: раскраска и потраченное — с той стороны, где сброс позже,
                    // иначе раскраска с другого устройства вернулась бы
                    if (rReset > lReset) {
                        state.resetAt = rReset;
                        state.level = remote.level || 1;
                        state.done = !!remote.done;
                        state.paints = normalizePaintsMap(remote.paints);
                        state.paintRev = normalizePaintRev(remote.paintRev);
                        const rk = artKeyOf(state.level);
                        if ((!state.paints[rk] || !Object.keys(state.paints[rk]).length) && remote.paint && !(state.paintRev[rk] > 0)) {
                            state.paints[rk] = normalizePaintObj(remote.paint);
                        }
                        syncCurrentPaintAlias();
                        state.practiceSpent = remote.practiceSpent || 0;
                        state.goldSpent = remote.goldSpent || 0;
                        state.quests = normalizeQuests(remote.quests);
                        state.effects = normalizeEffectsMap(remote.effects);
                        state.disabledEffects = filterDisabledByOwned(remote.disabledEffects, state.effects);
                        state.effectTrials = normalizeEffectsMap(remote.effectTrials);
                        activeViewLevel = Math.max(1, Math.min(LEVEL_COUNT, state.level));
                    }
                } else {
                    ['practiceSpent', 'goldSpent'].forEach(k => {
                        state[k] = Math.max(state[k] || 0, remote[k] || 0);
                    });
                    const rq = normalizeQuests(remote.quests);
                    Object.keys(rq).forEach(k => {
                        const lq = state.quests[k] || { shares: 0, done: false };
                        const shares = Math.max(lq.shares || 0, rq[k].shares || 0);
                        state.quests[k] = { shares, done: !!(lq.done || rq[k].done || shares >= QUEST_TARGET) };
                    });
                    state.effects = mergeEffectsMap(state.effects, remote.effects);
                    state.effectTrials = mergeEffectsMap(state.effectTrials, remote.effectTrials);
                    if (!disabledTouched && remote.disabledEffects) {
                        state.disabledEffects = filterDisabledByOwned(remote.disabledEffects, state.effects);
                    } else {
                        state.disabledEffects = filterDisabledByOwned(state.disabledEffects, state.effects);
                    }
                    const rPaints = normalizePaintsMap(remote.paints);
                    const rRev = normalizePaintRev(remote.paintRev);
                    const rKey = artKeyOf(remote.level || 1);
                    if ((!rPaints[rKey] || !Object.keys(rPaints[rKey]).length) && remote.paint && !(rRev[rKey] > 0)) {
                        rPaints[rKey] = normalizePaintObj(remote.paint);
                    }
                    const prevLevel = state.level;
                    if ((remote.level || 1) > state.level || (remote.done && !state.done)) {
                        state.level = remote.level || 1;
                        state.done = !!remote.done;
                    }
                    ART_KEYS.forEach(k => {
                        const sr = rRev[k] || 0, lr = state.paintRev[k] || 0;
                        if (sr > lr) {
                            state.paintRev[k] = sr;
                            if (rPaints[k] && Object.keys(rPaints[k]).length) state.paints[k] = rPaints[k];
                            else delete state.paints[k];
                        } else if (sr === lr) {
                            const lp = state.paints[k] || {}, rp = rPaints[k] || {};
                            const comb = Object.assign({}, rp, lp);
                            if (Object.keys(comb).length) state.paints[k] = comb;
                        }
                    });
                    if (state.level !== prevLevel) activeViewLevel = Math.max(1, Math.min(LEVEL_COUNT, state.level));
                    for (let l = 1; l < state.level; l++) ensureCompletedMandalaPaint(state, l);
                    if (state.done) ensureCompletedMandalaPaint(state, state.level);
                    syncCurrentPaintAlias();
                }
                state.flags = Object.assign({}, remote.flags || {}, state.flags);
                if (remote.firstSeen && (!state.firstSeen || remote.firstSeen < state.firstSeen)) state.firstSeen = remote.firstSeen;
                state.active = state.active || !!remote.active;
                state.hintSeen = state.hintSeen || !!remote.hintSeen;
                if (JSON.stringify(state) !== before) {
                    saveState();
                    renderChip();
                    if (isPathOpen()) renderPath();
                }
            });
        } catch (_) {}
    }

    // ---------- Серверная синхронизация (Google Apps Script / Economy.js) ----------
    function buildEconomySnapshot() {
        syncCurrentPaintAlias();
        return {
            v: state.v,
            practiceAll: state.practiceAll || 0,
            goldAll: state.goldAll || 0,
            boughtP: state.boughtP || 0,
            boughtG: state.boughtG || 0,
            practiceSpent: state.practiceSpent || 0,
            goldSpent: state.goldSpent || 0,
            level: state.level || 1,
            done: !!state.done,
            paint: state.paint || {},
            paints: state.paints || {},
            paintRev: state.paintRev || {},
            effects: state.effects || {},
            disabledEffects: state.disabledEffects || {},
            effectTrials: state.effectTrials || {},
            flags: state.flags || {},
            quests: state.quests || {},
            storyDay: state.storyDay || '',
            firstSeen: state.firstSeen || 0,
            resetAt: state.resetAt || 0
        };
    }

    function applyServerState(srv) {
        if (!srv || typeof srv !== 'object') return;
        const before = JSON.stringify(state);
        if (typeof srv.boughtP === 'number') state.boughtP = Math.max(0, srv.boughtP);
        if (typeof srv.boughtG === 'number') state.boughtG = Math.max(0, srv.boughtG);
        if (typeof srv.refGold === 'number') state.refGold = Math.max(0, srv.refGold);
        if (typeof srv.lastGiftAt === 'number') state.lastGiftAt = Math.max(0, srv.lastGiftAt);
        if (typeof srv.lastStoryAt === 'number') state.lastStoryAt = Math.max(0, srv.lastStoryAt);
        if (typeof srv.refCount === 'number') {
            const newRefCount = Math.max(0, srv.refCount);
            const prevNotified = Math.max(0, state.refNotifiedCount || 0);
            state.refCount = newRefCount;
            if (newRefCount > prevNotified) {
                const diff = newRefCount - prevNotified;
                state.refNotifiedCount = newRefCount;
                enqueueReferralBonusModal(diff, newRefCount);
                trackMandalaGoal('ref_bonus_received', { count: diff, total: newRefCount });
            } else if (newRefCount < prevNotified) {
                state.refNotifiedCount = newRefCount;
            }
        }

        if (hasServer()) {
            // Полный серверный авторитет: таблица mandala_balances — единственный источник правды
            state.practiceAll = Math.max(0, Number(srv.practiceAll) || 0);
            state.goldAll = Math.max(0, Number(srv.goldAll) || 0);
            state.practiceSpent = Math.max(0, Number(srv.practiceSpent) || 0);
            state.goldSpent = Math.max(0, Number(srv.goldSpent) || 0);
            state.level = Math.max(1, Math.min(LEVEL_COUNT, Number(srv.level) || 1));
            state.done = !!srv.done;
            state.paints = normalizePaintsMap(srv.paints);
            state.paintRev = normalizePaintRev(srv.paintRev);
            const sk = artKeyOf(state.level);
            if ((!state.paints[sk] || !Object.keys(state.paints[sk]).length) && srv.paint && !(state.paintRev[sk] > 0)) {
                state.paints[sk] = normalizePaintObj(srv.paint);
            }
            syncCurrentPaintAlias();
            state.quests = normalizeQuests(srv.quests);
            state.effects = normalizeEffectsMap(srv.effects);
            state.disabledEffects = filterDisabledByOwned(srv.disabledEffects, state.effects);
            state.effectTrials = normalizeEffectsMap(srv.effectTrials);
            state.flags = (srv.flags && typeof srv.flags === 'object') ? Object.assign({}, srv.flags) : {};
            state.storyDay = String(srv.storyDay || '');
            if (typeof srv.firstSeen === 'number' && srv.firstSeen > 0) state.firstSeen = srv.firstSeen;
            state.resetAt = Math.max(0, Number(srv.resetAt) || 0);
            state.active = true;
            activeViewLevel = isLiteMode() ? 1 : Math.max(1, Math.min(LEVEL_COUNT, state.level));
        } else {
            const sReset = Number(srv.resetAt) || 0;
            const lReset = Number(state.resetAt) || 0;
            if (sReset > lReset) {
                state.resetAt = sReset;
                state.level = srv.level || 1;
                state.done = !!srv.done;
                state.paints = normalizePaintsMap(srv.paints);
                state.paintRev = normalizePaintRev(srv.paintRev);
                const sk = artKeyOf(state.level);
                if ((!state.paints[sk] || !Object.keys(state.paints[sk]).length) && srv.paint && !(state.paintRev[sk] > 0)) {
                    state.paints[sk] = normalizePaintObj(srv.paint);
                }
                syncCurrentPaintAlias();
                state.practiceSpent = srv.practiceSpent || 0;
                state.goldSpent = srv.goldSpent || 0;
                state.quests = normalizeQuests(srv.quests);
                state.practiceAll = Math.max(0, Number(srv.practiceAll) || 0);
                state.goldAll = Math.max(0, Number(srv.goldAll) || 0);
                state.effects = normalizeEffectsMap(srv.effects);
                state.disabledEffects = filterDisabledByOwned(srv.disabledEffects, state.effects);
                state.effectTrials = normalizeEffectsMap(srv.effectTrials);
                activeViewLevel = Math.max(1, Math.min(LEVEL_COUNT, state.level));
            } else if (sReset === lReset) {
                if (typeof srv.practiceAll === 'number') state.practiceAll = Math.max(state.practiceAll, srv.practiceAll);
                if (typeof srv.goldAll === 'number') state.goldAll = Math.max(state.goldAll, srv.goldAll);
                if (typeof srv.practiceSpent === 'number') state.practiceSpent = Math.max(state.practiceSpent, srv.practiceSpent);
                if (typeof srv.goldSpent === 'number') state.goldSpent = Math.max(state.goldSpent, srv.goldSpent);
                state.effects = mergeEffectsMap(state.effects, srv.effects);
                state.effectTrials = mergeEffectsMap(state.effectTrials, srv.effectTrials);
                if (!disabledTouched && srv.disabledEffects) {
                    state.disabledEffects = filterDisabledByOwned(srv.disabledEffects, state.effects);
                } else {
                    state.disabledEffects = filterDisabledByOwned(state.disabledEffects, state.effects);
                }
                const sPaints = normalizePaintsMap(srv.paints);
                const sRev = normalizePaintRev(srv.paintRev);
                const sKey = artKeyOf(srv.level || 1);
                if ((!sPaints[sKey] || !Object.keys(sPaints[sKey]).length) && srv.paint && !(sRev[sKey] > 0)) {
                    sPaints[sKey] = normalizePaintObj(srv.paint);
                }
                const prevLevel = state.level;
                if ((srv.level || 1) > state.level || (srv.done && !state.done)) {
                    state.level = srv.level || 1;
                    state.done = !!srv.done;
                }
                ART_KEYS.forEach(k => {
                    const sr = sRev[k] || 0, lr = state.paintRev[k] || 0;
                    if (sr > lr) {
                        state.paintRev[k] = sr;
                        if (sPaints[k] && Object.keys(sPaints[k]).length) state.paints[k] = sPaints[k];
                        else delete state.paints[k];
                    } else if (sr === lr) {
                        const lp = state.paints[k] || {}, sp = sPaints[k] || {};
                        const comb = Object.assign({}, sp, lp);
                        if (Object.keys(comb).length) state.paints[k] = comb;
                    }
                });
                if (state.level !== prevLevel) activeViewLevel = Math.max(1, Math.min(LEVEL_COUNT, state.level));
                for (let l = 1; l < state.level; l++) ensureCompletedMandalaPaint(state, l);
                if (state.done) ensureCompletedMandalaPaint(state, state.level);
                syncCurrentPaintAlias();
                const sq = normalizeQuests(srv.quests);
                Object.keys(sq).forEach(k => {
                    const lq = state.quests[k] || { shares: 0, done: false };
                    const shares = Math.max(lq.shares || 0, sq[k].shares || 0);
                    state.quests[k] = { shares, done: !!(lq.done || sq[k].done || shares >= QUEST_TARGET) };
                });
                if (srv.flags && typeof srv.flags === 'object') {
                    state.flags = Object.assign({}, srv.flags, state.flags);
                }
            }
        }
        if (JSON.stringify(state) !== before) {
            saveState(true);
            renderChip();
            syncHud();
            if (isPathOpen()) renderPath();
        }
    }

    function callEconomyApi(payload) {
        const tg = window.Telegram && window.Telegram.WebApp;
        const url = typeof EVENT_CONFIG !== 'undefined' ? EVENT_CONFIG.notifyScriptUrl : '';
        if (!url || !tg || !tg.initData) return Promise.resolve(null);
        return fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(Object.assign({}, payload, { initData: tg.initData }))
        })
            .then(r => r.json())
            .then(data => {
                if (data && data.status === 'success' && data.state) {
                    applyServerState(data.state);
                }
                if (data && data.referralWelcomeGold > 0) {
                    toast(`🎁 Подарок от подруги на старт: +${data.referralWelcomeGold} золотой талисман ☀️`);
                }
                return data;
            })
            .catch(() => null);
    }

    function syncEconomy() {
        return callEconomyApi({ action: 'economySync' });
    }

    function sendEconomyEvent(evt) {
        return callEconomyApi({
            action: 'economyEvent',
            event: evt
        });
    }

    // ---------- Прогресс ----------
    function ensureQuest(level) {
        const k = String(level || state.level || 1);
        if (!state.quests || typeof state.quests !== 'object') state.quests = {};
        if (!state.quests[k] || typeof state.quests[k] !== 'object') {
            state.quests[k] = { shares: 0, done: false };
        }
        const q = state.quests[k];
        q.shares = Math.max(0, Math.min(QUEST_TARGET, parseInt(q.shares, 10) || 0));
        q.done = !!q.done || q.shares >= QUEST_TARGET;
        return q;
    }

    function questOf(level) {
        const k = String(level || state.level || 1);
        const q = (state.quests && state.quests[k]) || { shares: 0, done: false };
        const shares = Math.max(0, Math.min(QUEST_TARGET, parseInt(q.shares, 10) || 0));
        return { shares, target: QUEST_TARGET, done: !!q.done || shares >= QUEST_TARGET };
    }

    function getLevelProgress(targetLevel) {
        const level = Math.max(1, Math.min(LEVEL_COUNT, targetLevel || state.level || 1));
        const art = artOf(level);
        const caps = capsOf(art);
        const pMap = paintMapOf(level);
        let paintedP = 0, paintedG = 0;
        Object.keys(pMap).forEach(id => {
            if (pMap[id].l === 'gold') paintedG++; else paintedP++;
        });
        return {
            level,
            isCurrent: level === state.level,
            art,
            soon: !art,                        // картина этой мандалы ещё готовится
            practiceCap: caps.practice,
            goldCap: caps.gold,
            paintedP,
            paintedG,
            complete: !!art && paintedP >= caps.practice && paintedG >= caps.gold,
            dropsP: Math.max(0, (state.practiceAll || 0) + (state.boughtP || 0) - (state.practiceSpent || 0)),
            dropsG: Math.max(0, (state.goldAll || 0) + (state.boughtG || 0) + (state.refGold || 0) - (state.goldSpent || 0)),
            quest: questOf(level),
            done: !!state.done
        };
    }

    function getProgress() {
        return getLevelProgress(state.level);
    }

    // Раскрашенная мандала остаётся «живой», пока не готова картина следующей; потом открывается следующая
    // 19.11.2026: следующая мандала открывается не сама, а кнопкой «✨ Открыть следующую мандалу» (byUser),
    // чтобы раскрашенная оставалась живой с посланием, пока человек не решит перейти
    // 24.11.2026: фикс бага двойного золота — золотой талисман выдаётся только при завершении мандалы в paintRegion()
    function maybeAdvance(byUser) {
        if (isLiteMode()) return false;
        const pr = getProgress();
        if (!pr.complete || state.done) return false;
        if (state.level >= LEVEL_COUNT) {
            state.done = true;
            saveState();
            return true;
        }
        if (!byUser || !artOf(state.level + 1)) return false;
        const finished = state.level;
        const finKey = artKeyOf(finished);
        state.paints[finKey] = Object.assign({}, paintMapOf(finished));
        state.level = finished + 1;
        const nextKey = artKeyOf(state.level);
        state.paints[nextKey] = state.paints[nextKey] || {};
        syncCurrentPaintAlias();
        activeViewLevel = state.level;
        ensureQuest(state.level);
        saveState();
        sendEconomyEvent({ type: 'advance', level: state.level });
        return true;
    }

    // ---------- Слова и даты ----------
    function plural(n, one, few, many) {
        const m100 = n % 100, m10 = n % 10;
        if (m100 >= 11 && m100 <= 14) return many;
        if (m10 === 1) return one;
        if (m10 >= 2 && m10 <= 4) return few;
        return many;
    }
    const talismanWord = n => plural(n, 'талисман', 'талисмана', 'талисманов');
    const silverWord = n => plural(n, 'серебряный талисман', 'серебряных талисмана', 'серебряных талисманов');
    const petalsWord = n => plural(n, 'лепесток', 'лепестка', 'лепестков');
    const goldWord = n => plural(n, 'золотой талисман', 'золотых талисмана', 'золотых талисманов');

    function talismanSvg(gold, size) {
        const s = size || 18;
        return '<svg class="talisman-ico ' + (gold ? 'talisman-ico--gold' : 'talisman-ico--silver') +
            '" width="' + s + '" height="' + s + '" viewBox="0 0 80 80" aria-hidden="true">' +
            '<use href="#' + (gold ? 'talisman-gold' : 'talisman-silver') + '"></use></svg>';
    }

    function dayKey(ts) {
        const d = new Date(ts || Date.now());
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    function moonEvent() {
        const age = ((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % 29.530588;
        if (age < 1 || age > 28.53) return 'new';
        if (Math.abs(age - 14.765) < 1) return 'full';
        return '';
    }

    function readCollection() {
        try {
            const raw = JSON.parse(localStorage.getItem('mystic_collection') || '[]');
            return Array.isArray(raw) ? raw : [];
        } catch (_) {
            return [];
        }
    }

    function readNum(key) {
        const n = parseInt(localStorage.getItem(key) || '0', 10);
        return isNaN(n) || n < 0 ? 0 : n;
    }

    function haptic(kind) {
        try {
            const h = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.HapticFeedback;
            if (!h) return;
            if (kind === 'success') h.notificationOccurred('success');
            else if (kind === 'select') h.selectionChanged();
            else h.impactOccurred('light');
        } catch (_) {}
    }

    // ---------- Плашка-уведомление (общий элемент #giftToast) ----------
    const toastQueue = [];
    let toastBusy = false;
    function toast(text) {
        if (!isVip() || !state.active) return; // пока раздел закрыт для не-VIP или человек не начал путь, тихо копим
        toastQueue.push(text);
        if (!toastBusy) nextToast();
    }
    function nextToast() {
        const el = document.getElementById('giftToast');
        const text = toastQueue.shift();
        if (!el || !text) { toastBusy = false; return; }
        toastBusy = true;
        el.textContent = text;
        el.classList.add('is-visible');
        setTimeout(() => {
            el.classList.remove('is-visible');
            setTimeout(nextToast, 350);
        }, 3000);
    }

    // ---------- Начисления ----------
    function djamiliaGift(reason) {
        state.goldAll += 1;
        toast(`🎁 Подарок от Джамили: золотой талисман ${reason}`);
    }

    function giveOnce(flag, reason) {
        if (state.flags[flag]) return false;
        state.flags[flag] = Date.now();
        djamiliaGift(reason);
        return true;
    }

    function cycleKey() {
        return localStorage.getItem('lastDrawTime') || 'none';
    }

    function isPremium() {
        return typeof window.isTelegramPremium === 'function' && !!window.isTelegramPremium();
    }

    function formatCooldownLeft(nextAt) {
        const ms = Math.max(0, (Number(nextAt) || 0) - Date.now());
        if (ms <= 0) return '';
        const mins = Math.ceil(ms / 60000);
        if (mins < 60) return `${mins} мин`;
        const hrs = Math.ceil(ms / 3600000);
        return `${hrs} ч`;
    }

    function getRefLink(channel) {
        if (typeof window.buildReferralLink === 'function') return window.buildReferralLink(channel);
        return BOT_LINK;
    }

    function award(kind, origin) {
        let flying = false;
        const key = cycleKey();
        if (state.cycle.key !== key) state.cycle = { key, card: false, audio: false, video: false, fullBonus: false };

        if (kind === 'card' || kind === 'audio' || kind === 'video') {
            if (isLiteCompleted()) return;
            if (state.cycle[kind]) return;
            state.cycle[kind] = true;
            state.active = true;
            state.practiceAll += 1;
            let gotFullBonus = false;
            if (state.cycle.card && state.cycle.audio && state.cycle.video && !state.cycle.fullBonus) {
                state.cycle.fullBonus = true;
                state.practiceAll += 1;
                gotFullBonus = true;
            }
            const msg = kind === 'card' ? 'карта дня' : (kind === 'audio' ? 'аудиопослание' : 'видеопослание');
            // «+1» с серебряным талисманом всплывает над картой, аудио или видео и улетает в счётчик
            flying = flyDrop(origin, kind === 'card' ? 2600 : 0);
            if (!flying) {
                const text = gotFullBonus
                    ? '🌙 +2 серебряных талисмана (полный день практики ✨)'
                    : `🌙 +1 серебряный талисман (${msg}). Раскрасьте лепесток в «Твой путь»`;
                if (kind === 'card') setTimeout(() => toast(text), 2600); else toast(text);
            } else if (gotFullBonus) {
                setTimeout(() => toast('✨ +1 серебряный талисман бонусом за весь цикл дня'), 1400);
            }

            let bonusFlags = [];
            if (kind === 'card' && !isLiteMode()) {
                const streak = readNum('practice_streak_count');
                if (streak >= 7 && streak % 7 === 0) {
                    const f = 'streak7_' + dayKey();
                    if (giveOnce(f, `за ${streak} дней практики подряд`)) bonusFlags.push(f);
                }
                if (state.firstSeen && Date.now() - state.firstSeen >= 30 * 86400000) {
                    if (giveOnce('day30', 'за 30 дней с нами')) bonusFlags.push('day30');
                }
            }
            saveState();
            sendEconomyEvent({
                type: 'practice',
                kind,
                cycleKey: key,
                fullBonus: gotFullBonus,
                bonusFlags
            });
        } else if (kind === 'gift' || kind === 'story') {
            if (kind === 'story' && !isPremium()) return;
            if (!isLiteMode() && window.MandalaShared) window.MandalaShared.onShare();
            if (isLiteCompleted()) {
                toast(kind === 'story' ? 'Спасибо, что поделились ✨' : 'Подарок отправлен 💌');
                return;
            }
            state.active = true;
            const nowMs = Date.now();
            const isStory = kind === 'story';
            const via = isStory ? '✨ Сторис' : '💌 Подарок подруге';
            const tg = window.Telegram && window.Telegram.WebApp;
            const hasServer = !!(typeof EVENT_CONFIG !== 'undefined' && EVENT_CONFIG.notifyScriptUrl && tg && tg.initData);

            if (hasServer) {
                // Серверный авторитет: сервер проверяет кулдаун (24ч ЛС / 48ч сторис) и потолок 5/5
                sendEconomyEvent({ type: kind, level: state.level }).then(data => {
                    const res = data && data.shareResult;
                    if (!res) {
                        toast(isStory ? 'Спасибо, что поделились ✨' : 'Подарок отправлен 💌');
                        return;
                    }
                    if (res.rewarded) {
                        const f = flyDrop(origin, 0, { count: '+' + (res.deltaSilver || QUEST_STEP_SILVER) });
                        toast(`${via}: +${res.deltaSilver || QUEST_STEP_SILVER} серебряный талисман (${res.shares || 1}/${QUEST_TARGET})`);
                        if (!f) { renderChip(); syncHud(); }
                        if (isPathOpen()) renderPath();
                    } else if (res.reason === 'cooldown') {
                        const left = formatCooldownLeft(res.nextAvailableAt);
                        toast(left
                            ? `${via} отправлен! Следующий 🌙 через ${left}, а за подругу +2 ☀️ без ограничений`
                            : `${via} отправлен! За пришедшую подругу Вы получите +2 ☀️`);
                    } else if (res.reason === 'cap') {
                        toast(`${via} отправлен! Шаги этой мандалы собраны (5/5), а за новую подругу +2 ☀️`);
                    } else {
                        toast(isStory ? 'Спасибо, что поделились ✨' : 'Подарок отправлен 💌');
                    }
                });
                return;
            }

            // Фолбэк вне Telegram (локальная проверка тех же правил)
            const cooldownMs = isStory ? STORY_COOLDOWN_MS : GIFT_COOLDOWN_MS;
            const lastAt = isStory ? (state.lastStoryAt || 0) : (state.lastGiftAt || 0);
            if (lastAt > 0 && (nowMs - lastAt) < cooldownMs) {
                const left = formatCooldownLeft(lastAt + cooldownMs);
                toast(`${via} отправлен! Следующий 🌙 через ${left}, а за подругу +2 ☀️`);
                return;
            }
            const q = ensureQuest(state.level);
            if (q.shares < QUEST_TARGET) {
                q.shares += 1;
                q.done = q.shares >= QUEST_TARGET;
                state.practiceAll += QUEST_STEP_SILVER;
                if (isStory) state.lastStoryAt = nowMs; else state.lastGiftAt = nowMs;
                flying = flyDrop(origin, 0, { count: '+' + QUEST_STEP_SILVER });
                toast(`${via}: +${QUEST_STEP_SILVER} серебряный талисман (${q.shares}/${QUEST_TARGET})`);
                saveState();
            } else {
                toast(`${via} отправлен! Шаги этой мандалы собраны (5/5), а за новую подругу +2 ☀️`);
                saveState();
            }
        } else {
            return;
        }
        if (!flying) { renderChip(); syncHud(); }   // при перелёте счётчик обновится, когда талисман долетит
        if (isPathOpen()) renderPath();
    }

    function convertSilverToGold(btn, silent) {
        const pr = getProgress();
        if (pr.dropsP < CONVERT_RATE) return false;
        haptic('select');
        state.practiceSpent += CONVERT_RATE;
        state.goldAll += 1;
        state.active = true;
        saveState();
        const flying = silent ? false : flyDrop(btn, 0, { count: '+1', gold: true });
        toast('✨ 3 серебряных талисмана превратились в 1 золотой');
        if (!flying) { renderChip(); syncHud(); }
        if (isPathOpen()) renderPath();
        sendEconomyEvent({ type: 'convert', costSilver: CONVERT_RATE, gainGold: 1 });
        trackMandalaGoal('mandala_convert', { mode: isLiteMode() ? 'lite' : 'vip' });
        return true;
    }

    // ---------- Счётчик талисманов и перелёт «+1» ----------
    // На главном счётчик и точка входа — кнопка-медальон (#mandalaCrownBtn). На экранах аудио и видео
    // (и когда медальона не видно) сверху по центру показывается такой же счётчик .drop-hud.
    let hud = null, hudSilver = null, hudGold = null, hudPending = 0;

    function chipVisible() {
        const crown = document.getElementById('mandalaCrownBtn');
        if (crown && crown.offsetParent !== null) return true;
        const chip = document.getElementById('giftCounterChip');
        return !!(chip && chip.offsetParent !== null && !chip.classList.contains('is-mandala-hidden'));
    }

    function isPracticeStepVisible() {
        const ids = ['cardDrawStage', 'step2-audio', 'step3-video'];
        for (let i = 0; i < ids.length; i++) {
            const el = document.getElementById(ids[i]);
            if (el && el.offsetParent !== null) return true;
        }
        return false;
    }

    function syncHud() {
        const crownCanvas = document.getElementById('mandalaCrownCanvas');
        if (crownCanvas && crownCanvas._thumbCtrl && crownCanvas.offsetParent !== null) {
            crownCanvas._thumbCtrl.kick();
        }
        if (!hud || !isVip()) return;
        const daily = document.getElementById('daily');
        const show = state.active && daily && daily.classList.contains('active') && !chipVisible() && isPracticeStepVisible();
        hud.classList.toggle('is-on', !!show);
        const pr = getProgress();
        if (hudSilver) hudSilver.textContent = String(pr.dropsP);
        if (hudGold) hudGold.textContent = String(pr.dropsG);
    }

    function setupHud() {
        if (hud || !isVip()) return;
        hud = document.createElement('div');
        hud.className = 'drop-hud';
        hud.setAttribute('aria-hidden', 'true');
        hud.innerHTML =
            '<span class="drop-hud-item">' + talismanSvg(false, 18) + '<span class="drop-hud-num drop-hud-silver">0</span></span>' +
            '<span class="drop-hud-sep" aria-hidden="true">·</span>' +
            '<span class="drop-hud-item">' + talismanSvg(true, 18) + '<span class="drop-hud-num drop-hud-gold">0</span></span>';
        hudSilver = hud.querySelector('.drop-hud-silver');
        hudGold = hud.querySelector('.drop-hud-gold');
        document.body.appendChild(hud);
        const daily = document.getElementById('daily');
        const schedule = () => {
            if (hudPending) return;
            hudPending = requestAnimationFrame(() => { hudPending = 0; syncHud(); });
        };
        if (daily && 'MutationObserver' in window) {
            const mo = new MutationObserver(schedule);
            mo.observe(daily, { attributes: true, attributeFilter: ['style', 'class'] });
            ['step1-card', 'cardDrawStage', 'cooldownDashboard', 'step2-audio', 'step3-video'].forEach(id => {
                const target = document.getElementById(id);
                if (target) mo.observe(target, { attributes: true, attributeFilter: ['style', 'class'] });
            });
        }
        syncHud();
    }

    // Возвращает true, если перелёт будет (иначе показываем обычное сообщение)
    // opt: count/text — надпись («+3», «+9»), gold — золотой вариант
    function flyDrop(origin, delay, opt) {
        if (!isVip()) return false;
        opt = opt || {};
        let reduce = false;
        try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {}
        if (reduce || !document.body || typeof document.body.animate !== 'function') return false;
        setTimeout(() => {
            let target = null;
            const crown = document.getElementById('mandalaCrownBtn');
            if (isPathOpen()) {
                target = document.querySelector(opt.gold ? '.mandala-talisman-pill--gold' : '.mandala-talisman-pill--silver')
                    || document.getElementById('mandalaSubcaption');
            } else if (crown && crown.offsetParent !== null) {
                target = crown;
            } else if (chipVisible()) {
                target = document.getElementById('giftCounterChip');
            } else if (hud) {
                hud.classList.add('is-on');
                target = hud;
            }
            const vw = window.innerWidth, vh = window.innerHeight;
            let sx = vw / 2, sy = vh / 2;
            const o = origin && origin.getBoundingClientRect ? origin.getBoundingClientRect() : null;
            if (o && o.width && o.bottom > 0 && o.top < vh) {
                sx = o.left + o.width / 2;
                sy = Math.min(Math.max(o.top + o.height / 2, 80), vh - 80);
            }
            const t = target ? target.getBoundingClientRect() : { left: vw / 2, top: 20, width: 0, height: 0 };
            const dx = t.left + t.width / 2 - sx, dy = t.top + t.height / 2 - sy;
            const el = document.createElement('div');
            el.className = opt.gold ? 'drop-fly drop-fly--gold' : 'drop-fly';
            const label = opt.count || opt.text || '+1';
            el.innerHTML = '<span>' + label + '</span>' + talismanSvg(!!opt.gold, opt.gold ? 28 : 22);
            el.style.left = sx + 'px';
            el.style.top = sy + 'px';
            document.body.appendChild(el);
            haptic('light');
            const anim = el.animate([
                { transform: 'translate(-50%, -50%) scale(0.5)', opacity: 0 },
                { transform: 'translate(-50%, -160%) scale(1.15)', opacity: 1, offset: 0.25 },
                { transform: 'translate(-50%, -160%) scale(1)', opacity: 1, offset: 0.5 },
                { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.45)`, opacity: 0.35 }
            ], { duration: opt.gold ? 2300 : 1700, easing: 'cubic-bezier(0.45, 0, 0.2, 1)', fill: 'forwards' });
            let landed = false;
            const land = () => {
                if (landed) return;
                landed = true;
                el.remove();
                renderChip();
                syncHud();
                if (target) {
                    target.classList.remove('is-bump');
                    void target.offsetWidth;
                    target.classList.add('is-bump');
                    setTimeout(() => target.classList.remove('is-bump'), 700);
                }
            };
            anim.onfinish = land;
            setTimeout(land, 3200); // подстраховка, если анимация не доиграла (приложение свёрнуто)
        }, delay || 0);
        return true;
    }

    // ---------- Запуск: серверный авторитет в Telegram, локальный режим вне Telegram ----------
    function init() {
        const now = Date.now();
        const collection = readCollection();

        if (hasServer()) {
            state.active = true;
            state.lastVisit = now;
            if (!state.firstSeen) state.firstSeen = now;
            if (isLiteMode()) {
                state.level = 1;
                activeViewLevel = 1;
                state.done = false;
                state.hintSeen = true;
            }
            ensureQuest(state.level);
            saveState(true);
            renderChip();
            bindUi();
            setupHud();
            initialSyncPromise = syncEconomy().finally(() => { serverSynced = true; });
            return;
        }

        if (isLiteMode()) {
            // Одноразовый чистый старт Альфа-теста для всех не-VIP (локальный фолбэк вне Telegram)
            if (!state.flags || !state.flags[ALPHA_RESET_FLAG]) {
                const prevBoughtP = state.boughtP || 0;
                const prevBoughtG = state.boughtG || 0;
                const prevRefGold = state.refGold || 0;
                const prevRefCount = state.refCount || 0;
                const prevRefNotified = state.refNotifiedCount || 0;
                const prevLastGiftAt = state.lastGiftAt || 0;
                const prevLastStoryAt = state.lastStoryAt || 0;
                state = emptyState();
                state.boughtP = prevBoughtP;
                state.boughtG = prevBoughtG;
                state.refGold = prevRefGold;
                state.refCount = prevRefCount;
                state.refNotifiedCount = prevRefNotified;
                state.lastGiftAt = prevLastGiftAt;
                state.lastStoryAt = prevLastStoryAt;
                state.level = 1;
                activeViewLevel = 1;
                state.firstSeen = now;
                state.lastVisit = now;
                state.flags = {
                    migrated: now,
                    welcome: now,
                    [ALPHA_RESET_FLAG]: now
                };
                state.resetAt = ALPHA_RESET_AT;
                state.hintSeen = true;
                state.active = true;
            }
            state.level = 1;
            activeViewLevel = 1;
            state.done = false;
            if (!state.firstSeen) state.firstSeen = now;
        } else {
            if (!state.flags.migrated) {
                state.flags.migrated = now;
                let draws = 0;
                let earliest = 0;
                collection.forEach(item => {
                    const c = item && typeof item === 'object' && item.count ? parseInt(item.count, 10) || 1 : 1;
                    draws += c;
                    const t = item && item.date ? Date.parse(item.date) : NaN;
                    if (!isNaN(t) && (!earliest || t < earliest)) earliest = t;
                });
                state.practiceAll += draws;
                state.goldAll += readNum('gift_sent_count') + readNum('story_share_count') * 3;
                if (!state.firstSeen) state.firstSeen = earliest || now;
                if (draws > 0 || readNum('gift_sent_count') || readNum('story_share_count')) state.active = true;
            }
            if (!state.firstSeen) state.firstSeen = now;

            giveOnce('welcome', 'на начало пути');

            if (state.lastVisit && now - state.lastVisit >= 7 * 86400000) {
                giveOnce('back_' + dayKey(), '— мы скучали');
            }
            const moon = moonEvent();
            if (moon) giveOnce('moon_' + dayKey(), moon === 'new' ? 'в новолуние' : 'в полнолуние');
            if (now - state.firstSeen >= 30 * 86400000 && collection.length) giveOnce('day30', 'за 30 дней с нами');
        }

        state.lastVisit = now;
        ensureQuest(state.level);
        maybeAdvance();
        saveState(true);
        renderChip();
        bindUi();
        setupHud();
        pullCloud();
    }

    // ---------- Кнопка-медальон на главной (вместо Луны и старой боковой плашки) ----------
    function thumbFallbackLevel(level) {
        for (let l = level; l >= 1; l--) {
            if (artOf(l)) return l;
        }
        return 1;
    }

    let whisperDismissedMem = false;

    function whisperStorageKey() {
        const uid = currentUserId();
        return uid ? `${WHISPER_KEY_PREFIX}_${uid}` : WHISPER_KEY_PREFIX;
    }

    function isWhisperDismissed() {
        if (whisperDismissedMem) return true;
        if (state && state.flags && state.flags[WHISPER_KEY_PREFIX]) return true;
        try { return localStorage.getItem(whisperStorageKey()) === '1'; } catch (_) { return false; }
    }

    function dismissWhisper() {
        whisperDismissedMem = true;
        if (state) {
            if (!state.flags) state.flags = {};
            state.flags[WHISPER_KEY_PREFIX] = true;
        }
        try { localStorage.setItem(whisperStorageKey(), '1'); } catch (_) {}
        try { saveState(true); } catch (_) {}
        const el = document.getElementById('mandalaWhisper');
        if (el) el.hidden = true;
    }

    function getEntryInfo() {
        const enabled = isVip();
        const lite = isLiteMode();
        const pr = lite ? getLevelProgress(1) : getProgress();
        const silver = pr.dropsP || 0;
        const gold = pr.dropsG || 0;
        const waiting = silver + gold;
        const needsWelcomeGift = lite && !(state.flags && state.flags[ALPHA_WELCOME_FLAG]);
        const complete = !!(pr.done || (lite && pr.complete));
        const canPaint = enabled && (needsWelcomeGift || (!(complete || pr.soon) && waiting > 0));
        const painted = (pr.paintedP || 0) + (pr.paintedG || 0);
        return { enabled, lite, canPaint, needsWelcomeGift, waiting, silver, gold, painted, complete };
    }

    function renderWhisper(info) {
        const el = document.getElementById('mandalaWhisper');
        if (!el) return;
        const dash = document.getElementById('cooldownDashboard');
        const dashAwake = !!(dash && !dash.classList.contains('is-sleeping'));
        const show = !!(
            info &&
            info.enabled &&
            info.painted === 0 &&
            info.canPaint &&
            !isWhisperDismissed() &&
            !isPathOpen() &&
            (dashAwake || info.waiting >= 2)
        );
        el.hidden = !show;
        if (!show) return;

        const txt = document.getElementById('mandalaWhisperText');
        const btnLabel = document.getElementById('mandalaWhisperBtnLabel');
        if (txt) {
            if (info.needsWelcomeGift && info.waiting > 0) {
                txt.textContent = `У вас уже ${info.waiting} ${talismanWord(info.waiting)} и подарок от Джамили — прикоснитесь к мандале, чтобы раскрасить первые лепестки`;
            } else if (info.needsWelcomeGift) {
                txt.textContent = 'Внутри ждёт ваша первая мандала и подарок от Джамили — прикоснитесь, чтобы раскрасить первые лепестки';
            } else {
                txt.textContent = `У вас накопилось ${info.waiting} ${talismanWord(info.waiting)} — прикоснитесь к мандале, чтобы раскрасить первые лепестки`;
            }
        }
        if (btnLabel) {
            btnLabel.textContent = info.needsWelcomeGift ? 'Забрать подарок и раскрасить' : 'Открыть мандалу';
        }
    }

    function setCrownPill(pill, label, withArrow) {
        if (!pill) return;
        pill.textContent = '';
        const textSpan = document.createElement('span');
        textSpan.textContent = label;
        pill.appendChild(textSpan);
        if (withArrow) {
            const arrow = document.createElement('span');
            arrow.className = 'cd-mandala-pill-arrow';
            arrow.setAttribute('aria-hidden', 'true');
            arrow.textContent = '›';
            pill.appendChild(arrow);
        }
    }

    function renderChip() {
        const chip = document.getElementById('giftCounterChip');
        if (chip) {
            chip.classList.add('is-mandala-hidden');
            chip.classList.remove('has-drops');
        }
        const btn = document.getElementById('mandalaCrownBtn');
        const pill = document.getElementById('mandalaCrownPill');
        const canvas = document.getElementById('mandalaCrownCanvas');
        const info = getEntryInfo();
        const vip = info.enabled;
        const lite = info.lite;
        const pr = lite ? getLevelProgress(1) : getProgress();
        const waiting = info.waiting;
        const needsWelcomeGift = info.needsWelcomeGift;
        const canPaintNow = info.canPaint;
        const filled = info.painted;

        if (pill) {
            if (!vip) setCrownPill(pill, 'Раскрасить', false);
            else if (needsWelcomeGift) setCrownPill(pill, 'Раскрасить мандалу', true);
            else if (canPaintNow) setCrownPill(pill, `Раскрасить · ${waiting}`, true);
            else if (info.complete) setCrownPill(pill, 'Моя мандала ✨', true);
            else setCrownPill(pill, 'Моя мандала', true);
        }
        if (btn) {
            btn.classList.toggle('has-drops', canPaintNow);
            if (!vip) {
                btn.setAttribute('aria-label', 'Моя мандала. Раскраска скоро откроется');
            } else if (needsWelcomeGift) {
                btn.setAttribute('aria-label', 'Открыть мою мандалу и получить первый подарок от мастера Джамили');
            } else if (canPaintNow) {
                btn.setAttribute('aria-label', `${waiting} ${talismanWord(waiting)}. Раскрасить мандалу`);
            } else {
                btn.setAttribute('aria-label', `Моя мандала: раскрашено ${filled} ${petalsWord(filled)}. Открыть «Твой путь»`);
            }
        }
        renderWhisper(info);
        try {
            if (typeof window.syncMandalaEntryPoints === 'function') window.syncMandalaEntryPoints(info);
        } catch (_) {}
        if (canvas && window.MandalaCanvas && window.MandalaCanvas.renderThumb) {
            const targetLevel = lite ? 1 : (vip ? (pr.art ? pr.level : thumbFallbackLevel(pr.level)) : 1);
            const art = artOf(targetLevel);
            if (art) {
                const paint = vip ? paintMapOf(targetLevel) : {};
                const effects = (vip && !lite) ? activeEffectsOf(targetLevel) : [];
                const key = art.key + ':' + (vip ? JSON.stringify(paint) + ':' + effects.join(',') : 'empty');
                if (canvas._thumbKey !== key) {
                    canvas._thumbKey = key;
                    window.MandalaCanvas.renderThumb(canvas, art, paint, { effects, bindTouchEl: btn }).catch(() => {
                        if (canvas._thumbKey === key) canvas._thumbKey = '';
                    });
                } else if (canvas._thumbCtrl) {
                    canvas._thumbCtrl.kick();
                }
            }
        }
    }

    // ---------- Экран «Твой путь» ----------
    function isPathOpen() {
        const sec = document.getElementById('path');
        return !!(sec && sec.classList.contains('active'));
    }

    let view = null;        // движок текущей мандалы (js/mandalaCanvas.js)
    let viewLevel = 0;
    let selectedId = 0;
    let selectedPt = null;
    let highlightUnpainted = false;

    function updateZoomUi(scale, min, max) {
        const s = typeof scale === 'number' ? scale : 1;
        const lo = typeof min === 'number' ? min : 1;
        const hi = typeof max === 'number' ? max : 3.5;
        const isBase = s <= lo + 0.01;
        const outBtn = document.getElementById('mandalaZoomOutBtn');
        const resetBtn = document.getElementById('mandalaZoomResetBtn');
        const inBtn = document.getElementById('mandalaZoomInBtn');
        if (outBtn) outBtn.disabled = isBase;
        if (resetBtn) {
            resetBtn.disabled = isBase;
            resetBtn.textContent = isBase ? '1×' : s.toFixed(1).replace(/\.0$/, '') + '×';
        }
        if (inBtn) inBtn.disabled = s >= hi - 0.01;
    }

    function syncToolsUi(pr) {
        const tools = document.getElementById('mandalaTools');
        const hlBtn = document.getElementById('mandalaHighlightBtn');
        const hasArt = !!(pr && !pr.soon && window.MandalaCanvas);
        if (tools) tools.hidden = !hasArt;
        const showHl = hasArt && !pr.complete;
        if (!showHl && highlightUnpainted) {
            highlightUnpainted = false;
            if (view && view.setHighlightUnpainted) view.setHighlightUnpainted(false);
        }
        if (hlBtn) {
            hlBtn.hidden = !showHl;
            hlBtn.classList.toggle('is-active', highlightUnpainted);
            hlBtn.setAttribute('aria-pressed', highlightUnpainted ? 'true' : 'false');
        }
        if (view && view.getZoom) updateZoomUi(view.getZoom(), 1, 3.5);
        else updateZoomUi(1, 1, 3.5);
    }

    function paintOf(id) {
        const p = paintMapOf(activeViewLevel)[id];
        return p ? p.c : undefined;
    }

    function canPaintRegion(r) {
        const pr = getLevelProgress(activeViewLevel);
        const pMap = paintMapOf(activeViewLevel);
        if (pr.complete || pMap[r.id]) return false;
        return r.layer === 'gold' ? pr.dropsG > 0 : pr.dropsP > 0;
    }

    function switchViewLevel(targetLevel) {
        const clamped = Math.max(1, Math.min(state.level, targetLevel || 1));
        if (clamped === activeViewLevel) return;
        stopPreview();
        hidePalette();
        highlightUnpainted = false;
        activeViewLevel = clamped;
        renderPath();
    }

    function renderPath() {
        const box = document.getElementById('mandalaArt');
        if (!box) return;
        maybeAdvance();
        if (isLiteMode()) {
            activeViewLevel = 1;
        } else {
            activeViewLevel = Math.max(1, Math.min(state.level, activeViewLevel || state.level));
        }
        const pr = getLevelProgress(activeViewLevel);
        if (!view || viewLevel !== pr.level) {
            stopPreview();
            hidePalette();
            highlightUnpainted = false;
        }
        renderTexts(pr);
        if (pr.soon || !window.MandalaCanvas) {
            if (view) { view.destroy(); view = null; viewLevel = 0; }
            box.classList.remove('mrich', 'is-alive', 'mrich--nospin');
            box.innerHTML = '<div class="mrich-soon"><p class="mrich-soon-title">Следующая мандала готовится</p>' +
                '<p class="mrich-soon-text">Талисманы копятся и дождутся её.</p></div>';
            syncToolsUi(pr);
            return;
        }
        const effs = isLiteMode() ? [] : activeEffectsOf(pr.level);
        if (!view || viewLevel !== pr.level) {
            if (view) view.destroy();
            viewLevel = pr.level;
            view = window.MandalaCanvas.create(box, {
                art: pr.art,
                label: `Моя мандала «${pr.art.title}»`,
                effects: effs,
                paintOf,
                canPaint: canPaintRegion,
                onTap,
                onLongPress: isRealVip() ? askReset : null,
                onZoomChange: updateZoomUi
            });
            view.ready.catch(() => {
                box.innerHTML = '<p class="mandala-error">Не удалось загрузить мандалу. Проверьте интернет и откройте экран снова.</p>';
                view = null;
                viewLevel = 0;
                syncToolsUi({ soon: true });
            });
        } else {
            if (view.setEffects) view.setEffects(effs);
            view.refresh();
        }
        if (view) view.setAlive(pr.complete);
        syncToolsUi(pr);
    }

    function renderTexts(pr) {
        const curPr = getProgress();
        const cap = document.getElementById('mandalaCaption');
        const sub = document.getElementById('mandalaSubcaption');
        const levels = document.getElementById('mandalaLevels');
        const streakEl = document.getElementById('mandalaStreak');
        const hint = document.getElementById('mandalaHint');
        const total = pr.practiceCap + pr.goldCap;
        const filled = pr.paintedP + pr.paintedG;
        const leftP = pr.practiceCap - pr.paintedP;
        const leftG = pr.goldCap - pr.paintedG;
        const allDrops = pr.dropsP + pr.dropsG;

        const lite = isLiteMode();

        if (cap) {
            if (!lite && pr.isCurrent && curPr.done) cap.textContent = 'Все пять мандал раскрашены ✨';
            else if (pr.soon) cap.textContent = `Мандала ${pr.level} из ${LEVEL_COUNT} готовится`;
            else if (pr.complete) cap.textContent = `«${pr.art.title}» раскрашена ✨`;
            else cap.textContent = `«${pr.art.title}» · раскрашено ${filled} из ${total}`;
        }

        const progFill = document.getElementById('mandalaProgressFill');
        if (progFill) {
            const pct = total > 0 ? Math.min(100, Math.round((filled / total) * 100)) : 0;
            progFill.style.width = pct + '%';
        }

        const silverCountEl = document.getElementById('mandalaSilverCount');
        const goldCountEl = document.getElementById('mandalaGoldCount');
        if (silverCountEl) silverCountEl.textContent = String(pr.dropsP);
        if (goldCountEl) goldCountEl.textContent = String(pr.dropsG);

        const convertBtn = document.getElementById('mandalaConvertBtn');
        if (convertBtn) {
            convertBtn.hidden = !!pr.soon || (lite && pr.complete);
            convertBtn.disabled = pr.dropsP < CONVERT_RATE;
        }

        const effectsBtn = document.getElementById('mandalaEffectsBtn');
        const effectsBadge = document.getElementById('mandalaEffectsBadge');
        if (effectsBtn) {
            effectsBtn.hidden = !!(pr.soon || !window.MandalaCanvas);
            if (effectsBadge) {
                const ownedCount = ownedEffectsOf(pr.level).length;
                effectsBadge.textContent = `${ownedCount} / ${EFFECTS.length}`;
            }
        }

        const viewBanner = document.getElementById('mandalaViewBanner');
        const viewBannerText = document.getElementById('mandalaViewBannerText');
        if (viewBanner) {
            viewBanner.hidden = pr.isCurrent;
            if (!pr.isCurrent && viewBannerText && pr.art) {
                viewBannerText.textContent = `Просмотр: «${pr.art.title}» (${pr.level} из ${LEVEL_COUNT})`;
            }
        }

        const questCard = document.getElementById('mandalaQuestCard');
        const questProgress = document.getElementById('mandalaQuestProgress');
        const questFill = document.getElementById('mandalaQuestFill');
        const questDesc = document.getElementById('mandalaQuestDesc');
        if (questCard && curPr.quest) {
            questCard.hidden = !!(curPr.done || curPr.soon || !pr.isCurrent || (lite && pr.complete));
            questCard.classList.toggle('is-done', curPr.quest.done);
            if (questProgress) {
                questProgress.textContent = curPr.quest.done
                    ? `${curPr.quest.target} / ${curPr.quest.target} ✨`
                    : `${curPr.quest.shares} / ${curPr.quest.target}`;
            }
            if (questFill) {
                questFill.style.width = Math.round((curPr.quest.shares / curPr.quest.target) * 100) + '%';
            }
            if (questDesc) {
                if (curPr.quest.done) {
                    questDesc.textContent = 'Все 5 шагов этой мандалы собраны! Приглашайте подруг в «Круг света» за +2 ☀️.';
                } else {
                    const giftLeft = formatCooldownLeft((state.lastGiftAt || 0) + GIFT_COOLDOWN_MS);
                    const statusText = giftLeft ? `след. награда через ${giftLeft}` : 'доступно сейчас';
                    questDesc.textContent = isPremium()
                        ? `Подарок подруге (раз в 24 ч) или сторис (раз в 48 ч): +1 🌙 · ${statusText}`
                        : `За отправку подруге (раз в 24 ч): +1 🌙 · ${statusText}`;
                }
            }
        }

        const refCountEl = document.getElementById('mandalaRefCount');
        if (refCountEl) {
            refCountEl.textContent = `Пришло: ${state.refCount || 0} из ${REF_CAP}`;
        }

        const storyBtn = document.getElementById('mandalaStoryBtn');
        if (storyBtn) storyBtn.hidden = !isPremium();

        const buyBtn = document.getElementById('mandalaBuyBtn');
        if (buyBtn) buyBtn.hidden = !!(curPr.done || curPr.soon || !pr.isCurrent);

        if (sub) {
            const parts = [];
            if (lite) {
                if (pr.complete) {
                    parts.push('Альфа-тест 1-й мандалы пройден. Новые талисманы на паузе — скоро откроются все 5 мандал.');
                } else {
                    const canP = leftP > 0 ? Math.min(pr.dropsP, leftP) : 0;
                    const canG = Math.min(pr.dropsG, leftG);
                    if (canP + canG > 0) {
                        parts.push('Нажмите на мерцающую область и выберите оттенок.');
                    } else if (leftP > 0) {
                        parts.push(`Практика приносит до 4 🌙 в день, подарок подруге — +1 🌙 (раз в 24 ч). Осталось ${leftP} ${plural(leftP, 'область', 'области', 'областей')}.`);
                    }
                    if (leftP === 0 && leftG > 0) {
                        const gf = pr.art.goldForms || ['золотой лепесток', 'золотых лепестка', 'золотых лепестков'];
                        parts.push(`Почти готово! Осталось ${leftG} ${plural(leftG, gf[0], gf[1], gf[2])}: превратите 3 🌙 → 1 ☀️.`);
                    } else if (leftG > 0 && pr.dropsG === 0 && pr.dropsP >= CONVERT_RATE) {
                        parts.push('Для золотых лепестков можно превратить 3 серебряных в 1 золотой.');
                    }
                }
            } else if (!pr.isCurrent && pr.art) {
                parts.push(pr.complete
                    ? 'Можно любоваться, добавлять эффекты за 3 ☀️ или перерисовать мандалу заново за 9 ☀️.'
                    : `Вы перерисовываете «${pr.art.title}». Осталось ${leftP + leftG} ${plural(leftP + leftG, 'область', 'области', 'областей')}.`);
            } else if (curPr.done) {
                parts.push('Спасибо, что несёте свет. Продолжайте практику и дарите карты подругам.');
            } else if (pr.complete && artOf(pr.level + 1)) {
                parts.push(`Ваша следующая мандала «${artOf(pr.level + 1).title}» уже ждёт.`);
                if (allDrops > 0) parts.push(`${allDrops} ${talismanWord(allDrops)} готовы для неё.`);
            } else if (pr.soon || pr.complete) {
                parts.push('Следующая мандала готовится.');
                if (allDrops > 0) parts.push(`${allDrops} ${talismanWord(allDrops)} дождутся её.`);
                else parts.push('Талисманы за практику и подарки будут копиться для неё.');
            } else {
                const canP = leftP > 0 ? Math.min(pr.dropsP, leftP) : 0;
                const canG = Math.min(pr.dropsG, leftG);
                if (canP + canG > 0) {
                    const have = [];
                    if (pr.dropsP > 0) have.push(`${pr.dropsP} ${silverWord(pr.dropsP)}`);
                    if (pr.dropsG > 0) have.push(`${pr.dropsG} ${goldWord(pr.dropsG)}`);
                    parts.push(`У Вас ${have.join(' и ')}. Нажмите на мерцающую область и выберите картину.`);
                } else if (leftP > 0) {
                    parts.push(`Практика приносит до 4 🌙 за день, а задание мандалы — ещё 5 🌙. Осталось ${leftP} ${plural(leftP, 'область', 'области', 'областей')}.`);
                }
                if (leftP === 0 && leftG > 0) {
                    const gf = pr.art.goldForms || ['золотой лепесток', 'золотых лепестка', 'золотых лепестков'];
                    parts.push(`Почти готово! Осталось ${leftG} ${plural(leftG, gf[0], gf[1], gf[2])}: превратите 3 🌙 → 1 ☀️ или выберите набор красок.`);
                    if (pr.dropsP > 0 && pr.dropsP < CONVERT_RATE) parts.push(`${pr.dropsP} ${silverWord(pr.dropsP)} уже в копилке.`);
                } else if (leftG > 0 && pr.dropsG === 0) {
                    parts.push(pr.dropsP >= CONVERT_RATE
                        ? 'Золотые лепестки проявляются золотыми талисманами — можно превратить 3 серебряных в 1 золотой.'
                        : 'Золотые лепестки проявляются золотыми талисманами (обмен 3 🌙 → 1 ☀️ или подарки Джамили).');
                }
            }
            sub.textContent = parts.join(' ');
        }

        if (levels) {
            levels.innerHTML = '';
            for (let n = 1; n <= LEVEL_COUNT; n++) {
                const nPr = n <= state.level ? getLevelProgress(n) : null;
                const isDone = n < state.level || (nPr && nPr.complete);
                const isCurrent = n === state.level;
                const isViewing = n === pr.level;
                if (n <= state.level && artOf(n)) {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'mandala-level-btn' + (isDone ? ' is-done' : '') + (isCurrent ? ' is-current' : '') + (isViewing ? ' is-viewing' : '');
                    btn.textContent = String(n);
                    const artN = artOf(n);
                    btn.setAttribute('aria-label', `Мандала ${n}: «${artN.title}»`);
                    if (isViewing) btn.setAttribute('aria-current', 'page');
                    btn.addEventListener('click', () => {
                        haptic('select');
                        switchViewLevel(n);
                    });
                    levels.appendChild(btn);
                } else {
                    const dot = document.createElement('span');
                    dot.className = 'mandala-level-dot' + (isDone ? ' is-done' : '') + (isCurrent ? ' is-current' : '');
                    dot.setAttribute('aria-hidden', 'true');
                    levels.appendChild(dot);
                }
            }
            levels.setAttribute('aria-label', `Мандала ${pr.level} из ${LEVEL_COUNT}`);
        }

        if (streakEl) {
            const s = Math.max(1, readNum('practice_streak_count'));
            streakEl.textContent = `🕯 Ритм: ${s} ${plural(s, 'день', 'дня', 'дней')} подряд`;
        }

        if (hint) hint.hidden = lite || !pr.isCurrent || !!state.hintSeen;

        // У раскрашенной мандалы — кнопка к посланию, следующей мандале и платной перерисовке (в Lite — только сохранение)
        if (pr.complete) {
            const pal = paletteEl();
            if (pal && !selectedId) {
                pal.hidden = false;
                pal.innerHTML = '';
                if (lite) {
                    const saveBtn = document.createElement('button');
                    saveBtn.type = 'button';
                    saveBtn.className = 'mrich-finish-open';
                    saveBtn.textContent = 'Сохранить мандалу';
                    saveBtn.addEventListener('click', () => openWallpaper(pr.art));
                    pal.appendChild(saveBtn);
                } else {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'mrich-finish-open';
                    b.textContent = '✨ Послание мандалы';
                    b.addEventListener('click', () => openFinish(pr.art));
                    pal.appendChild(b);
                    if (pr.isCurrent && !curPr.done && artOf(state.level + 1)) {
                        const n = document.createElement('button');
                        n.type = 'button';
                        n.className = 'mrich-finish-open mrich-next-open';
                        n.textContent = '✨ Открыть следующую мандалу';
                        n.addEventListener('click', openNext);
                        pal.appendChild(n);
                    }
                    const rep = document.createElement('button');
                    rep.type = 'button';
                    rep.className = 'mrich-finish-open mrich-repaint-open';
                    rep.textContent = `Перерисовать заново · ${REPAINT_COST} ☀️`;
                    rep.addEventListener('click', () => openRepaintModal(pr.level));
                    pal.appendChild(rep);
                }
            }
        }
    }

    function openNext() {
        haptic('success');
        stopPreview();
        closeOverlay();
        if (maybeAdvance(true)) {
            renderChip();
            renderPath();
        }
    }

    // ---------- Раскраска ----------
    const paletteEl = () => document.getElementById('mandalaPalette');

    function hidePalette() {
        selectedId = 0;
        selectedPt = null;
        if (view) view.select(null);
        const pal = paletteEl();
        if (pal) { pal.hidden = true; pal.innerHTML = ''; }
    }

    function showMessage(text) {
        if (view) view.select(null);
        selectedId = 0;
        const pal = paletteEl();
        if (!pal) return;
        pal.hidden = false;
        pal.innerHTML = '';
        const p = document.createElement('p');
        p.className = 'mandala-palette-msg';
        p.textContent = text;
        pal.appendChild(p);
    }

    function onTap(region, pt) {
        const pr = getLevelProgress(activeViewLevel);
        const pMap = paintMapOf(activeViewLevel);
        if (!region) { hidePalette(); renderTexts(pr); return; }
        if (pr.complete) return;
        if (region.layer === 'decor') { showMessage('Это узор. Он засияет сам, когда Вы раскрасите соседние лепестки ✨'); return; }
        if (pMap[region.id]) { showMessage('Эта область уже проявлена Вами 🌸'); return; }
        const isGold = region.layer === 'gold';
        if ((isGold ? pr.dropsG : pr.dropsP) <= 0) {
            if (isLiteMode()) {
                showMessage(isGold
                    ? 'Золотые лепестки проявляются золотыми талисманами: пригласите подругу (+2 ☀️) или превратите 3 серебряных в 1 золотой.'
                    : 'Серебряные талисманы дарит ежедневная практика (до 4 в день) и подарок подруге (+1 🌙 раз в 24 ч).');
            } else {
                showMessage(isGold
                    ? 'Золотые лепестки проявляются золотыми талисманами: их можно получить превратив 3 серебряных в 1 золотой или в подарок от Джамили.'
                    : 'Серебряные талисманы дарит практика (до 4 за день) и задание «Поделиться светом».');
            }
            return;
        }

        haptic('select');
        selectedId = region.id;
        selectedPt = pt;
        view.select(region.id);

        const pal = paletteEl();
        if (!pal) return;
        pal.hidden = false;
        pal.innerHTML = '';
        const label = document.createElement('span');
        label.className = 'mandala-palette-label';
        label.textContent = `${region.name || LAYER_NAMES[region.layer] || 'Область'}: какой картиной проявить?`;
        pal.appendChild(label);
        const row = document.createElement('div');
        row.className = 'mandala-palette-row mrich-swatches';
        pr.art.variants.forEach((name, v) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'mrich-swatch';
            b.setAttribute('aria-label', `Картина «${name}»`);
            b.appendChild(view.preview(region.id, v, 168));
            const cap = document.createElement('span');
            cap.textContent = name;
            b.appendChild(cap);
            b.addEventListener('click', () => paintRegion(region.id, region.layer, v));
            row.appendChild(b);
        });
        pal.appendChild(row);
    }

    function paintRegion(id, layer, v) {
        const targetLevel = activeViewLevel;
        const pr = getLevelProgress(targetLevel);
        const key = artKeyOf(targetLevel);
        if (!state.paints[key]) state.paints[key] = {};
        const pMap = state.paints[key];
        if (!view || view.isBusy() || pMap[id] || pr.complete || id !== selectedId) return;
        if (layer === 'gold') {
            if (pr.dropsG <= 0) return;
            state.goldSpent += 1;
        } else {
            if (pr.dropsP <= 0) return;
            state.practiceSpent += 1;
        }
        const pt = selectedPt;
        const paintedLayer = layer === 'gold' ? 'gold' : 'p';
        pMap[id] = { l: paintedLayer, c: v };
        syncCurrentPaintAlias();
        saveState();
        haptic('light');
        const pal = paletteEl();
        if (pal) { pal.hidden = true; pal.innerHTML = ''; }
        selectedId = 0;
        selectedPt = null;
        sendEconomyEvent({ type: 'paint', mandalaKey: key, level: targetLevel, regionId: id, layer: paintedLayer, variant: v });
        trackMandalaGoal('mandala_paint', {
            mode: isLiteMode() ? 'lite' : 'vip',
            mandala: key,
            layer: paintedLayer,
            painted_total: Object.keys(pMap).length
        });

        view.reveal(id, v, pt, () => {
            const after = getLevelProgress(targetLevel);
            renderChip();
            if (activeViewLevel === targetLevel) {
                renderTexts(after);
                view.refresh();
            }
            if (after.complete) {
                haptic('success');
                highlightUnpainted = false;
                if (activeViewLevel === targetLevel) {
                    view.setHighlightUnpainted(false);
                    view.resetZoom();
                    view.celebrate();
                    view.setAlive(true);
                    syncToolsUi(after);
                }
                trackMandalaGoal('mandala_complete', {
                    mode: isLiteMode() ? 'lite' : 'vip',
                    mandala: key
                });
                if (isLiteMode()) {
                    saveState();
                    renderChip();
                    syncHud();
                    if (activeViewLevel === targetLevel) renderTexts(getLevelProgress(targetLevel));
                    setTimeout(() => openFinishLite(after.art), 2500);
                } else {
                    const finishFlag = 'finished_' + key;
                    const gotFinishGift = giveOnce(finishFlag, 'за раскрашенную мандалу');
                    if (after.isCurrent) {
                        const nextArt = artOf(after.level + 1);
                        if (nextArt) toast(`Открыта новая мандала: «${nextArt.title}» 🪷`);
                    }
                    saveState();
                    renderChip();
                    if (activeViewLevel === targetLevel) renderTexts(getLevelProgress(targetLevel));
                    if (gotFinishGift) {
                        sendEconomyEvent({ type: 'djamilia_gift', flag: finishFlag });
                    }
                    setTimeout(() => openFinish(after.art), 2700);
                }
            }
        });
    }

    // ---------- Завершение: послание, обои, сторис ----------
    function majorityVariant() {
        const n = [0, 0, 0];
        const pMap = paintMapOf(activeViewLevel);
        Object.keys(pMap).forEach(id => { const c = pMap[id].c; n[c] = (n[c] || 0) + 1; });
        return n.indexOf(Math.max(...n));
    }

    let pendingRefNotice = null;

    function pluralFriends(n) {
        const mod100 = Math.abs(n) % 100;
        const mod10 = mod100 % 10;
        if (mod100 >= 11 && mod100 <= 14) return 'подруг';
        if (mod10 === 1) return 'подруга';
        if (mod10 >= 2 && mod10 <= 4) return 'подруги';
        return 'подруг';
    }

    function closeOverlay() {
        const o = document.getElementById('mrichOverlay');
        if (o) o.remove();
        if (typeof window.syncTelegramBackButton === 'function') window.syncTelegramBackButton();
    }

    function dismissOverlay() {
        closeOverlay();
        if (pendingRefNotice) {
            const next = pendingRefNotice;
            pendingRefNotice = null;
            setTimeout(() => openReferralBonusModal(next.diff, next.totalCount), 80);
        }
    }

    function enqueueReferralBonusModal(diff, totalCount) {
        if (document.getElementById('mrichOverlay')) {
            if (pendingRefNotice) {
                pendingRefNotice.diff += diff;
                pendingRefNotice.totalCount = Math.max(pendingRefNotice.totalCount, totalCount);
            } else {
                pendingRefNotice = { diff, totalCount };
            }
            return;
        }
        openReferralBonusModal(diff, totalCount);
    }

    function openReferralBonusModal(diff, totalCount) {
        if (!canAccessMandala()) return;
        const gold = diff * 2;
        const pct = Math.min(100, Math.round((totalCount / REF_CAP) * 100));
        haptic('success');
        overlay(card => {
            const tag = document.createElement('span');
            tag.className = 'mrich-alpha-tag';
            tag.textContent = 'Круг света';

            const h = document.createElement('h3');
            h.textContent = diff === 1
                ? 'По вашей ссылке пришла подруга'
                : `По вашей ссылке пришли ${diff} ${pluralFriends(diff)}`;

            const lead = document.createElement('p');
            lead.className = 'mrich-welcome-lead';
            lead.textContent = diff === 1
                ? 'Она открыла свою первую карту — ваш круг света стал шире.'
                : 'Они открыли свои первые карты — ваш круг света стал шире.';

            const giftBox = document.createElement('div');
            giftBox.className = 'mrich-gift-box';
            giftBox.innerHTML =
                '<span class="mrich-gift-label">Начислено на ваш баланс</span>' +
                '<div class="mrich-gift-row">' +
                    `<span class="mrich-gift-item mrich-gift-item--gold">${talismanSvg(true, 24)}<span>+${gold}</span></span>` +
                '</div>';

            const totalBox = document.createElement('div');
            totalBox.className = 'mrich-ref-total';
            totalBox.innerHTML =
                '<div class="mrich-ref-total-head">' +
                    '<span class="mrich-ref-total-label">Всего пришло от вас</span>' +
                    `<strong class="mrich-ref-total-val">${totalCount} ${pluralFriends(totalCount)}</strong>` +
                '</div>' +
                '<div class="mrich-ref-bar" aria-hidden="true">' +
                    `<div class="mrich-ref-bar-fill" style="width:${pct}%"></div>` +
                '</div>' +
                `<span class="mrich-ref-total-sub">Лимит награды: ${totalCount} из ${REF_CAP}</span>`;

            const actions = document.createElement('div');
            actions.className = 'mrich-actions';

            if (!isPathOpen()) {
                const openBtn = button('Открыть мандалу', 'mrich-btn', () => {
                    closeOverlay();
                    const crownBtn = document.getElementById('mandalaCrownBtn');
                    if (crownBtn) crownBtn.click();
                });
                const laterBtn = button('Понятно', 'mrich-btn mrich-btn--secondary', dismissOverlay);
                actions.append(openBtn, laterBtn);
            } else {
                const okBtn = button('Замечательно ✨', 'mrich-btn', dismissOverlay);
                actions.append(okBtn);
            }

            card.append(tag, h, lead, giftBox, totalBox, actions);
        }, { cardClass: 'mrich-card--ref' });
    }

    function overlay(build, opts) {
        opts = opts || {};
        closeOverlay();
        const o = document.createElement('div');
        o.id = 'mrichOverlay';
        o.className = 'mrich-overlay';
        o.setAttribute('role', 'dialog');
        o.setAttribute('aria-modal', 'true');
        const card = document.createElement('div');
        card.className = 'mrich-card' + (opts.cardClass ? ' ' + opts.cardClass : '');
        build(card);
        o.appendChild(card);
        if (!opts.lockBackdrop) {
            o.addEventListener('click', e => { if (e.target === o) dismissOverlay(); });
        }
        document.body.appendChild(o);
        if (typeof window.syncTelegramBackButton === 'function') window.syncTelegramBackButton();
    }

    function button(text, cls, onClick) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = cls;
        b.textContent = text;
        b.addEventListener('click', onClick);
        return b;
    }

    function openAlphaWelcome() {
        if (!isLiteMode() || (state.flags && state.flags[ALPHA_WELCOME_FLAG])) return;
        haptic('select');
        overlay(card => {
            const tag = document.createElement('span');
            tag.className = 'mrich-alpha-tag';
            tag.textContent = 'Альфа-тест';

            const h = document.createElement('h3');
            h.textContent = 'Ваша первая мандала';

            const lead = document.createElement('p');
            lead.className = 'mrich-welcome-lead';
            lead.textContent = '«Лотос рассвета» открывается шаг за шагом - через вашу ежедневную практику и свет, которым вы делитесь.';

            const giftBox = document.createElement('div');
            giftBox.className = 'mrich-gift-box';
            giftBox.innerHTML =
                '<span class="mrich-gift-label">Первый подарок от мастера Джамили</span>' +
                '<div class="mrich-gift-row">' +
                    `<span class="mrich-gift-item">${talismanSvg(false, 22)}<span>+${ALPHA_WELCOME_SILVER}</span></span>` +
                    `<span class="mrich-gift-item mrich-gift-item--gold">${talismanSvg(true, 22)}<span>+${ALPHA_WELCOME_GOLD}</span></span>` +
                '</div>';

            const steps = document.createElement('ul');
            steps.className = 'mrich-steps';
            [
                'Нажмите на мерцающий лепесток и выберите оттенок, который отзывается.',
                'Карта дня, аудио и видео дарят до 4 серебряных талисманов в день, а подарок подруге - +1 🌙 (раз в 24 ч).',
                'За каждую новую подругу по вашей ссылке вы получите +2 золотых талисмана (и +1 ☀️ подруге), а 3 серебряных можно обменять на 1 золотой.'
            ].forEach(txt => {
                const li = document.createElement('li');
                li.textContent = txt;
                steps.appendChild(li);
            });

            const note = document.createElement('p');
            note.className = 'mrich-alpha-note';
            note.textContent = 'Сейчас идёт Альфа-тест 1-й мандалы. Перед запуском всех 5 мандал прогресс может обновиться.';

            const claimBtn = button('Принять подарок и начать', 'mrich-btn', () => {
                if (!state.flags) state.flags = {};
                if (!state.flags[ALPHA_WELCOME_FLAG]) {
                    state.flags[ALPHA_WELCOME_FLAG] = Date.now();
                    state.practiceAll += ALPHA_WELCOME_SILVER;
                    state.goldAll += ALPHA_WELCOME_GOLD;
                    state.active = true;
                    saveState();
                    sendEconomyEvent({
                        type: 'alpha_welcome',
                        silver: ALPHA_WELCOME_SILVER,
                        gold: ALPHA_WELCOME_GOLD
                    });
                    trackMandalaGoal('mandala_welcome_claim', {
                        silver: ALPHA_WELCOME_SILVER,
                        gold: ALPHA_WELCOME_GOLD
                    });
                }
                haptic('success');
                dismissOverlay();
                renderChip();
                syncHud();
                if (isPathOpen()) renderPath();
                toast(`🎁 Подарок от мастера Джамили: +${ALPHA_WELCOME_SILVER} 🌙 и +${ALPHA_WELCOME_GOLD} ☀️`);
            });

            card.append(tag, h, lead, giftBox, steps, note, claimBtn);
        }, { cardClass: 'mrich-card--welcome', lockBackdrop: true });
    }

    function openFinishLite(art) {
        overlay(card => {
            const tag = document.createElement('span');
            tag.className = 'mrich-alpha-tag';
            tag.textContent = 'Альфа-тест пройден';

            const h = document.createElement('h3');
            h.textContent = `«${art.title}» раскрылся`;

            const p = document.createElement('p');
            p.className = 'mrich-card-text';
            p.textContent = 'Ваш первый лотос расцвёл ✨\n\nНовые талисманы сейчас на паузе - впереди вас ждёт полный путь из 5 мандал.';

            card.append(tag, h, p,
                button('Сохранить мандалу', 'mrich-btn', () => openWallpaper(art)),
                button('Любоваться', 'mrich-btn mrich-btn--ghost', closeOverlay));
        }, { cardClass: 'mrich-card--welcome' });
    }

    function openFinish(art) {
        overlay(card => {
            const h = document.createElement('h3');
            h.textContent = `«${art.title}» раскрашена`;
            const p = document.createElement('p');
            p.className = 'mrich-card-text';
            p.textContent = FINISH_TEXT[art.key] || '';
            card.append(h, p,
                button('Сохранить мандалу', 'mrich-btn', () => openWallpaper(art)),
                button('Любоваться', 'mrich-btn mrich-btn--ghost', closeOverlay));
        });
    }

    function openWallpaper(art) {
        if (!view) return;
        const W = 1080, H = 1920, w = document.createElement('canvas');
        w.width = W; w.height = H;
        const c = w.getContext('2d');
        const g = c.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#f6ecf8');
        g.addColorStop(1, '#fcece2');
        c.fillStyle = g;
        c.fillRect(0, 0, W, H);
        // мандала в мягком круге
        const snap = view.snapshot(), size = 1020, m = document.createElement('canvas');
        m.width = m.height = size;
        const mc = m.getContext('2d');
        mc.drawImage(snap, 0, 0, size, size);
        mc.globalCompositeOperation = 'destination-in';
        const rg = mc.createRadialGradient(size / 2, size / 2, size * 0.42, size / 2, size / 2, size / 2);
        rg.addColorStop(0, 'rgba(0,0,0,1)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        mc.fillStyle = rg;
        mc.fillRect(0, 0, size, size);
        c.drawImage(m, (W - size) / 2, 520);
        c.fillStyle = '#a0742e';
        c.textAlign = 'center';
        c.font = '600 96px "Cormorant Garamond", Georgia, serif';   // 15.11: надпись крупнее (было 72 и 40)
        c.fillText(art.title, W / 2, 320);
        c.fillStyle = '#6f5f82';
        c.font = '54px "Cormorant Garamond", Georgia, serif';
        c.fillText('Моя мандала', W / 2, 410);
        let url = '';
        try { url = w.toDataURL('image/jpeg', 0.92); } catch (_) {}
        overlay(card => {
            const h = document.createElement('h3');
            h.textContent = 'Ваша мандала';
            card.appendChild(h);
            const p = document.createElement('p');
            p.className = 'mrich-card-text';
            if (url) {
                const img = document.createElement('img');
                img.className = 'mrich-wall';
                img.src = url;
                img.alt = `Мандала «${art.title}»`;
                p.textContent = 'Нажмите на картинку и удерживайте, чтобы сохранить.';
                card.append(img, p);
            } else {
                p.textContent = 'Не удалось подготовить картинку. Попробуйте ещё раз позже.';
                card.appendChild(p);
            }
            card.appendChild(button('Закрыть', 'mrich-btn mrich-btn--ghost', closeOverlay));
        });
    }

    // Подарок мандалы подруге: сервер (Notifications.gs, prepareMandalaShare) готовит сообщение с картинкой
    // мандалы и кнопкой в бота, Telegram показывает выбор чата. Золотая капля — только если Telegram подтвердил отправку.
    let giftBusy = false;
    function giftMandala(btn) {
        const tg = window.Telegram && window.Telegram.WebApp;
        if (!tg || !tg.initData || typeof tg.shareMessage !== 'function' || typeof tg.isVersionAtLeast !== 'function' || !tg.isVersionAtLeast('8.0')) {
            toast('Дарить мандалу можно в Telegram (нужна свежая версия) ✨');
            return;
        }
        const url = typeof EVENT_CONFIG !== 'undefined' ? EVENT_CONFIG.notifyScriptUrl : '';
        const art = getProgress().art || artOf(1);
        if (!url || !art || giftBusy) return;
        giftBusy = true;
        const label = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Готовим подарок… ✨';
        const controller = typeof AbortController === 'function' ? new AbortController() : null;
        const timeoutId = controller ? setTimeout(() => controller.abort(), 15000) : null;
        fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'prepareMandalaShare', initData: tg.initData, key: art.key, variant: majorityVariant() }),
            signal: controller ? controller.signal : undefined
        })
            .then(r => r.json())
            .then(data => {
                if (data && data.status === 'success' && data.msgId) {
                    tg.shareMessage(data.msgId, sent => { if (sent) award('gift', btn); });
                } else {
                    toast('Не удалось подготовить подарок. Попробуйте ещё раз немного позже.');
                }
            })
            .catch(err => {
                toast(err && err.name === 'AbortError'
                    ? 'Сервер отвечает дольше обычного. Попробуйте ещё раз чуть позже.'
                    : 'Не удалось подготовить подарок. Проверьте интернет и попробуйте ещё раз.');
            })
            .finally(() => {
                if (timeoutId) clearTimeout(timeoutId);
                giftBusy = false;
                btn.disabled = false;
                btn.textContent = label;
            });
    }

    // Сторис с картиной мандалы (только для Telegram Premium).
    // Картинка — готовая images/mandala/<ключ>/story-<картина>.jpg 9:16 на GitHub Pages.
    // Вернулся из редактора сторис слишком быстро — награды нет
    function storyTooFast() {
        toast('Талисманы начисляются только за опубликованную сторис ✨');
    }

    function shareStory(btn) {
        if (!isPremium()) return;
        const tg = window.Telegram && window.Telegram.WebApp;
        if (!tg || typeof tg.shareToStory !== 'function' || typeof tg.isVersionAtLeast !== 'function' || !tg.isVersionAtLeast('7.8')) {
            toast('Поделиться в сторис можно в Telegram (нужна свежая версия) ✨');
            return;
        }
        const art = getProgress().art || artOf(1);
        if (!art) return;
        try {
            const media = new URL(`${art.base}story-${majorityVariant()}.jpg`, window.location.href).toString();
            tg.shareToStory(media, {
                text: `Моя мандала «${art.title}» 🪷 @Djamilia_Kha`,
                widget_link: { url: getRefLink('story'), name: 'Раскрасить свою 🪷' }
            });
            // Telegram не сообщает, опубликована ли история: награда — после возвращения из редактора (app.js, afterStoryReturn)
            if (typeof window.afterStoryReturn === 'function') window.afterStoryReturn(() => award('story', btn), storyTooFast);
            else award('story', btn);
        } catch (_) {
            toast('Не удалось открыть редактор сторис.');
        }
    }

    // ---------- Эффекты мандалы (3 ☀️, 5 с примерка 1 раз на мандалу, тумблер Вкл/Выкл) и перерисовка (9 ☀️) ----------
    let previewState = null;

    function stopPreview() {
        if (!previewState) return;
        clearTimeout(previewState.timerId);
        clearInterval(previewState.tickId);
        previewState = null;
        if (view && view.setPreviewEffect) view.setPreviewEffect(null);
        const bar = document.getElementById('mandalaPreviewBar');
        if (bar) bar.hidden = true;
    }

    function updatePreviewBar() {
        if (!previewState) return;
        const leftMs = Math.max(0, previewState.endAt - Date.now());
        const sec = Math.max(1, Math.ceil(leftMs / 1000));
        const pct = Math.max(0, Math.min(100, (leftMs / EFFECT_PREVIEW_MS) * 100));
        const timerEl = document.getElementById('mandalaPreviewTimer');
        const fillEl = document.getElementById('mandalaPreviewFill');
        if (timerEl) timerEl.textContent = `${sec} с`;
        if (fillEl) fillEl.style.width = pct.toFixed(1) + '%';
    }

    function startEffectPreview(level, effectId) {
        const eff = effectById(effectId);
        const art = artOf(level);
        if (!eff || !art || !view || hasOwnedEffect(level, effectId) || hasUsedTrial(level, effectId)) return;
        stopPreview();
        const key = art.key;
        if (!state.effectTrials || typeof state.effectTrials !== 'object') state.effectTrials = {};
        if (!Array.isArray(state.effectTrials[key])) state.effectTrials[key] = [];
        state.effectTrials[key].push(effectId);
        state.active = true;
        saveState();
        sendEconomyEvent({ type: 'effect_trial', mandalaKey: key, level, effectId });

        closeOverlay();
        const paper = document.querySelector('#mandalaPaneMine .mandala-paper');
        if (paper && typeof paper.scrollIntoView === 'function') {
            try { paper.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
        }

        const labelEl = document.getElementById('mandalaPreviewLabel');
        const buyBtnEl = document.getElementById('mandalaPreviewBuyBtn');
        const bar = document.getElementById('mandalaPreviewBar');
        if (labelEl) labelEl.textContent = `Примерка: ${eff.name}`;
        if (buyBtnEl) buyBtnEl.textContent = `Закрепить · ${EFFECT_COST} ☀️`;
        if (bar) bar.hidden = false;

        if (view && view.setPreviewEffect) view.setPreviewEffect(effectId);
        haptic('select');

        const endAt = Date.now() + EFFECT_PREVIEW_MS;
        previewState = {
            level,
            artKey: key,
            effectId,
            endAt,
            tickId: setInterval(updatePreviewBar, 120),
            timerId: setTimeout(() => {
                const finLevel = level;
                const finEff = effectId;
                stopPreview();
                openEffectOffer(finLevel, finEff);
            }, EFFECT_PREVIEW_MS)
        };
        updatePreviewBar();
    }

    function buyEffect(level, effectId, fromModal) {
        const eff = effectById(effectId);
        const art = artOf(level);
        if (!eff || !art || hasOwnedEffect(level, effectId)) return false;
        const pr = getProgress();
        if (pr.dropsG < EFFECT_COST) {
            openEffectOffer(level, effectId);
            return false;
        }
        stopPreview();
        haptic('success');
        const key = art.key;
        state.goldSpent += EFFECT_COST;
        if (!state.effects || typeof state.effects !== 'object') state.effects = {};
        if (!Array.isArray(state.effects[key])) state.effects[key] = [];
        state.effects[key].push(effectId);
        if (state.disabledEffects && Array.isArray(state.disabledEffects[key])) {
            state.disabledEffects[key] = state.disabledEffects[key].filter(id => id !== effectId);
        }
        state.active = true;
        saveState();
        renderChip();
        syncHud();
        if (isPathOpen()) renderPath();
        toast(`✨ Эффект «${eff.name}» закреплён на мандале «${art.title}»`);
        sendEconomyEvent({ type: 'effect_buy', mandalaKey: key, level, effectId, costGold: EFFECT_COST });
        if (fromModal) openEffectsModal();
        else closeOverlay();
        return true;
    }

    function toggleEffect(level, effectId) {
        const art = artOf(level);
        if (!art || !hasOwnedEffect(level, effectId)) return;
        const key = art.key;
        disabledTouched = true;
        if (!state.disabledEffects || typeof state.disabledEffects !== 'object') state.disabledEffects = {};
        const arr = Array.isArray(state.disabledEffects[key]) ? state.disabledEffects[key].slice() : [];
        const idx = arr.indexOf(effectId);
        if (idx === -1) arr.push(effectId);
        else arr.splice(idx, 1);
        const enabled = idx !== -1;
        if (arr.length) state.disabledEffects[key] = arr;
        else delete state.disabledEffects[key];
        saveState();
        haptic('select');
        if (view && viewLevel === level && view.setEffects) view.setEffects(activeEffectsOf(level));
        renderChip();
        sendEconomyEvent({ type: 'effect_toggle', mandalaKey: key, level, effectId, enabled });
        openEffectsModal();
    }

    function openEffectOffer(level, effectId) {
        const eff = effectById(effectId);
        const art = artOf(level);
        if (!eff || !art) return;
        const pr = getProgress();
        const enough = pr.dropsG >= EFFECT_COST;
        overlay(card => {
            const h = document.createElement('h3');
            h.textContent = `Эффект «${eff.name}»`;
            const p = document.createElement('p');
            p.className = 'mrich-card-text';
            if (enough) {
                p.textContent = `Закрепить это сияние на мандале «${art.title}» за ${EFFECT_COST} ☀️?\n\nЭффект останется на этой мандале навсегда и его можно включать или выключать в любой момент.`;
            } else {
                const need = EFFECT_COST - pr.dropsG;
                p.textContent = `Чтобы закрепить эффект «${eff.name}», нужно ${EFFECT_COST} ☀️ (сейчас у Вас ${pr.dropsG} ☀️, не хватает ${need} ☀️).\n\nЗолотые талисманы получаются при обмене 3 🌙 → 1 ☀️ и в редких подарках Джамили.`;
            }
            card.append(h, p);
            if (enough) {
                card.appendChild(button(`Закрепить за ${EFFECT_COST} ☀️`, 'mrich-btn', () => buyEffect(level, effectId, false)));
            } else if (pr.dropsP >= CONVERT_RATE) {
                card.appendChild(button(`Превратить 3 🌙 → 1 ☀️ (доступно ${pr.dropsP} 🌙)`, 'mrich-btn', () => {
                    if (convertSilverToGold(null, true)) openEffectOffer(level, effectId);
                }));
            }
            card.appendChild(button('К эффектам', 'mrich-btn mrich-btn--secondary', openEffectsModal));
            card.appendChild(button('Закрыть', 'mrich-btn mrich-btn--ghost', closeOverlay));
        });
    }

    function openEffectsModal() {
        haptic('select');
        const level = activeViewLevel;
        const art = artOf(level);
        if (!art) return;
        const pr = getProgress();
        overlay(card => {
            const h = document.createElement('h3');
            h.textContent = `Эффекты для «${art.title}»`;

            const bal = document.createElement('div');
            bal.className = 'mandala-effects-balance';
            bal.innerHTML = `${talismanSvg(true, 16)}<span>У Вас: <strong>${pr.dropsG}</strong> ☀️</span>`;

            const note = document.createElement('p');
            note.className = 'mandala-pack-note';
            note.textContent = `Любой эффект стоит ${EFFECT_COST} ☀️, действует только на выбранную мандалу и комбинируется с другими. Каждый эффект можно примерить бесплатно на 5 секунд 1 раз для этой мандалы.`;

            const list = document.createElement('div');
            list.className = 'mandala-effects-list';

            EFFECTS.forEach(eff => {
                const owned = hasOwnedEffect(level, eff.id);
                const enabled = owned && disabledEffectsOf(level).indexOf(eff.id) === -1;
                const tried = hasUsedTrial(level, eff.id);

                const item = document.createElement('div');
                item.className = 'mandala-effect-item' + (owned ? ' is-owned' : '');

                const top = document.createElement('div');
                top.className = 'mandala-effect-top';
                top.innerHTML =
                    `<span class="mandala-effect-ico">${eff.icon}</span>` +
                    '<div class="mandala-effect-info">' +
                        `<div class="mandala-effect-name">${eff.name}</div>` +
                        `<div class="mandala-effect-desc">${eff.desc}</div>` +
                    '</div>';

                if (owned) {
                    const sw = document.createElement('button');
                    sw.type = 'button';
                    sw.className = 'mandala-switch' + (enabled ? ' is-on' : '');
                    sw.setAttribute('role', 'switch');
                    sw.setAttribute('aria-checked', enabled ? 'true' : 'false');
                    sw.setAttribute('aria-label', `${eff.name}: ${enabled ? 'включён' : 'выключен'}`);
                    sw.innerHTML = '<span class="mandala-switch-knob"></span>';
                    sw.addEventListener('click', () => toggleEffect(level, eff.id));
                    top.appendChild(sw);
                }
                item.appendChild(top);

                const actions = document.createElement('div');
                actions.className = 'mandala-effect-actions';
                if (owned) {
                    const st = document.createElement('span');
                    st.className = 'mandala-effect-status';
                    st.textContent = enabled ? 'Куплено · Включено ✨' : 'Куплено · Выключено';
                    actions.appendChild(st);
                } else {
                    const tryBtn = document.createElement('button');
                    tryBtn.type = 'button';
                    tryBtn.className = 'mandala-effect-try';
                    tryBtn.textContent = tried ? 'Примерка использована' : 'Примерить · 5 с';
                    tryBtn.disabled = tried;
                    tryBtn.addEventListener('click', () => startEffectPreview(level, eff.id));

                    const buyBtn = document.createElement('button');
                    buyBtn.type = 'button';
                    buyBtn.className = 'mandala-effect-buy' + (pr.dropsG < EFFECT_COST ? ' is-short' : '');
                    buyBtn.textContent = `Закрепить · ${EFFECT_COST} ☀️`;
                    buyBtn.addEventListener('click', () => buyEffect(level, eff.id, true));

                    actions.append(tryBtn, buyBtn);
                }
                item.appendChild(actions);
                list.appendChild(item);
            });

            card.append(h, bal, note, list, button('Закрыть', 'mrich-btn mrich-btn--ghost', closeOverlay));
        });
    }

    function openRepaintModal(level) {
        haptic('select');
        const art = artOf(level);
        if (!art) return;
        const pr = getProgress();
        const enough = pr.dropsG >= REPAINT_COST;
        overlay(card => {
            const h = document.createElement('h3');
            h.textContent = `Перерисовать «${art.title}»?`;

            const warn = document.createElement('div');
            warn.className = 'mandala-repaint-warn';
            warn.textContent = `Полное обнуление раскраски этой мандалы стоит ${REPAINT_COST} ☀️.\n\nВсе её лепестки очистятся, и мандалу нужно будет раскрашивать заново. Ранее потраченные серебряные и золотые талисманы НЕ возвращаются. Купленные эффекты этой мандалы сохранятся.`;

            const bal = document.createElement('p');
            bal.className = 'mrich-card-text';
            bal.textContent = enough
                ? `У Вас сейчас ${pr.dropsG} ☀️ — после перерисовки останется ${pr.dropsG - REPAINT_COST} ☀️.`
                : `У Вас сейчас ${pr.dropsG} ☀️ — не хватает ${REPAINT_COST - pr.dropsG} ☀️.`;

            card.append(h, warn, bal);
            if (enough) {
                card.appendChild(button(`Перерисовать за ${REPAINT_COST} ☀️`, 'mrich-btn', () => confirmRepaint(level)));
            } else if (pr.dropsP >= CONVERT_RATE) {
                card.appendChild(button(`Превратить 3 🌙 → 1 ☀️ (сейчас ${pr.dropsP} 🌙)`, 'mrich-btn', () => {
                    if (convertSilverToGold(null, true)) openRepaintModal(level);
                }));
            }
            card.appendChild(button('Отмена', 'mrich-btn mrich-btn--ghost', closeOverlay));
        });
    }

    function confirmRepaint(level) {
        const art = artOf(level);
        const pr = getProgress();
        if (!art || pr.dropsG < REPAINT_COST) return;
        stopPreview();
        closeOverlay();
        hidePalette();
        haptic('success');

        const key = art.key;
        state.goldSpent += REPAINT_COST;
        if (!state.paints || typeof state.paints !== 'object') state.paints = {};
        if (!state.paintRev || typeof state.paintRev !== 'object') state.paintRev = {};
        state.paintRev[key] = (state.paintRev[key] || 0) + 1;
        state.paints[key] = {};
        if (level === state.level) {
            state.done = false;
            syncCurrentPaintAlias();
        }
        state.active = true;
        saveState();
        highlightUnpainted = false;
        if (view && viewLevel === level) {
            view.setHighlightUnpainted(false);
            view.resetZoom();
            view.setAlive(false);
            view.refresh();
        }
        renderChip();
        syncHud();
        renderPath();
        toast(`✨ «${art.title}» очищена — можно раскрашивать заново!`);
        sendEconomyEvent({ type: 'mandala_repaint', mandalaKey: key, level, costGold: REPAINT_COST, rev: state.paintRev[key] });
    }

    // ---------- Покупка набора красок для текущей мандалы (превью до подключения СБП) ----------
    function openPackModal() {
        haptic('select');
        const pr = getProgress();
        const art = pr.art || artOf(1);
        if (!art) return;
        const caps = capsOf(art);
        const pricesMap = (typeof EVENT_CONFIG !== 'undefined' && EVENT_CONFIG.mandalaPrices) ? EVENT_CONFIG.mandalaPrices : {};
        const price = pricesMap[art.key] || pricesMap.default || { fullRub: 490, goldRub: 240 };

        overlay(card => {
            const h = document.createElement('h3');
            h.textContent = `Набор для «${art.title}»`;

            const list = document.createElement('div');
            list.className = 'mandala-pack-list';

            const fullItem = document.createElement('div');
            fullItem.className = 'mandala-pack-item';
            fullItem.innerHTML =
                '<div class="mandala-pack-top">' +
                    '<span class="mandala-pack-name">Закрасить мандалу целиком</span>' +
                    `<span class="mandala-pack-price">${price.fullRub} ₽</span>` +
                '</div>' +
                '<div class="mandala-pack-items">' +
                    `<strong>${caps.practice}</strong>` + talismanSvg(false, 16) +
                    '<span>+</span>' +
                    `<strong>${caps.gold}</strong>` + talismanSvg(true, 16) +
                '</div>';

            const goldItem = document.createElement('div');
            goldItem.className = 'mandala-pack-item';
            goldItem.innerHTML =
                '<div class="mandala-pack-top">' +
                    '<span class="mandala-pack-name">Только золотые солнца</span>' +
                    `<span class="mandala-pack-price">${price.goldRub} ₽</span>` +
                '</div>' +
                '<div class="mandala-pack-items">' +
                    `<strong>${caps.gold}</strong>` + talismanSvg(true, 16) +
                '</div>';

            list.append(fullItem, goldItem);

            const note = document.createElement('p');
            note.className = 'mandala-pack-note';
            note.textContent = 'Если часть мандалы уже раскрашена, неизрасходованные талисманы сохранятся для следующей мандалы.';

            card.append(
                h,
                list,
                note,
                button('Оплата по СБП скоро откроется ✨', 'mrich-btn', () => {
                    closeOverlay();
                    toast('Оплата по СБП появится на следующем этапе ✨');
                }),
                button('Закрыть', 'mrich-btn mrich-btn--ghost', closeOverlay)
            );
        });
    }

    function showDevNotice() {
        haptic('select');
        overlay(card => {
            const h = document.createElement('h3');
            h.textContent = 'Моя мандала 🪷';
            const p = document.createElement('p');
            p.className = 'mrich-card-text';
            p.textContent = 'Раскраска мандалы сейчас в разработке и совсем скоро откроется ✨\n\nВаши практики и подарки подругам уже бережно сохраняются — когда раздел откроется, все талисманы будут ждать Вас внутри.';
            card.append(h, p, button('Хорошо', 'mrich-btn', closeOverlay));
        });
    }

    // ---------- Меню тестера (только VIP): долгое нажатие на мандалу ----------
    function askReset() {
        haptic('success');
        overlay(card => {
            const h = document.createElement('h3');
            h.textContent = 'Меню тестера (VIP)';
            const p = document.createElement('p');
            p.className = 'mrich-card-text';
            p.textContent = 'Выберите действие для проверки мандал и экономики:';
            card.append(
                h,
                p,
                button('Сбросить раскраску и задание', 'mrich-btn', resetPaint),
                button(`+${TEST_PACK_SILVER} 🌙 и +${TEST_PACK_GOLD} ☀️ (для теста)`, 'mrich-btn mrich-btn--secondary', grantTestPack),
                button('Полный сброс (как новый пользователь)', 'mrich-btn mrich-btn--secondary', fullReset),
                button('Закрыть', 'mrich-btn mrich-btn--ghost', closeOverlay)
            );
        });
    }

    function grantTestPack() {
        closeOverlay();
        state.practiceAll += TEST_PACK_SILVER;
        state.goldAll += TEST_PACK_GOLD;
        state.active = true;
        saveState();
        renderChip();
        syncHud();
        renderPath();
        toast(`Тест: начислено +${TEST_PACK_SILVER} 🌙 и +${TEST_PACK_GOLD} ☀️`);
        sendEconomyEvent({ type: 'vip_test_pack', silver: TEST_PACK_SILVER, gold: TEST_PACK_GOLD });
    }

    function resetPaint() {
        stopPreview();
        closeOverlay();
        hidePalette();
        state.paint = {};
        state.paints = {};
        state.paintRev = {};
        state.effects = {};
        state.disabledEffects = {};
        state.effectTrials = {};
        state.level = 1;
        activeViewLevel = 1;
        state.done = false;
        state.practiceSpent = 0;
        state.goldSpent = 0;
        state.quests = { '1': { shares: 0, done: false } };
        Object.keys(state.flags).forEach(f => { if (f.indexOf('finished_') === 0 || f.indexOf('level_') === 0) delete state.flags[f]; });
        state.resetAt = Date.now();
        saveState();
        highlightUnpainted = false;
        if (view) {
            view.setHighlightUnpainted(false);
            view.resetZoom();
            view.setAlive(false);
        }
        renderChip();
        syncHud();
        renderPath();
        toast('Раскраска и задание сброшены ✨');
        sendEconomyEvent({ type: 'reset_paint' });
    }

    function fullReset() {
        stopPreview();
        closeOverlay();
        hidePalette();
        const prevBoughtP = state.boughtP || 0;
        const prevBoughtG = state.boughtG || 0;
        state = emptyState();
        state.boughtP = prevBoughtP;
        state.boughtG = prevBoughtG;
        activeViewLevel = 1;
        state.active = true;
        state.firstSeen = Date.now();
        state.lastVisit = Date.now();
        state.flags.migrated = Date.now();
        giveOnce('welcome', 'на начало пути');
        ensureQuest(1);
        state.resetAt = Date.now();
        saveState();
        highlightUnpainted = false;
        if (view) {
            view.setHighlightUnpainted(false);
            view.resetZoom();
            view.setAlive(false);
        }
        renderChip();
        syncHud();
        renderPath();
        toast('Сброшено к состоянию нового пользователя ✨');
        sendEconomyEvent({ type: 'full_reset' });
    }

    // ---------- Кнопки экрана ----------
    function bindUi() {
        const whisperClose = document.getElementById('mandalaWhisperClose');
        if (whisperClose) {
            whisperClose.addEventListener('click', () => {
                haptic('light');
                dismissWhisper();
            });
        }

        const tabs = document.querySelectorAll('.mandala-tab');
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const which = tab.getAttribute('data-mtab');
                if (which !== 'mine') stopPreview();
                tabs.forEach(t => {
                    const on = t === tab;
                    t.classList.toggle('is-active', on);
                    t.setAttribute('aria-selected', on ? 'true' : 'false');
                });
                const mine = document.getElementById('mandalaPaneMine');
                const shared = document.getElementById('mandalaPaneShared');
                if (mine) mine.hidden = which !== 'mine';
                if (shared) shared.hidden = which !== 'shared';
            });
        });

        const pathSec = document.getElementById('path');
        if (pathSec && 'MutationObserver' in window) {
            new MutationObserver(() => {
                if (!pathSec.classList.contains('active')) stopPreview();
            }).observe(pathSec, { attributes: true, attributeFilter: ['class'] });
        }

        const effectsBtn = document.getElementById('mandalaEffectsBtn');
        if (effectsBtn) effectsBtn.addEventListener('click', openEffectsModal);

        const viewBackBtn = document.getElementById('mandalaViewBackBtn');
        if (viewBackBtn) viewBackBtn.addEventListener('click', () => {
            haptic('select');
            switchViewLevel(state.level);
        });

        const previewBuyBtn = document.getElementById('mandalaPreviewBuyBtn');
        if (previewBuyBtn) previewBuyBtn.addEventListener('click', () => {
            if (!previewState) return;
            const lvl = previewState.level, eid = previewState.effectId;
            stopPreview();
            buyEffect(lvl, eid, false);
        });

        const previewStopBtn = document.getElementById('mandalaPreviewStopBtn');
        if (previewStopBtn) previewStopBtn.addEventListener('click', () => {
            haptic('select');
            stopPreview();
        });


        const hintClose = document.getElementById('mandalaHintClose');
        if (hintClose) hintClose.addEventListener('click', () => {
            state.hintSeen = true;
            saveState();
            const hint = document.getElementById('mandalaHint');
            if (hint) hint.hidden = true;
        });

        const convertBtn = document.getElementById('mandalaConvertBtn');
        if (convertBtn) convertBtn.addEventListener('click', () => {
            convertSilverToGold(convertBtn);
        });

        const giftBtn = document.getElementById('mandalaGiftBtn');
        if (giftBtn) giftBtn.addEventListener('click', () => {
            haptic('select');
            giftMandala(giftBtn);
        });

        const refGiftBtn = document.getElementById('mandalaRefGiftBtn');
        if (refGiftBtn) refGiftBtn.addEventListener('click', () => {
            haptic('select');
            if (typeof window.giftLastCard === 'function') {
                window.giftLastCard(refGiftBtn);
            } else {
                const legacyGift = document.getElementById('pathGiftBtn');
                if (legacyGift) legacyGift.click();
            }
        });

        const refCopyBtn = document.getElementById('mandalaRefCopyBtn');
        if (refCopyBtn) refCopyBtn.addEventListener('click', () => {
            haptic('select');
            const link = getRefLink('copy');
            const onCopied = () => {
                toast('Ссылка скопирована ✨ Отправьте её подруге');
                trackMandalaGoal('ref_link_copy', { mode: isLiteMode() ? 'lite' : 'vip' });
            };
            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                navigator.clipboard.writeText(link).then(onCopied).catch(() => fallbackCopy(link, onCopied));
            } else {
                fallbackCopy(link, onCopied);
            }
        });

        function fallbackCopy(text, cb) {
            try {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.setAttribute('readonly', '');
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                ta.remove();
                if (cb) cb();
            } catch (_) {
                toast('Не удалось скопировать ссылку');
            }
        }

        const storyBtn = document.getElementById('mandalaStoryBtn');
        if (storyBtn) {
            storyBtn.hidden = !isPremium();
            storyBtn.addEventListener('click', () => {
                haptic('select');
                shareStory(storyBtn);
            });
        }

        const buyBtn = document.getElementById('mandalaBuyBtn');
        if (buyBtn) buyBtn.addEventListener('click', openPackModal);

        const colLink = document.getElementById('mandalaCollectionLink');
        if (colLink) colLink.addEventListener('click', () => {
            const legacy = document.getElementById('pathCollectionCard');
            if (legacy) legacy.click();
        });

        const hlBtn = document.getElementById('mandalaHighlightBtn');
        if (hlBtn) hlBtn.addEventListener('click', () => {
            if (!view) return;
            haptic('select');
            highlightUnpainted = !highlightUnpainted;
            view.setHighlightUnpainted(highlightUnpainted);
            syncToolsUi(getLevelProgress(activeViewLevel));
        });

        const zoomInBtn = document.getElementById('mandalaZoomInBtn');
        if (zoomInBtn) zoomInBtn.addEventListener('click', () => {
            if (!view) return;
            haptic('select');
            view.zoomIn();
        });

        const zoomOutBtn = document.getElementById('mandalaZoomOutBtn');
        if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => {
            if (!view) return;
            haptic('select');
            view.zoomOut();
        });

        const zoomResetBtn = document.getElementById('mandalaZoomResetBtn');
        if (zoomResetBtn) zoomResetBtn.addEventListener('click', () => {
            if (!view) return;
            haptic('select');
            view.resetZoom();
        });
    }

    // Запуск после app.js (его обработчик DOMContentLoaded зарегистрирован раньше): там объявлен window.isUserVIP.
    // VIP остаются в полном режиме; в LITE_ALPHA_MODE всем остальным открыт сокращённый Альфа-тест 1-й мандалы.
    function isRealVip() {
        return typeof window.isUserVIP === 'function' && !!window.isUserVIP();
    }

    function isLiteMode() {
        return LITE_ALPHA_MODE && !isRealVip();
    }

    function canAccessMandala() {
        return !VIP_ONLY || isRealVip() || LITE_ALPHA_MODE;
    }

    function isVip() {
        return canAccessMandala();
    }

    function isLiteCompleted() {
        if (!isLiteMode()) return false;
        return !!getLevelProgress(1).complete;
    }

    function trackMandalaGoal(goal, params) {
        try {
            if (typeof window.trackGoal === 'function') window.trackGoal(goal, params);
        } catch (_) {}
    }

    function trackEntry(source) {
        const info = getEntryInfo();
        trackMandalaGoal('mandala_entry_click', {
            source: String(source || 'unknown'),
            mode: info.lite ? 'lite' : 'vip',
            waiting: info.waiting,
            painted: info.painted,
            needs_gift: info.needsWelcomeGift
        });
    }

    function finishOnOpen(lite) {
        dismissWhisper();
        const pr = lite ? getLevelProgress(1) : getProgress();
        trackMandalaGoal('mandala_open', {
            mode: lite ? 'lite' : 'vip',
            has_drops: (pr.dropsP + pr.dropsG) > 0,
            painted_count: pr.paintedP + pr.paintedG,
            complete: !!pr.complete,
            gift_claimed: !!(state.flags && state.flags[ALPHA_WELCOME_FLAG])
        });
        if (lite && isPathOpen() && !(state.flags && state.flags[ALPHA_WELCOME_FLAG])) {
            openAlphaWelcome();
        }
    }

    function onOpen() {
        dismissWhisper();
        const lite = isLiteMode();
        if (lite && hasServer() && !serverSynced && initialSyncPromise) {
            Promise.race([initialSyncPromise, new Promise(r => setTimeout(r, 2500))]).then(() => finishOnOpen(lite));
            return;
        }
        finishOnOpen(lite);
    }

    function start() {
        const enabled = canAccessMandala();
        const lite = isLiteMode();
        document.documentElement.classList.add('mandala-visible');
        if (enabled) document.documentElement.classList.add('mandala-vip');
        if (lite) document.documentElement.classList.add('mandala-lite');
        window.Mandala = {
            award,
            renderPath,
            renderChip,
            getProgress,
            getEntryInfo,
            dismissWhisper,
            trackEntry,
            storyTooFast,
            showDevNotice,
            onOpen,
            isEnabled: canAccessMandala
        };
        init();
    }

    if (document.readyState === 'complete') {
        start();
    } else {
        document.addEventListener('DOMContentLoaded', start);
    }
})();
