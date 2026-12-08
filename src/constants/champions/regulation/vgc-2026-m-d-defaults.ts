// Form-prefill defaults for VGC 2026 Regulation Set M-D. M-C's entries carry
// over verbatim via the spread (M-D is a superset). The new rows below are
// curated by hand from each species' signature or standard doubles attack
// (no M-D defaults CSV exists yet).
//
// Megas omit `ability` because the forme has a single forced ability — the
// dex layer falls back to `species.abilities[0]` in that case. Single-ability
// base species (Latias, Regieleki, the Swords of Justice, …) omit it for the
// same reason.

import type { SpeciesDefault } from '~/types/champions/regulation'
import { vgc2026_MCDefaults } from './vgc-2026-m-c-defaults'
import type { Vgc2026_MDSpecies } from './vgc-2026-m-d'

export const vgc2026_MDDefaults = {
  ...vgc2026_MCDefaults,
  Cobalion: { nature: 'Jolly', move: 'Sacred Sword' },
  Cryogonal: { nature: 'Timid', move: 'Freeze-Dry' },
  Dondozo: { nature: 'Adamant', move: 'Order Up', ability: 'Unaware' },
  Flamigo: { nature: 'Jolly', move: 'Close Combat', ability: 'Scrappy' },
  Flygon: { nature: 'Jolly', move: 'Earthquake' },
  Grafaiai: { nature: 'Jolly', move: 'Gunk Shot', ability: 'Prankster' },
  'Greninja-Bond': { nature: 'Timid', move: 'Water Shuriken' },
  Grumpig: { nature: 'Calm', move: 'Psychic', ability: 'Thick Fat' },
  Heatran: { nature: 'Modest', move: 'Heat Wave', ability: 'Flash Fire' },
  'Heatran-Mega': { nature: 'Modest', move: 'Heat Wave' },
  Kecleon: { nature: 'Adamant', move: 'Fake Out', ability: 'Protean' },
  Latias: { nature: 'Timid', move: 'Mist Ball' },
  'Latias-Mega': { nature: 'Timid', move: 'Mist Ball' },
  Latios: { nature: 'Timid', move: 'Luster Purge' },
  'Latios-Mega': { nature: 'Timid', move: 'Luster Purge' },
  'Porygon-Z': { nature: 'Modest', move: 'Tri Attack', ability: 'Adaptability' },
  Regice: { nature: 'Modest', move: 'Ice Beam', ability: 'Clear Body' },
  Regidrago: { nature: 'Modest', move: 'Dragon Energy' },
  Regieleki: { nature: 'Timid', move: 'Thunderbolt' },
  Regigigas: { nature: 'Adamant', move: 'Crush Grip' },
  Regirock: { nature: 'Adamant', move: 'Rock Slide', ability: 'Clear Body' },
  Registeel: { nature: 'Impish', move: 'Body Press', ability: 'Clear Body' },
  Seviper: { nature: 'Adamant', move: 'Gunk Shot', ability: 'Infiltrator' },
  Tatsugiri: { nature: 'Modest', move: 'Muddy Water', ability: 'Commander' },
  'Tatsugiri-Curly-Mega': { nature: 'Modest', move: 'Draco Meteor' },
  'Tatsugiri-Droopy': { nature: 'Modest', move: 'Muddy Water', ability: 'Commander' },
  'Tatsugiri-Droopy-Mega': { nature: 'Modest', move: 'Draco Meteor' },
  'Tatsugiri-Stretchy': { nature: 'Modest', move: 'Muddy Water', ability: 'Commander' },
  'Tatsugiri-Stretchy-Mega': { nature: 'Modest', move: 'Draco Meteor' },
  Terrakion: { nature: 'Jolly', move: 'Close Combat' },
  Virizion: { nature: 'Jolly', move: 'Leaf Blade' },
  Zangoose: { nature: 'Adamant', move: 'Facade', ability: 'Toxic Boost' },
} as const satisfies Partial<Record<Vgc2026_MDSpecies, SpeciesDefault>>
