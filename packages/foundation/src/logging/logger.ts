import { redactRecord } from "./redaction.js";
import type { LogLevel } from "../config.js";
import { nowIso } from "../time.js";

export type LogSink = (line: string) => void;
export type LogContext = Record<string, unknown>;

export interface LoggerOptions {
  level?: LogLevel;
  sink?: LogSink;
  context?: LogContext;
  now?: () => string;
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  requestId?: string;
  context: LogContext;
}

const LEVEL_RANK: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

function defaultSink(line: string): void {
  process.stdout.write(`${line}\n`);
}

export class Logger {
  readonly level: LogLevel;
  readonly context: LogContext;
  private readonly sink: LogSink;
  private readonly now: () => string;

  constructor(options: LoggerOptions = {}) {
    this.level = options.level ?? "info";
    this.context = redactRecord(options.context ?? {});
    this.sink = options.sink ?? defaultSink;
    this.now = options.now ?? nowIso;
  }

  child(context: LogContext): Logger {
    return new Logger({
      level: this.level,
      sink: this.sink,
      context: { ...this.context, ...context },
      now: this.now,
    });
  }

  withRequestId(requestId: string): Logger {
    return this.child({ requestId });
  }

  debug(message: string, context: LogContext = {}): void {
    this.write("debug", message, context);
  }

  info(message: string, context: LogContext = {}): void {
    this.write("info", message, context);
  }

  warn(message: string, context: LogContext = {}): void {
    this.write("warn", message, context);
  }

  error(message: string, context: LogContext = {}): void {
    this.write("error", message, context);
  }

  private write(level: LogLevel, message: string, context: LogContext): void {
    if (LEVEL_RANK[level] < LEVEL_RANK[this.level]) {
      return;
    }

    const merged = redactRecord({ ...this.context, ...context });
    const requestId =
      typeof merged.requestId === "string" && merged.requestId.length > 0
        ? merged.requestId
        : undefined;
    delete merged.requestId;

    const entry: LogEntry = {
      timestamp: this.now(),
      level,
      message: redactRecord({ message }).message as string,
      ...(requestId ? { requestId } : {}),
      context: merged,
    };

    this.sink(JSON.stringify(entry));
  }
}

export function createLogger(options: LoggerOptions = {}): Logger {
  return new Logger(options);
}
