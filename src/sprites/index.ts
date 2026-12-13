import type { Species } from '@pkmn/dex'

import { SPECIES_ALIASES, toID } from '../aliases'
import manifestJson from './manifest.json'

export interface SpriteManifest {
  generatedAt: string
  source: { repo: string; ref: string; path: string }
  baseUrl: string
  spriteWidth: number
  spriteHeight: number
  entries: Record<string, string>
}

export const spriteManifest: SpriteManifest = manifestJson

// This module must not import ../dex (see scripts/build-calc-overrides.ts).
// Resolve a name with the manifest keys and the Champions species aliases.
const manifestNamesById = new Map(
  Object.keys(spriteManifest.entries).map((name) => [toID(name), name]),
)

const resolveSpeciesName = (name: string): string | undefined => {
  const id = toID(name)
  return manifestNamesById.get(id) ?? SPECIES_ALIASES.get(id)
}

/**
 * Resolve a sprite URL for a Pokémon. Returns undefined if the species is
 * unknown or has no entry in the bundled manifest.
 *
 * Accepts a species name (canonical or a Champions alias from
 * SPECIES_ALIASES) or a Species object. Name lookup ignores case and
 * punctuation, so 'kingambit' and 'KG' both resolve to Kingambit.
 */
export function getSpriteUrl(
  pokemon: string | Species,
  options?: { shiny?: boolean },
): string | undefined {
  const name =
    typeof pokemon === 'string' ? resolveSpeciesName(pokemon) : pokemon?.name
  if (!name) return undefined
  const sid = spriteManifest.entries[name]
  if (!sid) return undefined
  const file = options?.shiny ? `${sid}-s.png` : `${sid}.png`
  return `${spriteManifest.baseUrl}${file}`
}
