import { getLocale } from './i18n.js';

export function createAppShellController({
  document,
  window,
  renderDashboard,
  renderHistory,
  renderBeans,
  renderRecipes,
  renderKnowledge,
  renderSettings,
  renderConnectivity = () => {},
  flushCloudOutbox = () => {},
  getTimezone = () => 'UTC'
}) {
  function navigate(page) {
    if (!page) return false;
    document.querySelectorAll('.page').forEach((element) => {
      element.classList.toggle('active', element.id === `page-${page}`);
    });
    document.querySelectorAll('[data-page]').forEach((element) => {
      element.classList.toggle('active', element.dataset.page === page);
    });

    if (page === 'history') renderHistory();
    if (page === 'beans') renderBeans();
    if (page === 'recipes') renderRecipes();
    if (page === 'knowledge') renderKnowledge();
    if (page === 'settings') renderSettings();
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
    return true;
  }

  function renderAll() {
    renderDashboard();
    renderHistory();
    renderBeans();
    renderRecipes();
    renderKnowledge();
    const todayLabel = document.getElementById('today-label');
    if (todayLabel) {
      todayLabel.textContent = new Intl.DateTimeFormat(getLocale(), {
        weekday: 'short',
        month: 'long',
        day: 'numeric',
        timeZone: getTimezone()
      }).format(new Date());
    }
  }

  function bind() {
    const topbar = document.querySelector('.topbar');
    let previousScrollY = Math.max(0, Number(window.scrollY) || 0);
    let scrollDirection = 0;
    let directionDistance = 0;
    const handleNavigation = (event) => {
      const button = event.target?.closest?.('[data-page], [data-navigate-page]');
      if (button) navigate(button.dataset.page || button.dataset.navigatePage);
    };
    const brand = document.querySelector('.brand');
    const handleBrandClick = (event) => {
      event.preventDefault();
      navigate('home');
    };
    const handleOnline = () => {
      renderConnectivity();
      void flushCloudOutbox();
    };
    const handleOffline = () => renderConnectivity();
    const handleScroll = () => {
      const currentScrollY = Math.max(0, Number(window.scrollY) || 0);
      if (currentScrollY <= 48) {
        topbar?.classList.remove('is-compact');
        scrollDirection = 0;
        directionDistance = 0;
        previousScrollY = currentScrollY;
        return;
      }

      const delta = currentScrollY - previousScrollY;
      previousScrollY = currentScrollY;
      if (!delta) return;

      const nextDirection = Math.sign(delta);
      directionDistance = nextDirection === scrollDirection
        ? directionDistance + Math.abs(delta)
        : Math.abs(delta);
      scrollDirection = nextDirection;
      if (directionDistance >= 14) {
        topbar?.classList.toggle('is-compact', nextDirection > 0);
        directionDistance = 0;
      }
    };

    document.addEventListener('click', handleNavigation);
    window.addEventListener('scroll', handleScroll, { passive: true });
    brand?.addEventListener('click', handleBrandClick);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      document.removeEventListener('click', handleNavigation);
      window.removeEventListener('scroll', handleScroll);
      brand?.removeEventListener('click', handleBrandClick);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }

  return Object.freeze({ bind, navigate, renderAll });
}
