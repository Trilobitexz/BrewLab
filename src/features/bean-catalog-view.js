import { escapeHtml } from '../shared/format.js';

const ROAST_LEVELS = ['淺焙', '淺中焙', '中焙', '中深焙', '深焙'];

function beanFields(bean = {}) {
  return `<div class="field full"><label>咖啡豆名稱 <span>必填</span></label><input name="name" maxlength="120" required ${bean.name ? `value="${escapeHtml(bean.name)}"` : 'placeholder="例如 衣索比亞 谷吉・烏拉嘎"'}></div><div class="field"><label>烘豆商 <span>選填</span></label><input name="roaster" maxlength="120" value="${escapeHtml(bean.roaster || '')}" placeholder="烘豆品牌"></div><div class="field"><label>產區 <span>選填</span></label><input name="origin" maxlength="160" value="${escapeHtml(bean.origin || '')}" placeholder="國家、產區"></div><div class="field"><label>處理法 <span>選填</span></label><input name="process" maxlength="120" value="${escapeHtml(bean.process || '')}" placeholder="日曬、水洗…"></div><div class="field"><label>烘焙度 <span>選填</span></label><select name="roastLevel"><option value="">尚未設定</option>${ROAST_LEVELS.map(level => `<option ${bean.roastLevel === level ? 'selected' : ''}>${level}</option>`).join('')}</select></div><div class="field"><label>烘焙日期 <span>選填</span></label><input name="roastDate" type="date" value="${escapeHtml(bean.roastDate || '')}"></div><div class="field full"><label>風味描述 <span>選填</span></label><input name="flavorNotes" maxlength="500" value="${escapeHtml(bean.flavorNotes || '')}" placeholder="例如 莓果、可可、柑橘"></div>${bean.id ? `<div class="field full"><label>備註 <span>選填</span></label><textarea name="note" maxlength="2000">${escapeHtml(bean.note || '')}</textarea></div>` : ''}`;
}

export function renderBeanFields(bean = {}) {
  return beanFields(bean);
}

export function renderBeanCards({ beans, showArchivedBeans, brews, preferences, formatDate, getRoastAge, emptyMessage = '' }) {
  return beans.map(bean => {
    const age = getRoastAge(bean);
    const action = showArchivedBeans
      ? `<button class="btn btn-light btn-small" data-brewlab-action="restore-bean" data-record-id="${escapeHtml(bean.id)}">恢復豆款</button>`
      : `<button class="btn btn-quiet btn-small" aria-label="編輯 ${escapeHtml(bean.name)}" data-brewlab-action="edit-bean" data-record-id="${escapeHtml(bean.id)}">編輯</button>`;
    const brewCount = brews.filter(brew => String(brew.beanId) === String(bean.id)).length;
    return `<article class="card bean-card ${showArchivedBeans ? 'bean-card-archived' : ''}"><div class="bean-card-top"><div class="bean-status-group"><span class="pill">${showArchivedBeans ? '已封存' : escapeHtml(bean.roastLevel || '尚未設定烘焙度')}</span>${showArchivedBeans ? '' : `<span class="roast-status ${escapeHtml(age.tone)}">${escapeHtml(age.label)}</span>`}</div>${action}</div><div class="bean-title" data-user-content>${escapeHtml(bean.name)}</div><div class="bean-origin" data-user-content>${escapeHtml(bean.roaster || '')}${bean.roaster && bean.origin ? '・' : ''}${escapeHtml(bean.origin || '產區未填寫')}</div><div class="bean-tags" data-user-content>${[bean.process, bean.flavorNotes].filter(Boolean).map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('') || '<span class="tag">可補充風味資料</span>'}</div><div class="bean-foot"><span>烘焙日期　${bean.roastDate ? formatDate(bean.roastDate, preferences.timezone) : '未記錄'}</span><span>${brewCount} 次沖煮</span></div></article>`;
  }).join('') || `<div class="empty">${emptyMessage || (showArchivedBeans ? '目前沒有已封存的咖啡豆' : '還沒有咖啡豆資料')}</div>`;
}
