import { createKnowledgeView } from './knowledge-view.js';

export function createKnowledgeController({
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
  navigateToKnowledge = () => {},
  formatWeight,
  escapeHtml,
  readValue,
  saveValue
}) {
  if (!document || !Array.isArray(articles) || typeof getBeans !== 'function' || typeof getBrews !== 'function') {
    throw new TypeError('知識控制器需要文件介面、文章資料和豆款／沖煮資料讀取函式。');
  }

  const read = typeof readValue === 'function' ? readValue : () => [];
  const write = typeof saveValue === 'function' ? saveValue : () => {};
  const storedBookmarks = read('knowledgeBookmarks', []);
  const storedProgress = read('knowledgeProgress', []);
  let category = '全部';
  let bookmarksOnly = false;
  let comparisonId = 'roast';
  let bookmarks = Array.isArray(storedBookmarks)
    ? [...new Set(storedBookmarks.filter((index) => Number.isInteger(index) && index >= 0 && index < articles.length))]
    : [];
  let progress = Array.isArray(storedProgress)
    ? [...new Set(storedProgress.filter((index) => Number.isInteger(index) && index >= 0 && index < learningPath.length))]
    : [];

  const view = createKnowledgeView({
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
  });
  const find = (selector) => document.querySelector(selector);
  const articleIndex = (title) => articles.findIndex((article) => article.title === title);

  function renderLibrary() {
    view.renderLibrary({ category, bookmarksOnly, bookmarks });
  }

  function renderTroubleshooter() {
    view.renderTroubleshooter();
  }

  function renderRecommendations() {
    view.renderRecommendations();
  }

  function renderLearningPath() {
    view.renderLearningPath(progress);
  }

  function renderGlossary() {
    view.renderGlossary();
  }

  function renderComparisons() {
    view.renderComparisons(comparisonId);
  }

  function selectPanel(name, scroll = true) {
    if (!['quick', 'browse', 'learn'].includes(name)) return;
    document.querySelectorAll('[data-knowledge-panel]').forEach((button) => {
      const active = button.dataset.knowledgePanel === name;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('.knowledge-panel').forEach((panel) => {
      const active = panel.id === `knowledge-panel-${name}`;
      panel.hidden = !active;
      panel.classList.toggle('active', active);
    });
    if (scroll) find('#knowledge-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function selectCategory(value) {
    if (!categories.includes(value)) return;
    category = value;
    renderLibrary();
  }

  function toggleBookmark(index) {
    if (!Number.isInteger(index) || index < 0 || index >= articles.length) return;
    bookmarks = bookmarks.includes(index) ? bookmarks.filter((item) => item !== index) : [...bookmarks, index];
    write('knowledgeBookmarks', bookmarks);
    renderLibrary();
  }

  function toggleBookmarkFilter() {
    bookmarksOnly = !bookmarksOnly;
    category = '全部';
    renderLibrary();
  }

  function selectComparison(id) {
    if (!comparisons.some((item) => item.id === id)) return;
    comparisonId = id;
    renderComparisons();
  }

  function toggleLearningStep(index) {
    if (!Number.isInteger(index) || index < 0 || index >= learningPath.length) return;
    progress = progress.includes(index) ? progress.filter((item) => item !== index) : [...progress, index];
    write('knowledgeProgress', progress);
    renderLearningPath();
  }

  function searchForTerm(query) {
    selectPanel('browse', false);
    const search = find('#knowledge-search');
    if (search) search.value = query;
    category = '全部';
    bookmarksOnly = false;
    renderLibrary();
    find('#knowledge-library')?.scrollIntoView({ behavior: 'smooth' });
  }

  function openArticle(index) {
    if (!Number.isInteger(index) || index < 0 || index >= articles.length) return;
    selectPanel('browse', false);
    category = '全部';
    bookmarksOnly = false;
    const search = find('#knowledge-search');
    if (search) search.value = '';
    renderLibrary();
    const card = find(`#knowledge-article-${index}`);
    if (card) {
      card.open = true;
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function renderExperience() {
    renderTroubleshooter();
    renderRecommendations();
    renderLearningPath();
    renderGlossary();
    renderComparisons();
  }

  function bind() {
    document.addEventListener('click', (event) => {
      const target = event.target;
      const panel = target.closest('[data-knowledge-panel]');
      if (panel) { selectPanel(panel.dataset.knowledgePanel); return; }
      const categoryButton = target.closest('[data-knowledge-category]');
      if (categoryButton) { selectCategory(categoryButton.dataset.knowledgeCategory); return; }
      if (target.closest('[data-knowledge-bookmarks-filter]')) { toggleBookmarkFilter(); return; }
      const bookmarkButton = target.closest('[data-knowledge-bookmark]');
      if (bookmarkButton) { toggleBookmark(Number(bookmarkButton.dataset.knowledgeBookmark)); return; }
      const contextualArticleButton = target.closest('[data-open-knowledge-article]');
      if (contextualArticleButton) {
        navigateToKnowledge();
        openArticle(Number(contextualArticleButton.dataset.openKnowledgeArticle));
        return;
      }
      const articleButton = target.closest('[data-knowledge-article]');
      if (articleButton) { openArticle(Number(articleButton.dataset.knowledgeArticle)); return; }
      const queryButton = target.closest('[data-knowledge-query]');
      if (queryButton) { searchForTerm(queryButton.dataset.knowledgeQuery); return; }
      const comparisonButton = target.closest('[data-knowledge-comparison]');
      if (comparisonButton) selectComparison(comparisonButton.dataset.knowledgeComparison);
    });
    document.addEventListener('change', (event) => {
      if (event.target.matches('[data-learning-step]')) toggleLearningStep(Number(event.target.dataset.learningStep));
      if (event.target.matches('#brew-symptom')) renderTroubleshooter();
    });
    document.addEventListener('input', (event) => {
      if (event.target.matches('#knowledge-search')) renderLibrary();
      if (event.target.matches('#glossary-search')) renderGlossary();
    });
  }

  return Object.freeze({
    bind,
    renderLibrary,
    renderExperience,
    renderTroubleshooter,
    renderGlossary,
    selectPanel,
    selectCategory,
    selectComparison,
    toggleBookmarkFilter,
    searchForTerm,
    openArticle
  });
}
