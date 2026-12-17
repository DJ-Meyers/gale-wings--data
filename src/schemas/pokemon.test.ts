import { describe, expect, it } from 'vitest'

import {
  calcParametersSchema,
  championsPokemonSchema,
  looseChampionsPokemonSchema,
  TIMES_HIT_MAX,
  TIMES_HIT_MIN,
} from './pokemon'

const baseIncineroar = {
  species: 'Incineroar',
  nature: 'Jolly',
  ability: 'Intimidate',
  item: 'Choice Scarf',
  statPoints: { hp: 2, atk: 32, def: 0, spa: 0, spd: 0, spe: 32 },
  moves: ['Flare Blitz', 'Fake Out', 'Hyper Beam', 'Parting Shot'],
}

describe('championsPokemonSchema(Incineroar)', () => {
  it('should accept a fully valid Incineroar', () => {
    const result =
      championsPokemonSchema('Incineroar').safeParse(baseIncineroar)
    expect(result.success).toBe(true)
  })

  it.each(['Flare Blitz', 'Fake Out', 'Hyper Beam'])(
    'should accept %s in moves (Incineroar can learn it)',
    (move) => {
      const result = championsPokemonSchema('Incineroar').safeParse({
        ...baseIncineroar,
        moves: [move],
      })
      expect(result.success).toBe(true)
    },
  )

  it.each(['U-turn', 'Knock Off'])(
    'should reject %s in moves (removed from Incineroar in Champions)',
    (move) => {
      const result = championsPokemonSchema('Incineroar').safeParse({
        ...baseIncineroar,
        moves: [move],
      })
      expect(result.success).toBe(false)
    },
  )

  it('should reject an ability that exists in Champions but not on Incineroar', () => {
    // Swift Swim is a real Champions ability (Basculegion has it),
    // but Incineroar gets Blaze/Intimidate only.
    const result = championsPokemonSchema('Incineroar').safeParse({
      ...baseIncineroar,
      ability: 'Swift Swim',
    })
    expect(result.success).toBe(false)
  })

  it('should reject a species mismatch in the parsed object', () => {
    const result = championsPokemonSchema('Incineroar').safeParse({
      ...baseIncineroar,
      species: 'Basculegion',
    })
    expect(result.success).toBe(false)
  })

  it('should reject duplicate moves', () => {
    const result = championsPokemonSchema('Incineroar').safeParse({
      ...baseIncineroar,
      moves: ['Flare Blitz', 'Flare Blitz'],
    })
    expect(result.success).toBe(false)
  })

  it('should accept an empty moves array', () => {
    const result = championsPokemonSchema('Incineroar').safeParse({
      ...baseIncineroar,
      moves: [],
    })
    expect(result.success).toBe(true)
  })
})

describe('looseChampionsPokemonSchema', () => {
  it('should accept Incineroar with an ability it does NOT actually have', () => {
    // The point of "loose": validates each field is from the Champions pool,
    // but does NOT enforce per-species relationships.
    // Swift Swim is a legal Champions ability (Basculegion has it) but not on Incineroar.
    const result = looseChampionsPokemonSchema.safeParse({
      ...baseIncineroar,
      ability: 'Swift Swim',
    })
    expect(result.success).toBe(true)
  })

  it('should reject a non-Champions species', () => {
    const result = looseChampionsPokemonSchema.safeParse({
      ...baseIncineroar,
      species: 'Mewtwo',
    })
    expect(result.success).toBe(false)
  })

  it('should reject a non-Champions item', () => {
    const result = looseChampionsPokemonSchema.safeParse({
      ...baseIncineroar,
      item: 'Covert Cloak',
    })
    expect(result.success).toBe(false)
  })

  it('should reject a non-Champions move (even if no species enforced)', () => {
    const result = looseChampionsPokemonSchema.safeParse({
      ...baseIncineroar,
      moves: ['Happy Hour'],
    })
    expect(result.success).toBe(false)
  })
})

describe('calcParametersSchema basePowerOverride', () => {
  const baseCalc = {
    teraType: '',
    boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    status: '',
  }

  it('should accept an in-range integer override', () => {
    const result = calcParametersSchema.safeParse({
      ...baseCalc,
      basePowerOverride: 150,
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.basePowerOverride).toBe(150)
    }
  })

  it('should leave basePowerOverride undefined when omitted (optional, no default)', () => {
    const result = calcParametersSchema.safeParse(baseCalc)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.basePowerOverride).toBeUndefined()
    }
  })

  it('should reject 0 (below min)', () => {
    const result = calcParametersSchema.safeParse({
      ...baseCalc,
      basePowerOverride: 0,
    })
    expect(result.success).toBe(false)
  })

  it('should reject 1000 (above max)', () => {
    const result = calcParametersSchema.safeParse({
      ...baseCalc,
      basePowerOverride: 1000,
    })
    expect(result.success).toBe(false)
  })

  it('should reject a non-integer override', () => {
    const result = calcParametersSchema.safeParse({
      ...baseCalc,
      basePowerOverride: 150.5,
    })
    expect(result.success).toBe(false)
  })
})

describe('calcParametersSchema alliesFainted', () => {
  const baseCalc = {
    teraType: '',
    boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    status: '',
  }

  it('should accept an in-range integer count', () => {
    const result = calcParametersSchema.safeParse({
      ...baseCalc,
      alliesFainted: 3,
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.alliesFainted).toBe(3)
    }
  })

  it('should accept the min boundary 0', () => {
    const result = calcParametersSchema.safeParse({
      ...baseCalc,
      alliesFainted: 0,
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.alliesFainted).toBe(0)
    }
  })

  it('should accept the max boundary 5', () => {
    const result = calcParametersSchema.safeParse({
      ...baseCalc,
      alliesFainted: 5,
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.alliesFainted).toBe(5)
    }
  })

  it('should leave alliesFainted undefined when omitted (optional, no default)', () => {
    const result = calcParametersSchema.safeParse(baseCalc)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.alliesFainted).toBeUndefined()
    }
  })

  it('should reject 6 (above max)', () => {
    const result = calcParametersSchema.safeParse({
      ...baseCalc,
      alliesFainted: 6,
    })
    expect(result.success).toBe(false)
  })

  it('should reject -1 (below min)', () => {
    const result = calcParametersSchema.safeParse({
      ...baseCalc,
      alliesFainted: -1,
    })
    expect(result.success).toBe(false)
  })

  it('should reject a non-integer count', () => {
    const result = calcParametersSchema.safeParse({
      ...baseCalc,
      alliesFainted: 2.5,
    })
    expect(result.success).toBe(false)
  })
})

describe('calcParametersSchema hits', () => {
  const baseCalc = {
    teraType: '',
    boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    status: '',
  }

  it('should accept an in-range integer count', () => {
    const result = calcParametersSchema.safeParse({
      ...baseCalc,
      hits: 3,
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.hits).toBe(3)
    }
  })

  it('should accept the min boundary 1', () => {
    const result = calcParametersSchema.safeParse({
      ...baseCalc,
      hits: 1,
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.hits).toBe(1)
    }
  })

  it('should accept the max boundary 10', () => {
    const result = calcParametersSchema.safeParse({
      ...baseCalc,
      hits: 10,
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.hits).toBe(10)
    }
  })

  it('should leave hits undefined when omitted (optional, no default)', () => {
    const result = calcParametersSchema.safeParse(baseCalc)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.hits).toBeUndefined()
    }
  })

  it('should reject 0 (below min)', () => {
    const result = calcParametersSchema.safeParse({
      ...baseCalc,
      hits: 0,
    })
    expect(result.success).toBe(false)
  })

  it('should reject 11 (above max)', () => {
    const result = calcParametersSchema.safeParse({
      ...baseCalc,
      hits: 11,
    })
    expect(result.success).toBe(false)
  })

  it('should reject a non-integer count', () => {
    const result = calcParametersSchema.safeParse({
      ...baseCalc,
      hits: 2.5,
    })
    expect(result.success).toBe(false)
  })
})

describe('calcParametersSchema doubled', () => {
  const baseCalc = {
    teraType: '',
    boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    status: '',
  }

  it('should accept true and keep it', () => {
    const result = calcParametersSchema.safeParse({ ...baseCalc, doubled: true })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.doubled).toBe(true)
  })

  it('should leave doubled absent when it is not given', () => {
    const result = calcParametersSchema.safeParse(baseCalc)
    expect(result.success).toBe(true)
    if (result.success) expect('doubled' in result.data).toBe(false)
  })

  it('should reject a non-boolean value', () => {
    const result = calcParametersSchema.safeParse({ ...baseCalc, doubled: 2 })
    expect(result.success).toBe(false)
  })
})

describe('calcParametersSchema timesHit', () => {
  const baseCalc = {
    teraType: '',
    boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    status: '',
  }

  it('should accept the bounds and keep the value', () => {
    for (const timesHit of [TIMES_HIT_MIN, TIMES_HIT_MAX]) {
      const result = calcParametersSchema.safeParse({ ...baseCalc, timesHit })
      expect(result.success).toBe(true)
      if (result.success) expect(result.data.timesHit).toBe(timesHit)
    }
  })

  it('should leave timesHit absent when it is not given', () => {
    const result = calcParametersSchema.safeParse(baseCalc)
    expect(result.success).toBe(true)
    if (result.success) expect('timesHit' in result.data).toBe(false)
  })

  it('should reject a value out of range or not an integer', () => {
    for (const timesHit of [TIMES_HIT_MIN - 1, TIMES_HIT_MAX + 1, 2.5]) {
      const result = calcParametersSchema.safeParse({ ...baseCalc, timesHit })
      expect(result.success).toBe(false)
    }
  })
})
