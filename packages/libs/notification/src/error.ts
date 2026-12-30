export class NotificationError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly candidates?: readonly string[],
  ) {
    super(message);
    this.name = 'NotificationError';
  }
}
