// A static server for docs/ that answers like GitHub Pages: folders serve index.html, anything else 404.html.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const DOCS = path.join(__dirname, '..', 'docs');
const TYPES = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.wasm': 'application/wasm', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg',
  '.png': 'image/png', '.ogg': 'audio/ogg', '.xml': 'application/xml', '.txt': 'text/plain',
};

module.exports = () => new Promise((resolve) => {
  const server = http.createServer((request, response) => {
    const name = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    let file = path.join(DOCS, name);
    if (name.endsWith('/')) file = path.join(file, 'index.html');
    const found = file.startsWith(DOCS) && fs.existsSync(file) && fs.statSync(file).isFile();
    if (!found) file = path.join(DOCS, '404.html');
    response.writeHead(found ? 200 : 404, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(response);
  });
  server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
});
