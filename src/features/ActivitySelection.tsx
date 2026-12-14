import { css, cx } from '@linaria/core'
import { type FC, type RefObject, useEffect, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { columnCategoryClass, columnClass } from '../app/style/selectionColumn'
import { fragments } from '../app/style/fragments'
import { style } from '../app/style/style'
import type { Category, ResolvedActivity, ScreenData } from '../data/schema'
import type { CursorPos } from '@yam8d/m8-sdk'
import { useDataset } from '../hooks/useDataset'
import type { Key } from '../components/Keypress'
import { KeyCombo } from '../components/KeyCombo'
import { useAppParams, useAppQuery } from './useAppParams'
import { useSdkContext } from '../contexts/SdkContext'

const entryClass = css`
  cursor: pointer;
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px;
  opacity: 0.85;
  transition: ${fragments.transition.regular('opacity')}, ${fragments.transition.regular('background-color')};
  z-index: 0;
  /* shared highlight color var, overridden by keycolor-* classes */
  --keycolor: ${style.themeColors.text.important};
  &:hover {
    opacity: 0.85;
    background-color: ${style.themeColors.background.defaultHover};
  }

  @media (max-width: 900px) {
    border-bottom: 1px solid ${style.themeColors.line.default};
  }

  > h3 {
    margin: 0;
    display: flex;
    align-items: center;

    @media (max-width: 900px) {
      flex-direction: column;
      align-items: flex-start;
      gap: 4px;
    }

    > .title {
      flex: 1;
    }

    > .combo {
      display: flex;
      align-items: center;
      gap: 4px;
    }
  }

  > img {
    max-width: 100%;
  }

  > .prereqs {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
  }

  .prereq-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1.5px solid #3dba6a;
    color: #3dba6a;
    border-radius: 3px;
    padding: 0 3px;
    font-size: 10px;
    line-height: 16px;
    font-weight: bold;
  }

  &.active {
    cursor: unset;
    opacity: 1.0;
    background-color: ${style.themeColors.background.defaultHover};
    > h3 {
      color: ${style.themeColors.text.important};
    }
  }

  /* Availability: active/inactive via opacity only — no white highlight.
     Active = cursor in zone AND (not SM-gated OR selection mode on).
     Otherwise inactive (dimmed). Colored (keycolor) highlight below is
     reserved for pressed keys only. */
  :root[data-sdk-cursor="true"] & {
    opacity: 0.3;
  }
  :root[data-sdk-cursor="true"] &.cursor-zone:not(.has-sm) {
    opacity: 1;
  }
  :root[data-sdk-cursor="true"][data-selection-mode="true"] &.cursor-zone.has-sm {
    opacity: 1;
  }

  /* Colored key highlight — shared by both URL and SDK paths.
     Reserved for pressed keys; declared last (and with raised specificity for the URL
     path) so key colors win over the neutral availability styles above. */
  :root &&[class*="keycolor-"],
  :root[data-sdk-key="opt"] &.has-opt,
  :root[data-sdk-key="shift"] &.has-shift,
  :root[data-sdk-key="edit"] &.has-edit,
  :root[data-sdk-key="play"] &.has-play {
    box-shadow: inset 3px 0 var(--keycolor);
    border-left: 2px solid var(--keycolor);
    background-image: linear-gradient(to right, ${style.themeColors.background.defaultHover} 0%, transparent 30%);
  }

  /* URL fallback path: keycolor-* class set via React prop */
  &.keycolor-opt   { --keycolor: ${style.colors.teal.primary}; }
  &.keycolor-edit  { --keycolor: ${style.colors.ochre.primary}; }
  &.keycolor-shift { --keycolor: ${style.colors.raspberry[500]}; }
  &.keycolor-play  { --keycolor: ${style.colors.lime.primary}; }

  /* SDK path: data-sdk-key on <html> drives color, has-* classes are pre-computed once */
  :root[data-sdk-key="opt"]   &.has-opt   { --keycolor: ${style.colors.teal.primary}; }
  :root[data-sdk-key="shift"] &.has-shift { --keycolor: ${style.colors.raspberry[500]}; }
  :root[data-sdk-key="edit"]  &.has-edit  { --keycolor: ${style.colors.ochre.primary}; }
  :root[data-sdk-key="play"]  &.has-play  { --keycolor: ${style.colors.lime.primary}; }
`

// const badgeClass = css`
//   display: inline-flex;
//   align-items: center;
//   justify-content: center;
//   min-width: 18px;
//   height: 18px;
//   margin-right: 6px;
//   border-radius: 10px;
//   font-size: 13px;
//   line-height: 1;
//   border: 1px solid ${style.themeColors.line.default};
//   color: ${style.themeColors.text.default};
//   background-color: ${style.themeColors.background.default};
//   opacity: 0.85;

//   &.lvl-1 { }
//   &.lvl-2 { }
//   &.lvl-3 { }
// `

const ActivityEntry: FC<{ activity: ResolvedActivity; screen: ScreenData; highlightKey?: string; levels?: Set<number>; routedActivityId?: string; modeQuery?: 'min' | 'full'; cursorPos?: CursorPos | null }> = ({ activity, screen, highlightKey, levels, routedActivityId, modeQuery, cursorPos }) => {
  const navigate = useNavigate()
  const params = useAppParams()
  const level = activity.level ?? 2
  const keys = useMemo(() => {
    const normalize = (s: string) => s.toLowerCase().split('-')[0]
    const skip = new Set(['or', 'and', 'hold', 'after', 'touch', 'midi'])
    const set = new Set<string>()
    for (const item of activity.keypress as (string | Key | Key[])[]) {
      if (Array.isArray(item)) {
        for (const tok of item) {
          const n = normalize(String(tok))
          if (!skip.has(n)) set.add(n)
        }
      } else {
        const n = normalize(String(item))
        if (!skip.has(n)) set.add(n)
      }
    }
    return set
  }, [activity])
  // Pre-computed, stable flags for the CSS data-attribute SDK path (no re-render on key change)
  const hasOpt   = keys.has('opt')
  const hasShift = keys.has('shift')
  const hasEdit  = keys.has('edit')
  const hasPlay  = keys.has('play')

  // Whether this activity requires select mode (for SM badge + CSS dimming)
  const hasSm = activity.prereqStates?.some(s => s.id === 'select-mode') ?? false

  // Whether the M8 cursor is currently inside one of this activity's zones
  const isCursorZone = useMemo(() => {
    if (!cursorPos || !activity.zones || activity.zones.length === 0) return false
    return activity.zones.some(z =>
      cursorPos.x >= z.x && cursorPos.x < z.x + z.w &&
      cursorPos.y >= z.y && cursorPos.y < z.y + z.h
    )
  }, [cursorPos, activity.zones])

  // URL fallback path: matched key class, driven by the highlightKey prop
  const matchedKey = (() => {
    if (!highlightKey) return undefined
    const n = highlightKey.toLowerCase().split('-')[0]
    return keys.has(n) ? n : undefined
  })()

  const qs = (() => {
    const parts: string[] = []
    if (highlightKey) parts.push(`key=${encodeURIComponent(highlightKey)}`)
    if (levels && levels.size > 0) parts.push(`levels=${[...levels].sort().join('')}`)
    if (modeQuery) parts.push(`mode=${modeQuery}`)
    return parts.length ? `?${parts.join('&')}` : ''
  })()

  return (
    <div
      className={cx(
        entryClass,
        'entry',
        hasOpt   && 'has-opt',
        hasShift && 'has-shift',
        hasEdit  && 'has-edit',
        hasPlay  && 'has-play',
        hasSm    && 'has-sm',
        isCursorZone && 'cursor-zone',
        matchedKey && `keycolor-${matchedKey}`,
        params.screen === screen.id && routedActivityId === activity.id && 'active',
      )}
      data-level={level}
      onClick={(evt) => {
        evt.stopPropagation()
        const effectiveMode = modeQuery ?? params.mode ?? 'full'
        navigate(`/${screen.id}/${activity.id}/${effectiveMode}${qs}`)
      }}
    >
      <h3>
        {/* <span className={cx(badgeClass, `lvl-${level}`)} title={`Expertise level ${level}`}>{level}</span> */}
        <span className="title" title={`Expertise level ${level}`}>{activity.name}</span>
        <span className="combo">
          {activity.prereqStates && activity.prereqStates.length > 0 && (
            <span className="prereqs">
              {activity.prereqStates.map(s => (
                <span key={s.id} className="prereq-badge" title={s.name}>{s.abbr}</span>
              ))}
            </span>
          )}
          <KeyCombo keypress={activity.keypress} id={`${screen.id}-${activity.id}`} />
        </span>
      </h3>
    </div>
  )
}

export const ActivityCategory: FC<{ screen: ScreenData; category: Category; activities: ResolvedActivity[]; levels?: Set<number>; routedActivityId?: string; highlightKey?: string; modeQuery?: 'min' | 'full'; cursorPos?: CursorPos | null }> = ({ screen, category, activities, levels, routedActivityId, highlightKey, modeQuery, cursorPos }) => {
  const filtered = activities.filter((x) => {
    const lvl = x.level ?? 2
    if (!levels || levels.size === 0) return true
    // Always include routed activity
    if (routedActivityId && x.id === routedActivityId) return true
    return levels.has(lvl)
  })

  return (
    <div className={cx(columnCategoryClass, 'category')}>
      <h2>{category.name}</h2>
      {filtered.map((x) => (
        <ActivityEntry
          key={`${category.id}-${x.id}`}
          screen={screen}
          activity={x}
          highlightKey={highlightKey}
          levels={levels}
          routedActivityId={routedActivityId}
          modeQuery={modeQuery}
          cursorPos={cursorPos}
        />
      ))}
    </div>
  )
}

// An entry this far inside the visible list is left where it is (share of the list height)
const SCROLL_EDGE = 0.2

// Brings an entry near an edge, or out of sight, to the middle of the list. The entry under the
// pointer stays put, so that clicking one does not move it away.
const bringToMiddle = (list: HTMLElement, entry: HTMLElement) => {
  if (entry.matches(':hover')) return
  const box = list.getBoundingClientRect()
  const top = Math.max(box.top, 0)
  const bottom = Math.min(box.bottom, window.innerHeight)
  const edge = (bottom - top) * SCROLL_EDGE
  const rect = entry.getBoundingClientRect()
  if (rect.top >= top + edge && rect.bottom <= bottom - edge) return
  entry.scrollIntoView({ block: 'center', behavior: 'smooth' })
}

// Keeps the shortcut of interest in the middle part of the list: the ones the M8 cursor has just lit up (the most specific
// first), else the selected one when the selection changes.
const useScrollToShortcut = (listRef: RefObject<HTMLDivElement | null>) => {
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

export const ActivitySelection: FC = () => {
  const { screen, activity } = useAppParams()
  const { key, levels, mode: modeQuery } = useAppQuery()
  const { helper } = useDataset()
  const { cursorPos } = useSdkContext()
  const listRef = useRef<HTMLDivElement>(null)
  useScrollToShortcut(listRef)

  const usedScreen = useMemo(() => helper?.resolveScreen(screen), [helper, screen])

  const categories = useMemo(() => (usedScreen && helper) ? helper.activityCategoriesForScreen(usedScreen) : [], [usedScreen, helper])
  const allActivities = useMemo(() => (usedScreen && helper) ? helper.activitiesForScreen(usedScreen) : [], [usedScreen, helper])
  const routedActivityResolvedId = useMemo(() => (usedScreen && helper) ? (helper.resolveActivityForScreen(usedScreen, activity)?.id) : undefined, [usedScreen, helper, activity])

  return (
    <div className={columnClass}>
      <div className="content" ref={listRef}>
        <div className="sticky-fill" />
        {usedScreen && categories.map((cat) => {
          const acts = allActivities.filter((a) => a.categoryIds.includes(cat.id))
          return (
            <ActivityCategory
              key={cat.id}
              screen={usedScreen}
              category={cat}
              activities={acts}
              levels={levels}
              routedActivityId={routedActivityResolvedId}
              highlightKey={key ?? undefined}
              modeQuery={modeQuery}
              cursorPos={cursorPos}
            />
          )
        })}
      </div>
      <h3 className="sidebar-title">Activities</h3>
    </div>
  )
}
