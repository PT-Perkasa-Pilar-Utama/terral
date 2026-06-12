import pino from "pino";
import { config, isDev } from "@/lib/config";

/**
 * Singleton Pino logger. Level is `debug` in dev, `info` in prod/test.
 * In dev, logs are pretty-printed via `pino-pretty`; in prod, raw JSON.
 * Every log line includes `{ env }` for environment identification.
 */
export const logger = isDev()
  ? pino({
      level: "debug",
      base: { env: config.APP_ENV },
      transport: {
        target: "pino-pretty",
        options: { colorize: true, translateTime: "SYS:standard", ignore: "pid,hostname" },
      },
    })
  : pino({ level: "info", base: { env: config.APP_ENV } });

/**
 * Create a request-scoped child logger that binds `requestId` to every
 * subsequent log line emitted during that request.
 */
export function requestLogger(requestId: string): pino.Logger {
  return logger.child({ requestId });
}
