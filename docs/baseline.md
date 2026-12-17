# Базовый запуск форка

Задача 0.4 · проверено 18.12.2026 · Windows 11 Pro · коммит форка `21cf0fe` (плюс документы проекта, `6d57466`)

Форк запущен как есть: ни один его файл не изменён. Ключи не вводились, генерации не запускались.

**Итог: форк запускается.** Открываются и программа на Electron, и веб-версия. На Node 26 нужен один обход при установке Electron (ниже).

## Версии

| Что | Версия |
| --- | --- |
| Node.js (на компьютере) | 26.14.0 |
| npm | 11.21.3 |
| Git | 2.56.1.windows.2 |
| Electron | 33.4.11 (внутри Node 20.18.3, Chromium 130.0.6723.191) |
| electron-builder | 25.1.8 |
| Next.js | 15.5.15 |
| Vite | 5.4.21 |
| React | 19.2.5 |
| Сам форк | 2.1.0 |

## Команды и результат

| Команда | Что делает | Результат |
| --- | --- | --- |
| `git submodule update --init --recursive` | Скачивает три подмодуля (вложенные чужие репозитории) | Работает |
| `npm install` | Ставит зависимости | Завершается успешно, но Electron распакован не полностью, см. ниже. npm сообщает о 56 уязвимостях в зависимостях, из них 4 критические |
| `npm run build:packages` | Собирает четыре внутренних пакета | Работает (запускались четыре его шага по отдельности) |
| `npm run electron:dev` | Собирает интерфейс и открывает программу | Работает после обхода |
| `npm run dev` | Веб-версия на `http://localhost:3000` | Работает |
| `npm run build` | Сборка веб-версии | Работает |
| `npm run electron:build:win` | Установщик Windows в папке `release/` | Работает, файл около 169 МБ, без подписи. Установщик не запускался |
| `npm test` | Тесты форка | 111 тестов: 109 прошли, 2 пропущены, ошибок нет |
| `npm run lint` | Линтер | Не работает: ESLint в форке не настроен, команда задаёт вопрос и завершается с ошибкой |

Первые три команды форк объединяет в одну: `npm run setup`. Команды `npm run typecheck` в форке нет. Сборки для macOS и Linux не проверялись.

## Проблема: Electron не распаковывается на Node 26

- **Признак.** `npm install` пишет об успехе, но `npm run electron:dev` падает в `getElectronPath`. В `node_modules/electron/dist` лежит один файл.
- **Причина.** Архив скачан целиком, контрольная сумма верна. Распаковщик `extract-zip` 2.0.1, который использует установщик Electron, на Node 26.14.0 обрывается после первого файла без сообщения об ошибке. Проверено отдельным запуском распаковщика.
- **Обход.** Распаковать тот же архив программой `tar` из Windows. Команды для PowerShell, из папки проекта:

  ```powershell
  $zip = (Get-ChildItem "$env:LOCALAPPDATA\electron\Cache" -Recurse -Filter "electron-v33.4.11-win32-x64.zip").FullName
  & "$env:SystemRoot\System32\tar.exe" -xf $zip -C node_modules\electron\dist
  [IO.File]::WriteAllText("$PWD\node_modules\electron\path.txt", "electron.exe")
  ```

- **Когда повторять.** После удаления `node_modules` и новой установки. На этом компьютере обход уже применён.
- **На будущее.** В задаче 1A.3 или 1B.1 выбрать версию Electron, которая ставится на Node 26 без обхода.

## Что открылось

**Программа (Electron).** Тёмное окно, вверху вкладки Image, Video, Lip Sync, Cinema Studio, Workflows, Agents, MCP & CLI, справа «中文» и Settings. Запускается на Image Studio. Все вкладки и настройки открываются, ошибок в консоли нет. В Settings одно поле ключа: Muapi (посредник).

**Веб-версия (Next.js).** Окно ввода ключа Muapi. Дальше без ключа не пускает, поэтому студии веб-версии не осмотрены.

**Это два разных интерфейса.** Программа собирается из `src/` (обычный JavaScript без React). Веб-версия — из `app/`, `components/` и `packages/studio/` (React). Это важно для выбора пути в задачах 1.1–1.3.

## Сеть: что замечено при работе

| Где | Запросы из окна |
| --- | --- |
| Программа, запуск | Внешних нет |
| Программа, обход всех вкладок | 5 запросов к `cdn.muapi.ai` |
| Веб-версия, экран ключа | Только `localhost:3000` |

Записаны только запросы из окна; запросы главного процесса и сервера Next.js не отслеживались. Next.js по умолчанию отправляет свою анонимную статистику; при проверке она была отключена переменной `NEXT_TELEMETRY_DISABLED=1`.

## Сетевые адреса в коде

Поиск по 320 файлам кода и настроек, включая подмодули, без тестов, документации и `package-lock.json`. Число — сколько раз адрес встречается. Адрес в коде не значит, что запрос к нему уходит.

**Muapi (посредник, уходит целиком)**

| Адрес | Раз | Файлов | Где в основном |
| --- | --- | --- | --- |
| `cdn.muapi.ai` | 409 | 15 | `packages/studio/src/models.js`, `AppsStudio.jsx`, `src/lib/providerLogos.js` |
| `api.muapi.ai` | 53 | 23 | `app/api/*`, `middleware.js`, `vite.config.mjs`, `src/lib/muapi.js`, `packages/studio/src/muapi.js`, сервер Vibe-Workflow |
| `muapi.ai` | 14 | 7 | `models.js`, `ApiKeyModal.js`, `AuthModal.js` |

Слово `muapi` есть в 88 из этих файлов: 60 в самом форке, 28 в подмодулях.

**Файлы и образцы**

| Адрес | Раз | Где |
| --- | --- | --- |
| `d3adwkbyhxyrtq.cloudfront.net` | 227 | `models.js` и студии `packages/studio` |
| `samplelib.com` | 35 | `models.js` |
| `static.aiquickdraw.com` | 8 | `models.js` |
| `storage.googleapis.com` | 5 | `models.js` |
| `grainy-gradients.vercel.app` | 3 | Подмодули |
| `images.unsplash.com`, `wavespeed.ai` | по 1 | Vibe-Workflow |

**Локальные модели (скачивание движка и весов)**

| Адрес | Раз | Где |
| --- | --- | --- |
| `huggingface.co` | 16 | `electron/lib/modelCatalog.js`, `models.js` |
| `github.com` | 17 | `electron/lib/localInference.js`; остальное в основном ссылки |
| `api.github.com` | 1 | `electron/lib/localInference.js` |

**Шрифты и ссылки**

| Адрес | Раз | Где |
| --- | --- | --- |
| `fonts.googleapis.com` | 2 | `app/globals.css`, Open-Poe-AI |
| `platform.minimax.io` | 2 | `minimaxParameters.js`, `models.js` |
| `vadoo.tv` | 1 | `components/StandaloneShell.js` |
| Пять сайтов на `vercel.app` (`ai-headshot-generator-xi`, `nano-banana-generator-psi`, `seedance-2-generator`, `ai-clipping-generator`, `veo4-video-generator`) | по 1 | `AppsStudio.jsx` |

**Локальные адреса:** `localhost:3000`, `localhost:8000`, `127.0.0.1:8000`, `server:8000` (подмодули), `192.168.1.42:7866` (`src/components/LocalModelManager.js`). `www.w3.org` — не сеть, а обозначение формата SVG.

## Замечено попутно

- Ключ Muapi хранится открытым текстом в `localStorage` окна (`src/components/AuthModal.js`, `SettingsModal.js`). Это противоречит SPEC, раздел 10, и уходит на этапе 1.
- Слово «Higgsfield» встречается в одном файле форка: комментарий в `packages/studio/src/i18nUtils.js`. Цвета `#d1fe17` в самом форке нет; подмодули на цвет и слово не проверялись.
