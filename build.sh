set -e
for name in CLOUDBASE_ENV_ID CLOUDBASE_REGION CLOUDBASE_PUBLISHABLE_KEY; do
  if [ -z "${!name:-}" ] && [ -f .env.local ]; then
    export "$name=$(sed -n "s/^${name}=//p" .env.local | head -n 1 | tr -d '\r')"
  fi
done
CLOUDBASE_REGION="${CLOUDBASE_REGION:-ap-shanghai}"
if [ -z "$CLOUDBASE_ENV_ID" ] || [ -z "$CLOUDBASE_PUBLISHABLE_KEY" ]; then
  echo "warning: CLOUDBASE_ENV_ID or CLOUDBASE_PUBLISHABLE_KEY is empty; cloud login will be disabled" >&2
fi
node_modules/.bin/esbuild app.js --loader:.woff2=dataurl --loader:.css=text --bundle --minify \
  --define:__CLOUDBASE_ENV_ID__="\"$CLOUDBASE_ENV_ID\"" \
  --define:__CLOUDBASE_REGION__="\"$CLOUDBASE_REGION\"" \
  --define:__CLOUDBASE_PUBLISHABLE_KEY__="\"$CLOUDBASE_PUBLISHABLE_KEY\"" \
  --outfile=bundle.js
(cat shell.html;echo '<script>';cat bundle.js;echo '</script>') > index.html
