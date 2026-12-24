const INTEGER_PATTERN = /^\d{1,9}$/;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Returns the whole number in value, or throws a 400 error that names the field. */
function parseInteger(value, { name, min = 1, max = Number.MAX_SAFE_INTEGER }) {
  const isValid = typeof value === 'string' && INTEGER_PATTERN.test(value);
  if (!isValid || Number(value) < min || Number(value) > max) {
    const range = max === Number.MAX_SAFE_INTEGER ? `of at least ${min}` : `from ${min} to ${max}`;
    throw new HttpError(400, `${name} must be a whole number ${range}.`);
  }
  return Number(value);
}

/** Returns the item with the id in value, the fallback when value is empty, or throws. */
function pickById(items, value, { name, fallback = null }) {
  if (value === undefined || value === '') return fallback;
  const id = parseInteger(value, { name });
  const item = items.find((candidate) => candidate.id === id);
  if (!item) throw new HttpError(404, `${name} ${id} does not exist.`);
  return item;
}

module.exports = { HttpError, parseInteger, pickById };
