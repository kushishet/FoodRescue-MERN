const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

const isSafeImageUrl = (value) => {
  if (!value) return true;
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/uploads/')) return !trimmed.includes('..');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const parseAllowedOrigins = (raw) => {
  const value = raw || 'http://localhost:5173';
  const origins = value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return origins.length > 0 ? origins : ['http://localhost:5173'];
};

module.exports = {
  escapeRegex,
  isNonEmptyString,
  isSafeImageUrl,
  parseAllowedOrigins,
};
