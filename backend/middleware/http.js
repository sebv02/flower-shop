class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

function toInt(value) {
  const n = Number(value);
  return Number.isInteger(n) ? n : null;
}

const COLORS = [
  "red",
  "pink",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "white",
  "multi",
];
const STATUSES = ["packing", "moving", "delivering", "delivered", "cancelled"];

module.exports = { HttpError, wrap, toInt, COLORS, STATUSES };
