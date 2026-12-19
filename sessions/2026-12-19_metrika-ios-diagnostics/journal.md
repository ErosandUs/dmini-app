# Журнал изменений (2026-12-19)

- В `index.html`:
  - `url: location.href` заменён на `url: location.origin + location.pathname + location.search` (счётчик `110909428`).
  - Добавлен атрибут `webkit-playsinline` на `<video id="avatarVideo">` и `<video id="finalVideoPlayer">`.
  - Поднят кэш-бастинг `js/app.js?v=89` → `js/app.js?v=90`.
- В `js/app.js`:
  - Добавлены безопасные хелперы `trackDiag(key, value)` (`params.diag`) и `markNotBounce()` (`notBounce`).
  - Добавлен одноразовый перехватчик `window.error` для ошибок в скриптах с `location.origin` (`diag.js_err`).
  - Добавлены вызовы диагностики: `card_tap`, `card_err`, `audio_open` (`first`/`replay`), `audio_playing` (`auto`/`manual`), `audio_blocked`, `audio_manual_err`, `audio_err`, `audio_bg_hide` (`lt15`/`ge15`).
  - После `reachGoal('get_card')` добавлен вызов `markNotBounce()`.
  - Поведение воспроизведения аудио в `visibilitychange` не изменялось.
- `webvisor: false` оставлен без изменений.
