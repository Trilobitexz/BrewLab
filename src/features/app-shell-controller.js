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
      todayLabel.textContent = new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        timeZone: getTimezone()
      }).format(new Date());
    }
  }

  function bind() {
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

    document.addEventListener('click', handleNavigation);
    brand?.addEventListener('click', handleBrandClick);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      document.removeEventListener('click', handleNavigation);
      brand?.removeEventListener('click', handleBrandClick);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }

  return Object.freeze({ bind, navigate, renderAll });
}
