# Family Days 2027 — Mini App + API

Этот архив лежит **отдельно** от старой папки бота, чтобы не затереть твой рабочий `.env` и базу `family_2027.db`.

## Что внутри
- `miniapp/` — фронтенд для GitHub Pages (`index.html`, `styles.css`, `app.js`) в кремово-чёрно-красном стиле 2027.
- `api/server.py` — лёгкий FastAPI-бэкенд поверх твоего `family_2027.db`.
- `api/requirements.txt` — зависимости для API.

## Как подключить к твоему боту
1. Залей содержимое `miniapp/` в репозиторий на GitHub и включи **GitHub Pages** -> получишь `https://<user>.github.io/<repo>/`.
2. В `miniapp/app.js` впиши `API_BASE` (HTTPS-ссылку на API, например через Cloudflare Tunnel).
3. В `bot.py` добавь кнопку с `WebAppInfo(url="https://<user>.github.io/<repo>/")` и в `@BotFather` пропиши этот же URL.
