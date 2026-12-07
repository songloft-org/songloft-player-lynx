import type { SecureEntry, SongloftSecure } from './types.js'

export async function writeSecureValues(secure: SongloftSecure, entries: readonly SecureEntry[]): Promise<void> {
  if (secure.writeMany) {
    await secure.writeMany(entries)
    return
  }
  await Promise.all(entries.map(([key, value]) => value === null ? secure.remove(key) : secure.set(key, value)))
}
