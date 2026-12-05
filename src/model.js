export const presets = Object.freeze([
  { id: 'desktop', label: 'Desktop', width: 1363, height: 936, icon: 'monitor' },
  { id: 'full-hd', label: 'Full HD', width: 1920, height: 1080, icon: 'monitor' },
  { id: 'wide', label: '4K', width: 3840, height: 2160, icon: 'monitor' },
  { id: 'compact', label: 'Desktop 1440', width: 1440, height: 900, icon: 'monitor' },
  { id: 'laptop', label: 'Laptop', width: 1366, height: 768, icon: 'laptop' },
  { id: 'tablet', label: 'Tablet', width: 768, height: 1024, icon: 'tablet' },
  { id: 'mobile', label: 'Phone', width: 390, height: 844, icon: 'phone' },
  { id: 'small', label: 'Small phone', width: 360, height: 800, icon: 'phone' }
]);
export const DEFAULT_VIEWPORT = Object.freeze({width:presets[0].width,height:presets[0].height});
export const MIN_SIZE = 240;
export const MAX_SIZE = 4096;
export function dimension(value) {
  if (String(value).trim() === '') throw new Error('Enter a screen dimension.');
  const n = Number(value);
  if (!Number.isInteger(n) || n < MIN_SIZE || n > MAX_SIZE) {
    throw new Error('Dimensions must be whole numbers from 240 to 4096.');
  }
  return n;
}
export function normalizeUrl(value) {
  let raw = String(value).trim();
  if (!raw) throw new Error('Paste a website URL first.');
  if (!/^[a-z][a-z\d+.-]*:\/\//i.test(raw) && !/^(javascript|data|file|blob|mailto|tel):/i.test(raw)) raw = 'https://' + raw;
  let parsed;
  try { parsed = new URL(raw); } catch { throw new Error('Enter a valid website URL.'); }
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) {
    throw new Error('Use an HTTP or HTTPS URL without credentials.');
  }
  const host=parsed.hostname.toLowerCase().replace(/\.$/,'');
  if (!host.includes('.') || host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.localhost') || /^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[789]\d|1[01]\d|12[0-7])\.)/i.test(host)) {
    throw new Error('Use a publicly accessible website.');
  }
  return parsed.href;
}
export function fitScale(availableWidth, availableHeight, width, height) {
  if (![availableWidth,availableHeight,width,height].every(Number.isFinite) || width <= 0 || height <= 0) return 0.01;
  return Math.max(0.01, Math.min(1, availableWidth / width, availableHeight / height));
}
export function zoomScale(value) { return Math.max(0.05, Math.min(2, value)); }
export function rotate(width, height) { return { width: height, height: width }; }
export function readSettings(storage, defaultEndpoint='') {
  try { const data = JSON.parse(storage.getItem('viewport.settings') || '{}'); return { theme: data.theme === 'light' ? 'light' : 'dark', endpoint: typeof data.endpoint === 'string' && data.endpoint.trim() ? data.endpoint : defaultEndpoint }; } catch { return { theme: 'dark', endpoint: defaultEndpoint }; }
}
export function saveSettings(storage, data) {
  try { storage.setItem('viewport.settings', JSON.stringify(data)); } catch { /* private browsing */ }
}
