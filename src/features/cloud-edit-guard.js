const MUTATION_ACTIONS = new Set(['delete-brew', 'delete-recipe', 'archive-bean', 'restore-bean']);
const INLINE_MUTATION_ACTION = /(?:deleteBrew|deleteBean|deleteRecipe|deleteExperiment|archiveBean|restoreBean)/;

export function createCloudEditGuard({ document, getAccountContext, onBlocked = () => {} } = {}) {
  if (!document?.addEventListener || typeof getAccountContext !== 'function') {
    throw new TypeError('Cloud edit guard requires a document and account context provider.');
  }

  function block(event) {
    const session = getAccountContext();
    if (!session.user || session.hydratedUid === session.user.uid) return false;
    event.preventDefault();
    event.stopImmediatePropagation();
    onBlocked();
    return true;
  }

  function handleClick(event) {
    const button = event.target?.closest?.('button[onclick], [data-brewlab-action], [data-delete-experiment]');
    if (!button) return;
    const inlineHandler = button.getAttribute?.('onclick') || '';
    const action = button.dataset?.brewlabAction || '';
    if (INLINE_MUTATION_ACTION.test(inlineHandler) || MUTATION_ACTIONS.has(action) || button.hasAttribute?.('data-delete-experiment')) {
      block(event);
    }
  }

  function bind() {
    document.addEventListener('submit', block, true);
    document.addEventListener('click', handleClick, true);
    return () => {
      document.removeEventListener('submit', block, true);
      document.removeEventListener('click', handleClick, true);
    };
  }

  return Object.freeze({ bind, block });
}
