import { existsSync } from 'node:fs'
import { readdir, rm } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve } from 'node:path'
import read from '@1-/read'
import write from '@3-/write'
import { optimize } from 'svgo'
import { MINIFY_DIR, SITE_ROOT, SRC_DIR } from './dir.js'

const SVGO_OPT = { multipass: true },
  SVGO_STYLE_OPT = {
    multipass: true,
    plugins: [
      {
        name: 'preset-default',
        params: {
          overrides: {
            inlineStyles: false,
            collapseGroups: false,
            moveGroupAttrsToElems: false,
            mergePaths: false
          }
        }
      }
    ]
  },
  svgoOptFor = (raw) => (raw.includes('<style') ? SVGO_STYLE_OPT : SVGO_OPT),
  SVG_RM = 0,
  SVG_OK = 1,
  relFromInput = (raw_path) => {
    const clean = raw_path.trim()
    if (!clean || !clean.endsWith(SVG_EXT)) return ''
    const abs = isAbsolute(clean) ? clean : resolve(SITE_ROOT, clean),
      in_src = relative(SRC_DIR, abs)
    if (!in_src.startsWith('..') && !isAbsolute(in_src)) return in_src
    const direct = resolve(SRC_DIR, clean),
      in_direct = relative(SRC_DIR, direct)
    if (!in_direct.startsWith('..') && !isAbsolute(in_direct)) return in_direct
    return ''
  },
  walkSvg = async (dir, base_dir = dir) => {
    if (!existsSync(dir)) return []
    const entry_li = await readdir(dir, { withFileTypes: true }),
      out_li = []
    for (const entry of entry_li) {
      const { name } = entry,
        full_path = join(dir, name)
      if (entry.isDirectory()) {
        out_li.push(...(await walkSvg(full_path, base_dir)))
      } else if (entry.isFile() && name.endsWith(SVG_EXT)) {
        out_li.push(relative(base_dir, full_path))
      }
    }
    return out_li.sort()
  },
  svgMinifyOne = async (rel_path) => {
    const src_path = join(SRC_DIR, rel_path),
      out_path = join(MINIFY_DIR, rel_path)
    if (!existsSync(src_path)) {
      if (existsSync(out_path)) await rm(out_path, { force: true })
      return { kind: SVG_RM, out_path }
    }
    const raw = await read(src_path),
      { data } = optimize(raw, { path: src_path, ...svgoOptFor(raw) })
    write(out_path, data.endsWith('\n') ? data : data + '\n')
    return {
      kind: SVG_OK,
      out_path,
      src_bytes: Buffer.byteLength(raw),
      out_bytes: Buffer.byteLength(data)
    }
  }

export const SVG_EXT = '.svg',
  svgMinifyList = async (input_li = []) => {
    const rel_li =
      input_li.length > 0
        ? [...new Set(input_li.map(relFromInput).filter(Boolean))]
        : await walkSvg(SRC_DIR)
    return Promise.all(rel_li.map(svgMinifyOne))
  },
  svgMinifyLog = (res_li) => {
    res_li.forEach(({ kind, out_path, src_bytes, out_bytes }) => {
      const rel = relative(SITE_ROOT, out_path)
      if (kind === SVG_RM) {
        console.log('rm ' + rel)
      } else {
        console.log(
          'minify ' + rel + ' (' + src_bytes + ' -> ' + out_bytes + ' B)'
        )
      }
    })
  }
