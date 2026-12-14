// Links that can be shared: `?p=screen/activity` instead of the app's `#/screen/activity/full`. What
// follows `#` is never sent to a server, so a link preview (Discord) would drop it.

export const shareLink = (screen: string, activity: string, key?: string): string => {
  const query = `?p=${encodeURIComponent(screen)}/${encodeURIComponent(activity)}${key ? `&key=${encodeURIComponent(key)}` : ''}`
  return `${window.location.origin}${window.location.pathname}${query}`
}

// Turns a shared link into the address the router reads. Call it before the router mounts.
export const openShareLink = (): void => {
  const params = new URLSearchParams(window.location.search)
  const [screen, activity] = params.get('p')?.split('/') ?? []
  if (!screen || !activity) return
  const key = params.get('key')
  const hash = `#/${encodeURIComponent(screen)}/${encodeURIComponent(activity)}/full${key ? `?key=${encodeURIComponent(key)}` : ''}`
  window.history.replaceState(null, '', `${window.location.pathname}${hash}`)
}
