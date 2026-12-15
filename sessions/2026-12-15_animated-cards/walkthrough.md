# Walkthrough: Анимированные карты № 72–74

## Что добавлено и изменено
- `video/cards/72.mp4`, `73.mp4`, `74.mp4` (`540×720`, 8 с, 24 fps, H.264, без звука, ~580–640 КБ).
- `images/72.jpeg`, `73.jpeg`, `74.jpeg` (постеры из первого кадра, ~50–69 КБ).
- `video/story/72.mp4`, `73.mp4`, `74.mp4` (`540×960`, 8 с, H.264, без звука, ~480–553 КБ) и `images/story/72.jpg`, `73.jpg`, `74.jpg` (`810×1440`) для Telegram Stories.
- `js/appData.js` (`?v=14`): добавлены `ANIMATED_CARDS_DATA`, `ANIMATED_STORY_DATA` и аудиопривязки в `CARD_TO_AUDIO_MAP` для карт 72–74.
- `index.html`: добавлен `<video id="cardResultVideo">`, подняты версии `css/style.css?v=88`, `js/appData.js?v=14`, `js/app.js?v=88`.
- `css/style.css` (`?v=88`): стили для видео на обороте карты и в коллекции (`aspect-ratio: 3 / 4`).
- `js/app.js` (`?v=88`): `TOTAL_CARDS = 74`, плавный запуск видео после переворота карты, рендер видео в коллекции только для активного слайда, автопауза при выходе с экрана и `visibilitychange`, фолбэк на `<img>` при `prefers-reduced-motion: reduce`, видео-сторис `9:16` в `shareToStories()`.
- `../apps-scripts/utrennee-poslanie/Утреннее уведомление.js`: `TOTAL_CARDS = 74`, подарок подруге в `prepareShare_` через `mpeg4_gif` с фолбэком на `photo`.

## Верификация
- `node --check js/appData.js`, `node --check js/app.js`, `node --check ../apps-scripts/utrennee-poslanie/Утреннее уведомление.js` — OK
- Баланс `{}` в `css/style.css` — OK
- Ручная проверка на смартфоне в Telegram: проверить выпадение карт 72–74, плавность переворота, воспроизведение в коллекции, отправку в Stories как живого видео и подарок подруге как живой анимации.
