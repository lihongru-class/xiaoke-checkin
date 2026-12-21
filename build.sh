set -e
node_modules/.bin/esbuild app.js --loader:.woff2=dataurl --loader:.css=text --bundle --minify --outfile=bundle.js
(cat shell.html;echo '<script>';cat bundle.js;echo '</script>') > index.html
