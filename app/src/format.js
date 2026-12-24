const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const GFLOPS_PER_PFLOPS = 1e6;

const countFormat = new Intl.NumberFormat('en-US');
const speedFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Formats a whole number with thousands separators. */
const formatCount = (value) => countFormat.format(value);

/** Converts GFlop/s to a PFlop/s string with two decimals. */
const formatPflops = (gflops) => speedFormat.format(gflops / GFLOPS_PER_PFLOPS);

/** Names a list by date and number, for example "June 2018 (list 60)". */
const listLabel = ({ id, year, month }) => `${MONTHS[month - 1]} ${year} (list ${id})`;

module.exports = { formatCount, formatPflops, listLabel };
