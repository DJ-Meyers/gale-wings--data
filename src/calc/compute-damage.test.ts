import { Pokemon, toID } from '@smogon/calc'
import { describe, expect, it } from 'vitest'

import type { CalcSide } from './compute-damage.js'
import type {
  CalcParameters,
  ChampionsPokemon,
  FieldConditions,
} from '../types/index.js'
import {
  CALC_COMPUTED_BP_MOVES,
  computeCurHp,
  computeDamage,
  shouldActivateAbility,
} from './compute-damage.js'
import { gen } from './gen.js'

const baseParams: CalcParameters = {
  move: '',
  teraType: '',
  boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
  status: '',
  isCrit: false,
  abilityOn: false,
  boostedStat: '',
}

const emptyField: FieldConditions = {}

const floette: ChampionsPokemon = {
  species: 'Floette-Eternal',
  nature: 'Modest',
  ability: 'Flower Veil',
  item: 'Leftovers',
  statPoints: { hp: 4, atk: 0, def: 0, spa: 32, spd: 0, spe: 24 },
  moves: [],
}

const incineroar: ChampionsPokemon = {
  species: 'Incineroar',
  nature: 'Careful',
  ability: 'Intimidate',
  item: 'Leftovers',
  statPoints: { hp: 30, atk: 3, def: 12, spa: 0, spd: 17, spe: 4 },
  moves: [],
}

const specialTorkoal: ChampionsPokemon = {
  species: 'Torkoal',
  nature: 'Quiet',
  ability: 'White Smoke',
  item: 'Charcoal',
  statPoints: { hp: 32, atk: 0, def: 2, spa: 32, spd: 0, spe: 0 },
  moves: [],
}

describe('computeDamage', () => {
  it('produces a non-null result for a valid attacker/defender/move', () => {
    const r = computeDamage(
      { pokemon: floette, params: baseParams },
      { pokemon: incineroar, params: baseParams },
      'Moonblast',
      emptyField,
    )
    expect(r).not.toBeNull()
    expect(r!.range[0]).toBeGreaterThan(0)
    expect(r!.range[1]).toBeGreaterThanOrEqual(r!.range[0])
    expect(r!.defenderMaxHp).toBeGreaterThan(0)
    expect(typeof r!.desc).toBe('string')
  })

  describe('moveType', () => {
    const mon = (
      species: ChampionsPokemon['species'],
      ability: string,
    ): ChampionsPokemon => ({
      species,
      nature: 'Modest',
      ability,
      item: 'Leftovers',
      statPoints: { hp: 0, atk: 0, def: 0, spa: 32, spd: 0, spe: 0 },
      moves: [],
    })
    const typeOf = (
      attacker: ChampionsPokemon,
      move: string,
      field: FieldConditions = emptyField,
      defender: ChampionsPokemon = incineroar,
    ) =>
      computeDamage(
        { pokemon: attacker, params: baseParams },
        { pokemon: defender, params: baseParams },
        move,
        field,
      )?.moveType

    it('is the dex type when nothing changes it', () => {
      expect(typeOf(floette, 'Moonblast')).toBe('Fairy')
    })

    it('follows an -ate ability', () => {
      expect(typeOf(mon('Sylveon', 'Pixilate'), 'Hyper Voice')).toBe('Fairy')
      expect(typeOf(mon('Sylveon', 'Cute Charm'), 'Hyper Voice')).toBe(
        'Normal',
      )
    })

    it('follows Weather Ball in weather', () => {
      const torkoal = mon('Torkoal', 'Drought')
      expect(typeOf(torkoal, 'Weather Ball', { weather: 'Sun' })).toBe('Fire')
      expect(typeOf(torkoal, 'Weather Ball')).toBe('Normal')
    })

    it.each([
      ['Electric', 'Electric'],
      ['Grassy', 'Grass'],
      ['Misty', 'Fairy'],
      ['Psychic', 'Psychic'],
    ] as const)(
      'follows Terrain Pulse in %s Terrain for a grounded attacker',
      (terrain, type) => {
        const sylveon = mon('Sylveon', 'Cute Charm')
        expect(typeOf(sylveon, 'Terrain Pulse', { terrain })).toBe(type)
      },
    )

    it('keeps Terrain Pulse Normal without terrain or when not grounded', () => {
      expect(typeOf(mon('Sylveon', 'Cute Charm'), 'Terrain Pulse')).toBe(
        'Normal',
      )
      // A Flying type is not grounded, so the terrain does not apply.
      const talonflame = mon('Talonflame', 'Flame Body')
      expect(
        typeOf(talonflame, 'Terrain Pulse', { terrain: 'Electric' }),
      ).toBe('Normal')
    })

    it('is set on an immune (no-damage) hit', () => {
      const gengar = mon('Gengar', 'Cursed Body')
      const r = computeDamage(
        { pokemon: mon('Sylveon', 'Cute Charm'), params: baseParams },
        { pokemon: gengar, params: baseParams },
        'Hyper Voice',
        emptyField,
      )
      expect(r!.range[1]).toBe(0)
      expect(r!.moveType).toBe('Normal')
    })
  })

  // @smogon/calc stops at the immunity check before it records the setup,
  // so computeDamage rebuilds it from a typeless run of the same calc.
  describe('desc on an immune hit', () => {
    const dondozo: ChampionsPokemon = {
      species: 'Dondozo',
      nature: 'Adamant',
      ability: 'Unaware',
      item: 'Leftovers',
      statPoints: { hp: 0, atk: 10, def: 0, spa: 0, spd: 0, spe: 0 },
      moves: [],
    }
    const plus2: CalcParameters = {
      ...baseParams,
      boosts: { ...baseParams.boosts, atk: 2 },
    }
    const target = (
      species: ChampionsPokemon['species'],
      ability: string,
    ): ChampionsPokemon => ({
      species,
      nature: 'Serious',
      ability,
      item: 'Leftovers',
      statPoints: { hp: 32, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      moves: [],
    })
    const hit = (defender: ChampionsPokemon) =>
      computeDamage(
        { pokemon: dondozo, params: plus2 },
        { pokemon: defender, params: baseParams },
        'Earthquake',
        { terrain: 'Grassy' },
      )!

    it('keeps the full setup for a type immunity', () => {
      // Grassy Terrain halves Earthquake only into a grounded target, so the
      // calc leaves it out for a Flying type.
      const r = hit(target('Corviknight', 'Pressure'))
      expect(r.range).toEqual([0, 0])
      expect(r.koChance).toBe('')
      expect(r.desc).toBe(
        '+2 76+ Atk Dondozo Earthquake vs. 252 HP / 0 Def Corviknight: 0-0 (0 - 0%)',
      )
    })

    it('keeps the full setup for an ability immunity', () => {
      const r = hit(target('Rotom-Wash', 'Levitate'))
      expect(r.range).toEqual([0, 0])
      expect(r.desc).toMatch(
        /^\+2 76\+ Atk Dondozo Earthquake vs\. 252 HP \/ 0 Def .*Rotom-Wash.*: 0-0 \(0 - 0%\)$/,
      )
    })
  })

  it('returns null for an unknown species', () => {
    // species is intentionally invalid; the schema literal union won't
    // accept it, so cast through unknown to bypass the type narrowing.
    const fake = {
      ...incineroar,
      species: 'Pikachuuuu',
    } as unknown as ChampionsPokemon
    const r = computeDamage(
      { pokemon: fake, params: baseParams },
      { pokemon: incineroar, params: baseParams },
      'Moonblast',
      emptyField,
    )
    expect(r).toBeNull()
  })

  it('returns null for an unknown move', () => {
    const r = computeDamage(
      { pokemon: floette, params: baseParams },
      { pokemon: incineroar, params: baseParams },
      'Notamoveatall',
      emptyField,
    )
    expect(r).toBeNull()
  })

  it('routes attacker isCrit into Move construction — crit deals ≥ non-crit', () => {
    const noCrit = computeDamage(
      { pokemon: floette, params: baseParams },
      { pokemon: incineroar, params: baseParams },
      'Moonblast',
      emptyField,
    )
    const crit = computeDamage(
      { pokemon: floette, params: { ...baseParams, isCrit: true } },
      { pokemon: incineroar, params: baseParams },
      'Moonblast',
      emptyField,
    )
    expect(crit).not.toBeNull()
    expect(noCrit).not.toBeNull()
    expect(crit!.range[1]).toBeGreaterThan(noCrit!.range[1])
  })

  it('hardcodes gameType: Doubles — same calc still works under doubles spread reduction', () => {
    const r = computeDamage(
      { pokemon: floette, params: baseParams },
      { pokemon: incineroar, params: baseParams },
      'Dazzling Gleam',
      emptyField,
    )
    expect(r).not.toBeNull()
    expect(r!.range[0]).toBeGreaterThan(0)
  })

  it('isSingleTarget removes the spread modifier on a spread move', () => {
    const spread = computeDamage(
      { pokemon: floette, params: baseParams },
      { pokemon: incineroar, params: baseParams },
      'Dazzling Gleam',
      emptyField,
    )
    const single = computeDamage(
      { pokemon: floette, params: baseParams },
      { pokemon: incineroar, params: baseParams },
      'Dazzling Gleam',
      emptyField,
      { isSingleTarget: true },
    )
    expect(spread).not.toBeNull()
    expect(single).not.toBeNull()
    // Spread modifier is 0.75× in doubles, so removing it should bump damage.
    expect(single!.range[1]).toBeGreaterThan(spread!.range[1])
  })

  it('scales Last Respects damage with conditions.alliesFainted', () => {
    const none = computeDamage(
      { pokemon: floette, params: baseParams, conditions: { alliesFainted: 0 } },
      { pokemon: incineroar, params: baseParams },
      'Last Respects',
      emptyField,
    )
    const three = computeDamage(
      { pokemon: floette, params: baseParams, conditions: { alliesFainted: 3 } },
      { pokemon: incineroar, params: baseParams },
      'Last Respects',
      emptyField,
    )
    expect(none).not.toBeNull()
    expect(three).not.toBeNull()
    // 50 BP → 200 BP is a 4× base-power jump, so damage rises sharply.
    expect(three!.range[1]).toBeGreaterThan(none!.range[1] * 3)
  })

  // @smogon/calc writes "(N BP)" only for the base powers it computes itself.
  // computeDamage puts an overridden one in the same place.
  describe('base power in desc', () => {
    const lastRespects = (alliesFainted: number) =>
      computeDamage(
        { pokemon: floette, params: baseParams, conditions: { alliesFainted } },
        { pokemon: incineroar, params: baseParams },
        'Last Respects',
        emptyField,
      )!.desc

    it('puts an overridden base power after the move name', () => {
      expect(lastRespects(3)).toMatch(
        /Floette-Eternal Last Respects \(200 BP\) vs\. /,
      )
      expect(lastRespects(0)).toMatch(/Last Respects \(50 BP\) vs\. /)
    })

    it('covers Rage Fist and a doubled move', () => {
      const desc = (move: string, conditions: object) =>
        computeDamage(
          { pokemon: floette, params: baseParams, conditions },
          { pokemon: incineroar, params: baseParams },
          move,
          emptyField,
        )!.desc
      expect(desc('Rage Fist', { timesHit: 2 })).toMatch(
        /Rage Fist \(150 BP\) vs\. /,
      )
      expect(desc('Temper Flare', { doubled: true })).toMatch(
        /Temper Flare \(150 BP\) vs\. /,
      )
      // Not doubled: no override, so no base power in desc.
      expect(desc('Temper Flare', {})).not.toMatch(/BP\)/)
    })

    it('keeps the base power that the calc computes itself', () => {
      const r = computeDamage(
        { pokemon: incineroar, params: baseParams },
        { pokemon: floette, params: baseParams },
        'Heavy Slam',
        emptyField,
      )!
      expect(r.desc.match(/\(\d+ BP\)/g)).toHaveLength(1)
    })

    it('adds the base power on an immune hit too', () => {
      // Last Respects is a Ghost move, so a Normal type is immune.
      const snorlax: ChampionsPokemon = {
        ...incineroar,
        species: 'Snorlax',
        ability: 'Thick Fat',
      }
      const r = computeDamage(
        { pokemon: floette, params: baseParams, conditions: { alliesFainted: 1 } },
        { pokemon: snorlax, params: baseParams },
        'Last Respects',
        emptyField,
      )!
      expect(r.range).toEqual([0, 0])
      expect(r.desc).toMatch(/Last Respects \(100 BP\) vs\. .*: 0-0 \(0 - 0%\)$/)
    })
  })

  it('doubles Temper Flare damage when the previous move failed', () => {
    const normal = computeDamage(
      { pokemon: floette, params: baseParams },
      { pokemon: incineroar, params: baseParams },
      'Temper Flare',
      emptyField,
    )
    const doubled = computeDamage(
      { pokemon: floette, params: baseParams, conditions: { doubled: true } },
      { pokemon: incineroar, params: baseParams },
      'Temper Flare',
      emptyField,
    )
    expect(normal).not.toBeNull()
    expect(doubled).not.toBeNull()
    expect(doubled!.range[1]).toBeGreaterThan(normal!.range[1])
  })

  it('routes alliesFainted into Supreme Overlord — more fallen allies hit harder', () => {
    // Supreme Overlord boosts every move ~10% per fallen ally; the app feeds
    // it through the native Pokemon.alliesFainted path (not overrides).
    const overlord = {
      ...incineroar,
      species: 'Kingambit',
      ability: 'Supreme Overlord',
    } as unknown as ChampionsPokemon
    const noAllies = computeDamage(
      { pokemon: overlord, params: baseParams, conditions: { alliesFainted: 0 } },
      { pokemon: incineroar, params: baseParams },
      'Iron Head',
      emptyField,
    )
    const threeAllies = computeDamage(
      { pokemon: overlord, params: baseParams, conditions: { alliesFainted: 3 } },
      { pokemon: incineroar, params: baseParams },
      'Iron Head',
      emptyField,
    )
    expect(noAllies).not.toBeNull()
    expect(threeAllies).not.toBeNull()
    expect(threeAllies!.range[1]).toBeGreaterThan(noAllies!.range[1])
  })

  it('isSingleTarget is a no-op for non-spread moves', () => {
    const normal = computeDamage(
      { pokemon: floette, params: baseParams },
      { pokemon: incineroar, params: baseParams },
      'Moonblast',
      emptyField,
    )
    const flagged = computeDamage(
      { pokemon: floette, params: baseParams },
      { pokemon: incineroar, params: baseParams },
      'Moonblast',
      emptyField,
      { isSingleTarget: true },
    )
    expect(normal).not.toBeNull()
    expect(flagged).not.toBeNull()
    expect(flagged!.range).toEqual(normal!.range)
  })

  it('applies conditions.basePowerOverride to a named move (the 150BP repro)', () => {
    // Last Respects sits at a native 50 BP; the override forces 150.
    const native = computeDamage(
      { pokemon: floette, params: baseParams },
      { pokemon: incineroar, params: baseParams },
      'Last Respects',
      emptyField,
    )
    const overridden = computeDamage(
      {
        pokemon: floette,
        params: baseParams,
        conditions: { basePowerOverride: 150 },
      },
      { pokemon: incineroar, params: baseParams },
      'Last Respects',
      emptyField,
    )
    expect(native).not.toBeNull()
    expect(overridden).not.toBeNull()
    // 50 → 150 BP triples the base power, so damage rises well above the native.
    expect(overridden!.range[1]).toBeGreaterThan(native!.range[1] * 2)
  })

  it('conditions.basePowerOverride beats the move-specific formula', () => {
    // alliesFainted would push Last Respects to 200 BP, but the explicit
    // override wins, so this matches the plain 150BP result rather than 200.
    const overrideOnly = computeDamage(
      {
        pokemon: floette,
        params: baseParams,
        conditions: { basePowerOverride: 150 },
      },
      { pokemon: incineroar, params: baseParams },
      'Last Respects',
      emptyField,
    )
    const overrideWithAllies = computeDamage(
      {
        pokemon: floette,
        params: baseParams,
        conditions: { basePowerOverride: 150, alliesFainted: 3 },
      },
      { pokemon: incineroar, params: baseParams },
      'Last Respects',
      emptyField,
    )
    expect(overrideOnly).not.toBeNull()
    expect(overrideWithAllies).not.toBeNull()
    expect(overrideWithAllies!.range).toEqual(overrideOnly!.range)
  })

  describe('basePowerOverride on a move the calc computes itself', () => {
    const eruption = (conditions: CalcSide['conditions']) =>
      computeDamage(
        { pokemon: specialTorkoal, params: baseParams, conditions },
        { pokemon: incineroar, params: baseParams },
        'Eruption',
        emptyField,
      )

    it('uses the override, not the HP formula (the 75BP Eruption repro)', () => {
      // At full HP the calc gives Eruption 150 BP. At 50% HP it gives 75 BP,
      // so a 75 BP override at full HP must deal the same damage as that.
      const native = eruption({})
      const overridden = eruption({ basePowerOverride: 75 })
      const halfHp = eruption({ hpPercent: 50 })
      expect(native).not.toBeNull()
      expect(overridden).not.toBeNull()
      expect(overridden!.range).toEqual(halfHp!.range)
      expect(overridden!.range[1]).toBeLessThan(native!.range[1])
    })

    it('shows the override once in desc, after the real move name', () => {
      const r = eruption({ basePowerOverride: 75 })
      expect(r!.desc).toMatch(/Torkoal Eruption \(75 BP\) vs\. /)
      expect(r!.desc.match(/\(\d+ BP\)/g)).toHaveLength(1)
    })

    it('uses the override for a weight-based move (Low Kick)', () => {
      const lowKick = (conditions: CalcSide['conditions']) =>
        computeDamage(
          { pokemon: incineroar, params: baseParams, conditions },
          { pokemon: incineroar, params: baseParams },
          'Low Kick',
          emptyField,
        )
      // Incineroar weighs 83 kg, so the calc gives Low Kick 80 BP.
      expect(lowKick({ basePowerOverride: 80 })!.range).toEqual(
        lowKick({})!.range,
      )
      expect(lowKick({ basePowerOverride: 120 })!.range[1]).toBeGreaterThan(
        lowKick({})!.range[1],
      )
    })

    it('lists only real move names', () => {
      for (const name of CALC_COMPUTED_BP_MOVES) {
        expect(gen.moves.get(toID(name))?.name).toBe(name)
      }
    })
  })

  it('routes conditions.hits into Move — more hits deal more damage', () => {
    // Icicle Spear hits 2–5 times; pinning more hits raises total damage.
    const twoHits = computeDamage(
      { pokemon: floette, params: baseParams, conditions: { hits: 2 } },
      { pokemon: incineroar, params: baseParams },
      'Icicle Spear',
      emptyField,
    )
    const fiveHits = computeDamage(
      { pokemon: floette, params: baseParams, conditions: { hits: 5 } },
      { pokemon: incineroar, params: baseParams },
      'Icicle Spear',
      emptyField,
    )
    expect(twoHits).not.toBeNull()
    expect(fiveHits).not.toBeNull()
    expect(fiveHits!.range[1]).toBeGreaterThan(twoHits!.range[1])
  })

  // Defender HP affects KO chance, not the damage range itself.
  // `100/177` parsed = `currentHp: 100`. Verify the calc sees it.
  it('routes parsed currentHp into the defender Pokemon for KO math', () => {
    const fullHp = computeDamage(
      { pokemon: floette, params: { ...baseParams, move: 'Moonblast' } },
      { pokemon: incineroar, params: baseParams },
      'Moonblast',
      emptyField,
    )
    const lowHp = computeDamage(
      { pokemon: floette, params: { ...baseParams, move: 'Moonblast' } },
      {
        pokemon: incineroar,
        params: baseParams,
        conditions: { currentHp: 1 },
      },
      'Moonblast',
      emptyField,
    )
    expect(fullHp).not.toBeNull()
    expect(lowHp).not.toBeNull()
    // Same damage range either way (calc roll doesn't depend on cur HP).
    expect(lowHp!.range).toEqual(fullHp!.range)
    // KO chance shifts: full HP is unlikely to be OHKO; 1 HP is guaranteed.
    expect(lowHp!.koChance).not.toBe(fullHp!.koChance)
  })
})

describe('computeCurHp', () => {
  // Build a Pokemon to read maxHP from; the spread doesn't matter much for
  // the formula tests, just that maxHP is a known value to project against.
  const mk = () =>
    new Pokemon(gen, 'Incineroar', {
      level: 50,
      nature: 'Careful',
      evs: { hp: 120, atk: 12, def: 48, spd: 68, spe: 16 },
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
    })

  it('returns undefined when no HP state is set', () => {
    expect(computeCurHp(mk(), undefined)).toBeUndefined()
    expect(computeCurHp(mk(), {})).toBeUndefined()
  })

  it('passes currentHp through verbatim when set', () => {
    expect(computeCurHp(mk(), { currentHp: 50 })).toBe(50)
  })

  it('clamps currentHp to the constructed maxHP', () => {
    const p = mk()
    expect(computeCurHp(p, { currentHp: p.maxHP() + 100 })).toBe(p.maxHP())
  })

  it('clamps currentHp to 0 when negative', () => {
    expect(computeCurHp(mk(), { currentHp: -5 })).toBe(0)
  })

  it('computes from hpPercent + the constructed maxHP when currentHp absent', () => {
    const p = mk()
    expect(computeCurHp(p, { hpPercent: 50 })).toBe(Math.round(p.maxHP() / 2))
    expect(computeCurHp(p, { hpPercent: 100 })).toBe(p.maxHP())
    expect(computeCurHp(p, { hpPercent: 0 })).toBe(0)
  })

  it('prefers currentHp over hpPercent when both are set', () => {
    // Fraction form populates both currentHp and hpPercent; currentHp wins.
    expect(computeCurHp(mk(), { currentHp: 33, hpPercent: 50 })).toBe(33)
  })
})

describe('shouldActivateAbility', () => {
  it('returns true when params.abilityOn is true', () => {
    expect(
      shouldActivateAbility(
        incineroar,
        { ...baseParams, abilityOn: true },
        emptyField,
      ),
    ).toBe(true)
  })

  it('activates Protosynthesis in Sun', () => {
    // Flutter Mane is the canonical Protosynthesis user but isn't in the
    // current Champions regulation's species literal — cast through
    // unknown so the type narrowing doesn't reject it.
    const flutterMane = {
      species: 'Flutter Mane',
      nature: 'Timid',
      ability: 'Protosynthesis',
      item: 'Leftovers',
      statPoints: { hp: 4, atk: 0, def: 0, spa: 32, spd: 0, spe: 24 },
      moves: [],
    } as unknown as ChampionsPokemon
    expect(
      shouldActivateAbility(flutterMane, baseParams, { weather: 'Sun' }),
    ).toBe(true)
  })

  it('does NOT activate Protosynthesis outside Sun (Booster Energy disabled — see compute-damage.ts note)', () => {
    const flutterMane = {
      species: 'Flutter Mane',
      nature: 'Timid',
      ability: 'Protosynthesis',
      item: 'Leftovers',
      statPoints: { hp: 4, atk: 0, def: 0, spa: 32, spd: 0, spe: 24 },
      moves: [],
    } as unknown as ChampionsPokemon
    expect(shouldActivateAbility(flutterMane, baseParams, emptyField)).toBe(
      false,
    )
  })

  it('activates Quark Drive on Electric terrain', () => {
    // Iron Hands is the canonical Quark Drive user but isn't in the
    // current Champions regulation's species literal — cast through
    // unknown so the type narrowing doesn't reject it.
    const ironHands = {
      species: 'Iron Hands',
      nature: 'Adamant',
      ability: 'Quark Drive',
      item: 'Leftovers',
      statPoints: { hp: 16, atk: 32, def: 4, spa: 0, spd: 8, spe: 0 },
      moves: [],
    } as unknown as ChampionsPokemon
    expect(
      shouldActivateAbility(ironHands, baseParams, { terrain: 'Electric' }),
    ).toBe(true)
  })

  it('respects abilityOverride for Paradox detection (Skill Swap / Trace)', () => {
    expect(
      shouldActivateAbility(
        incineroar,
        { ...baseParams, abilityOverride: 'Protosynthesis' },
        { weather: 'Sun' },
      ),
    ).toBe(true)
  })
})

describe('computeDamage — @smogon/calc 0.12.0', () => {
  const mon = (
    species: ChampionsPokemon['species'],
    ability: string,
    item: ChampionsPokemon['item'],
    statPoints: ChampionsPokemon['statPoints'],
    nature: ChampionsPokemon['nature'] = 'Serious',
  ): ChampionsPokemon => ({ species, nature, ability, item, statPoints, moves: [] })

  const noSp = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }
  const garchomp = mon('Garchomp', 'Rough Skin', 'Leftovers', {
    ...noSp,
    atk: 32,
  })

  // 0.12.0 implements Aura Guard (Lucario-Mega-Z): contact moves deal half
  // damage. On 0.11.0 the ability was unknown and had no effect.
  it('halves contact damage into Aura Guard', () => {
    const lucarioZ = (ability: string): ChampionsPokemon =>
      mon('Lucario-Mega-Z', ability, 'Lucarionite Z', noSp)
    const hit = (ability: string, move: string) =>
      computeDamage(
        { pokemon: garchomp, params: baseParams },
        { pokemon: lucarioZ(ability), params: baseParams },
        move,
        emptyField,
        { isSingleTarget: true },
      )!
    const guarded = hit('Aura Guard', 'Dragon Claw')
    const unguarded = hit('Inner Focus', 'Dragon Claw')
    expect(guarded.range[1]).toBeLessThan(unguarded.range[1])
    expect(guarded.range[1] / unguarded.range[1]).toBeCloseTo(0.5, 1)
    // Earthquake makes no contact, so Aura Guard changes nothing.
    expect(hit('Aura Guard', 'Earthquake').range).toEqual(
      hit('Inner Focus', 'Earthquake').range,
    )
  })

  // The Regulation M-D Megas are missing from the calc's bundled species
  // data; speciesOverride supplies them from the Champions dex.
  it.each([
    ['Heatran-Mega', 'Water Compaction', 'Heatranite', 'Heat Wave'],
    ['Latias-Mega', 'Levitate', 'Latiasite', 'Dragon Pulse'],
    ['Latios-Mega', 'Levitate', 'Latiosite', 'Dragon Pulse'],
    ['Tatsugiri-Curly-Mega', 'Special Order', 'Tatsugirinite', 'Muddy Water'],
  ] as const)('computes damage for the M-D Mega %s', (species, ability, item, move) => {
    const r = computeDamage(
      { pokemon: mon(species, ability, item, { ...noSp, spa: 32 }), params: baseParams },
      { pokemon: incineroar, params: baseParams },
      move,
      emptyField,
    )
    expect(r).not.toBeNull()
    expect(r!.range[0]).toBeGreaterThan(0)
  })

  // KNOWN ISSUES on 0.12.0. Upstream smogon/damage-calc fixed both after the
  // 0.12.0 release (Support Champions M-D, #866). These tests pin the current
  // behavior on purpose: when a calc release changes it, they fail, and the
  // README "Known issues" entry (and the "+1 MTatsu" workaround) must go.
  describe('known issues (remove when @smogon/calc ships Champions M-D)', () => {
    const megaTatsu = (ability: string): ChampionsPokemon =>
      mon('Tatsugiri-Curly-Mega', ability, 'Tatsugirinite', { ...noSp, spa: 32 })
    const muddyWater = (ability: string, spa: number) =>
      computeDamage(
        {
          pokemon: megaTatsu(ability),
          params: { ...baseParams, boosts: { ...baseParams.boosts, spa } },
        },
        { pokemon: incineroar, params: baseParams },
        'Muddy Water',
        emptyField,
      )!

    it('does NOT apply the Special Order +1 Sp. Atk; a typed +1 is the workaround', () => {
      // The ability alone changes nothing…
      expect(muddyWater('Special Order', 0).range).toEqual(
        muddyWater('Commander', 0).range,
      )
      // …and the manual boost ("+1 MTatsu Muddy Water") gives the real number.
      expect(muddyWater('Special Order', 1).range[1]).toBeGreaterThan(
        muddyWater('Special Order', 0).range[1],
      )
    })

    it('uses the old 1.5x Toxic Boost multiplier (Champions v1.3.0 made it 2.0x)', () => {
      const zangoose = (ability: string): ChampionsPokemon =>
        mon('Zangoose', ability, 'Toxic Orb', { ...noSp, atk: 32 })
      const closeCombat = (ability: string) =>
        computeDamage(
          { pokemon: zangoose(ability), params: { ...baseParams, status: 'tox' } },
          { pokemon: incineroar, params: baseParams },
          'Close Combat',
          emptyField,
        )!
      const ratio =
        closeCombat('Toxic Boost').range[1] / closeCombat('Immunity').range[1]
      expect(ratio).toBeGreaterThan(1.45)
      expect(ratio).toBeLessThan(1.55)
    })
  })
})
