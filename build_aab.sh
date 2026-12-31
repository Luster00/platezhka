#!/bin/sh
# Сборка AAB для Google Play. Сначала выполняется build.sh.
# Нужны aapt2, JDK и tools/bundletool.jar (github.com/google/bundletool/releases)
set -e
cd "$(dirname "$0")"
./build.sh
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
M=AndroidManifest.xml
code=$(sed -n 's/.*versionCode="\([0-9]*\)".*/\1/p' $M)
name=$(sed -n 's/.*versionName="\([^"]*\)".*/\1/p' $M)
mkdir -p out/aab/base
aapt2 compile --dir res -o out/aab/res.zip
aapt2 link --proto-format -o out/aab/proto.apk -I $JAR --manifest $M --min-sdk-version 24 --target-sdk-version 36 \
  --version-code "$code" --version-name "$name" -A assets out/aab/res.zip
(cd out/aab/base && unzip -q ../proto.apk && mkdir manifest dex && mv AndroidManifest.xml manifest/ && cp ../../classes.dex dex/ && zip -qr ../base.zip .)
java -jar tools/bundletool.jar build-bundle --modules=out/aab/base.zip --output=out/Platezhka.aab
jarsigner -sigalg SHA256withRSA -digestalg SHA-256 -keystore keys/upload.keystore -storepass "$(cat keys/password.txt)" out/Platezhka.aab upload >/dev/null
java -jar tools/bundletool.jar validate --bundle=out/Platezhka.aab >/dev/null
# проверка: из бандла должен собираться APK, как это делает Google Play
java -jar tools/bundletool.jar build-apks --bundle=out/Platezhka.aab --output=out/aab/test.apks --mode=universal \
  --aapt2="$(which aapt2)" --ks=keys/upload.keystore --ks-key-alias=upload --ks-pass=file:keys/password.txt
(cd out/aab && unzip -oq test.apks universal.apk)
aapt dump badging out/aab/universal.apk | grep -E "^package|sdkVersion|targetSdk|uses-permission"
echo OK: out/Platezhka.aab
