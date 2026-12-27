// Keep the embedded CloudBase configuration in the prebuilt page.
const fs = require('node:fs');
fs.mkdirSync('dist/story-art', { recursive: true });
fs.copyFileSync('index.html', 'dist/index.html');
fs.cpSync('brand', 'dist/brand', { recursive: true });
for (const file of fs.readdirSync('story-art')) {
  if (/\.(jpg|webp|mp3|wav)$/i.test(file)) {
    fs.copyFileSync('story-art/' + file, 'dist/story-art/' + file);
  }
}
