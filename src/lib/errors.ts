export class AppError extends Error {
  constructor(
    message: string,
    public status = 400,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}
export const forbidden = (msg = "You do not have permission to do that.") => new AppError(msg, 403);
export const notFoundError = (msg = "That item could not be found.") => new AppError(msg, 404);
