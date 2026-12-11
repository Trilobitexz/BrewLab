import { getLocale, translateText } from './i18n.js';

const DEFAULT_SYMPTOM = 'sour';

const TROUBLESHOOTING_ADVICE = {
  sour: { title: '先分辨「明亮」還是「尖銳空薄」', reason: '果酸可能是咖啡本身的風味；如果同時覺得空薄、甜感低，才值得測試萃取方向。', trial: '下一杯只把研磨調細一小格，其他參數與注水方式維持不變。', observe: '比較甜感、酸質是否更圓潤，以及粉床流速有沒有明顯變慢。' },
  bitter: { title: '苦味可能來自豆子、烘焙、濃度或萃取', reason: '苦不必然表示過萃；深焙、較高飲品濃度或長時間保溫也可能讓苦味更明顯。', trial: '若這杯同時流得慢或有乾澀感，下一杯只把研磨調粗一小格。', observe: '看乾燥感和尾韻是否減少；若豆子本身是深焙，也先記下烘焙度作為判讀線索。' },
  weak: { title: '先確認是「濃度淡」還是風味萃取不足', reason: '水感通常和飲品濃度有關；酸薄或甜感不足則可能還有萃取因素。先不要同時改研磨和粉水比。', trial: '固定粉量，下一杯把沖煮水量減少約 5%，其餘保持相同。', observe: '若風味變得合適，主要是濃度偏淡；若仍尖酸或空薄，再另一次測試研磨。' },
  strong: { title: '太濃不等於萃取過多', reason: '濃度和萃取率是不同概念；若味道方向喜歡、只是口感太重，可以先調整飲品濃度。', trial: '下一杯維持粉量和萃取方式，將沖煮水量增加約 5%。', observe: '比較整體濃淡是否改善，並留意甜感和風味清晰度。' },
  fast: { title: '流速快只是線索，先排除操作差異', reason: '研磨、粉量、注水位置、攪動和濾紙貼合都可能影響流速。', trial: '確認其他操作照舊後，下一杯只把研磨調細一小格。', observe: '記錄總時間與入口變化；如果流速變慢但更乾澀，就退回原設定。' },
  slow: { title: '流速慢可能是研磨或粉床阻力增加', reason: '細粉、研磨太細、攪動較多或濾紙堵塞都可能拖慢流速。', trial: '下一杯只把研磨調粗一小格，並維持原本注水方式。', observe: '比較總時間和乾苦感；不要只追求某個固定秒數。' },
  uneven: { title: '先讓水流和粉床更一致', reason: '粉床局部結塊、注水集中或攪動不一致，都可能造成每杯或每一口的差異。', trial: '下一杯只固定注水高度與位置，採均勻繞圈，先不改研磨和水溫。', observe: '觀察粉床是否較平整、流速是否穩定，再比較風味是否一致。' }
};

export function createKnowledgeView({
  document,
  articles,
  comparisons,
  glossary,
  basisByTitle,
  categories,
  learningPath,
  reviewedDate,
  sources,
  getBeans,
  getBrews,
  getPreferences,
  formatWeight,
  escapeHtml
}) {
  const h = typeof escapeHtml === 'function' ? escapeHtml : (value) => String(value ?? '');
  const find = (selector) => document.querySelector(selector);
  const articleIndex = (title) => articles.findIndex((article) => article.title === title);

  function renderLibrary({ category, bookmarksOnly, bookmarks }) {
    const search = (find('#knowledge-search')?.value || '').trim().toLocaleLowerCase();
    const categoryTarget = find('#knowledge-categories');
    if (categoryTarget) {
      categoryTarget.innerHTML = categories.map((item) => {
        const selected = category === item;
        return `<button type="button" class="knowledge-chip ${selected ? 'active' : ''}" data-knowledge-category="${h(item)}" aria-pressed="${selected}">${h(item)}</button>`;
      }).join('');
    }

    const visible = articles.map((article, index) => ({ article, index })).filter(({ article, index }) => (
      (category === '全部' || article.category === category)
      && (!bookmarksOnly || bookmarks.includes(index))
      && (!search || `${article.title} ${article.category} ${article.summary} ${article.points.join(' ')} ${article.tags.join(' ')}`.toLocaleLowerCase().includes(search))
    ));
    const grid = find('#knowledge-grid');
    if (grid) {
      grid.innerHTML = visible.map(({ article, index }) => {
        const saved = bookmarks.includes(index);
        const points = article.points.map((point) => `<li>${h(point)}</li>`).join('');
        const articleSources = article.sources.map((sourceIndex) => {
          const source = sources[sourceIndex];
          return source ? `<a href="${h(source.url)}" target="_blank" rel="noopener noreferrer">${h(source.label)}</a>` : '';
        }).join('　·　');
        return `<details class="knowledge-card" id="knowledge-article-${index}"><summary><span class="knowledge-card-top"><span class="pill">${h(article.category)}</span><span class="knowledge-card-tools"><span class="evidence-badge">${h(basisByTitle[article.title] || '基礎概念整理')}</span><span class="knowledge-toggle" aria-hidden="true">＋</span></span></span><strong>${h(article.title)}</strong><span class="knowledge-summary">${h(article.summary)}</span><span class="knowledge-tags">${article.tags.slice(0, 4).map((tag) => `<span class="tag">${h(tag)}</span>`).join('')}</span></summary><button type="button" class="knowledge-bookmark ${saved ? 'saved' : ''}" data-knowledge-bookmark="${index}" aria-label="${saved ? '取消收藏' : '收藏'}：${h(article.title)}">${saved ? '★ 已收藏' : '☆ 收藏文章'}</button><div class="knowledge-detail"><ul>${points}</ul><div class="knowledge-card-sources">來源：${articleSources}</div></div></details>`;
      }).join('') || '<div class="empty knowledge-empty">沒有找到相關內容，試試其他關鍵字或分類。</div>';
    }
    const note = find('#knowledge-result-note');
    if (note) note.textContent = `${visible.length} 篇知識${search ? '符合搜尋' : ''}${bookmarksOnly ? '（收藏）' : ''}`;
    const filter = find('#knowledge-bookmarks-filter');
    if (filter) {
      filter.classList.toggle('active', bookmarksOnly);
      filter.textContent = bookmarksOnly ? '顯示全部文章　←' : '只看收藏　☆';
      filter.setAttribute('aria-pressed', String(bookmarksOnly));
    }
    const sourceTarget = find('#knowledge-sources');
    if (sourceTarget) sourceTarget.innerHTML = sources.map((source) => `<a href="${h(source.url)}" target="_blank" rel="noopener noreferrer">${h(source.label)}<span aria-hidden="true">↗</span></a>`).join('');
    const update = find('.knowledge-sources p');
    if (update) update.textContent = `研究、官方資料與實務建議會分開標示；整理與查閱日期：${reviewedDate}。`;
  }

  function renderTroubleshooter() {
    const symptom = find('#brew-symptom')?.value || DEFAULT_SYMPTOM;
    const advice = TROUBLESHOOTING_ADVICE[symptom] || TROUBLESHOOTING_ADVICE[DEFAULT_SYMPTOM];
    const result = find('#troubleshooter-result');
    if (result) result.innerHTML = `<div class="troubleshooter-kicker">可能方向｜不是確診</div><h3>${h(advice.title)}</h3><p>${h(advice.reason)}</p><div class="troubleshooter-trial"><span>這次只試一個變因</span><strong>${h(advice.trial)}</strong></div><div class="troubleshooter-observe"><b>下一杯留意：</b>${h(advice.observe)}</div><a href="${h(sources[1]?.url || '#')}" target="_blank" rel="noopener noreferrer">閱讀 SCA 沖煮調整說明　↗</a>`;
    const context = find('#troubleshooter-brew-context');
    const latest = getBrews().slice().sort((a, b) => new Date(b.date) - new Date(a.date))[0];
    const preferences = getPreferences?.() || {};
    if (context) {
      if (latest) {
        context.dataset.userContent = 'true';
        context.textContent = `${latest.beanName || '咖啡豆'} · ${latest.dripper || '沖煮方式未填'} · ${formatWeight(latest.dose, preferences.weightUnit)} / ${formatWeight(latest.water, preferences.weightUnit)}`;
      } else {
        context.removeAttribute('data-user-content');
        context.textContent = '尚無沖煮紀錄';
      }
    }
  }

  function renderRecommendations() {
    const target = find('#knowledge-recommendations');
    if (!target) return;
    const picks = [];
    const english = getLocale() === 'en-US';
    const userText = (value) => `<span data-user-content>${h(value)}</span>`;
    const add = (title, reason) => {
      const index = articleIndex(title);
      if (index >= 0 && !picks.some((item) => item.index === index)) picks.push({ index, reason });
    };
    getBeans().slice(0, 3).forEach((bean) => {
      const process = String(bean.process || '');
      const roast = String(bean.roastLevel || '');
      if (/水洗/.test(process)) add('水洗處理法', `${userText(bean.name)}${english ? ': recommended from the process you entered' : '：依處理法欄位推薦'}`);
      if (/日曬|蜜/.test(process)) add('日曬與蜜處理', `${userText(bean.name)}${english ? ': recommended from the process you entered' : '：依處理法欄位推薦'}`);
      if (/厭氧|發酵/.test(process)) add('厭氧與特殊發酵處理', `${userText(bean.name)}${english ? ': recommended from the process you entered' : '：依處理法欄位推薦'}`);
      if (/淺焙|中焙|深焙/.test(roast)) add('淺焙、中焙、深焙的差異', `${userText(bean.name)}${english ? `: brewing starting points for ${translateText(roast)}` : `：了解 ${roast} 的沖煮起點`}`);
    });
    const latest = getBrews().slice().sort((a, b) => new Date(b.date) - new Date(a.date))[0];
    if (latest) {
      add('粉水比：咖啡有多濃的起點', english ? `Latest brew: ${formatWeight(latest.dose, getPreferences?.()?.weightUnit)} dose / ${formatWeight(latest.water, getPreferences?.()?.weightUnit)} water` : `最近沖煮：${formatWeight(latest.dose, getPreferences?.()?.weightUnit)} 粉 / ${formatWeight(latest.water, getPreferences?.()?.weightUnit)} 水`);
      add('如何有系統地調整一杯咖啡', english ? `Start by comparing records for ${userText(latest.dripper || 'Latest brew')}` : `從 ${userText(latest.dripper || '最近一次沖煮')} 的紀錄開始比較`);
    }
    if (!picks.length) {
      add('咖啡樹的主要物種：阿拉比卡與羅布斯塔', '先建立咖啡豆的基本概念');
      add('手沖濾杯：以注水控制流速', '了解沖煮方法');
    }
    target.innerHTML = picks.length
      ? picks.slice(0, 5).map(({ index, reason }) => {
        const article = articles[index];
        return `<button type="button" class="recommendation-card" data-knowledge-article="${index}"><span class="pill">${h(article.category)}</span><strong>${h(article.title)}</strong><span>${reason}</span><b>${translateText('閱讀文章　→')}</b></button>`;
      }).join('')
      : `<div class="knowledge-empty-note">${translateText('先新增咖啡豆或沖煮紀錄，這裡就會依照已填資訊推薦相關知識。')}</div>`;
  }

  function renderLearningPath(progress) {
    const target = find('#learning-path');
    if (!target) return;
    target.innerHTML = learningPath.map((step, index) => {
      const linkedArticle = articleIndex(step.articleTitle);
      const done = progress.includes(index);
      return `<article class="learning-step ${done ? 'done' : ''}"><label class="learning-check"><input type="checkbox" data-learning-step="${index}" ${done ? 'checked' : ''}><span aria-hidden="true">${done ? '✓' : index + 1}</span></label><div class="learning-step-copy"><span>第 ${index + 1} 步</span><strong>${h(step.title)}</strong><p>${h(step.description)}</p><button type="button" data-knowledge-article="${linkedArticle}">開始閱讀　→</button></div></article>`;
    }).join('');
    const label = find('#knowledge-progress-label');
    if (label) label.textContent = `${progress.length} / ${learningPath.length} 完成`;
  }

  function renderGlossary() {
    const target = find('#glossary-grid');
    if (!target) return;
    const query = (find('#glossary-search')?.value || '').trim().toLocaleLowerCase();
    const entries = glossary.filter((item) => `${item.term} ${item.definition}`.toLocaleLowerCase().includes(query));
    target.innerHTML = entries.map((item) => `<article class="glossary-card"><strong>${h(item.term)}</strong><p>${h(item.definition)}</p><button type="button" data-knowledge-query="${h(item.query)}">看相關文章　→</button></article>`).join('')
      || '<div class="knowledge-empty-note">找不到這個詞，試試縮短關鍵字。</div>';
  }

  function renderComparisons(comparisonId) {
    const tabs = find('#comparison-tabs');
    const display = find('#comparison-display');
    if (!tabs || !display) return;
    tabs.innerHTML = comparisons.map((item) => `<button type="button" class="knowledge-chip ${comparisonId === item.id ? 'active' : ''}" data-knowledge-comparison="${h(item.id)}" aria-pressed="${comparisonId === item.id}">${h(item.label)}</button>`).join('');
    const comparison = comparisons.find((item) => item.id === comparisonId) || comparisons[0];
    if (!comparison) {
      display.textContent = '';
      return;
    }
    const visual = comparison.id === 'roast'
      ? '<div class="roast-spectrum" role="img" aria-label="烘焙度從淺到深的連續光譜"><span>淺焙</span><span>中焙</span><span>深焙</span></div>'
      : `<div class="comparison-visual">${comparison.rows.map((row) => `<span><b>${h(row[0])}</b>${h(row[1])}</span>`).join('')}</div>`;
    display.innerHTML = `<h3>${h(comparison.title)}</h3><p>${h(comparison.note)}</p>${visual}<div class="comparison-table-wrap"><table class="comparison-table"><thead><tr>${comparison.headers.map((header) => `<th>${h(header)}</th>`).join('')}</tr></thead><tbody>${comparison.rows.map((row) => `<tr>${row.map((cell, index) => index === 0 ? `<th scope="row">${h(cell)}</th>` : `<td>${h(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="comparison-sources">參考：${comparison.sourceIndexes.map((index) => sources[index] ? `<a href="${h(sources[index].url)}" target="_blank" rel="noopener noreferrer">${h(sources[index].label)}</a>` : '').join('　·　')}</div>`;
  }

  return Object.freeze({
    renderLibrary,
    renderTroubleshooter,
    renderRecommendations,
    renderLearningPath,
    renderGlossary,
    renderComparisons
  });
}
