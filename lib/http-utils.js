const MAX_BODY = 10 * 1024;

function sendHtml(res, status, html, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', ...headers });
  res.end(html);
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data, null, 2));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    let size = 0;
    let tooLarge = false;

    req.on('data', (chunk) => {
      if (tooLarge) return;
      size += chunk.length;
      if (size > MAX_BODY) {
        tooLarge = true;
        const err = new Error('Body is larger than 10 KB');
        err.status = 413;
        reject(err);
        return;
      }
      body += chunk;
    });

    req.on('end', () => {
      if (!tooLarge) resolve(body);
    });

    req.on('error', reject);
  });
}

function parseQuery(text) {
  return Object.fromEntries(new URLSearchParams(text));
}

module.exports = { sendHtml, sendJson, readBody, parseQuery };
