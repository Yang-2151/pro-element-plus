const ALPHABET = 'useandom26T198340PX75pxJACKVERYMINDBUSHWOLFGQZbfghjklqvwyzrict'

/** Short, URL-safe, collision-unlikely id. Used for `rowKey` fallbacks and transient list items. */
export function nanoid(size = 11): string {
  let id = ''
  const crypto = globalThis.crypto
  if (crypto?.getRandomValues) {
    const bytes = new Uint8Array(size)
    crypto.getRandomValues(bytes)
    for (let i = 0; i < size; i++) id += ALPHABET[bytes[i] & 63]
    return id
  }
  for (let i = 0; i < size; i++) id += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
  return id
}
