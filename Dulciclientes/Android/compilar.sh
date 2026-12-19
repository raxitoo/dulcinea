#!/usr/bin/env bash
# Linux. JDK 17 o 21, Android SDK Platform 35 y Build Tools 35.0.0.
set -euo pipefail
cd "$(dirname "$0")"
sdk="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}"
b="${TOOLS:-$sdk/build-tools/35.0.0}"
jar="$sdk/platforms/android-35/android.jar"
test -s "$jar" && test -x "$b/aapt2" || { echo "Falta la plataforma 35 o Build Tools 35.0.0"; exit 1; }
: "${DUL_KEY:?Indica tu archivo .p12 fuera del proyecto}"
: "${DUL_PASS:?Define en privado la clave de tu certificado}"
umask 077
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/res/drawable-nodpi" "$work/assets" "$work/classes" "$work/dex"
cp ../Dulcinea.html "$work/assets/index.html"
cp ../../Clientes/Iconos/Dulcinea.png "$work/res/drawable-nodpi/dn.png"
"$b/aapt2" compile --dir "$work/res" -o "$work/res.zip"
"$b/aapt2" link -I "$jar" --manifest AndroidManifest.xml -A "$work/assets" -o "$work/base.apk" "$work/res.zip"
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -encoding UTF-8 -bootclasspath "$jar:$b/core-lambda-stubs.jar" -d "$work/classes" Dulcinea.java
"$b/d8" --min-api 26 --lib "$jar" --output "$work/dex" "$work/classes/co/dulcinea/demo/carta3/"*.class
(cd "$work/dex" && zip -q -0 "$work/base.apk" classes.dex)
"$b/zipalign" -p -f 4 "$work/base.apk" "$work/aligned.apk"
if [[ ! -f "$DUL_KEY" ]]; then
  keytool -genkeypair -alias demo -keystore "$DUL_KEY" -storetype PKCS12 -storepass:env DUL_PASS -keyalg RSA -keysize 3072 -validity 3650 -dname 'CN=Dulcinea Demo'
fi
"$b/apksigner" sign --ks "$DUL_KEY" --ks-key-alias demo --ks-pass env:DUL_PASS --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --v4-signing-enabled false --out "$work/Dulcinea.apk" "$work/aligned.apk"
"$b/apksigner" verify --verbose --print-certs "$work/Dulcinea.apk"
"$b/zipalign" -c -p 4 "$work/Dulcinea.apk"
"$b/aapt" dump badging "$work/Dulcinea.apk" | grep -E 'package:|launchable-activity:'
unzip -p "$work/Dulcinea.apk" assets/index.html | cmp - ../Dulcinea.html
install -m 644 "$work/Dulcinea.apk" ../Dulciclientes.apk
