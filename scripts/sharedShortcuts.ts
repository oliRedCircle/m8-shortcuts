// The shortcuts of the dataset as the preview scripts need them: one entry per screen and activity,
// merged the way src/hooks/useDataset.ts does it.
import fs from 'node:fs'
import path from 'node:path'

// The fields read from the dataset. src/data/schema.ts has them all, but it imports .tsx files that the
// config's type check cannot compile.
type Activity = { id: string; name: string; description?: string; media?: string }
type Screen = { id: string; name: string; img?: string; mediaFolder?: string; activities: (string | Partial<Activity> & { id: string })[] }
type Dataset = { activities: Activity[]; screens: Screen[] }

export type SharedShortcut = {
  screen: string
  activity: string
  screenName: string
  name: string
  description: string
  /** Under public/ */
  video: string
  /** Under public/, for shortcuts without a video */
  screenshot: string
}

export const PUBLIC_DIR = path.join(import.meta.dirname, '..', 'public')

export const previewPath = (screen: string, activity: string) => `assets/preview/${screen}/${activity}.png`

export const listShortcuts = (): SharedShortcut[] => {
  const data = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'm8-shortcuts.dataset.json'), 'utf8')) as Dataset
  const templates = new Map(data.activities.map((activity) => [activity.id, activity]))

  return data.screens.flatMap((screen) =>
    screen.activities.flatMap((ref) => {
      const overrides: Partial<Activity> & { id: string } = typeof ref === 'string' ? { id: ref } : ref
      const template = templates.get(overrides.id)
      if (!template) return []
      const slug = overrides.media ?? template.id
      return [
        {
          screen: screen.id,
          activity: template.id,
          screenName: screen.name,
          name: overrides.name ?? template.name,
          description: overrides.description ?? template.description ?? '',
          video: `assets/activity/${screen.mediaFolder ?? screen.id}/${slug}.mp4`,
          screenshot: (screen.img ?? '').replace(/^\//, ''),
        },
      ]
    }),
  )
}
