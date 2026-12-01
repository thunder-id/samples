// The instances of this sample, from NEXT_PUBLIC_INSTANCE_URLS. Defaults to the two the README runs.
export const INSTANCE_URLS: string[] = (process.env.NEXT_PUBLIC_INSTANCE_URLS ?? 'http://localhost:3000,http://localhost:3001')
  .split(',')
  .map((url) => url.trim().replace(/\/$/, ''))
  .filter(Boolean)

/**
 * The instance a request came to, matched by its host, such as `localhost:3001`.
 */
export const currentInstance = (host: string): string | undefined =>
  INSTANCE_URLS.find((url) => new URL(url).host === host)
