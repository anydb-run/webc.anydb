import './_.styl'
import Stage3d from '../../ext/webc/Stage3d/_.js'
import animate from './js/animate.js'
import { poseMake } from './js/pose.js'
import render from './js/render.js'
import logo_url from './res/logo.svg'

export default (host, companion) =>
  Stage3d(host, poseMake, render, animate, companion, logo_url)
