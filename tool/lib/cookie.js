import { profileDir } from '/Users/z/i18n/rs/cookie_chrome/src/browser.js'
import { BROWSER } from '/Users/z/i18n/rs/cookie_chrome/src/const.js'
import {
  cookieLi,
  cookieStr
} from '/Users/z/i18n/rs/cookie_chrome/src/cookie.js'
import {
  deriveKey,
  safeStoragePassword
} from '/Users/z/i18n/rs/cookie_chrome/src/decrypt.js'

const keyByBrowser = (browser) => deriveKey(safeStoragePassword(browser))

export const cookieByHost = (
  host,
  browser = BROWSER.chrome,
  profile = 'Default'
) => {
  const cookie_li = cookieLi(
    host,
    profileDir(browser, profile),
    keyByBrowser(browser)
  )
  return [cookie_li, cookieStr(cookie_li)]
}
