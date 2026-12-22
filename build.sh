set -e
wechat_endpoint=$(node -p 'JSON.stringify(process.env.XIAOKE_WECHAT_ENDPOINT || "")')
node_modules/.bin/esbuild app.js --define:WECHAT_LOGIN_ENDPOINT="$wechat_endpoint" --loader:.woff2=dataurl --loader:.css=text --bundle --minify --outfile=bundle.js
(cat shell.html;echo '<script>';cat bundle.js;echo '</script>') > index.html
