export function withBase(path: string) {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  if (!path.startsWith('/') || path.startsWith('//') || path === base || path.startsWith(base + '/')) {
    return path
  }
  return base + path
}
