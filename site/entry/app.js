import '../../ext/webc/Bg/_.js'
import '../../ext/webc/Load/_.js'
import '../../ext/webc/Btn/_.js'
import '../../ext/webc/H1/_.js'
import '../../ext/webc/O/_.js'
import '../../ext/webc/Back/_.js'
import '../../ext/webc/DocGrid/_.js'
import { LANG_LI, LINK_LI } from '@webc.site/meta'
import siteBoot from '@webc.site/site/runtime/boot.js'
import navMount from '@webc.site/site/runtime/nav.js'
import barStart from '../../ext/webc/Bar/_.js'
import I18n from '../../ext/webc/I18n/_.js'
import LinkMenu from '../../ext/webc/LinkMenu/_.js'
import contextBind from '../.gen/context.js'
import viewLoad from '../.gen/viewLoad.js'

const nav_r = document.getElementById('NavR'),
  [, , langSwitch] = siteBoot(viewLoad, contextBind, {
    nav: navMount(),
    onStart: () => barStart()
  })

I18n(nav_r, LANG_LI, document.body, langSwitch)
if (LINK_LI.length) LinkMenu(nav_r, LINK_LI)
