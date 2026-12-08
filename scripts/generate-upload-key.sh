#!/usr/bin/env bash
# Generate a permanent Google Play upload keystore locally (never commit the output to Git!).
# Requires: keytool (JDK 17/21), openssl, base64.
set -euo pipefail

OUT_DIR="${1:-./keystore-backup}"
ALIAS="${KEY_ALIAS:-solar-drift-upload}"
OWNER="${OWNER_NAME:-Solar Drift Studio}"
COUNTRY="${COUNTRY_CODE:-US}"

mkdir -p "$OUT_DIR"
KEYSTORE="$OUT_DIR/solar-drift-upload.jks"

if [ -f "$KEYSTORE" ]; then
  echo "Refusing to overwrite existing keystore at $KEYSTORE"
  exit 1
fi

PASS=$(openssl rand -base64 24 | tr -dc 'A-Za-z0-9' | head -c 24)

keytool -genkeypair -v \
  -keystore "$KEYSTORE" \
  -storetype JKS \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -alias "$ALIAS" \
  -storepass "$PASS" \
  -keypass "$PASS" \
  -dname "CN=$OWNER, O=$OWNER, C=$COUNTRY"

base64 < "$KEYSTORE" | tr -d '\n\r' > "$OUT_DIR/ANDROID_KEYSTORE_BASE64.txt"

keytool -export -rfc \
  -keystore "$KEYSTORE" \
  -alias "$ALIAS" \
  -storepass "$PASS" \
  -file "$OUT_DIR/upload_certificate.pem"

keytool -list -v \
  -keystore "$KEYSTORE" \
  -alias "$ALIAS" \
  -storepass "$PASS" \
  | grep -E 'SHA1:|SHA256:' > "$OUT_DIR/fingerprints.txt"

cat > "$OUT_DIR/GITHUB_SECRETS_SETUP.txt" <<EOF
Add these 4 repository secrets in GitHub:
Settings -> Secrets and variables -> Actions -> New repository secret

1. ANDROID_KEYSTORE_BASE64   (paste single line from ANDROID_KEYSTORE_BASE64.txt)
2. ANDROID_KEYSTORE_PASSWORD = $PASS
3. ANDROID_KEY_ALIAS         = $ALIAS
4. ANDROID_KEY_PASSWORD      = $PASS

Back up $OUT_DIR offline forever — Google Play requires this key for every future update.
NEVER commit $OUT_DIR to Git.
EOF

echo "Done! Saved upload keystore & secrets instructions to $OUT_DIR"
