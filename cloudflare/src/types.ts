export type Channel = 'stable' | 'beta';
export interface Statement {
  bind(...values: unknown[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{results: T[]}>;
  run(): Promise<{meta?: {changes?: number}}>;
}
export interface Db {prepare(sql: string): Statement}
export interface R2Item {size: number; httpEtag?: string; body?: ReadableStream<Uint8Array>; range?: {offset?: number; length?: number}; writeHttpMetadata?(headers: Headers): void}
export interface Bucket {head(key: string): Promise<R2Item|null>; get(key: string, opts?: {range: {offset: number; length: number}}): Promise<R2Item|null>}
export interface Env {
  DB: Db;
  RELEASES: Bucket;
  ASSETS: {fetch(request: Request): Promise<Response>};
  ADMIN_TOKEN?: string;
  PUBLIC_ORIGIN?: string;
  FCM_PROJECT_ID?: string;
  FCM_CLIENT_EMAIL?: string;
  FCM_PRIVATE_KEY?: string;
}
export interface Release {
  channel: Channel;
  build: number;
  version: string;
  min_supported_build: number;
  sha256: string;
  size_bytes: number;
  object_key: string;
  changelog: string;
  published_at: string;
  notification_sent_at: string|null;
}
