const RATES = { regular: 50, rare: 200 };
const MAX_FEE = 5000;
const DAY_MS = 24 * 60 * 60 * 1000;

function calculateFee(input) {
  const dueDate = new Date(input.dueDate);
  const returnDate = new Date(input.returnDate);

  const days = Math.round((returnDate - dueDate) / DAY_MS);
  const overdueDays = days > 0 ? days : 0;

  const fullFee = overdueDays * RATES[input.bookType];
  const fee = Math.min(fullFee, MAX_FEE);

  let status = 'late';
  if (overdueDays === 0) {
    status = 'on time';
  } else if (fullFee >= MAX_FEE) {
    status = 'capped';
  }

  return { overdueDays, fee, status };
}

module.exports = { calculateFee };