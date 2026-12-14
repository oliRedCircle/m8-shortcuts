// Keeps the entry of interest in view in the selection columns (screens and shortcuts).
import { type RefObject, useEffect, useRef } from 'react'

// An entry this far inside the visible list is left where it is (share of the list height)
const SCROLL_EDGE = 0.2

// Brings an entry near an edge, or out of sight, to the middle of the list. The entry under the
// pointer stays put, so that clicking one does not move it away. Only the list itself scrolls: a
// column folded away on a narrow window must not pull the page towards it.
const bringToMiddle = (list: HTMLElement, entry: HTMLElement) => {
  if (entry.matches(':hover')) return
  const box = list.getBoundingClientRect()
  const top = Math.max(box.top, 0)
  const bottom = Math.min(box.bottom, window.innerHeight)
  const edge = (bottom - top) * SCROLL_EDGE
  const rect = entry.getBoundingClientRect()
  if (rect.top >= top + edge && rect.bottom <= bottom - edge) return
  list.scrollBy({ top: (rect.top + rect.bottom) / 2 - (top + bottom) / 2, behavior: 'smooth' })
}

// Scrolls to the entries the M8 cursor has just lit up (the most specific first), else to the
// selected one when the selection changes.
export const useScrollToEntry = (listRef: RefObject<HTMLDivElement | null>) => {
  const seen = useRef<{ active: Element | null; lit: Set<Element> }>({ active: null, lit: new Set() })

  // No dependency list: it reads the rendered entries, and does nothing unless they changed
  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const selectionMode = document.documentElement.dataset.selectionMode === 'true'
    const lit = [...list.querySelectorAll<HTMLElement>(selectionMode ? '.entry.cursor-zone' : '.entry.cursor-zone:not(.has-sm)')]
    const active = list.querySelector<HTMLElement>('.entry.active')

    const added = lit.filter((entry) => !seen.current.lit.has(entry))
    const [mostSpecific] = added.sort((a, b) => Number(b.dataset.level) - Number(a.dataset.level))
    const target = mostSpecific ?? (active !== seen.current.active ? active : null)

    seen.current = { active, lit: new Set(lit) }
    if (target) bringToMiddle(list, target)
  })
}
