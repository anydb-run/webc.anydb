import '../../ext/webc/Hero/_.js'
import '../../ext/webc/Stage3d/_.styl'
import '../../ext/webc/Word3d/_.styl'
import '../../ui/Logo/_.styl'
import '../style/home.styl'
import { heroView } from '@webc.site/site/view/home.js'
import lazyStage from '../../ext/webc/Stage3d/lazy.js'
import logo_url from '../../ui/Logo/res/logo.svg'

export default heroView(lazyStage(() => import('./scene.js'), logo_url))
