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