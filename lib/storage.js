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
