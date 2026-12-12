import { speciesDefaults } from '~/constants/champions/species-defaults'
import type {
  AllSpeciesName,
  SpeciesDefault,
} from '~/types/champions/regulation'

// One defaults table serves every regulation. Each regulation keeps only the
// entries for its own legal species, so `speciesDefaults` never names a
// species that the regulation does not allow.
export const speciesDefaultsFor = <S extends AllSpeciesName>(
  legalSpecies: readonly S[],
): Partial<Record<S, SpeciesDefault>> => {
  const out: Partial<Record<S, SpeciesDefault>> = {}
  for (const species of legalSpecies) {
    const seed = speciesDefaults[species]
    if (seed) out[species] = seed
  }
  return out
}
