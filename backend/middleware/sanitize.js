/**
 * Lightweight MongoDB operator sanitizer.
 * Express 5 makes req.query immutable, so we intentionally skip it.
 * This sanitizes req.body and req.params only.
 */

const clean = (value) => {
  if (Array.isArray(value)) {
    return value.map(clean);
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value)) {
      // Drop keys that look like Mongo operators or dotted paths
      if (key.startsWith('$') || key.includes('.')) continue;
      out[key] = clean(value[key]);
    }
    return out;
  }
  return value;
};

export const sanitizeMongo = (req, _res, next) => {
  if (req.body) req.body = clean(req.body);
  if (req.params) req.params = clean(req.params);
  // req.query is intentionally left untouched (immutable in Express 5)
  next();
};