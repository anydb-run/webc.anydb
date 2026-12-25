import { heroView } from '@webc.site/site/view/home.js'
import logoMount from '../../ui/Logo/_.js'
import Word3d from '../../ext/webc/Word3d/_.js'
import track from '../../ui/Logo/js/word.js'
import word_svg from '../../ui/Logo/res/wordmark.svg?raw'
import { WORD_THEME } from '../../ui/Logo/js/const.js'

export default heroView(logoMount, Word3d(track, word_svg, WORD_THEME))
