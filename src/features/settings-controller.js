import { fromTemperatureInput, fromWeightInput, temperatureInputBounds, toTemperatureInput, toWeightInput, weightInputStep } from '../shared/units.js';
import { mountBodumGrinderDial, renderBodumGrinderDial } from './bodum-grinder-dial.js';

export function createSettingsController({
  document,
  getPreferences,
  normalizePreferences,
  defaultPreferences,
  readDuration,
  writeDuration,
  savePreferences,
  showToast = () => {},
  readFormData = form => new FormData(form),
  mountGrinderDial = mountBodumGrinderDial,
  renderGrinderDial = renderBodumGrinderDial
}) {
  let dialCleanup = null;
  let bound = false;

  function getForm() {
    return document.getElementById('settings-form');
  }

  function updateUnits() {
    const form = getForm();
    if (!form) return;

    const previousWeight = form.dataset.weightUnit || 'g';
    const previousTemperature = form.dataset.temperatureUnit || 'C';
    const weightUnit = form.elements.weightUnit.value;
    const temperatureUnit = form.elements.temperatureUnit.value;

    if (previousWeight !== weightUnit) {
      form.elements.dose.value = toWeightInput(fromWeightInput(form.elements.dose.value, previousWeight), weightUnit);
      form.elements.water.value = toWeightInput(fromWeightInput(form.elements.water.value, previousWeight), weightUnit);
    }
    if (previousTemperature !== temperatureUnit) {
      form.elements.temp.value = toTemperatureInput(fromTemperatureInput(form.elements.temp.value, previousTemperature), temperatureUnit);
    }

    form.dataset.weightUnit = weightUnit;
    form.dataset.temperatureUnit = temperatureUnit;
    const doseUnit = document.getElementById('settings-dose-unit');
    const waterUnit = document.getElementById('settings-water-unit');
    const temperatureLabel = document.getElementById('settings-temperature-unit-label');
    if (doseUnit) doseUnit.textContent = weightUnit;
    if (waterUnit) waterUnit.textContent = weightUnit;
    if (temperatureLabel) temperatureLabel.textContent = `°${temperatureUnit}`;

    for (const [name, precision] of [['dose', 'dose'], ['water', 'water']]) {
      form.elements[name].min = weightUnit === 'oz' ? '0.001' : precision === 'dose' ? '0.1' : '1';
      form.elements[name].step = weightInputStep(weightUnit, precision);
    }
    const bounds = temperatureInputBounds(temperatureUnit);
    form.elements.temp.min = bounds.min;
    form.elements.temp.max = bounds.max;
    form.elements.temp.step = bounds.step;
  }

  function render() {
    const form = getForm();
    if (!form) return;

    dialCleanup?.();
    dialCleanup = null;
    const preferences = getPreferences();
    for (const [key, value] of Object.entries(preferences)) {
      if (form.elements[key]) form.elements[key].value = value ?? '';
    }
    form.elements.dose.value = toWeightInput(preferences.dose, preferences.weightUnit);
    form.elements.water.value = toWeightInput(preferences.water, preferences.weightUnit);
    form.elements.temp.value = toTemperatureInput(preferences.temp, preferences.temperatureUnit);
    form.dataset.weightUnit = preferences.weightUnit;
    form.dataset.temperatureUnit = preferences.temperatureUnit;
    updateUnits();
    writeDuration(form, preferences.time);

    const dialHost = form.querySelector('[data-grinder-dial-host]');
    if (dialHost) {
      dialHost.innerHTML = renderGrinderDial();
      dialCleanup = mountGrinderDial(dialHost, form.elements.grinder, form.elements.grind);
    }
  }

  function save(event) {
    event.preventDefault();
    const form = event.target;
    const data = readFormData(form);
    const weightUnit = String(data.get('weightUnit'));
    const temperatureUnit = String(data.get('temperatureUnit'));
    const preferences = normalizePreferences({
      locale: String(data.get('locale')),
      sensoryMode: String(data.get('sensoryMode')),
      timezone: String(data.get('timezone')),
      weightUnit,
      temperatureUnit,
      dose: fromWeightInput(data.get('dose'), weightUnit),
      water: fromWeightInput(data.get('water'), weightUnit),
      temp: fromTemperatureInput(data.get('temp'), temperatureUnit),
      time: readDuration(form),
      dripper: String(data.get('dripper')).trim(),
      grinder: String(data.get('grinder')).trim(),
      grind: String(data.get('grind')).trim()
    }, defaultPreferences);

    savePreferences(preferences);
    render();
    showToast('基本設定已儲存');
  }

  function openPrivacyFromAbout(event) {
    const link = event.target.closest?.('[data-open-data-privacy]');
    if (!link) return;
    const privacy = document.getElementById('data-privacy');
    if (privacy) privacy.open = true;
  }

  function bind() {
    if (bound) return;
    const form = getForm();
    if (!form) return;
    bound = true;
    form.addEventListener('submit', save);
    form.addEventListener('change', event => {
      if (event.target.matches('[name="weightUnit"], [name="temperatureUnit"]')) updateUnits();
    });
    document.addEventListener?.('click', openPrivacyFromAbout);
  }

  return Object.freeze({ bind, render, save, updateUnits });
}
