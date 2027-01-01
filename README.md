# Платёжка

Android-приложение для учёта подписок и регулярных платежей: напоминания, календарь, расходы, виджет, пробные периоды, копия данных в файл, отчёт за год. Данные хранятся только на телефоне.

**[Скачать для Android](https://luster00.github.io/platezhka/)**

## Устройство

- `assets/` — интерфейс (HTML, CSS, JavaScript в WebView)
- `src/` — Java: напоминания, виджет, копии, работа с файлами
- `res/` — ресурсы Android
- `test/` — тесты
- `video/` — скрипты демо-ролика (`docs/Platezhka-demo.mp4`, голос RHVoice Aleksandr-HQ, CC BY-SA 4.0)
- `store/` — материалы для Google Play
- `docs/` — страница скачивания (GitHub Pages) и APK

## Сборка

Нужны Android build tools (`aapt`, `aapt2`, `dalvik-exchange`, `zipalign`, `apksigner`) и JDK.

- `./build.sh` — APK
- `./build_aab.sh` — APK и AAB для Google Play (нужны `tools/bundletool.jar` и ключ в `keys/`)

Ключи подписи в репозиторий не входят. Без своего `release.keystore` скрипт создаст новый, и такой APK не установится поверх уже выпущенного.
