#!/usr/bin/env -S bun
import dist from '../../ops/npm/site/index.js'

await dist(import.meta.dirname)
