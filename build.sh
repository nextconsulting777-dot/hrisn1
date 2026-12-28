#!/usr/bin/env bash
# Membuat app.js (satu berkas, diperkecil) dan style.css dari folder src/. Butuh Node.js.
# Pakai:  bash build.sh   (lalu commit app.js dan style.css)
set -e
cd "$(dirname "$0")"
ORDER="JS_Core JS_Mobile JS_Admin JS_Payroll JS_Admin2 JS_Admin3 JS_Extra JS_Fitur"
: > src/_all.js
for n in $ORDER; do cat "src/js/$n.js" >> src/_all.js; printf '\n;\n' >> src/_all.js; done
npx --yes terser@5 src/_all.js --compress --mangle --comments false -o app.js
npx --yes csso-cli@4 src/style.css -o style.css
rm -f src/_all.js
echo "OK: $(wc -c < app.js) byte app.js, $(wc -c < style.css) byte style.css"
