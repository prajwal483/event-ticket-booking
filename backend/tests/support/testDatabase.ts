/** Tests clear tables: accept only a dedicated local PostgreSQL database. */
export function assertTestDatabase(runtime: string | undefined, direct: string | undefined): void {
  try {
    const urls = [new URL(runtime ?? ''), new URL(direct ?? '')];
    for (const url of urls) {
      if (!['postgres:', 'postgresql:'].includes(url.protocol)
        || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
        || !/^\/[a-zA-Z0-9_]+_test$/.test(url.pathname)
        || (url.searchParams.has('schema') && url.searchParams.get('schema') !== 'public')) {
        throw new Error('unsafe');
      }
    }
    if (urls[0].pathname !== urls[1].pathname || urls[0].port !== urls[1].port) throw new Error('mismatch');
  } catch {
    throw new Error('Tests require matching local PostgreSQL URLs with a database name ending in _test');
  }
}
