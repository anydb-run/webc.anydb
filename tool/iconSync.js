#!/usr/bin/env -S bun
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import read from '@1-/read'
import write from '@3-/write'
import upload from '@i18n.site/s3up/upload.js'
import { confLoad } from '@webc.site/site/conf.js'
import { DEFAULT_CACHE_REL } from '@webc.site/site/const.js'
import { faviconSync } from '@webc.site/site/favicon.js'
import { cmdOut } from './lib/cmd.js'
import { MINIFY_DIR, SITE_ROOT, SRC_DIR } from './lib/dir.js'
import repoIconSet from './repoIconSet.js'
import svgMinify from './svgMinify.js'

const LOGO_WHITE_PATH = join(SRC_DIR, 'logo_white.svg'),
  BADGE_SRC_PATH = join(SRC_DIR, 'badge_site.svg'),
  BADGE_MIN_PATH = join(MINIFY_DIR, 'badge_site.svg'),
  DEFAULT_MSG =
    'style(icon): 同步网站图标、组织头像与徽标 / sync site icons, org avatars and badge',
  LOGO_BLOCK_RE = /(<!-- logo:start -->\n)([\s\S]*?)(\n\s*<!-- logo:end -->)/,
  runChecked = (cmd_li, label) => {
    const [code, out, err] = cmdOut(cmd_li, SITE_ROOT)
    if (code !== 0) {
      throw new Error(label + ' failed: ' + (err || out).trim())
    }
    return out.trim()
  },
  extractSvgBody = (svg_text) => {
    const match = svg_text.match(/<svg\b[^>]*>([\s\S]*?)<\/svg>/i)
    if (!match) throw new Error('invalid <svg> wrapper in ' + LOGO_WHITE_PATH)
    const body = match[1].replace(/^\n+|\s+$/g, ''),
      indent = body.match(/^[ \t]*/)?.[0] ?? ''
    return indent ? body.replace(new RegExp('^' + indent, 'gm'), '') : body
  }

export const badgeIconSync = async () => {
    const [logo_white, badge_src] = await Promise.all([
        read(LOGO_WHITE_PATH),
        read(BADGE_SRC_PATH)
      ]),
      match = badge_src.match(LOGO_BLOCK_RE)
    if (!match) {
      throw new Error(
        'missing <!-- logo:start --> / <!-- logo:end --> markers in ' +
          BADGE_SRC_PATH
      )
    }
    const inner_line_li = extractSvgBody(logo_white)
        .split('\n')
        .map((line) => (line ? '    ' + line : ''))
        .join('\n'),
      group_block =
        '  <g transform="translate(14 9) scale(0.15625)">\n' +
        inner_line_li +
        '\n  </g>',
      next_src = badge_src.replace(LOGO_BLOCK_RE, '$1' + group_block + '$3'),
      changed = next_src !== badge_src
    if (changed) write(BADGE_SRC_PATH, next_src)
    return changed
  },
  badgeUpload = async () => {
    const buf = await readFile(BADGE_MIN_PATH),
      url = (await upload(buf, 'svg')).trim()
    if (!url.startsWith('https://')) {
      throw new Error(
        'unexpected s3up output for ' + BADGE_MIN_PATH + ': ' + url
      )
    }
    const head = await fetch(url, { method: 'HEAD' }),
      ctype = head.headers.get('content-type') ?? ''
    if (!head.ok || !ctype.includes('image/svg+xml')) {
      throw new Error(
        'badge HEAD check failed (' +
          head.status +
          ', content-type=' +
          ctype +
          ')'
      )
    }
    return url
  },
  siteGitSync = (
    message = DEFAULT_MSG,
    { commit = true, push = true } = {}
  ) => {
    if (!commit) return { committed: false, pushed: false }
    runChecked(['git', 'add', 'res/src', 'res/minify', 'public'], 'git add')
    const [diff_code] = cmdOut(
      ['git', 'diff', '--cached', '--quiet'],
      SITE_ROOT
    )
    if (diff_code === 0) return { committed: false, pushed: false }
    runChecked(['git', 'commit', '-m', message], 'git commit')
    const head = runChecked(
      ['git', 'rev-parse', '--short', 'HEAD'],
      'git rev-parse'
    )
    if (push) runChecked(['git', 'push', 'origin', 'main'], 'git push')
    return { committed: true, pushed: push, head }
  }

const iconSync = async (opt = {}) => {
  const {
      commit = true,
      push = true,
      skip_avatar = false,
      message = DEFAULT_MSG
    } = opt,
    badge_updated = await badgeIconSync(),
    minified_li = await svgMinify(),
    conf = await confLoad({ cwd: SITE_ROOT }),
    favicon_updated = await faviconSync(
      conf,
      join(SITE_ROOT, DEFAULT_CACHE_REL)
    ),
    [badge_url, avatar_res] = await Promise.all([
      badgeUpload(),
      skip_avatar ? Promise.resolve(null) : repoIconSet()
    ]),
    git_res = siteGitSync(message, { commit, push })

  return {
    badge_updated,
    minified_count: minified_li.length,
    favicon_updated,
    badge_url,
    avatar_res,
    git_res
  }
}

export default iconSync

if (import.meta.main) {
  const arg_li = process.argv.slice(2)
  if (arg_li.includes('--help') || arg_li.includes('-h')) {
    console.log(
      'Usage: bun ./tool/iconSync.js [--no-commit] [--no-push] [--skip-avatar] [-m <msg>]'
    )
    process.exit(0)
  }

  let commit = true,
    push = true,
    skip_avatar = false,
    message = DEFAULT_MSG

  for (let i = 0; i < arg_li.length; ++i) {
    const a = arg_li[i]
    if (a === '--no-commit') commit = false
    else if (a === '--no-push') push = false
    else if (a === '--skip-avatar') skip_avatar = true
    else if ((a === '-m' || a === '--message') && arg_li[i + 1]) {
      message = arg_li[++i]
    } else {
      throw new Error('unknown argument: ' + a)
    }
  }

  const res = await iconSync({ commit, push, skip_avatar, message })
  console.log('badge_icon_updated:', res.badge_updated)
  console.log(
    'minified:',
    res.minified_count,
    'favicon_updated:',
    res.favicon_updated
  )
  console.log('badge_url:', res.badge_url)
  if (res.avatar_res) {
    console.log('atomgit:', res.avatar_res.atomgit.avatar)
    console.log('github:', res.avatar_res.github.avatar_url)
  }
  console.log('git:', JSON.stringify(res.git_res))
}
