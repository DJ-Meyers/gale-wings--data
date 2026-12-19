import { Field, Move, type Pokemon, calculate, toID } from '@smogon/calc'

import type { PokemonType } from '../constants/types.js'
import type {
  CalcParameters,
  ChampionsPokemon,
  FieldConditions,
} from '../types/index.js'
import { toCalcPokemon } from './champions-pokemon.js'
import { gen, hasSpecies, toSmogonName } from './gen.js'
import { isSpreadMove } from './is-spread-move.js'
import { conditionalBasePower, type MoveConditions } from './move-conditions.js'

// One side of a damage calc: the Pokémon row plus the per-side scenario
// parameters (tera, boosts, status, isCrit, etc.). `conditions` carries
// per-side state seeded by the parser or per-side toggles: history-dependent
// variable-power (`alliesFainted`, `hits`) plus HP-quantity (`hpPercent`,
// `currentHp`, `maxHp`). Read on BOTH sides — defender HP feeds the calc's
// KO chance, attacker HP feeds Reversal/Flail/Eruption-style base power.
export type CalcSide = {
  pokemon: ChampionsPokemon
  params: CalcParameters
  conditions?: MoveConditions
}

// Convert parsed HP-quantity state into a raw current-HP value for
// @smogon/calc. Fraction form (`100/177`) populates `currentHp` and we hand
// it through verbatim, clamped to the constructed Pokemon's max. Percent
// form (`85%`) populates only `hpPercent`; we compute curHP from the local
// max so rounding stays consistent with the displayed spread. Returns
// undefined when no HP state is set (calc defaults curHP = maxHP).
export const computeCurHp = (
  pokemon: Pokemon,
  conditions: MoveConditions | undefined,
): number | undefined => {
  const max = pokemon.maxHP()
  if (conditions?.currentHp !== undefined) {
    return Math.max(0, Math.min(conditions.currentHp, max))
  }
  if (conditions?.hpPercent !== undefined) {
    const raw = Math.round((max * conditions.hpPercent) / 100)
    return Math.max(0, Math.min(raw, max))
  }
  return undefined
}

// Start of the damage section in desc(): ": 56-68 (".
const DAMAGE_SECTION = /: \d+-\d+ \(/

// The desc() for an immune hit, in the usual shape with zero damage:
//   "+2 76+ Atk Dondozo Earthquake vs. 252 HP / 0 Def Corviknight: 0-0 (0 - 0%)"
// @smogon/calc stops at the immunity check, before it records boosts,
// investment, items, abilities, and field, so its own text has none of them.
// We run the calc again with a typeless ('???') move, which every type takes
// neutral damage from, and keep only the setup of that text. If the second
// run is still immune (a type change such as Weather Ball or Liquid Voice
// sets the type again), the desc stays empty, as before.
const immuneDesc = (calcTypeless: () => ReturnType<typeof calculate>) => {
  const typeless = calcTypeless()
  if (typeless.range()[1] === 0) return ''
  const desc = typeless.desc()
  const damageStart = desc.search(DAMAGE_SECTION)
  if (damageStart === -1) return ''
  return `${desc.slice(0, damageStart)}: 0-0 (0 - 0%)`
}

// Puts an overridden base power into desc, directly after the move name, in
// the calc's own format: "Basculegion Last Respects (200 BP) vs. …".
// @smogon/calc writes "(N BP)" itself only for the moves it computes (Heavy
// Slam, Stored Power, …). It takes overrides.basePower as the move's normal
// base power and leaves it out, so a Last Respects or Rage Fist desc did not
// show the value that set its damage.
const withMoveBP = (
  desc: string,
  moveName: string,
  basePower: number | undefined,
): string => {
  if (basePower === undefined || !desc) return desc
  const vs = desc.indexOf(' vs. ')
  const head = vs === -1 ? desc : desc.slice(0, vs)
  const nameAt = head.lastIndexOf(` ${moveName}`)
  if (nameAt === -1) return desc
  const insertAt = nameAt + 1 + moveName.length
  const rest = desc.slice(insertAt)
  // The calc already wrote a base power: keep its value.
  if (/^ \(\d+ BP/.test(rest)) return desc
  return `${desc.slice(0, insertAt)} (${basePower} BP)${rest}`
}

// Moves whose base power @smogon/calc computes from battle state (HP, speed,
// weight, boosts, the hit number, …) in its base-power switch. The switch
// selects the case by `move.name`, and these cases do not read `move.bp`, so
// overrides.basePower alone has no effect on them: "75BP Eruption" stayed at
// the HP-based 150. The other cases (Payback, Hex, Weather Ball, …) start
// from `move.bp`, so the override works for them without this list.
// Source: calculateBasePowerSMSSSV in @smogon/calc/dist/mechanics/gen789.js
// (0.12.0). Examine the list again when the calc dependency changes.
export const CALC_COMPUTED_BP_MOVES: ReadonlySet<string> = new Set([
  'Crush Grip',
  'Dragon Energy',
  'Electro Ball',
  'Eruption',
  'Flail',
  'Fling',
  'Grass Knot',
  'Gyro Ball',
  'Hard Press',
  'Heat Crash',
  'Heavy Slam',
  'Low Kick',
  'Natural Gift',
  'Nature Power',
  'Power Trip',
  'Punishment',
  'Reversal',
  'Stored Power',
  'Tera Blast',
  'Triple Axel',
  'Triple Kick',
  'Water Shuriken',
  'Water Spout',
  'Wring Out',
])

export type DamageCalcResult = {
  desc: string
  range: [number, number]
  koChance: string
  defenderMaxHp: number
  // The type the move had when it hit, after the calc applied type changes:
  // Weather Ball in weather, -ate abilities, Normalize, Liquid Voice, Tera
  // Blast, and more. Undefined only for the calc's typeless '???'.
  moveType: PokemonType | undefined
}

// Paradox abilities (Protosynthesis, Quark Drive) activate from weather
// or terrain. Callers don't toggle abilityOn themselves — this derives it.
//
// Booster Energy is the canonical third trigger for both abilities,
// but it isn't in the current Champions regulation's `legalItems` list
// (vgc-2026-m-a). When it returns, also re-enable the commented checks
// below — the rest of the wiring stays identical.
export const shouldActivateAbility = (
  pokemon: ChampionsPokemon,
  params: CalcParameters,
  field: FieldConditions,
): boolean => {
  if (params.abilityOn) return true
  const ability = params.abilityOverride ?? pokemon.ability
  if (
    ability === 'Protosynthesis' &&
    field.weather === 'Sun'
    // || pokemon.item === 'Booster Energy'   // re-enable when item returns to legalItems
  )
    return true
  if (
    ability === 'Quark Drive' &&
    field.terrain === 'Electric'
    // || pokemon.item === 'Booster Energy'   // re-enable when item returns to legalItems
  )
    return true
  return false
}

// Wrapper around @smogon/calc's calculate.
// - Takes per-side Pokémon + calc parameters.
// - Routes attacker isCrit into Move construction.
// - Defaults boostedStat to 'auto' when Paradox is active and no
//   explicit pick was made.
// - Hardcodes gameType: 'Doubles'.
// - Returns null on any unknown species / move / calc error.
export type ComputeDamageOptions = {
  // When true and the move is a spread move (allAdjacent / allAdjacentFoes),
  // override the move target to 'normal' so @smogon/calc skips the 0.75×
  // spread modifier — i.e. the result for "what if this Heat Wave only hit
  // one Pokémon".
  isSingleTarget?: boolean
}

export const computeDamage = (
  attacker: CalcSide,
  defender: CalcSide,
  moveName: string,
  field: FieldConditions,
  options: ComputeDamageOptions = {},
): DamageCalcResult | null => {
  try {
    if (!hasSpecies(toSmogonName(attacker.pokemon.species))) return null
    if (!hasSpecies(toSmogonName(defender.pokemon.species))) return null
    const moveData = gen.moves.get(toID(moveName))
    if (!moveData) return null

    const atkAbilityOn = shouldActivateAbility(
      attacker.pokemon,
      attacker.params,
      field,
    )
    const defAbilityOn = shouldActivateAbility(
      defender.pokemon,
      defender.params,
      field,
    )

    const atkParams: CalcParameters = {
      ...attacker.params,
      abilityOn: atkAbilityOn,
      boostedStat: atkAbilityOn
        ? attacker.params.boostedStat || 'auto'
        : '',
    }
    const defParams: CalcParameters = {
      ...defender.params,
      abilityOn: defAbilityOn,
      boostedStat: defAbilityOn
        ? defender.params.boostedStat || 'auto'
        : '',
    }

    const conditions = attacker.conditions ?? {}
    const atkPoke = toCalcPokemon(
      attacker.pokemon,
      atkParams,
      conditions.alliesFainted,
    )
    const defPoke = toCalcPokemon(defender.pokemon, defParams)

    // HP-quantity state from parsed `100/177` / `85%` tokens (or a future
    // manual HP slider) shifts the calc's KO math and HP-scaling base power
    // for both sides. @smogon/calc exposes `originalCurHP` as the per-side
    // current-HP knob; setting it post-construction is the cheapest path
    // (avoids reconstructing the Pokemon just to override curHP).
    const atkCurHp = computeCurHp(atkPoke, attacker.conditions)
    if (atkCurHp !== undefined) atkPoke.originalCurHP = atkCurHp
    const defCurHp = computeCurHp(defPoke, defender.conditions)
    if (defCurHp !== undefined) defPoke.originalCurHP = defCurHp

    // History-dependent moves (Last Respects, Rage Fist, …) aren't in the
    // calc's base-power switch, so drive them through overrides.basePower; it's
    // the pre-modifier base, so STAB/items/BP-mods still chain on top.
    const basePower = conditionalBasePower(moveName, conditions)
    const spreadOverride =
      options.isSingleTarget && isSpreadMove(moveName)
        ? ({ target: 'normal' } as const)
        : undefined
    // For a move in CALC_COMPUTED_BP_MOVES, a forced base power also renames
    // the move, so the calc's switch does not find a case for it and uses
    // `move.bp`. The new name is the one that desc shows ("Torkoal Eruption
    // (75 BP) vs. …"). The calc reads the type changes of Weather Ball and
    // Terrain Pulse from `originalName`, which keeps the real name.
    const computedBpName =
      basePower !== undefined && CALC_COMPUTED_BP_MOVES.has(moveData.name)
        ? `${moveData.name} (${basePower} BP)`
        : undefined
    const overrides =
      basePower !== undefined
        ? {
            ...spreadOverride,
            basePower,
            ...(computedBpName && {
              name: computedBpName as typeof moveData.name,
            }),
          }
        : spreadOverride

    const makeMove = (extraOverrides?: { type: '???' }) =>
      new Move(gen, moveName, {
        isCrit: attacker.params.isCrit || undefined,
        overrides: { ...overrides, ...extraOverrides },
        // `hits` from a `5 hits` token overrides the move's native multi-hit
        // roll; absent leaves @smogon/calc to pick its own (random) count.
        ...(conditions.hits !== undefined && { hits: conditions.hits }),
      })
    const move = makeMove()

    const calcField = new Field({
      gameType: 'Doubles',
      weather: field.weather,
      terrain: field.terrain,
      isGravity: field.isGravity,
      isMagicRoom: field.isMagicRoom,
      isWonderRoom: field.isWonderRoom,
      isBeadsOfRuin: field.isBeadsOfRuin,
      isSwordOfRuin: field.isSwordOfRuin,
      isTabletsOfRuin: field.isTabletsOfRuin,
      isVesselOfRuin: field.isVesselOfRuin,
      attackerSide: field.attackerSide,
      defenderSide: field.defenderSide,
    })

    const result = calculate(gen, atkPoke, defPoke, move, calcField)
    const range = result.range() as [number, number]
    const defenderMaxHp = defPoke.maxHP()
    // calculate() runs on a copy of the move and writes the final type to
    // that copy, which the result keeps. The input `move` keeps its dex type.
    const finalType = result.move.type
    const moveType = finalType === '???' ? undefined : finalType

    // Immunities (no-damage hits) make @smogon/calc's desc() and kochance()
    // throw, so short-circuit before calling them.
    if (range[1] === 0) {
      return {
        desc: withMoveBP(
          immuneDesc(() =>
            calculate(
              gen,
              atkPoke,
              defPoke,
              makeMove({ type: '???' }),
              calcField,
            ),
          ),
          moveData.name,
          basePower,
        ),
        range,
        koChance: '',
        defenderMaxHp,
        moveType,
      }
    }

    return {
      desc: withMoveBP(result.desc(), moveData.name, basePower),
      range,
      koChance: result.kochance()?.text ?? '',
      defenderMaxHp,
      moveType,
    }
  } catch {
    return null
  }
}
