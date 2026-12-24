#!/bin/bash
# Arma el APK. Uso: construir.sh <android.jar para compilar> <android.jar de recursos> <llave.jks> <archivo con la clave> <salida.apk>
# La llave nunca va en el repositorio. Hay que firmar siempre con la misma para actualizar sin perder datos.
set -euo pipefail
COMPILA=$1 RECURSOS=$2 LLAVE=$3 CLAVE=$4 SALIDA=$5
A=$(cd "$(dirname "$0")" && pwd); R=$(dirname "$A"); T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
VERSION=${VERSION:-3}
mkdir -p "$T/assets/www/google" "$T/gen" "$T/clases"
cp "$R"/{index.html,estilos.css,datos.js,ayuda.js,nube.js,app.js,manifest.webmanifest} "$T/assets/www/"
cp -r "$R/fuentes" "$R/iconos" "$R/dibujos" "$T/assets/www/"; cp "$R/google/copia.gs" "$T/assets/www/google/"
aapt2 compile --dir "$A/res" -o "$T/res.zip"
aapt2 link -o "$T/base.apk" -I "$RECURSOS" --manifest "$A/AndroidManifest.xml" "$T/res.zip" -A "$T/assets" --java "$T/gen" \
  --min-sdk-version 26 --target-sdk-version 34 --version-code "$VERSION" --version-name "1.$VERSION"
javac -nowarn -source 8 -target 8 -encoding utf-8 -classpath "$COMPILA" -d "$T/clases" "$T"/gen/app/migym/R.java "$A"/java/app/migym/*.java
dalvik-exchange --dex --min-sdk-version=26 --output="$T/classes.dex" "$T/clases"
(cd "$T" && zip -q base.apk classes.dex)
zipalign -f 4 "$T/base.apk" "$T/alineado.apk"
apksigner sign --ks "$LLAVE" --ks-pass "file:$CLAVE" --out "$SALIDA" "$T/alineado.apk"
rm -f "$SALIDA.idsig"
