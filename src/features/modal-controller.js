export function createModalController({ document, getWeightUnit = () => 'g' }) {
  const cleanups = {
    timer: null,
    simulation: null,
    grinderDial: null
  };

  function clearMountedFeatures() {
    for (const name of Object.keys(cleanups)) {
      const cleanup = cleanups[name];
      cleanups[name] = null;
      cleanup?.();
    }
  }

  function setCleanup(name, cleanup) {
    cleanups[name]?.();
    cleanups[name] = typeof cleanup === 'function' ? cleanup : null;
  }

  function open(content, { simulation = false } = {}) {
    clearMountedFeatures();
    const modal = document.getElementById('modal');
    modal.classList.toggle('brew-simulation-modal', simulation);
    modal.innerHTML = content;
    const weightUnit = getWeightUnit();
    modal.querySelectorAll('form').forEach((form) => {
      if (form.elements.dose) form.elements.dose.min = weightUnit === 'oz' ? '0.001' : '0.1';
      if (form.elements.water) form.elements.water.min = weightUnit === 'oz' ? '0.001' : '1';
    });
    document.getElementById('modal-backdrop').classList.add('open');
  }

  function close() {
    clearMountedFeatures();
    document.getElementById('modal').classList.remove('brew-simulation-modal');
    document.getElementById('modal-backdrop').classList.remove('open');
  }

  function backdropClose(event) {
    if (event.target?.id === 'modal-backdrop') close();
  }

  return Object.freeze({
    open,
    close,
    backdropClose,
    setTimerCleanup: (cleanup) => setCleanup('timer', cleanup),
    setSimulationCleanup: (cleanup) => setCleanup('simulation', cleanup),
    setGrinderDialCleanup: (cleanup) => setCleanup('grinderDial', cleanup)
  });
}
