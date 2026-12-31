import { cmdOut, cmdRun } from './cmd.js'

export const gitOut = (arg_li) => cmdOut(['git', ...arg_li]),
  gitRun = (arg_li) => cmdRun(['git', ...arg_li])
