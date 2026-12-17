# Оценка форка

Задачи 1.1 и 1.2 · 18.12.2026 · форк Open-Generative-AI 2.1.0, коммит `21cf0fe`

## Какой путь выбрать

**A — чистить форк:** удалить из него лишнее и переделать остаток.
**B — новый проект:** собрать чистую основу, из форка взять только отдельные полезные куски. Старый код остаётся в ветке `legacy-fork`.

**Рекомендация: B.** В форке почти нет того, что нам нужно. После чистки по пути A останутся две студии, но их всё равно придётся заменить на этапе 4: у нас одна общая строка запроса, а настройки рисуются из каталога.

### Сравнение

| | A — чистить форк | B — новый проект |
| --- | --- | --- |
| Что остаётся | Студии картинок и видео с их деталями: 8 файлов, около 8 700 строк | Лицензия и строка об авторах. Куски кода по списку ниже |
| Что удаляется | Настольный интерфейс `src/`, страницы и сервер Next.js, клиенты Muapi, 15 остальных студий, каталог Muapi (42 304 строки), локальные модели, три подмодуля | То же самое, но одним шагом: в новую основу это просто не попадает |
| Что переписывается | Все 8 оставшихся файлов: перевод на TypeScript, вынос сети и ключа из окна, цвета и тексты. Затем этап 4 заменяет их ещё раз | Ничего. Новый код сразу пишется по SPEC |
| Ядро (ключи, цены, база, очередь) | Пишется с нуля | Пишется с нуля |
| Задачи этапа 1 до общих | 4 по плану; по моей оценке выйдет 6–7, потому что студии связаны с 13 модулями моделей Muapi | 2 по плану |
| Этапы 2–11 | Одинаковы | Одинаковы |
| Тесты форка | Из 18 файлов для нас останется 1–2: остальные проверяют локальные модели, Muapi и `src/` | Не переносятся |

### Насколько остаток подходит к SPEC

| Требование SPEC | Что в форке |
| --- | --- |
| Окно без ключей и сети (4.1) | Студии получают ключ и сами отправляют запросы |
| Настройки и цена из каталога (5) | Каталог посредника с другим устройством; цены у студий картинок и видео нет |
| Одна строка запроса на всё (12.3) | Отдельная студия на каждый вид |
| TypeScript (4.3) | Файлов TypeScript — 0 |
| Цвета только через токены (12.8) | Прямые значения цветов: 652 места в компонентах `packages/studio` |
| История в базе на диске (15) | `localStorage` в окне |
| Сборка одним способом, Vite (4.3) | Vite собирает только `src/`, а React-студии работают через Next.js. Их пришлось бы соединять |

### Что взять из форка при пути B

Окончательный список — в задаче 1B.2. Всё ниже из самого форка, лицензия MIT.

| Что | Для чего | Когда |
| --- | --- | --- |
| Настройки electron-builder из `package.json` | Установщики | 11.1–11.2 |
| `DrawModal.jsx`: кисть, ластик, отмена шага | Образец для правки по маске | 8.4 |
| `prompt/usePromptMenu.js` | Управление меню с клавиатуры | 4.1 |
| `prompt/PromptComposer.jsx` | Образец строки запроса | 4.4 |
| `src/lib/uploadProxyTarget.js` | Образец запрета внутренних адресов | 2.4 |

Подмодули не берём: они целиком построены на сервере Muapi, а у Open-Poe-AI нет файла лицензии.

### Риски

| Путь | Риск | Насколько серьёзно |
| --- | --- | --- |
| A | Двойная работа: чистим и переводим то, что этап 4 заменит | Высокий |
| A | В коде останутся следы Muapi и скрытые связи между файлами | Средний; поймает сетевой аудит (1.6) |
| A | Чужие решения незаметно останутся в нашем интерфейсе | Средний |
| B | До этапа 4 вместо студий будет пустое окно, потом отладочный экран. Визуально кажется, что стало меньше | Низкий. При пути A студии тоже перестанут генерировать: Muapi удалён |
| B | Забудем что-то полезное из форка | Низкий: всё лежит в ветке `legacy-fork` |
| Оба | Обновления оригинала к нам больше не подтянуть | Низкий: мы уходим от него в любом случае |

### Что автор увидит после этапа 1

Одно и то же при любом пути: пустое окно с названием программы в тёмной бирюзовой теме. Денег и ключей не требует ни один путь.

---

## Карта зависимостей от Muapi и сети

В карту попал каждый файл форка и подмодулей, где есть слово `muapi`, сетевой вызов или адрес `http(s)://` (подмодули — только первые два признака). Картинки, `package-lock.json` и документы проекта не учитывались.

### Главное

1. **В форке две отдельные программы.** Настольная собирается из `src/` (обычный JavaScript, без React). Веб-версия — из `app/`, `components/` и `packages/studio/` (React и Next.js). У каждой свой клиент Muapi и свои студии.
2. **Сеть вызывает само окно.** Студии получают ключ и сами отправляют запросы. По SPEC, раздел 4.1, окно не должно иметь доступа ни к ключам, ни к сети.
3. **Ключ лежит открыто:** в `localStorage` (памяти окна), а в веб-версии ещё и в cookie.
4. **Список моделей — это каталог Muapi.** `packages/studio/src/models.js` (42 304 строки, 592 записи с полем `endpoint`) помечен в коде как копия каталога Muapi. Названия моделей и параметры в нём от посредника, а не от создателей моделей. Для нашего каталога он не источник.
5. **Цены до запуска в студиях картинок и видео нет.** Стоимость показывают только действия в `LayersStudio.jsx`; функции расчёта цены в клиенте Muapi есть, но студии их не вызывают.

### Как всё связано

```
НАСТОЛЬНАЯ ПРОГРАММА                      ВЕБ-ВЕРСИЯ
src/main.js                               app/studio → components/StandaloneShell.js
  └ src/components/*Studio.js               └ packages/studio/src/components/*Studio.jsx
      └ src/lib/muapi.js ──┐                    └ packages/studio/src/muapi.js
                           │                        └ app/api/*, middleware.js (пересылка)
                           ▼                                   ▼
                        api.muapi.ai  ◄────────────────────────┘

Общее: src/lib/models.js просто открывает packages/studio/src/models.js;
       src/ берёт из packages/studio ещё generationLifecycle.js и downloadImage.js
Отдельно: electron/lib/* — локальные модели (Hugging Face, GitHub, сервер Wan2GP)
Подмодули: подключены только к веб-версии
```

### Клиенты Muapi: от них зависит всё остальное

| Файл | Строк | Что делает | Кто зависит |
| --- | --- | --- | --- |
| `src/lib/muapi.js` | 535 | Клиент настольной программы: картинки, видео, lipsync, загрузка файлов. Ключ берёт из `localStorage` | 5 файлов: `CinemaStudio.js`, `ImageStudio.js`, `LipSyncStudio.js`, `UploadPicker.js`, `VideoStudio.js` в `src/components/` |
| `packages/studio/src/muapi.js` | 1045 | Клиент веб-версии: 50 функций (генерации, загрузка, баланс, агенты, workflow, история). В браузере ходит через `app/api/*`, иначе прямо в Muapi | 17 компонентов `packages/studio` и `index.js` |
| `packages/studio/src/utils/generationLifecycle.js` | 81 | Опрос готовности по адресу Muapi `/api/v1/predictions/…` | Оба клиента, `src/components/ImageStudio.js` |

### Пересылка запросов в Muapi (Next.js)

Зависят от `next/server`. Нужны только веб-версии.

| Файл | Что делает |
| --- | --- |
| `middleware.js` | Пересылает `/api/v1/*` в Muapi, ставит заголовки безопасности, определяет язык |
| `app/api/agents/[[...path]]/route.js` | Пересылка запросов агентов |
| `app/api/api/v1/[[...path]]/route.js` | То же для двойного пути `/api/api`, который требует подмодуль агентов |
| `app/api/app/[[...path]]/route.js` | Пересылка служебных запросов, в том числе адреса загрузки |
| `app/api/workflow/[[...path]]/route.js` | Пересылка запросов workflow |
| `app/api/v1/creative-agent/[[...path]]/route.js` | Пересылка запросов дизайн-агента |
| `app/api/v1/get_upload_url/route.js` | Получает у Muapi адрес для загрузки файла |
| `app/api/upload-binary/route.js` | Отправляет файл в хранилище по адресу от Muapi. Слова `muapi` нет, адрес проверяет `src/lib/uploadProxyTarget.js` |
| `app/api/v1/upload-binary/route.js` | То же, второй путь |
| `vite.config.mjs` | В режиме разработки пересылает `/api` в Muapi |

### Страницы и оболочка веб-версии

| Файл | Что делает | От чего зависит |
| --- | --- | --- |
| `app/agents/layout.js` | Обёртка страниц агентов; `muapi` в комментарии | Cookie с ключом |
| `app/agents/[agent_id]/page.js` | Загружает агента и баланс прямо из Muapi | Cookie с ключом |
| `app/agents/[agent_id]/[conversation_id]/page.js` | То же и переписка | Cookie с ключом |
| `app/agents/[agent_id]/AgentChatClient.js` | Чат агента, добавляет ключ в запросы | Подмодуль Open-Poe-AI, axios |
| `app/agents/create/page.js` | Загружает баланс | Cookie с ключом |
| `app/agents/create/AgentCreateClient.js` | Создание агента | Подмодуль Open-Poe-AI, axios |
| `app/agents/edit/[id]/page.js` | Загружает баланс | Cookie с ключом |
| `app/agents/edit/[id]/AgentEditClient.js` | Правка агента | Подмодуль Open-Poe-AI, axios |
| `app/layout.js` | Общая обёртка; `next/font/google` скачивает шрифт Inter при сборке | Next.js |
| `app/globals.css` | Стили; строка `@import` шрифта с `fonts.googleapis.com` | — |
| `components/StandaloneShell.js` | Вся оболочка веб-версии (1217 строк): вкладки, ключ в `localStorage` и cookie, баланс каждые 30 секунд, реклама `vadoo.tv` | Все студии `packages/studio`, axios |
| `components/ApiKeyModal.js` | Окно ввода ключа Muapi | `components/apiKeyValidation.mjs` |
| `lib/locales.js` | Языки en, zh, ar; `muapi` только в комментарии | — |

### Студии и модули веб-версии (`packages/studio`)

Все студии, кроме `McpCliStudio.jsx`, берут функции из клиента `packages/studio/src/muapi.js`. Кроме генерации, почти каждая сама скачивает результат через `fetch` по ссылке и показывает образцы картинок с чужих серверов.

| Файл | Строк | Что делает |
| --- | --- | --- |
| `packages/studio/src/components/ImageStudio.jsx` | 1955 | Картинки. Зависит от `models.js` |
| `packages/studio/src/components/VideoStudio.jsx` | 3458 | Видео. Зависит от 13 модулей с описаниями моделей |
| `packages/studio/src/components/DrawModal.jsx` | 1894 | Рисование поверх картинки: карандаш, ластик, фигуры, текст, отмена шага. Нужен двум студиям выше |
| `packages/studio/src/components/AudioStudio.jsx` | 1185 | Звук |
| `packages/studio/src/components/CinemaStudio.jsx` | 1313 | Картинки с параметрами камеры |
| `packages/studio/src/components/LipSyncStudio.jsx` | 1341 | Синхронизация губ |
| `packages/studio/src/components/LayersStudio.jsx` | 4104 | Разложение картинки на слои и их правка |
| `packages/studio/src/components/RecastStudio.jsx` | 1297 | Замена персонажа в видео |
| `packages/studio/src/components/MotionControlStudio.jsx` | 1442 | Перенос движения |
| `packages/studio/src/components/ClippingStudio.jsx` | 1209 | Нарезка роликов |
| `packages/studio/src/components/VibeMotionStudio.jsx` | 721 | Анимированная графика |
| `packages/studio/src/components/MarketingStudio.jsx` | 1011 | Рекламные ролики |
| `packages/studio/src/components/AiInfluencerStudio.jsx` | 793 | Генератор персонажей |
| `packages/studio/src/components/AgentStudio.jsx` | 643 | Список агентов Muapi. Зависит от `next/navigation` |
| `packages/studio/src/components/WorkflowStudio.jsx` | 1012 | Список workflow. Зависит от Next.js и подмодуля Vibe-Workflow |
| `packages/studio/src/components/DesignAgentStudio.jsx` | 77 | Обёртка подмодуля Open-AI-Design-Agent, баланс |
| `packages/studio/src/components/AppsStudio.jsx` | 370 | Витрина шаблонов и сайтов Muapi |
| `packages/studio/src/components/McpCliStudio.jsx` | 166 | Страница о командной строке Muapi, запросов нет |
| `packages/studio/src/components/MobileGenerationActions.jsx` | 375 | Кнопки «скачать», «копировать» у результата; скачивает файл сам |
| `packages/studio/src/models.js` | 42304 | Каталог моделей Muapi со ссылками на образцы |
| `packages/studio/src/modelFamilies.js` | 900 | Группирует модели; провайдер по умолчанию — «Muapi» |
| `packages/studio/src/seedanceModels.js` | 310 | Варианты Seedance; ссылки на Muapi в комментариях |
| `packages/studio/src/minimaxParameters.js` | 38 | Параметры MiniMax; только ссылка на документацию |
| `packages/studio/src/utils/downloadImage.js` | 31 | Скачивает картинку по ссылке |
| `packages/studio/src/index.js` | 20 | Список экспорта, отдаёт наружу и клиент Muapi |
| `packages/studio/src/messages/en/appsStudio.json`, `packages/studio/src/messages/zh/appsStudio.json` | 42 | Тексты витрины Muapi |
| `packages/studio/package.json` | 66 | Описание пакета; зависит от axios и трёх подмодулей |

### Настольная программа (`src/`)

| Файл | Строк | Что делает |
| --- | --- | --- |
| `src/components/ImageStudio.js` | 1346 | Картинки: через Muapi или локальную модель |
| `src/components/VideoStudio.js` | 1503 | Видео: через Muapi или Wan2GP; сама скачивает результат |
| `src/components/CinemaStudio.js` | 600 | Картинки с параметрами камеры; сама скачивает результат |
| `src/components/LipSyncStudio.js` | 742 | Синхронизация губ; сама скачивает результат |
| `src/components/UploadPicker.js` | 415 | Выбор и загрузка файла в Muapi |
| `src/components/AuthModal.js` | 84 | Ввод ключа Muapi, запись в `localStorage` |
| `src/components/SettingsModal.js` | 118 | Настройки: ключ Muapi и локальные модели |
| `src/components/McpCliStudio.js` | 201 | Страница о командной строке Muapi |
| `src/components/LocalModelManager.js` | 454 | Управление локальными моделями; адрес в коде — пример |
| `src/components/Header.js`, `src/components/Sidebar.js` | 98, 85 | Шапка и боковая панель; адрес — только обозначение формата SVG |
| `src/lib/providerLogos.js` | 66 | 25 ссылок на логотипы с сервера Muapi. Отсюда внешние запросы при обходе вкладок |
| `src/lib/i18n.js` | 520 | Тексты en и zh, упоминают Muapi |
| `src/lib/pendingJobs.js`, `src/lib/uploadHistory.js` | 33, 52 | Незавершённые задачи и история загрузок; `muapi` в имени записи |

### Electron

Слова `muapi` здесь нет. Сеть нужна для локальных моделей, которые по SPEC 2.3 не делаем.

| Файл | Что делает |
| --- | --- |
| `electron/main.js` | Окно программы; ссылки открывает в браузере системы |
| `electron/lib/localInference.js` | Скачивает движок локальных моделей с GitHub |
| `electron/lib/localInferenceDownload.js` | Скачивание больших файлов с докачкой; адреса в самом файле нет |
| `electron/lib/modelCatalog.js` | Ссылки на веса моделей на Hugging Face |
| `electron/lib/wan2gpMcp.js`, `electron/lib/wan2gpProvider.js` | Связь с сервером Wan2GP по адресу, который вводит человек |

### Остальные файлы форка

| Файл | Что в нём |
| --- | --- |
| `package.json` | Адрес страницы проекта; axios и Next.js в зависимостях |
| `models_dump.json` | Выгрузка моделей Muapi |
| `scripts/test_minimax_provider.js` | Ручная проверка, делает реальный вызов Muapi, если задан ключ. **Не запускать** |
| `tests/formatApiError.test.mjs` | Тест клиента `src/lib/muapi.js` |
| `tests/providerLogos.test.mjs` | Тест ссылок на логотипы |
| `tests/muapiPolling.test.mjs` | Тест опроса готовности, ответы подставные, в сеть не ходит |
| `tests/historyDom.test.js`, `tests/localInferenceAssets.test.js`, `tests/localInferenceDownload.test.js`, `tests/wan2gpInputs.test.js`, `tests/wan2gpLocal.test.js`, `tests/wan2gpMcp.test.js` | Адреса-примеры внутри тестов, в сеть не ходят |
| `README.md`, `CONTRIBUTING.md`, `project_knowledge.md` | Описания и ссылки |
| `.gitmodules` | Адреса трёх подмодулей |
| `public/vite.svg`, `src/javascript.svg` | Обозначение формата SVG, не сеть |

### Подмодули

Нужны только веб-версии: агенты, workflow и дизайн-агент. Настольная программа их не использует. Удаляются целиком по SPEC, раздел 17, поэтому файлы перечислены списком.

**`packages/Open-AI-Design-Agent`** — дизайн-агент на холсте; сервер на Python пересылает запросы в Muapi:
`README.md`, `client/.env.example`, `client/app/layout.js`, `client/app/page.js`, `client/context/ApiContext.js`, `client/package.json`, `packages/design-agent/src/CanvasArea.jsx`, `packages/design-agent/src/CreativeCanvas.jsx`, `server/.env.example`, `server/app/routers/creative_agent_router.py`, `server/app/utils/muapi_helper.py`, `server/requirements.txt`.

**`packages/Open-Poe-AI`** — чат с агентами. Файла лицензии в репозитории нет, в README есть только раздел «License», поэтому код оттуда не берём (правило 7):
`README.md`, `client/app/agents/[agent_id]/profile/page.js`, `client/app/agents/create/page.js`, `client/app/agents/edit/[id]/page.js`, `client/app/agents/page.js`, `client/app/layout.js`, `client/components/AgentClientWrapper.js`, `client/context/fetchAgentData.js`, `client/next.config.mjs`, `packages/agents/src/AgentProfile.jsx`, `packages/agents/src/AiAgent.jsx`, `packages/agents/src/CreatePage.jsx`, `packages/agents/src/EditPage.jsx`, `packages/agents/src/components/CreateAgent.jsx`, `packages/agents/src/components/EditAgent.jsx`, `packages/agents/src/components/ProfileAgent.jsx`, `packages/agents/src/utils/server.js`, `server/.env`, `server/app/routers/agent_proxy.py`, `server/app/utils/agent_helper.py`, `server/requirements.txt`.

**`packages/Vibe-Workflow`** — редактор цепочек генераций; сервер на Python вызывает Muapi:
`README.md`, `client/README.md`, `client/app/layout.js`, `client/app/page.js`, `client/app/workflow/WorkflowListingClient.js`, `client/app/workflow/[id]/page.js`, `client/app/workflow/page.js`, `packages/workflow-builder/src/components/ApiNode.jsx`, `packages/workflow-builder/src/components/AudioNode.jsx`, `packages/workflow-builder/src/components/ImageNode.jsx`, `packages/workflow-builder/src/components/NodeFlow.jsx`, `packages/workflow-builder/src/components/RenderApiField.jsx`, `packages/workflow-builder/src/components/RenderField.jsx`, `packages/workflow-builder/src/components/TextNode.jsx`, `packages/workflow-builder/src/components/UploadNode.jsx`, `packages/workflow-builder/src/components/VideoCombiner.jsx`, `packages/workflow-builder/src/components/VideoNode.jsx`, `packages/workflow-builder/src/components/useGenerationCost.jsx`, `packages/workflow-builder/src/components/utility.jsx`, `server/app/utils/workflow_helper.py`, `server/requirements.txt`.
