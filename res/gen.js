#!/usr/bin/env -S bun
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import read from '@1-/read'
import write from '@3-/write'
import sharp from 'sharp'
import { SRC_DIR } from '../tool/lib/dir.js'

const DIR = import.meta.dirname,
  WEBP = join(DIR, 'webp'),
  PNG = join(DIR, 'png'),
  BLACK = await read(join(SRC_DIR, 'wordmark_black.svg')),
  GROUP = /(<g id="wordmark"[^>]*>)[\s\S]*?<\/g>/,
  outline = (id) => {
    const tag = BLACK.match(
        new RegExp('<path\\b[^>]*\\bid="' + id + '"[^>]*>')
      )?.[0],
      path = tag?.match(/\sd="([^"]+)"/)?.[1]
    if (!path) throw new Error('Missing path in wordmark_black.svg: ' + id)
    return '    <path d="' + path + '"/>'
  },
  WORDMARK = ['$1', outline('name'), outline('suffix'), '  </g>'].join('\n'),
  wordmarkSync = async (path) => {
    const src = await read(path)
    if (!GROUP.test(src)) throw new Error('Missing wordmark in ' + path)
    const next = src.replace(GROUP, WORDMARK)
    if (next !== src) write(path, next)
  },
  render = (name, image) =>
    Promise.all([
      image
        .clone()
        .webp({ lossless: true })
        .toFile(join(WEBP, name + '.webp')),
      image.png().toFile(join(PNG, name + '.png'))
    ]),
  BANNER_LI = ['bg.x', 'bg.bsky'],
  LOGO_SIZE = 2048

write(join(SRC_DIR, 'wordmark_white.svg'), BLACK.replace('#000000', '#FFFFFF'))
await Promise.all([
  wordmarkSync(join(SRC_DIR, 'badge_site.svg')),
  mkdir(WEBP, { recursive: true }),
  mkdir(PNG, { recursive: true })
])

const logo = sharp(join(SRC_DIR, 'logo.svg')).resize(LOGO_SIZE)
await render('logo', logo.clone())
await render('logo_white_bg', logo.flatten({ background: '#ffffff' }))

for (const name of BANNER_LI) {
  const path = join(SRC_DIR, name + '.svg')
  await wordmarkSync(path)
  await render(name, sharp(path).removeAlpha())
}
