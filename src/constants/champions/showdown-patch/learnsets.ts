// GENERATED — do not edit by hand. See index.ts for how to regenerate.
// Delta of smogon/pokemon-showdown@20923d43 (data/mods/champions/learnsets.ts)
// over @pkmn/mods@0.11.2 + @pkmn/dex@0.11.2. Provenance in meta.json.
// Per-species move-id deltas over the installed learnset (mod override if
// present, else Gen 9 vanilla) after move-legality filtering. All Champions
// learnset sources upstream are '9M', so ids alone are lossless.
export type LearnsetPatch = {
  readonly add: readonly string[]
  readonly remove: readonly string[]
}

export const Learnsets: Readonly<Record<string, LearnsetPatch>> = {}
