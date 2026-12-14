/**
 * Nepal mobile helpers.
 * "9763946506", "+977 9763946506", "977-9763946506" -> local "9763946506" / intl "9779763946506"
 */
export function digitsOnly(v) {
  return String(v ?? "").replace(/\D/g, "");
}

export function toLocalNepal(v) {
  let d = digitsOnly(v);
  if (d.startsWith("977") && d.length === 13) d = d.slice(3);
  return d;
}

export function isValidNepalMobile(v) {
  return /^9[678]\d{8}$/.test(toLocalNepal(v));
}

export function toInternationalNepal(v) {
  return `977${toLocalNepal(v)}`; // no "+" – WhatsApp Cloud API wants digits only
}
