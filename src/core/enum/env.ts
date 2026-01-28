export const ENV = ['dev', 'test', 'stg', 'preprod', 'prod'] as const;
export const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;

export type LogLevelType = (typeof LOG_LEVELS)[number];

export type EnvType = (typeof ENV)[number];
