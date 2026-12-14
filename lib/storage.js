const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const FILE = path.join(__dirname, '..', 'data', 'history.json');

let queue = Promise.resolve();
function runInQueue(task) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}

async function readHistory() {
  try {
    const text = await fs.readFile(FILE, 'utf8');
    return JSON.parse(text);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return [];
    }
    throw err;
  }
}

async function writeHistory(history) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(history, null, 2));
}

function addRecord(input, result) {
  return runInQueue(async () => {
    const history = await readHistory();
    const record = {
      id: crypto.randomUUID(),
      input,
      result,
      createdAt: new Date().toISOString(),
    };
    history.push(record);
    await writeHistory(history);
    return record;
  });
}
function getHistory(limit) {
  return runInQueue(async () => {
    const history = await readHistory();
    return history.reverse().slice(0, limit);
  });
}

function clearHistory() {
  return runInQueue(() => writeHistory([]));
}

module.exports = { addRecord, getHistory, clearHistory };
