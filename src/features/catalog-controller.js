import { createBeanCatalogController } from './bean-catalog-controller.js';
import { createRecipeCatalogController } from './recipe-catalog-controller.js';

export function createCatalogController(dependencies) {
  const { document } = dependencies;
  const beanController = createBeanCatalogController(dependencies);
  const recipeController = createRecipeCatalogController(dependencies);
  let bound = false;

  function handleAction(action, id) {
    return beanController.handleAction(action, id) || recipeController.handleAction(action, id);
  }

  function bind() {
    if (bound) return;
    bound = true;
    beanController.bind();
    document.addEventListener('click', event => {
      const closeButton = event.target.closest('[data-catalog-action="close-modal"]');
      if (closeButton) {
        dependencies.closeModal();
        return;
      }
      const openButton = event.target.closest('[data-catalog-action="open-bean"], [data-catalog-action="open-recipe"]');
      if (openButton) {
        if (openButton.dataset.catalogAction === 'open-bean') beanController.openBean();
        else recipeController.openRecipe();
        return;
      }
      const button = event.target.closest('[data-brewlab-action]');
      if (button) handleAction(button.dataset.brewlabAction, button.dataset.recordId);
    });
    document.addEventListener('submit', event => {
      if (!beanController.handleSubmit(event)) recipeController.handleSubmit(event);
    });
  }

  return Object.freeze({
    bind,
    renderBeans: beanController.renderBeans,
    renderRecipes: recipeController.renderRecipes,
    openBean: beanController.openBean,
    openRecipe: recipeController.openRecipe,
    editBean: beanController.editBean,
    editRecipe: recipeController.editRecipe,
    archiveBean: beanController.archiveBean,
    restoreBean: beanController.restoreBean,
    deleteRecipe: recipeController.deleteRecipe,
    toggleArchivedBeans: beanController.toggleArchivedBeans
  });
}
