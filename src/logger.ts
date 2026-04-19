import { EventEmitter } from 'node:events';

export const logEmitter = new EventEmitter();

const write = (level: string, message: string): void => {
  const line = `[${level}] ${message}`;
  process.stderr.write(`${line}\n`);
  logEmitter.emit('log', { level, message });
};

export const log = {
  info: (message: string): void => write('INFO', message),
  warn: (message: string): void => write('WARN', message),
  error: (message: string): void => write('ERROR', message),
};
