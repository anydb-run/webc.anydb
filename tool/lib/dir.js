import { join, resolve } from 'node:path'

export const SITE_ROOT = resolve(import.meta.dirname, '../..'),
  SRC_DIR = join(SITE_ROOT, 'res/src'),
  MINIFY_DIR = join(SITE_ROOT, 'res/minify'),
  PUBLIC_DIR = join(SITE_ROOT, 'public')
