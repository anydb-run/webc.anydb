import siteKnip from '@webc.site/cli/knip.js'

const site = siteKnip(import.meta.dirname)

export default {
  ...site,
  // WebC checks the shared worker at its source.
  entry: [...site.entry.filter((file) => file !== 'public/S.js'), 'res/gen.js'],
  project: [...site.project, 'res/*.js']
}
