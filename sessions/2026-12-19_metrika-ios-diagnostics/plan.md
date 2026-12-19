# План: Очистка URL Метрики и диагностика отказов iOS (2026-12-19)

## Цель
1. Убрать `#tgWebAppData=...` из `url` инициализации Яндекс.Метрики в `index.html`, сохранив query-параметры.
2. Снять ложные отказы (до 15 сек) для визитов с успешно вытянутой картой через `ym(110909428, 'notBounce')`.
3. Добавить лёгкую диагностику (`ym(110909428, 'params', { diag: ... })`) без ПДн и без влияния на UI, чтобы за 3–5 дней отличить поведенческий уход на iOS от технических сбоев карты/аудио/блокировки экрана.

## Файлы
- `index.html` — очистка `url`, `webkit-playsinline` для `avatarVideo` и `finalVideoPlayer`, кэш-бастинг `js/app.js?v=90`.
- `js/app.js` — `trackDiag`, `markNotBounce`, одноразовый обработчик `window.error`, диагностика `card_tap`, `card_err`, `audio_open`, `audio_playing`, `audio_blocked`, `audio_manual_err`, `audio_err`, `audio_bg_hide`.
- `GEMINI.md` — запись итога в `## Актуально (21 день)`.
