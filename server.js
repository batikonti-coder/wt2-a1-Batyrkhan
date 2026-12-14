const http = require('http');
const fs = require('fs/promises');
const path = require('path');

const { calculateFee } = require('./lib/calculator');
const { validate } = require('./lib/validate');
const storage = require('./lib/storage');
const { sendHtml, sendJson, readBody, parseQuery } = require('./lib/http-utils');

const PORT = process.env.PORT || 3000;

const FOOTER = '<footer>Bogdat Batyrkhan · Student ID 251088 · Variant 1: Library and Book Loans</footer>';

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function page(content) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Library late fee</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <main>${content}</main>
  ${FOOTER}
</body>
</html>`;
}

async function formPage(values, errors) {
  const html = await fs.readFile(path.join(__dirname, 'public', 'index.html'), 'utf8');

  let errorList = '';
  for (const field in errors) {
    errorList += `<li>${escapeHtml(errors[field])}</li>`;
  }
  if (errorList !== '') {
    errorList = `<ul class="errors">${errorList}</ul>`;
  }

  return html
    .replace('{{errors}}', errorList)
    .replace('{{dueDate}}', escapeHtml(values.dueDate))
    .replace('{{returnDate}}', escapeHtml(values.returnDate))
    .replace('{{regular}}', values.bookType === 'regular' ? 'selected' : '')
    .replace('{{rare}}', values.bookType === 'rare' ? 'selected' : '')
    .replace('{{footer}}', FOOTER);
}

function statusBadge(status) {
  const cssClass = status.replace(' ', '-');
  return `<span class="status ${cssClass}">${status}</span>`;
}

function resultPage(record, lastRecords) {
  let rows = '';
  for (const r of lastRecords) {
    rows += `<tr>
      <td>${r.input.dueDate}</td>
      <td>${r.input.returnDate}</td>
      <td>${r.input.bookType}</td>
      <td>${r.result.overdueDays}</td>
      <td>${r.result.fee} KZT</td>
      <td>${statusBadge(r.result.status)}</td>
    </tr>`;
  }

  return page(`
    <h1>Result</h1>
    <p>Due date: <b>${record.input.dueDate}</b></p>
    <p>Return date: <b>${record.input.returnDate}</b></p>
    <p>Book type: <b>${record.input.bookType}</b></p>
    <p>Overdue days: <b>${record.result.overdueDays}</b></p>
    <p>Fee: <b>${record.result.fee} KZT</b></p>
    <p>Status: ${statusBadge(record.result.status)}</p>
    <p><a href="/">Calculate again</a> · <a href="#history">Last 10 calculations</a></p>
    <h2 id="history">Last 10 calculations</h2>
    <table>
      <tr><th>Due</th><th>Returned</th><th>Type</th><th>Days</th><th>Fee</th><th>Status</th></tr>
      ${rows}
    </table>
  `);
}

function notFound(res, pathname) {
  if (pathname.startsWith('/api/')) {
    sendJson(res, 404, { error: 'NotFound' });
  } else {
    sendHtml(res, 404, page('<h1>404 — Page not found</h1><a href="/">Home</a>'));
  }
}

function methodNotAllowed(res, pathname, allow) {
  res.setHeader('Allow', allow);
  if (pathname.startsWith('/api/')) {
    sendJson(res, 405, { error: 'MethodNotAllowed', allow });
  } else {
    sendHtml(res, 405, page(`<h1>405 — Method not allowed</h1><p>Use ${allow}</p>`));
  }
}

async function handleRequest(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const pathname = url.pathname;
  const method = req.method;

  if (pathname === '/') {
    if (method !== 'GET') return methodNotAllowed(res, pathname, 'GET');
    return sendHtml(res, 200, await formPage({}, {}));
  }

  if (pathname === '/style.css') {
    if (method !== 'GET') return methodNotAllowed(res, pathname, 'GET');
    const css = await fs.readFile(path.join(__dirname, 'public', 'style.css'), 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
    return res.end(css);
  }

  if (pathname === '/calculate') {
    if (method !== 'POST') return methodNotAllowed(res, pathname, 'POST');

    let body;
    try {
      body = await readBody(req);
    } catch (err) {
      if (err.status === 413) {
        return sendHtml(res, 413, page('<h1>413 — The form data is larger than 10 KB</h1>'), { Connection: 'close' });
      }
      throw err;
    }

    const data = parseQuery(body);
    const { ok, values, errors } = validate(data);
    if (!ok) {
      return sendHtml(res, 400, await formPage(data, errors));
    }

    const record = await storage.addRecord(values, calculateFee(values));
    const lastRecords = await storage.getHistory(10);
    return sendHtml(res, 200, resultPage(record, lastRecords));
  }

  if (pathname === '/api/calculate') {
    if (method !== 'GET') return methodNotAllowed(res, pathname, 'GET');

    const { ok, values, errors } = validate(Object.fromEntries(url.searchParams));
    if (!ok) {
      return sendJson(res, 400, { error: 'ValidationError', details: errors });
    }

    const record = await storage.addRecord(values, calculateFee(values));
    return sendJson(res, 200, {
      input: record.input,
      result: record.result,
      calculatedAt: record.createdAt,
    });
  }

  if (pathname === '/api/history') {
    if (method === 'GET') {
      let limit = 20;
      const limitText = url.searchParams.get('limit');
      if (limitText !== null) {
        limit = Number(limitText);
        if (limitText.trim() === '' || !Number.isInteger(limit) || limit < 1 || limit > 100) {
          return sendJson(res, 400, {
            error: 'ValidationError',
            details: { limit: 'limit must be a whole number from 1 to 100' },
          });
        }
      }
      return sendJson(res, 200, await storage.getHistory(limit));
    }

    if (method === 'DELETE') {
      await storage.clearHistory();
      res.writeHead(204);
      return res.end();
    }

    return methodNotAllowed(res, pathname, 'GET, DELETE');
  }

  if (pathname === '/about') {
    if (method !== 'GET') return methodNotAllowed(res, pathname, 'GET');
    return sendHtml(res, 200, page(`
      <h1>About</h1>
      <p>Name: Bogdat Batyrkhan</p>
      <p>Student ID: 251088</p>
      <p>Variant: 1</p>
      <p>Domain: Library and Book Loans</p>
    `));
  }

  notFound(res, pathname);
}

const server = http.createServer(async (req, res) => {
  const start = performance.now();

  res.on('finish', () => {
    const ms = (performance.now() - start).toFixed(1);
    console.log(`${new Date().toISOString()} ${req.method} ${req.url} ${res.statusCode} ${ms}ms`);
  });

  try {
    await handleRequest(req, res);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) {
      sendJson(res, 500, { error: 'InternalServerError', message: 'Something went wrong' });
    }
  }
});

server.listen(PORT, () => {
  console.log(`Server: http://localhost:${PORT}`);
});