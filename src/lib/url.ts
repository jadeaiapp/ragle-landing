/** GitHub Pages alt dizin (base path) güvenli varlık yolu üretici. */
const RAW = import.meta.env.BASE_URL || '/'
const ROOT = RAW.endsWith('/') ? RAW : `${RAW}/`

export const withBase = (path: string): string => `${ROOT}${path.replace(/^\/+/, '')}`
export const baseRoot = ROOT
