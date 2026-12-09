/** A stable, UI-independent business failure returned by domain/application use cases. */
export class DomainError extends Error {
  constructor(code) {
    super(code);
    this.name = 'DomainError';
    this.code = code;
  }
}
