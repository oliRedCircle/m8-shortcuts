// Links that can be shared. What follows `#` is never sent to a server, so a link preview (Discord)
// would drop it from the app's `#/screen/activity/full`. A shared link points at the shortcut's own
// page (`s/screen/activity/`, see scripts/sharePages.ts), which leads to `?p=screen/activity`.

export const shareLink = (screen: string, activity: string, key?: string): string => {
  const app = window.location.pathname.replace(/index\.html$/, '')
  const query = key ? `?key=${encodeURIComponent(key)}` : ''
  return `${window.location.origin}${app}s/${encodeURIComponent(screen)}/${encodeURIComponent(activity)}/${query}`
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
