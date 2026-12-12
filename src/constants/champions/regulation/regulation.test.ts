import { describe, expect, it } from 'vitest'

import { regulationSchema } from '~/schemas/champions/regulation'
import type { Regulation } from '~/types/champions/regulation'
import {
  currentRegulation,
  regulations,
  vgc2026_MA,
  vgc2026_MB,
  vgc2026_MC,
  vgc2026_MD,
} from './index'
import { m_b_additions } from './vgc-2026-m-b'
import { m_c_additions } from './vgc-2026-m-c'
import { m_d_additions } from './vgc-2026-m-d'

// Valid item and stat points, so a rejection test fails only on its own field.
const VALID_REST = {
  item: 'Leftovers',
  statPoints: { hp: 32, atk: 0, def: 2, spa: 32, spd: 0, spe: 0 },
}

describe('vgc2026_MA regulation', () => {
  it('should satisfy the regulation schema', () => {
    expect(() => regulationSchema.parse(vgc2026_MA)).not.toThrow()
  })

  it('should have the expected id and name', () => {
    expect(vgc2026_MA.id).toBe('vgc2026_MA')
    expect(vgc2026_MA.name).toBe('VGC 2026 Regulation Set M-A')
  })

  it('should only legalise mega-evolution', () => {
    expect(vgc2026_MA.legalMechanics).toEqual(['mega-evolution'])
  })

  it('should have sorted, unique legal species and items', () => {
    const speciesSorted = [...vgc2026_MA.legalSpecies].toSorted()
    const itemsSorted = [...vgc2026_MA.legalItems].toSorted()
    expect([...vgc2026_MA.legalSpecies]).toEqual(speciesSorted)
    expect([...vgc2026_MA.legalItems]).toEqual(itemsSorted)
    expect(new Set(vgc2026_MA.legalSpecies).size).toBe(
      vgc2026_MA.legalSpecies.length,
    )
    expect(new Set(vgc2026_MA.legalItems).size).toBe(
      vgc2026_MA.legalItems.length,
    )
  })

  it('should preserve literal-union typing through destructuring', () => {
    const { legalSpecies, legalItems } = vgc2026_MA
    // Compile-time: these should narrow to the manual literal unions, not `string[]`.
    const _species: 'Incineroar' = legalSpecies.includes('Incineroar' as never)
      ? 'Incineroar'
      : 'Incineroar'
    const _item: 'Life Orb' = legalItems.includes('Life Orb' as never)
      ? 'Life Orb'
      : 'Life Orb'
    expect(_species).toBe('Incineroar')
    expect(_item).toBe('Life Orb')
  })
})

describe('vgc2026_MA speciesDefaults', () => {
  it('should take a full set from the shared table (Talonflame)', () => {
    expect(vgc2026_MA.speciesDefaults.Talonflame).toEqual({
      nature: 'Jolly',
      item: 'Sharp Beak',
      ability: 'Gale Wings',
      move: 'Brave Bird',
      statPoints: { hp: 2, atk: 32, def: 0, spa: 0, spd: 0, spe: 32 },
    })
  })

  it('should give a Mega its own stone and forced ability (Aerodactyl-Mega)', () => {
    const seed = vgc2026_MA.speciesDefaults['Aerodactyl-Mega']
    expect(seed?.item).toBe('Aerodactylite')
    expect(seed?.ability).toBe('Tough Claws')
  })

  it('should leave a legal species with no entry undefined (Ditto)', () => {
    // Ditto is legal but has no default (it cannot attack until it
    // transforms) — confirms the partial record passes regulationSchema.
    const defaults: Regulation['speciesDefaults'] = vgc2026_MA.speciesDefaults
    expect(vgc2026_MA.legalSpecies).toContain('Ditto')
    expect(defaults.Ditto).toBeUndefined()
    expect(() => regulationSchema.parse(vgc2026_MA)).not.toThrow()
  })

  it('should not carry defaults for species added in later regulations (Heatran)', () => {
    const defaults: Regulation['speciesDefaults'] = vgc2026_MA.speciesDefaults
    expect(vgc2026_MA.legalSpecies).not.toContain('Heatran')
    expect(defaults.Heatran).toBeUndefined()
  })

  it('should only reference legal species', () => {
    for (const key of Object.keys(vgc2026_MA.speciesDefaults)) {
      expect(vgc2026_MA.legalSpecies).toContain(key)
    }
  })

  it('should reject a defaults entry with an unknown nature', () => {
    const bad = {
      ...vgc2026_MA,
      speciesDefaults: { Talonflame: { nature: 'Hyper', move: 'Brave Bird', ...VALID_REST } },
    }
    expect(() => regulationSchema.parse(bad)).toThrow()
  })

  it('should reject a defaults entry with no item or stat points', () => {
    const bad = {
      ...vgc2026_MA,
      speciesDefaults: { Talonflame: { nature: 'Jolly', move: 'Brave Bird' } },
    }
    expect(() => regulationSchema.parse(bad)).toThrow()
  })

  it('should reject a defaults entry with stat points over 66', () => {
    const bad = {
      ...vgc2026_MA,
      speciesDefaults: {
        Talonflame: {
          nature: 'Jolly',
          move: 'Brave Bird',
          item: 'Leftovers',
          statPoints: { hp: 32, atk: 32, def: 32, spa: 0, spd: 0, spe: 0 },
        },
      },
    }
    expect(() => regulationSchema.parse(bad)).toThrow()
  })

  it('should reject a defaults entry with a non-existent move', () => {
    const bad = {
      ...vgc2026_MA,
      speciesDefaults: {
        Talonflame: { nature: 'Jolly', move: 'Nuclear Strike', ...VALID_REST },
      },
    }
    expect(() => regulationSchema.parse(bad)).toThrow()
  })
})

describe('vgc2026_MB regulation', () => {
  it('should satisfy the regulation schema', () => {
    expect(() => regulationSchema.parse(vgc2026_MB)).not.toThrow()
  })

  it('should have the expected id and name', () => {
    expect(vgc2026_MB.id).toBe('vgc2026_MB')
    expect(vgc2026_MB.name).toBe('VGC 2026 Regulation Set M-B')
  })

  it('should only legalise mega-evolution', () => {
    expect(vgc2026_MB.legalMechanics).toEqual(['mega-evolution'])
  })

  it('should have sorted, unique legal species and items', () => {
    const speciesSorted = [...vgc2026_MB.legalSpecies].toSorted()
    const itemsSorted = [...vgc2026_MB.legalItems].toSorted()
    expect([...vgc2026_MB.legalSpecies]).toEqual(speciesSorted)
    expect([...vgc2026_MB.legalItems]).toEqual(itemsSorted)
    expect(new Set(vgc2026_MB.legalSpecies).size).toBe(
      vgc2026_MB.legalSpecies.length,
    )
    expect(new Set(vgc2026_MB.legalItems).size).toBe(
      vgc2026_MB.legalItems.length,
    )
  })

  it('should have sorted m_b_additions (source-of-truth delta)', () => {
    expect([...m_b_additions.species]).toEqual(
      [...m_b_additions.species].toSorted(),
    )
    expect([...m_b_additions.items]).toEqual(
      [...m_b_additions.items].toSorted(),
    )
  })

  it('should not duplicate M-A entries in m_b_additions', () => {
    const maSpecies = new Set<string>(vgc2026_MA.legalSpecies)
    const maItems = new Set<string>(vgc2026_MA.legalItems)
    expect(m_b_additions.species.filter((s) => maSpecies.has(s))).toEqual([])
    expect(m_b_additions.items.filter((i) => maItems.has(i))).toEqual([])
  })

  it('should preserve literal-union typing through destructuring', () => {
    const { legalSpecies, legalItems } = vgc2026_MB
    const _species: 'Annihilape' = legalSpecies.includes('Annihilape' as never)
      ? 'Annihilape'
      : 'Annihilape'
    const _item: 'Raichunite X' = legalItems.includes('Raichunite X' as never)
      ? 'Raichunite X'
      : 'Raichunite X'
    expect(_species).toBe('Annihilape')
    expect(_item).toBe('Raichunite X')
  })

  it('should be a superset of vgc2026_MA legal species', () => {
    const mbSpecies = new Set<string>(vgc2026_MB.legalSpecies)
    for (const species of vgc2026_MA.legalSpecies) {
      expect(mbSpecies.has(species)).toBe(true)
    }
  })

  it('should be a superset of vgc2026_MA legal items', () => {
    const mbItems = new Set<string>(vgc2026_MB.legalItems)
    for (const item of vgc2026_MA.legalItems) {
      expect(mbItems.has(item)).toBe(true)
    }
  })

  // Regression guard: berry/item alias derivation walks legalItems, so any
  // non-Champions berry that sneaks in here would re-introduce dead shorthands
  // and re-open the Gold Berry → 'gold' / Gholdengo → 'Gold' collision class.
  // These specific berries are flagged isNonstandard:'Past' in
  // @pkmn/mods/champions and must stay out.
  it.each(['Gold Berry', 'Bluk Berry', 'Kee Berry', 'Kelpsy Berry'])(
    'should NOT include non-Champions berry %s in legalItems',
    (name) => {
      expect(vgc2026_MB.legalItems).not.toContain(name)
    },
  )
})

describe('vgc2026_MB speciesDefaults', () => {
  it('should take an M-B species from the shared table (Annihilape)', () => {
    expect(vgc2026_MB.speciesDefaults.Annihilape).toMatchObject({
      nature: 'Adamant',
      item: 'Sitrus Berry',
      ability: 'Defiant',
      move: 'Rage Fist',
    })
  })

  it('should give a Champions-custom Mega its own stone (Raichu-Mega-X)', () => {
    expect(vgc2026_MB.speciesDefaults['Raichu-Mega-X']).toMatchObject({
      item: 'Raichunite X',
      move: 'Volt Tackle',
    })
  })

  it('should only reference legal species', () => {
    for (const key of Object.keys(vgc2026_MB.speciesDefaults)) {
      expect(vgc2026_MB.legalSpecies).toContain(key)
    }
  })

  it('should reject a defaults entry with an unknown nature', () => {
    const bad = {
      ...vgc2026_MB,
      speciesDefaults: { Annihilape: { nature: 'Hyper', move: 'Rage Fist', ...VALID_REST } },
    }
    expect(() => regulationSchema.parse(bad)).toThrow()
  })
})

describe('vgc2026_MC regulation', () => {
  it('should satisfy the regulation schema', () => {
    expect(() => regulationSchema.parse(vgc2026_MC)).not.toThrow()
  })

  it('should have the expected id and name', () => {
    expect(vgc2026_MC.id).toBe('vgc2026_MC')
    expect(vgc2026_MC.name).toBe('VGC 2026 Regulation Set M-C')
  })

  it('should only legalise mega-evolution', () => {
    expect(vgc2026_MC.legalMechanics).toEqual(['mega-evolution'])
  })

  it('should have sorted, unique legal species and items', () => {
    const speciesSorted = [...vgc2026_MC.legalSpecies].toSorted()
    const itemsSorted = [...vgc2026_MC.legalItems].toSorted()
    expect([...vgc2026_MC.legalSpecies]).toEqual(speciesSorted)
    expect([...vgc2026_MC.legalItems]).toEqual(itemsSorted)
    expect(new Set(vgc2026_MC.legalSpecies).size).toBe(
      vgc2026_MC.legalSpecies.length,
    )
    expect(new Set(vgc2026_MC.legalItems).size).toBe(
      vgc2026_MC.legalItems.length,
    )
  })

  it('should have sorted m_c_additions (source-of-truth delta)', () => {
    expect([...m_c_additions.species]).toEqual(
      [...m_c_additions.species].toSorted(),
    )
    expect([...m_c_additions.items]).toEqual(
      [...m_c_additions.items].toSorted(),
    )
  })

  it('should not duplicate M-B entries in m_c_additions', () => {
    const mbSpecies = new Set<string>(vgc2026_MB.legalSpecies)
    const mbItems = new Set<string>(vgc2026_MB.legalItems)
    expect(m_c_additions.species.filter((s) => mbSpecies.has(s))).toEqual([])
    expect(m_c_additions.items.filter((i) => mbItems.has(i))).toEqual([])
  })

  it('should preserve literal-union typing through destructuring', () => {
    const { legalSpecies, legalItems } = vgc2026_MC
    const _species: 'Rillaboom' = legalSpecies.includes('Rillaboom' as never)
      ? 'Rillaboom'
      : 'Rillaboom'
    const _item: 'Rocky Helmet' = legalItems.includes('Rocky Helmet' as never)
      ? 'Rocky Helmet'
      : 'Rocky Helmet'
    expect(_species).toBe('Rillaboom')
    expect(_item).toBe('Rocky Helmet')
  })

  it('should be a superset of vgc2026_MB legal species', () => {
    const mcSpecies = new Set<string>(vgc2026_MC.legalSpecies)
    for (const species of vgc2026_MB.legalSpecies) {
      expect(mcSpecies.has(species)).toBe(true)
    }
  })

  it('should be a superset of vgc2026_MB legal items', () => {
    const mcItems = new Set<string>(vgc2026_MC.legalItems)
    for (const item of vgc2026_MB.legalItems) {
      expect(mcItems.has(item)).toBe(true)
    }
  })

  // The dex-canonical spellings use the typographic apostrophe (U+2019) —
  // an ASCII-quote literal would fail regulationSchema at parse time, and
  // these guards keep a future re-type from sneaking one in.
  it.each(['Farfetch’d', 'Sirfetch’d'])(
    'should list %s with the U+2019 apostrophe',
    (name) => {
      expect(vgc2026_MC.legalSpecies).toContain(name)
    },
  )

  // Confirmed NOT legal upstream (isNonstandard:'Past' at the pinned SHA),
  // despite early web reports listing them in the M-C delta.
  it.each(['Farfetch’d-Galar', 'Mr. Mime-Galar'])(
    'should NOT include %s in legalSpecies',
    (name) => {
      expect(vgc2026_MC.legalSpecies).not.toContain(name)
    },
  )
})

describe('vgc2026_MC speciesDefaults', () => {
  it('should take an M-C species from the shared table (Rillaboom)', () => {
    expect(vgc2026_MC.speciesDefaults.Rillaboom).toMatchObject({
      nature: 'Adamant',
      item: 'Assault Vest',
      ability: 'Grassy Surge',
      move: 'Grassy Glide',
    })
  })

  it('should give a Z-Mega its stone and patched forced ability (Baxcalibur-Mega)', () => {
    // Thermal Exchange comes from the showdown-patch Species overlay.
    expect(vgc2026_MC.speciesDefaults['Baxcalibur-Mega']).toMatchObject({
      item: 'Baxcalibrite',
      ability: 'Thermal Exchange',
      move: 'Glaive Rush',
    })
  })

  it('should carry M-B defaults forward verbatim (Annihilape)', () => {
    expect(vgc2026_MC.speciesDefaults.Annihilape).toEqual(
      vgc2026_MB.speciesDefaults.Annihilape,
    )
  })

  it('should only reference legal species', () => {
    for (const key of Object.keys(vgc2026_MC.speciesDefaults)) {
      expect(vgc2026_MC.legalSpecies).toContain(key)
    }
  })

  it('should reject a defaults entry with an unknown nature', () => {
    const bad = {
      ...vgc2026_MC,
      speciesDefaults: {
        Rillaboom: { nature: 'Hyper', move: 'Grassy Glide', ...VALID_REST },
      },
    }
    expect(() => regulationSchema.parse(bad)).toThrow()
  })
})

describe('vgc2026_MD regulation', () => {
  it('should satisfy the regulation schema', () => {
    expect(() => regulationSchema.parse(vgc2026_MD)).not.toThrow()
  })

  it('should have the expected id and name', () => {
    expect(vgc2026_MD.id).toBe('vgc2026_MD')
    expect(vgc2026_MD.name).toBe('VGC 2026 Regulation Set M-D')
  })

  it('should only legalise mega-evolution', () => {
    expect(vgc2026_MD.legalMechanics).toEqual(['mega-evolution'])
  })

  it('should have sorted, unique legal species and items', () => {
    const speciesSorted = [...vgc2026_MD.legalSpecies].toSorted()
    const itemsSorted = [...vgc2026_MD.legalItems].toSorted()
    expect([...vgc2026_MD.legalSpecies]).toEqual(speciesSorted)
    expect([...vgc2026_MD.legalItems]).toEqual(itemsSorted)
    expect(new Set(vgc2026_MD.legalSpecies).size).toBe(
      vgc2026_MD.legalSpecies.length,
    )
    expect(new Set(vgc2026_MD.legalItems).size).toBe(
      vgc2026_MD.legalItems.length,
    )
  })

  it('should have sorted m_d_additions (source-of-truth delta)', () => {
    expect([...m_d_additions.species]).toEqual(
      [...m_d_additions.species].toSorted(),
    )
    expect([...m_d_additions.items]).toEqual(
      [...m_d_additions.items].toSorted(),
    )
  })

  it('should add 28 species entries and 12 items over M-C', () => {
    expect(m_d_additions.species).toHaveLength(28)
    expect(m_d_additions.items).toHaveLength(12)
  })

  it('should not duplicate M-C entries in m_d_additions', () => {
    const mcSpecies = new Set<string>(vgc2026_MC.legalSpecies)
    const mcItems = new Set<string>(vgc2026_MC.legalItems)
    expect(m_d_additions.species.filter((s) => mcSpecies.has(s))).toEqual([])
    expect(m_d_additions.items.filter((i) => mcItems.has(i))).toEqual([])
  })

  it('should preserve literal-union typing through destructuring', () => {
    const { legalSpecies, legalItems } = vgc2026_MD
    const _species: 'Heatran' = legalSpecies.includes('Heatran' as never)
      ? 'Heatran'
      : 'Heatran'
    const _item: 'Assault Vest' = legalItems.includes('Assault Vest' as never)
      ? 'Assault Vest'
      : 'Assault Vest'
    expect(_species).toBe('Heatran')
    expect(_item).toBe('Assault Vest')
  })

  it('should be a superset of vgc2026_MC legal species', () => {
    const mdSpecies = new Set<string>(vgc2026_MD.legalSpecies)
    for (const species of vgc2026_MC.legalSpecies) {
      expect(mdSpecies.has(species)).toBe(true)
    }
  })

  it('should be a superset of vgc2026_MC legal items', () => {
    const mdItems = new Set<string>(vgc2026_MD.legalItems)
    for (const item of vgc2026_MC.legalItems) {
      expect(mdItems.has(item)).toBe(true)
    }
  })

  it.each(['Tatsugiri', 'Tatsugiri-Curly-Mega', 'Greninja-Bond'])(
    'should list forme %s',
    (name) => {
      expect(vgc2026_MD.legalSpecies).toContain(name)
    },
  )

  // Legal upstream but identical in battle to the Curly form: left out.
  it.each([
    'Tatsugiri-Droopy',
    'Tatsugiri-Stretchy',
    'Tatsugiri-Droopy-Mega',
    'Tatsugiri-Stretchy-Mega',
  ])('should NOT list the duplicate Tatsugiri forme %s', (name) => {
    expect(vgc2026_MD.legalSpecies).not.toContain(name)
  })

  // Still isNonstandard:'Past' upstream at the pinned SHA.
  it.each(['Porygon2', 'Greninja-Ash', 'Keldeo', 'Regigigas-Mega'])(
    'should NOT include %s in legalSpecies',
    (name) => {
      expect(vgc2026_MD.legalSpecies).not.toContain(name)
    },
  )
})

describe('vgc2026_MD speciesDefaults', () => {
  it('should take a full set from the shared table (Heatran)', () => {
    expect(vgc2026_MD.speciesDefaults.Heatran).toEqual({
      nature: 'Modest',
      item: 'Shuca Berry',
      ability: 'Flash Fire',
      move: 'Heat Wave',
      statPoints: { hp: 32, atk: 0, def: 0, spa: 32, spd: 0, spe: 2 },
    })
  })

  it('should give a Mega its own stone and forced ability (Heatran-Mega)', () => {
    expect(vgc2026_MD.speciesDefaults['Heatran-Mega']).toMatchObject({
      item: 'Heatranite',
      ability: 'Water Compaction',
      move: 'Heat Wave',
    })
  })

  it('should curate a default for every M-D addition', () => {
    const defaults: Regulation['speciesDefaults'] = vgc2026_MD.speciesDefaults
    for (const species of m_d_additions.species) {
      expect(defaults[species], species).toBeDefined()
    }
  })

  it('should carry M-C defaults forward verbatim (Rillaboom)', () => {
    expect(vgc2026_MD.speciesDefaults.Rillaboom).toEqual(
      vgc2026_MC.speciesDefaults.Rillaboom,
    )
  })

  it('should only reference legal species', () => {
    for (const key of Object.keys(vgc2026_MD.speciesDefaults)) {
      expect(vgc2026_MD.legalSpecies).toContain(key)
    }
  })

  it('should reject a defaults entry with an unknown nature', () => {
    const bad = {
      ...vgc2026_MD,
      speciesDefaults: { Heatran: { nature: 'Hyper', move: 'Heat Wave', ...VALID_REST } },
    }
    expect(() => regulationSchema.parse(bad)).toThrow()
  })
})

describe('regulations registry', () => {
  it('should expose vgc2026_MA via the registry', () => {
    expect(regulations.vgc2026_MA).toBe(vgc2026_MA)
  })

  it('should expose vgc2026_MB via the registry', () => {
    expect(regulations.vgc2026_MB).toBe(vgc2026_MB)
  })

  it('should expose vgc2026_MC via the registry', () => {
    expect(regulations.vgc2026_MC).toBe(vgc2026_MC)
  })

  it('should expose vgc2026_MD via the registry', () => {
    expect(regulations.vgc2026_MD).toBe(vgc2026_MD)
  })

  it('should point currentRegulation at vgc2026_MD', () => {
    expect(currentRegulation).toBe(vgc2026_MD)
  })

  it('should reject an unknown mechanic', () => {
    const bad = { ...vgc2026_MC, legalMechanics: ['z-power'] }
    expect(() => regulationSchema.parse(bad)).toThrow()
  })
})
