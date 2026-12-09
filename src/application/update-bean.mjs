import { DATA_CONTRACT } from '../domain/data-contract.mjs';
import { DomainError } from '../domain/domain-error.mjs';
import { isValidDateOnly } from '../shared/date-time.js';

const beanTextFields = DATA_CONTRACT.bean;

/**
 * Apply a bean edit to the bean collection.
 * Brew records are intentionally outside this use case: their beanName is a
 * snapshot of the name used at the time of brewing.
 */
export function updateBean({ beans, beanId, changes }) {
  if (!Array.isArray(beans)) throw new DomainError('bean-collection-invalid');
  if (!changes || typeof changes !== 'object' || Array.isArray(changes)) {
    throw new DomainError('bean-changes-invalid');
  }

  const current = beans.find(bean => String(bean.id) === String(beanId));
  if (!current || current.archivedAt) throw new DomainError('bean-not-found');

  const updatedBean = { ...current };
  for (const [field, maxLength] of Object.entries(beanTextFields)) {
    if (!(field in changes)) continue;
    const value = String(changes[field] ?? '').trim();
    if (field === 'name' && !value) throw new DomainError('bean-name-required');
    if (value.length > maxLength) throw new DomainError('bean-field-invalid');
    if (field === 'roastDate' && value && !isValidDateOnly(value)) throw new DomainError('bean-roast-date-invalid');
    updatedBean[field] = value;
  }

  if (!('name' in changes)) throw new DomainError('bean-name-required');

  return Object.freeze({
    beans: beans.map(bean => bean === current ? updatedBean : bean),
    bean: updatedBean,
    renamed: current.name !== updatedBean.name,
    previousName: current.name
  });
}
