set -e
SUPABASE_URL="${SUPABASE_URL:-}"
if [ -z "$SUPABASE_URL" ] && [ -f .env.local ]; then
  SUPABASE_URL=$(sed -n 's/^SUPABASE_URL=//p' .env.local | head -n 1 | tr -d '\r')
fi
SUPABASE_PUBLISHABLE_KEY="${SUPABASE_PUBLISHABLE_KEY:-}"
if [ -z "$SUPABASE_PUBLISHABLE_KEY" ] && [ -f .env.local ]; then
  SUPABASE_PUBLISHABLE_KEY=$(sed -n 's/^SUPABASE_PUBLISHABLE_KEY=//p' .env.local | head -n 1 | tr -d '\r')
fi
if [ -z "$SUPABASE_URL" ] || [ -z "$SUPABASE_PUBLISHABLE_KEY" ]; then
  echo "warning: SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY is empty; cloud login will be disabled" >&2
fi
node_modules/.bin/esbuild app.js --loader:.woff2=dataurl --loader:.css=text --bundle --minify \
  --define:__SUPABASE_URL__="\"$SUPABASE_URL\"" \
  --define:__SUPABASE_PUBLISHABLE_KEY__="\"$SUPABASE_PUBLISHABLE_KEY\"" \
  --outfile=bundle.js
(cat shell.html;echo '<script>';cat bundle.js;echo '</script>') > index.html
