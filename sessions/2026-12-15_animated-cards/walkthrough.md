# Walkthrough: Анимированные карты № 72–74

## Что добавлено и изменено
- `video/cards/72.mp4`, `73.mp4`, `74.mp4` (`540×720`, 8 с, 24 fps, H.264, без звука, ~580–640 КБ).
- `images/72.jpeg`, `73.jpeg`, `74.jpeg` (постеры из первого кадра, ~50–69 КБ).
- `js/appData.js` (`?v=13`): добавлены `ANIMATED_CARDS_DATA` и аудиопривязки в `CARD_TO_AUDIO_MAP` для карт 72–74.
- `index.html`: добавлен `<video id="cardResultVideo">`, подняты версии `css/style.css?v=88`, `js/appData.js?v=13`, `js/app.js?v=87`.
- `css/style.css` (`?v=88`): стили для видео на обороте карты и в коллекции (`aspect-ratio: 3 / 4`).
- `js/app.js` (`?v=87`): `TOTAL_CARDS = 74`, плавный запуск видео после переворота карты, рендер видео в коллекции только для активного слайда, автопауза при выходе с экрана и `visibilitychange`, фолбэк на `<img>` при `prefers-reduced-motion: reduce`.

## Верификация
- `node --check js/appData.js` — OK
- `node --check js/app.js` — OK
- Баланс `{}` в `css/style.css` — OK
- Ручная проверка на смартфоне в Telegram: проверить выпадение карт 72–74, плавность переворота, воспроизведение в коллекции и кнопку «Поделиться картой».
