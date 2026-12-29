import type { Instrumentation } from "next";

// Server-side PostHog log export. Only lines emitted below are sent.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { serverLogger, SeverityNumber, flushServerLogs } = await import(
    "./lib/posthog-logs"
  );
  if (!serverLogger) return;

  // Emit and move on: the batch processor sends in the background.
  serverLogger.emit({
    body: "next_server_started",
    severityNumber: SeverityNumber.INFO,
    attributes: { node_env: process.env.NODE_ENV ?? "unknown" },
  });

  const onTerminate = (signal: NodeJS.Signals) => {
    serverLogger.emit({
      body: "next_server_shutting_down",
      severityNumber: SeverityNumber.INFO,
      attributes: { signal },
    });
    void flushServerLogs().finally(() => {
      // If nothing else handles the signal, keep default termination.
      if (process.listenerCount(signal) === 0) process.kill(process.pid, signal);
    });
  };
  process.once("SIGTERM", onTerminate);
  process.once("SIGINT", onTerminate);
}

// Logs unhandled server request errors (no bodies, headers or user data).
export const onRequestError: Instrumentation.onRequestError = async (
  err,
  request,
  context,
) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const { serverLogger, SeverityNumber } = await import("./lib/posthog-logs");
    if (!serverLogger) return;
    const error = err as { digest?: string; name?: string };
    serverLogger.emit({
      body: "next_server_request_error",
      severityNumber: SeverityNumber.ERROR,
      attributes: {
        method: request.method,
        route_path: context.routePath,
        route_type: context.routeType,
        error_name: error.name ?? "Error",
        error_digest: error.digest ?? "",
      },
    });
  } catch {
    // Log delivery must never break the app.
  }
};
