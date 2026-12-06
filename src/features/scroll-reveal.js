const MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export function activateScrollReveal({
  document = globalThis.document,
  window = globalThis.window,
  selector = '[data-scroll-reveal]'
} = {}) {
  if (!document || !window) return () => {};

  const motionPreference = typeof window.matchMedia === 'function'
    ? window.matchMedia(MOTION_QUERY)
    : null;
  if (motionPreference?.matches || typeof window.IntersectionObserver !== 'function') return () => {};

  const targets = [...(document.querySelectorAll?.(selector) || [])];
  if (!targets.length) return () => {};

  const observer = new window.IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove('reveal-pending');
      entry.target.classList.add('reveal-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -32px 0px' });

  targets.forEach((target) => {
    target.classList.add('reveal-pending');
    observer.observe(target);
  });

  const onMotionChange = (event) => {
    if (!event.matches) return;
    observer.disconnect();
    targets.forEach((target) => {
      target.classList.remove('reveal-pending', 'reveal-visible');
    });
  };
  motionPreference?.addEventListener?.('change', onMotionChange);

  return () => {
    observer.disconnect();
    motionPreference?.removeEventListener?.('change', onMotionChange);
    targets.forEach((target) => target.classList.remove('reveal-pending', 'reveal-visible'));
  };
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  activateScrollReveal({ document, window });
}
