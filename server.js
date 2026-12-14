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