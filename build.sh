#!/bin/sh
# Нужны пакеты Ubuntu/Debian: aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 и JDK
set -e
cd "$(dirname "$0")"
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf out && mkdir -p out/gen out/classes
aapt package -f -m -J out/gen -M AndroidManifest.xml -S res -I $JAR
javac -nowarn -encoding utf-8 -source 8 -target 8 -bootclasspath $JAR -d out/classes src/ru/platiminder/*.java out/gen/ru/platiminder/R.java
dalvik-exchange --dex --min-sdk-version=24 --output=out/classes.dex out/classes
aapt package -f -M AndroidManifest.xml -S res -A assets -I $JAR -F out/unaligned.apk
(cd out && aapt add unaligned.apk classes.dex >/dev/null)
zipalign -f -p 4 out/unaligned.apk out/aligned.apk
[ -f release.keystore ] || keytool -genkeypair -keystore release.keystore -storepass platiminder -keypass platiminder -alias app -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Platiminder"
apksigner sign --ks release.keystore --ks-pass pass:platiminder --out out/Platezhka.apk out/aligned.apk
apksigner verify --verbose out/Platezhka.apk | head -5
