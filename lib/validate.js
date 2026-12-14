const MIN_DATE = '2000-01-01';
const MAX_DATE = '2100-12-31';
const BOOK_TYPES = ['regular', 'rare'];

function checkDate(text, name) {
  if (text === '') {
    return `${name} is required`;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return `${name} must be in the format YYYY-MM-DD`;
  }
  const date = new Date(text);
  if (isNaN(date) || date.toISOString().slice(0, 10) !== text) {
    return `${name} is not a real date`;
  }
  if (text < MIN_DATE || text > MAX_DATE) {
    return `${name} must be between ${MIN_DATE} and ${MAX_DATE}`;
  }
  return null;
}

function validate(data) {
  const dueDate = (data.dueDate || '').trim();
  const returnDate = (data.returnDate || '').trim();
  const bookType = (data.bookType || '').trim();

  const errors = {};

  const dueError = checkDate(dueDate, 'Due date');
  if (dueError) errors.dueDate = dueError;

  const returnError = checkDate(returnDate, 'Return date');
  if (returnError) errors.returnDate = returnError;

  if (!BOOK_TYPES.includes(bookType)) {
    errors.bookType = 'Book type must be regular or rare';
  }

  const ok = Object.keys(errors).length === 0;
  return { ok, values: { dueDate, returnDate, bookType }, errors };
}

module.exports = { validate };
