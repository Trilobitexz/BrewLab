export function escapeHtml(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
export { fmtDate, fmtLong, fmtTime } from './date-time.js';
export function ratio(a,b){return a&&b?(b/a).toFixed(1):'—'}
