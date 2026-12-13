import { Generations, toID } from '@smogon/calc'
import { describe, expect, it } from 'vitest'

import { regulations } from '../constants/champions/regulation'
import { getItem, getSpecies } from '../dex'
import { hasSpecies, speciesOverride } from './gen'
import { MEGA_STONE_HOLDERS, SPECIES_OVERRIDES } from './overrides.generated'

const gen = Generations.get(9)

const unionOf = (key: 'legalSpecies' | 'legalItems'): string[] => [
  ...new Set(
    Object.values(regulations).flatMap((r) => r[key] as readonly string[]),
  ),
]

const STALE = 'overrides.generated.ts is out of date: run `pnpm build:calc-overrides`'

// Drift detection: the generated table must match what the dex says today.
// A new regulation, or a bump of @smogon/calc or @pkmn/*, fails here until
// the table is regenerated.
describe('overrides.generated', () => {
  it('should cover every legal species that @smogon/calc does not have', () => {
    const expected = unionOf('legalSpecies')
      .filter((name) => !gen.species.get(toID(name)))
      .sort()
    expect(Object.keys(SPECIES_OVERRIDES).sort(), STALE).toEqual(expected)
  })

  it('should match the dex for each species override', () => {
    for (const [name, override] of Object.entries(SPECIES_OVERRIDES)) {
      const s = getSpecies(name)
      expect(override, `${name}: ${STALE}`).toEqual({
        name: s.name,
        types: [...s.types],
        baseStats: { ...s.baseStats },
        weightkg: s.weightkg,
        abilities: { ...s.abilities },
        baseSpecies: s.baseSpecies,
        ...(s.otherFormes ? { otherFormes: [...s.otherFormes] } : {}),
      })
    }
  })

  it('should cover every legal mega stone that @smogon/calc does not have', () => {
    const expected = Object.fromEntries(
      unionOf('legalItems')
        .filter((name) => !gen.items.get(toID(name)))
        .map((name) => getItem(name))
        .filter((item) => item.exists && item.megaStone)
        .map((item) => [item.name, Object.keys(item.megaStone!)[0]]),
    )
    expect(MEGA_STONE_HOLDERS, STALE).toEqual(expected)
  })
})

describe('speciesOverride', () => {
  it('should return the override for a species that @smogon/calc does not have', () => {
    expect(speciesOverride('Aegislash')).toMatchObject({
      name: 'Aegislash',
      types: ['Steel', 'Ghost'],
    })
  })

  it('should ignore case and punctuation', () => {
    expect(speciesOverride('aegislash')).toEqual(speciesOverride('Aegislash'))
  })

  it('should return undefined for a species that @smogon/calc has', () => {
    expect(speciesOverride('Incineroar')).toBeUndefined()
  })
})

describe('hasSpecies', () => {
  it('should know every legal species in every regulation', () => {
    expect(unionOf('legalSpecies').filter((name) => !hasSpecies(name))).toEqual([])
  })

  it('should return false for an unknown species', () => {
    expect(hasSpecies('NotARealPokemon')).toBe(false)
  })
})
