export async function onRequestError(err: unknown, request: { path: string }) {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Loaded lazily so database code is kept out of the edge bundle.
    const { logError } = await import("./lib/monitor");
    await logError(`render:${request.path.split("?")[0]}`, err);
  }
}
