import '../../ext/webc/Bg/_.js'
import '../../ext/webc/Load/_.js'
import '../../ext/webc/Btn/_.js'
import '../../ext/webc/H1/_.js'
import '../../ext/webc/O/_.js'
import '../../ext/webc/Back/_.js'
import '../../ext/webc/DocGrid/_.js'
import { LANG_LI, LINK_LI } from '@webc.site/meta'
import { SIDE_SEARCH } from '@webc.site/site/proto.js'
import siteBoot from '@webc.site/site/runtime/boot.js'
import navMount from '@webc.site/site/runtime/nav.js'
import { NAV_MENU } from '@webc.site/site/runtime/navRight.js'
import { hrefOf } from '@webc.site/site/url.js'
import { LANG } from '../../ext/webc/$i18n/_.js'
import barStart from '../../ext/webc/Bar/_.js'
import { highlightClear, highlightSet } from '../../ext/webc/Highlight/_.js'
import I18n from '../../ext/webc/I18n/_.js'
import LinkMenu from '../../ext/webc/LinkMenu/_.js'
import SearchFull from '../../ext/webc/Search/fullBox.js'
import contextBind from '../.gen/context.js'
import viewLoad from '../.gen/viewLoad.js'

let cur_t,
  hl_seq = 0
const main = document.querySelector('main.SiteMain'),
  [go, sideLoad, langSwitch, curState, langReady] = siteBoot(
    viewLoad,
    (onChange) =>
      contextBind((t) => {
        cur_t = t
        onChange(t)
      }),
    {
      nav: navMount(),
      onStart: () => {
        ++hl_seq
        highlightClear()
        return barStart()
      }
    }
  ),
  badgeOf = (out, path) => {
    if (out === 'index') return cur_t.home
    if (out === 'blog' || out.startsWith('blog/')) return cur_t.blog
    if (out === 'doc' || out.startsWith('doc/')) return path || cur_t.nav_doc
    if (out === 'about') return cur_t.about
  }

SearchFull(
  NAV_MENU,
  document.body,
  (lang, signal) => sideLoad(lang, SIDE_SEARCH, signal),
  async (row, query) => {
    const target = hrefOf(LANG, row.out) + (row.slug ? '#' + row.slug : ''),
      lang = LANG,
      navigation = go(target),
      seq = ++hl_seq
    await navigation
    const [route] = curState(),
      { pathname, hash } = new URL(target, location.href)
    if (seq === hl_seq && lang === LANG && route === pathname + hash)
      highlightSet(
        row.index === undefined ? main : main.querySelector('article.Md'),
        query,
        undefined,
        row.index
      )
  },
  {
    langReady,
    placeholder: () => cur_t.search_placeholder,
    rulesOf: () => [
      cur_t.search_rules,
      [
        [cur_t.search_example, cur_t.search_auto, cur_t.search_auto_hint],
        [
          '"' + cur_t.search_literal + '"',
          cur_t.search_exact,
          cur_t.search_exact_hint
        ],
        [cur_t.search_without, cur_t.search_exclude, cur_t.search_exclude_hint]
      ]
    ],
    actionLabel: (left) => (left ? cur_t.search_more(left) : cur_t.search_less),
    summaryLabel: (articles, lines) => cur_t.search_summary(articles, lines),
    badgeOf
  }
)

I18n(NAV_MENU, LANG_LI, document.body, langSwitch)
if (LINK_LI.length) LinkMenu(NAV_MENU, LINK_LI)
