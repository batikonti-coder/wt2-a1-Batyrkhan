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