import { SITE_ROOT } from './dir.js'

const DECODER = new TextDecoder()

export const cmdOut = (cmd_li, cwd = SITE_ROOT) => {
    const { exitCode, stdout, stderr } = Bun.spawnSync(cmd_li, {
      cwd,
      stdin: 'ignore',
      stdout: 'pipe',
      stderr: 'pipe'
    })
    return [exitCode, DECODER.decode(stdout), DECODER.decode(stderr)]
  },
  cmdRun = (cmd_li, cwd = SITE_ROOT) => {
    const { exitCode } = Bun.spawnSync(cmd_li, {
      cwd,
      stdin: 'ignore',
      stdout: 'inherit',
      stderr: 'inherit'
    })
    return exitCode
  }
