// Writes the link preview image of every shortcut to public/assets/preview: a frame from the middle
// of its video, where the shortcut is at work, or the screen's screenshot if it has no video.
// Run it after recording media: bun scripts/build-previews.ts (needs ffmpeg). Commit the images.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { listShortcuts, PUBLIC_DIR, previewPath } from './sharedShortcuts'

// Twice the M8 screen, so that a preview shown large stays sharp
const FILTER = 'scale=960:640:flags=neighbor,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=none'

const ffmpeg = (args: string[]) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args])

const duration = (file: string) =>
  Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' }))

let fromVideo = 0
let fromScreenshot = 0
for (const shortcut of listShortcuts()) {
  const video = path.join(PUBLIC_DIR, shortcut.video)
  const output = path.join(PUBLIC_DIR, previewPath(shortcut.screen, shortcut.activity))
  fs.mkdirSync(path.dirname(output), { recursive: true })

  if (fs.existsSync(video)) {
    ffmpeg(['-ss', String(duration(video) / 2), '-i', video, '-frames:v', '1', '-vf', FILTER, output])
    fromVideo += 1
  } else {
    ffmpeg(['-i', path.join(PUBLIC_DIR, shortcut.screenshot), '-frames:v', '1', '-vf', FILTER, output])
    fromScreenshot += 1
  }
}
console.log(`${fromVideo} previews from videos, ${fromScreenshot} from screenshots`)
