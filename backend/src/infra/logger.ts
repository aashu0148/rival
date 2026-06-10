import pino, { type LoggerOptions } from "pino";
import { config } from "../config.js";

export const loggerOptions: LoggerOptions = {
  level: config.logLevel,
  base: { service: "rival-backend" },
  formatters: { level: (label) => ({ level: label }) },
  timestamp: pino.stdTimeFunctions.isoTime,
};

export const logger = pino(loggerOptions);

export type Logger = typeof logger;
