export function escapeHtml(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
export function fmtDate(d,timeZone='Asia/Taipei'){return new Intl.DateTimeFormat('zh-TW',{month:'short',day:'numeric',timeZone}).format(new Date(d))}
export function fmtLong(d,timeZone='Asia/Taipei'){return new Intl.DateTimeFormat('zh-TW',{year:'numeric',month:'long',day:'numeric',timeZone}).format(new Date(d))}
export function fmtTime(d,timeZone='Asia/Taipei'){const date=new Date(d);if(Number.isNaN(date.getTime()))return '';return new Intl.DateTimeFormat('zh-TW',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone}).format(date)}
export function ratio(a,b){return a&&b?(b/a).toFixed(1):'—'}
