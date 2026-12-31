#!/usr/bin/env -S bun
import dist from '@webc.site/site/dist.js'

await dist(import.meta.dirname)
