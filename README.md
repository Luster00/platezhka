# Платёжка

Android-приложение для учёта подписок и регулярных платежей: напоминания, календарь, расходы, виджет, пробные периоды, копия данных в файл, отчёт за год. Данные хранятся только на телефоне.

## Устройство

- `assets/` — интерфейс (HTML, CSS, JavaScript в WebView)
- `src/` — Java: напоминания, виджет, копии, работа с файлами
- `res/` — ресурсы Android
- `test/` — тесты
- `store/` — материалы для Google Play

## Сборка

Нужны Android build tools (`aapt`, `aapt2`, `dalvik-exchange`, `zipalign`, `apksigner`) и JDK.

- `./build.sh` — APK
- `./build_aab.sh` — APK и AAB для Google Play (нужны `tools/bundletool.jar` и ключ в `keys/`)

Ключи подписи в репозиторий не входят. Без своего `release.keystore` скрипт создаст новый, и такой APK не установится поверх уже выпущенного.
