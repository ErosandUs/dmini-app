# План: Добавление 3 уникальных анимированных карт (№ 72–74)

## Контекст
В проект `dmini-app` добавляются 3 редкие анимированные карты (№ 72, 73, 74 поверх существующей колоды 1–71), сгенерированные в Google Flow (`Nano Banana 2.1` + `Veo 3.1 - Lite`) и оптимизированные под мобильный интернет (`540×720`, `3:4`, H.264, `CRF 25`, без аудиодорожки, ~580–640 КБ).

## Изменения
1. **Медиафайлы:**
   - `video/cards/72.mp4`, `73.mp4`, `74.mp4` — облегчённые ролики 8 сек (540×720, без звука, с мраморной плашкой и посланием).
   - `images/72.jpeg`, `73.jpeg`, `74.jpeg` — первые кадры (`poster`, миниатюра на дашборде, фолбэк для `prefers-reduced-motion` и картинка для шеринга).
2. **`js/appData.js` (`?v=13`):**
   - `ANIMATED_CARDS_DATA` (`72..74 -> video/cards/72..74.mp4?v=1`).
   - Парные аудиопослания для 72–74 в `CARD_TO_AUDIO_MAP`.
3. **`index.html` и `css/style.css` (`?v=88`):**
   - `<video id="cardResultVideo">` поверх `<img id="cardResult">` внутри `.card-face.card-back`.
   - Стили `.card-face video`, `.card-result-video`, `video.collection-card-img`.
4. **`js/app.js` (`?v=87`):**
   - `TOTAL_CARDS = 74`.
   - Воспроизведение видео при выпадении карты в `setNewCard()`, автопауза при переходе на другие экраны и при `document.hidden` (`visibilitychange`), учёт `prefers-reduced-motion`.
   - Воспроизведение только активного слайда в коллекции (`renderCollection()` + `syncCollectionVideosPlayback()`).
