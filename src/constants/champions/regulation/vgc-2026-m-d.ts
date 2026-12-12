// Manually curated snapshot of VGC 2026 Regulation Set M-D (live 2026-12-02
// to 2027-03-03 UTC, Champions v1.3.0). Pokemon Champions formats are
// additive (each new regulation strictly extends the previous one), so M-D
// inherits from M-C and only lists the net additions below. To add a new
// species or item to M-D, append it to `m_d_additions.species` or
// `m_d_additions.items` (keeping the list sorted); the final `legalSpecies` /
// `legalItems` arrays are derived at module load.
//
// The delta is derived from smogon/pokemon-showdown commit 273d6e76
// ("Implement Champions v1.3.0 data"): every formats-data entry that commit
// un-flags, plus the eight item un-flags and four new Mega stones. It was
// cross-checked against @pkmn/mods@0.11.2, which ships that data (the
// generated delta in `../showdown-patch` is empty at the pinned SHA).
// Notes confirmed there:
//   - Greninja-Bond (Battle Bond) is its own legal entry beside Greninja.
//   - Tatsugiri is listed once (the base Curly form) with one Mega,
//     Tatsugiri-Curly-Mega. Upstream also un-flags the Droopy and Stretchy
//     forms and their Megas, but they are identical in battle, so they are
//     left out on purpose.
//   - Porygon-Z is legal. Porygon2 stays isNonstandard:'Past'.

import type { Regulation } from '~/types/champions/regulation'
import {
  vgc2026_MC,
  type Vgc2026_MCItem,
  type Vgc2026_MCSpecies,
} from './vgc-2026-m-c'
import { speciesDefaultsFor } from './species-defaults'

// Net additions over M-C. Exported (rather than module-local) so tests can
// assert the source-of-truth list itself is sorted; the derived
// `legalSpecies` / `legalItems` arrays below are always sorted at runtime.
export const m_d_additions = {
  species: [
    'Cobalion',
    'Cryogonal',
    'Dondozo',
    'Flamigo',
    'Flygon',
    'Grafaiai',
    'Greninja-Bond',
    'Grumpig',
    'Heatran',
    'Heatran-Mega',
    'Kecleon',
    'Latias',
    'Latias-Mega',
    'Latios',
    'Latios-Mega',
    'Porygon-Z',
    'Regice',
    'Regidrago',
    'Regieleki',
    'Regigigas',
    'Regirock',
    'Registeel',
    'Seviper',
    'Tatsugiri',
    'Tatsugiri-Curly-Mega',
    'Terrakion',
    'Virizion',
    'Zangoose',
  ],
  items: [
    'Adrenaline Orb',
    'Assault Vest',
    'Choice Band',
    'Choice Specs',
    'Flame Orb',
    'Heatranite',
    'Latiasite',
    'Latiosite',
    'Mirror Herb',
    'Tatsugirinite',
    'Toxic Orb',
    'Weakness Policy',
  ],
} as const

export type Vgc2026_MDSpecies =
  | Vgc2026_MCSpecies
  | (typeof m_d_additions.species)[number]
export type Vgc2026_MDItem =
  | Vgc2026_MCItem
  | (typeof m_d_additions.items)[number]

const legalSpecies: readonly Vgc2026_MDSpecies[] = [
  ...vgc2026_MC.legalSpecies,
  ...m_d_additions.species,
].toSorted()

const legalItems: readonly Vgc2026_MDItem[] = [
  ...vgc2026_MC.legalItems,
  ...m_d_additions.items,
].toSorted()

export const vgc2026_MD = {
  id: 'vgc2026_MD',
  name: 'VGC 2026 Regulation Set M-D',
  legalSpecies,
  legalItems,
  legalMechanics: ['mega-evolution'] as const,
  speciesDefaults: speciesDefaultsFor(legalSpecies),
} as const satisfies Regulation
