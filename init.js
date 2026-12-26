#!/usr/bin/env -S bun
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  symlinkSync
} from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = import.meta.dirname,
  SKILL_DIR = join(ROOT, 'skill'),
  langRead = () => {
    const file = join(ROOT, 'i18n.nt')
    if (!existsSync(file)) return 'zh'
    const match = readFileSync(file, 'utf8').match(/^\s*from:\s*([^\s#]+)/m)
    return match ? match[1] : 'zh'
  },
  existsEntry = (path) => {
    try {
      lstatSync(path)
      return true
    } catch {
      return false
    }
  },
  main = () => {
    const lang = langRead(),
      src_dir = resolve(ROOT, '../skill', lang)
    if (!existsSync(src_dir)) {
      console.error('init: shared skill dir not found: ' + src_dir)
      process.exit(1)
    }
    mkdirSync(SKILL_DIR, { recursive: true })
    for (const name of readdirSync(src_dir)) {
      if (!name.endsWith('.md')) continue
      const dst = join(SKILL_DIR, name)
      if (existsEntry(dst)) continue
      symlinkSync('../../skill/' + lang + '/' + name, dst)
    }
  }

main()
