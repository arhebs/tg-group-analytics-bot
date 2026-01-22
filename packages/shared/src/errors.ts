export class ValidationError extends Error {
  readonly name = 'ValidationError'
}

export class NotFoundError extends Error {
  readonly name = 'NotFoundError'
}

export class ExternalServiceError extends Error {
  readonly name = 'ExternalServiceError'
}

export class RateLimitError extends Error {
  readonly name = 'RateLimitError'
  readonly retryAfterSeconds?: number

  constructor(message: string, opts?: { retryAfterSeconds?: number }) {
    super(message)
    this.retryAfterSeconds = opts?.retryAfterSeconds
  }
}
