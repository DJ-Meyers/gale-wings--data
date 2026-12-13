import { Generations, toID } from '@smogon/calc'
import type { ID, Item, Specie } from '@smogon/calc/dist/data/interface'

import { MEGA_STONE_HOLDERS, SPECIES_OVERRIDES } from './overrides.generated.js'

export const gen = Generations.get(9)

// @smogon/calc's gen789 base-power code reads `gen.items.get(defender.item).megaEvolves`
// without a null guard, so any defender holding a Champions-only mega stone
// (Floettite, Drampanite, ...) crashes the calc for every move. Wrap the
// lookup so unknown items resolve to a synthetic Item from the generated
// MEGA_STONE_HOLDERS table. (This module must not import ../dex: see
// scripts/build-calc-overrides.ts.)
//
// megaEvolves carries the substring @smogon/calc expects defender.name to
// include for the Knock Off resistance check (e.g. 'Charizard' for
// 'Charizard-Mega-Y'). For Champions megas the holder is the base species
// itself ('Floette-Eternal', 'Clefable', ...), so the first dash-separated
// token of the holder name reliably matches the '-Mega' defender.
const megaStoneNamesById = new Map(
  Object.keys(MEGA_STONE_HOLDERS).map((name) => [toID(name), name]),
)
const speciesOverridesById = new Map(
  Object.entries(SPECIES_OVERRIDES).map(([name, specie]) => [toID(name), specie]),
)

const originalItemsGet = gen.items.get.bind(gen.items)
gen.items.get = (id: ID): Item | undefined => {
  const hit = originalItemsGet(id)
  if (hit) return hit
  const name = megaStoneNamesById.get(id)
  if (!name) return undefined
  return {
    kind: 'Item',
    id: toID(name) as ID,
    name,
    megaEvolves: MEGA_STONE_HOLDERS[name]?.split('-')[0],
  } as unknown as Item
}

// Display-name aliases the client uses for compactness.
// Maps client display name → @smogon/calc canonical species name.
const DISPLAY_NAME_TO_SMOGON: Record<string, string> = {
  'Basculin-Blue': 'Basculin-Blue-Striped',
  'Basculin-White': 'Basculin-White-Striped',
  'Urshifu-Rapid': 'Urshifu-Rapid-Strike',
  'Urshifu-Single': 'Urshifu',
}

const SMOGON_TO_DISPLAY: Record<string, string> = Object.fromEntries(
  Object.entries(DISPLAY_NAME_TO_SMOGON)
    .filter(([display, smogon]) => display !== smogon)
    .map(([display, smogon]) => [smogon, display]),
)

export const toSmogonName = (displayName: string): string =>
  DISPLAY_NAME_TO_SMOGON[displayName] ?? displayName

export const toDisplayName = (smogonName: string): string =>
  SMOGON_TO_DISPLAY[smogonName] ?? smogonName

// @smogon/calc's bundled gen9 data can miss Champions-legal species. When
// the calc lookup misses, fall back to the generated SPECIES_OVERRIDES table:
// the seven fields that the Pokemon constructor reads as `overrides`.
export const speciesOverride = (name: string): Partial<Specie> | undefined => {
  const id = toID(name)
  if (gen.species.get(id)) return undefined
  return speciesOverridesById.get(id) as unknown as Partial<Specie> | undefined
}

// True when the species resolves in either data layer — used as the
// "do we know this Pokemon?" guard before calc construction.
export const hasSpecies = (name: string): boolean =>
  !!gen.species.get(toID(name)) || speciesOverridesById.has(toID(name))
