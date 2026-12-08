import { readFileSync, writeFileSync } from 'node:fs'

/**
 * Lowest frequency a lemma needs to appear in a generated pyramid.
 */
const RARE = 0.3

/**
 * Lowercase French word without spaces, hyphens or apostrophes.
 */
const WORD = /^[a-zàâäçéèêëîïôöùûüœ]+$/

const [source] = process.argv.slice(2)
if (!source)
   throw new Error('Usage: pnpm lexicon <path/to/Lexique383.tsv>')

const [header, ...lines] = readFileSync(source, 'utf8').trim().split('\n').map(line => line.split('\t'))
const column = Object.fromEntries(header!.map((name, index) => [name, index]))
const lemmas = new Map<string, number>()
const forms = new Set<string>()

for (const line of lines) {
   const word = line[column.ortho!]!
   const split = line[column.orthosyll!]!
   if (!WORD.test(word) || split.split('-').length !== 2 || split.replace('-', '') !== word)
      continue
   forms.add(split)
   if (line[column.islem!] === '1') {
      const frequency = (Number(line[column.freqfilms2!]) + Number(line[column.freqlivres!])) / 2
      lemmas.set(split, Math.max(lemmas.get(split) ?? 0, frequency))
   }
}

const ranked = [...lemmas].filter(([, frequency]) => frequency >= RARE).sort((left, right) => right[1] - left[1]).map(([split]) => split)
const syllables = new Set(ranked.flatMap(split => split.split('-')))
const playable = new Set(ranked)
const extra = [...forms].filter(split => !playable.has(split) && split.split('-').every(syllable => syllables.has(syllable)))

writeFileSync(new URL('../src/lexicon.json', import.meta.url), `${JSON.stringify({
   ranked: ranked.join(' '),
   extra: extra.sort().join(' '),
})}\n`)

console.log(`ranked ${ranked.length} · extra ${extra.length}`)
