export function escapeHtml(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
export function fmtDate(d,timeZone='Asia/Taipei'){return new Intl.DateTimeFormat('zh-TW',{month:'short',day:'numeric',timeZone}).format(new Date(d))}
export function fmtLong(d,timeZone='Asia/Taipei'){return new Intl.DateTimeFormat('zh-TW',{year:'numeric',month:'long',day:'numeric',timeZone}).format(new Date(d))}
export function ratio(a,b){return a&&b?(b/a).toFixed(1):'—'}
