// Server-side (Node.js runtime only) PostHog log export over OTLP.
// Only the dedicated `serverLogger` below is exported to PostHog; the app's
// existing console output and loggers are not attached to this exporter.
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { SeverityNumber, type Logger } from "@opentelemetry/api-logs";
import { resourceFromAttributes } from "@opentelemetry/resources";

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;

function createLoggerProvider(): LoggerProvider | null {
  if (!token || !host) {
    if (process.env.NODE_ENV !== "production") {
      const missing = !token
        ? "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN"
        : "NEXT_PUBLIC_POSTHOG_HOST";
      console.warn(
        `${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`,
      );
    }
    return null;
  }

  return new LoggerProvider({
    resource: resourceFromAttributes({ "service.name": "bodhi-client" }),
    processors: [
      new BatchLogRecordProcessor({
        exporter: new OTLPLogExporter({
          url: `${host.replace(/\/$/, "")}/i/v1/logs`,
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }),
      }),
    ],
  });
}

// Take the logger from the provider we construct, not the global `logs` API.
export const loggerProvider = createLoggerProvider();
export const serverLogger: Logger | null =
  loggerProvider?.getLogger("bodhi-client-server") ?? null;

export { SeverityNumber };

// Flush at shutdown only, with a short bound so a slow host cannot hang exit.
export async function flushServerLogs(timeoutMs = 2000): Promise<void> {
  if (!loggerProvider) return;
  try {
    await Promise.race([
      loggerProvider.shutdown(),
      new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
  } catch {
    // Log delivery must never break the app.
  }
}
