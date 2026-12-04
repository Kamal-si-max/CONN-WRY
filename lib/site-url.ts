export function normalizeSiteUrl(value: string | undefined) {
  if (!value) return undefined

  try {
    const url = new URL(value.includes("://") ? value : `https://${value}`)
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined
    return url.origin
  } catch {
    console.warn("Ignoring invalid site URL:", value)
    return undefined
  }
}
