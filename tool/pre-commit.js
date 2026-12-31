#!/usr/bin/env -S bun
import { gitOut, gitRun } from './lib/git.js'
import { SVG_EXT, svgMinifyList, svgMinifyLog } from './lib/svgMinify.js'

const svgStaged = () => {
    const [code, out] = gitOut([
      'diff',
      '--cached',
      '--name-only',
      '-z',
      '--',
      'res/src'
    ])
    if (code !== 0) process.exit(code)
    return out.split('\0').filter((item) => item && item.endsWith(SVG_EXT))
  },
  resSvgHook = async () => {
    const svg_li = svgStaged()
    if (!svg_li.length) return
    const res_li = await svgMinifyList(svg_li)
    svgMinifyLog(res_li)
    if (res_li.length) {
      const code = gitRun(['add', '-A', '--', 'res/minify'])
      if (code !== 0) process.exit(code)
    }
  }

await resSvgHook()
