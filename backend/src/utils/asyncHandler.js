// Lets async route handlers throw and have Express 4 forward the error.
export default (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
