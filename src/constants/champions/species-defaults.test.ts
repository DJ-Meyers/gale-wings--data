import { describe, expect, it } from 'vitest'

import { currentRegulation } from '~/constants/champions/regulation'
import { speciesDefaults } from '~/constants/champions/species-defaults'
import {
  getAbilitiesOf,
  getEffectiveMoveNamesOf,
  getSpecies,
} from '~/dex'
import { speciesDefaultSchema } from '~/schemas/champions/regulation'

// Legal forms with no default, by decision (see species-defaults.ts).
const NO_DEFAULT = [
  'Ditto',
  'Mimikyu-Busted',
  'Polteageist-Antique',
  'Sinistcha-Masterpiece',
  'Vivillon-Fancy',
  'Vivillon-Pokeball',
]

const entries = Object.entries(speciesDefaults)
const legal = new Set<string>(currentRegulation.legalSpecies)
const legalItems = new Set<string>(currentRegulation.legalItems)

const isMegaForme = (name: string): boolean => {
  const s = getSpecies(name)
  return !!s.isMega || /(^|-)Mega(-|$)/.test(s.forme ?? '')
}

describe('speciesDefaults', () => {
  it('should have a default for every legal species except the skip list', () => {
    const missing = currentRegulation.legalSpecies.filter(
      (s) => !(s in speciesDefaults),
    )
    expect(missing.toSorted()).toEqual(NO_DEFAULT.toSorted())
  })

  it.each(entries)('should hold a full, legal set for %s', (species, seed) => {
    expect(legal.has(species), 'legal species').toBe(true)
    // Every generated entry carries all five fields.
    const parsed = speciesDefaultSchema.required({ ability: true }).parse(seed)
    expect(legalItems.has(parsed.item), `item ${parsed.item}`).toBe(true)
    expect(getAbilitiesOf(species)).toContain(parsed.ability)
    expect(getEffectiveMoveNamesOf(species)).toContain(parsed.move)
    if (isMegaForme(species)) {
      expect(parsed.item).toBe(getSpecies(species).requiredItem)
    }
  })
})
