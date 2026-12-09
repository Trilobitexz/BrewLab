/** Canonical value limits shared by domain rules and backup validation. */
export const DATA_CONTRACT = Object.freeze({
  bean: Object.freeze({ name: 120, roaster: 120, origin: 160, process: 120, roastLevel: 30, roastDate: 10, flavorNotes: 500, note: 2000 }),
  recipe: Object.freeze({ name: 120, beanId: 128, doseMinExclusive: 0, doseMax: 100, waterMinExclusive: 0, waterMax: 5000, temperatureMin: 50, temperatureMax: 100, timeMin: 1, timeMax: 7200, dripper: 80, grinder: 120, grind: 120, brewSteps: 2400, sourceTitle: 160, sourceUrl: 500, sourceNote: 2000, relatedSourceTitle: 160, relatedSourceUrl: 500 }),
  brew: Object.freeze({ name: 120, doseMinExclusive: 0, doseMax: 100, waterMinExclusive: 0, waterMax: 5000, ratioMinExclusive: 0, ratioMax: 500, temperatureMin: 50, temperatureMax: 100, timeMin: 1, timeMax: 7200, ratingMin: 1, ratingMax: 5, notes: 3000 }),
  flavorTags: Object.freeze({ maxEditable: 10, maxRestorable: 10, maxLength: 80 }),
  experiment: Object.freeze({ minBrews: 2, maxBrews: 20, name: 120, notes: 2000, variables: Object.freeze(['temperature', 'ratio', 'time', 'grind', 'pour', 'other']) })
});

export const EXPERIMENT_VARIABLE_KEYS = DATA_CONTRACT.experiment.variables;
