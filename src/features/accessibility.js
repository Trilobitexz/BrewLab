const app = document.querySelector('.app');
const backdrop = document.getElementById('modal-backdrop');
const modal = document.getElementById('modal');
let returnFocus = null;

function isOpen() {
  return backdrop?.classList.contains('open') ?? false;
}

function visibleFocusableElements() {
  return [...modal.querySelectorAll(
    'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
  )].filter(element => element.getClientRects().length > 0);
}

function syncDialogState() {
  if (!backdrop || !modal || !app) return;

  if (isOpen()) {
    returnFocus ??= document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const title = modal.querySelector('.modal-head h2');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    if (title) {
      title.id = 'modal-title';
      modal.setAttribute('aria-labelledby', 'modal-title');
    } else {
      modal.setAttribute('aria-label', '對話視窗');
    }
    backdrop.setAttribute('aria-hidden', 'false');
    app.inert = true;

    const firstField = modal.querySelector(
      'form input:not([type="hidden"]):not([disabled]),form select:not([disabled]),form textarea:not([disabled])'
    );
    (firstField ?? modal.querySelector('.close,button:not([disabled])'))?.focus({ preventScroll: true });
    return;
  }

  backdrop.setAttribute('aria-hidden', 'true');
  app.inert = false;
  if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  returnFocus = null;
}

new MutationObserver(syncDialogState).observe(backdrop, { attributes: true, attributeFilter: ['class'] });

document.addEventListener('keydown', event => {
  if (!isOpen()) return;

  if (event.key === 'Escape') {
    event.preventDefault();
    window.closeModal?.();
    return;
  }

  if (event.key !== 'Tab') return;
  const focusable = visibleFocusableElements();
  if (!focusable.length) {
    event.preventDefault();
    modal.focus();
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const focusOutsideDialog = !modal.contains(document.activeElement);
  if (event.shiftKey && (document.activeElement === first || focusOutsideDialog)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (document.activeElement === last || focusOutsideDialog)) {
    event.preventDefault();
    first.focus();
  }
});

document.addEventListener('click', event => {
  const target = event.target instanceof Element ? event.target.closest('[data-page]') : null;
  if (!target) return;
  document.querySelectorAll('[data-page]').forEach(button => {
    if (button === target) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
});

document.querySelectorAll('[data-page].active').forEach(button => button.setAttribute('aria-current', 'page'));
