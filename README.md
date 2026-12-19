# @dj-meyers/gale-wings

Shared schemas, types, constants, and aliases for Gale Wings. Seven entry points:

- `@dj-meyers/gale-wings/schemas` — zod schemas (runtime-validatable; source of truth)
- `@dj-meyers/gale-wings/types` — domain types derived from the schemas via `z.infer`
- `@dj-meyers/gale-wings/constants` — species, items, moves, and regulation snapshots
- `@dj-meyers/gale-wings/dex` — regulation-aware `@pkmn/dex` accessors
- `@dj-meyers/gale-wings/aliases` — strictly-typed species/move/item alias maps
- `@dj-meyers/gale-wings/sprites` — `getSpriteUrl()` over a SHA-pinned `smogon/sprites` manifest
- `@dj-meyers/gale-wings/calc` — `@smogon/calc` wrapper (`computeDamage`, `toCalcPokemon`,
  `parsedPokemonToCalcSide`, condition registries) shared by every consumer that runs the calc

Consumed by both `gale-wings--api` (server runtime + tRPC procedure inputs) and
`gale-wings--client` (form schemas, types, client-side validation).

## Publishing

Published to GitHub Packages on push to `main` when `package.json` is bumped.
See `.github/workflows/publish.yml`.

## Changelog

### 4.5.0

- **`doubled` from the parser.** `ParsedPokemon` and `calcParametersSchema`
  have an optional `doubled` boolean. The parser sets it from a `2x` / `x2`
  token or the `double` / `doubled` keyword on a move that doubles on a
  battle condition (Avalanche, Temper Flare, …). `parsedPokemonToCalcSide`
  passes it to `MoveConditions.doubled`.
- **`DOUBLING_MOVE_NAMES`** (`/calc`): the moves that the `doubled`
  condition applies to.
- **`timesHit` from the parser.** `ParsedPokemon` and `calcParametersSchema`
  have an optional `timesHit` integer (0..6, `TIMES_HIT_MIN` /
  `TIMES_HIT_MAX` in `/schemas`). The parser sets it from a count after
  Rage Fist (`Rage Fist 3`, `RF3`). `parsedPokemonToCalcSide` passes it to
  `MoveConditions.timesHit`.
- **Move alias:** `RF` for Rage Fist.
- **Parse corpus:** new fixtures `doubled-avalanche` and
  `rage-fist-times-hit`.

### 4.4.2

- **Base-power overrides work on computed-power moves.** `@smogon/calc`
  calculates the base power of some moves from battle state (Eruption from
  HP, Low Kick from weight, Stored Power from boosts, and more). It ignored
  `overrides.basePower` for them, so `75BP Eruption` stayed at 150 BP.
  `computeDamage` now applies `basePowerOverride` to these moves too. The
  list is exported as `CALC_COMPUTED_BP_MOVES`.

### 4.4.1

- **`Trn` terrain aliases.** `PTrn`, `ETrn`, `GTrn` and `MTrn` resolve to the
  same terrain as `PTerr`, `ETerr`, `GTerr` and `MTerr`.

### 4.4.0

- **`/calc` and `/sprites` no longer import the dex.** The dex module loads
  all of `@pkmn/dex` and `@pkmn/mods` (about 2.2 MB) and awaits the learnsets
  chunk (3.2 MB) at import time. Both entries run in the client's main bundle,
  so the client had to download and parse all of it before it could start.
- **New generated table for the calc.** `src/calc/overrides.generated.ts`
  holds the legal species and mega stones that `@smogon/calc` does not have.
  Today that is one species (Aegislash) and no stones. Run
  `pnpm build:calc-overrides` after you add a regulation or bump
  `@smogon/calc` or `@pkmn/*`. `overrides.test.ts` fails when the table is
  out of date.
- **`getSpriteUrl()` resolves names without the dex.** A string goes through
  the manifest keys and `SPECIES_ALIASES`, and the lookup ignores case and
  punctuation. The built-in `@pkmn/dex` aliases (for example `aegi` or
  Japanese names) no longer resolve. A `Species` object works as before.

### 4.3.1

- **`PARSE_CORPUS` matches the 4.3.0 defaults.** The api parser fills in
  species defaults, so 17 fixtures expected the old values. Example: a
  defaulted Garchomp is now Jolly with Dragon Claw, not Adamant with
  Earthquake. Two fixtures that tested a nature other than the default
  now use one that is still not the default: Garchomp is Adamant, and the
  `32+ SpA` inference uses Hatterene (default Quiet) in place of Gardevoir
  (default Modest).

### 4.3.0

- **New species defaults: one table for all regulations.** The four
  per-regulation defaults files are replaced by one generated table,
  `src/constants/champions/species-defaults.ts`. Each regulation's
  `speciesDefaults` keeps only the entries for its own legal species
  (`speciesDefaultsFor(legalSpecies)`).
- **Full sets.** Each entry is the most common set for the form, from
  Pikalytics usage data checked by hand: `nature`, `item`, `ability`,
  `move` and `statPoints`. `speciesDefaultSchema` has two new required
  fields, `item` and `statPoints`: a seed without them fails validation.
  `getSpecies()` adds `defaultItem` and `defaultStatPoints` beside the
  existing default fields.
- **Coverage.** 373 of the 379 legal forms have a default. The exceptions are
  Ditto, and five forms that have the same stats and abilities as another form
  (Mimikyu-Busted, Polteageist-Antique, Sinistcha-Masterpiece,
  Vivillon-Fancy, Vivillon-Pokeball).
- **Values change.** Many natures, moves and abilities are different from
  the old hand-picked defaults, and Megas now list their ability. A consumer
  test that expects an old default value can fail after the bump.
- **Generated file.** Do not edit the table by hand. A script outside this
  repo makes it from the defaults sheet. The script validates each row (legal
  species, nature, item, ability, move, stat points) and writes nothing if a
  row fails. `species-defaults.test.ts` runs the same checks on the
  committed table.

### 4.2.3

- **Remove four forms that are not in Champions.** Cramorant, Meloetta and
  Minior are not in the game. `legalSpecies` (M-A, and thus M-B to M-D)
  no longer has `Cramorant-Gorging`, `Cramorant-Gulping`,
  `Meloetta-Pirouette` or `Minior-Meteor`. The base forms were already
  absent. A saved Pokémon with one of these species now fails validation.

### 4.2.2

- **Overridden base power in `desc`.** `computeDamage` gives the calc the
  base power of condition moves as an override: Last Respects, Rage Fist,
  the doubling moves (Temper Flare and others), and an explicit `150BP`
  token. `@smogon/calc` writes `(N BP)` only for base powers it computes
  itself (Heavy Slam, Stored Power), so these descs had no base power.
  `desc` now has it directly after the move name, in the calc's format:
  `Basculegion Last Respects (200 BP) vs. …`. Immune results get it too.

### 4.2.1

- **Full `desc` on an immune hit.** `computeDamage` returned `desc: ''`
  when the defender was immune, because `@smogon/calc` throws in `desc()`
  for zero damage. The calc also stops at the immunity check before it
  records boosts, investment, items, abilities, and field. `computeDamage`
  now runs the calc again with a typeless move and keeps the setup of that
  text, in the usual shape with the real damage:
  `+2 76+ Atk Dondozo Earthquake vs. 252 HP / 0 Def Corviknight: 0-0 (0 - 0%)`.
  If the second run is still immune (a type change such as Weather Ball
  sets the type again), `desc` stays empty, as before.

### 4.2.0

- **`moveType` on `DamageCalcResult`.** `computeDamage` now returns the
  type that the move had when it hit, after `@smogon/calc` applied its type
  changes: Weather Ball in weather, the -ate abilities, Normalize, Liquid
  Voice, Tera Blast, and more. For example, Pixilate Hyper Voice gives
  `'Fairy'`. The value comes from the calc result (`result.move.type`), so
  it always agrees with the damage numbers. It is `undefined` only for the
  calc's typeless `'???'`. Immune (no-damage) results carry it too.

### 4.1.1

- **M-D default moves revised.** Cobalion and Regirock now default to
  Body Press, Dondozo to Wave Crash, Registeel to Heavy Slam,
  Tatsugiri-Curly-Mega to Muddy Water, and Terrakion to Rock Slide.
  Natures and abilities are unchanged.

### 4.1.0

- **Bump `@smogon/calc` to `^0.12.0`.** `computeDamage` now applies
  **Aura Guard** (Lucario-Mega-Z): contact moves deal half damage. On
  `0.11.0` the ability was unknown and had no effect. No API change in the
  `calc` entry point.
- **`toID` export from `@dj-meyers/gale-wings/aliases`.** The id normalizer
  that keys every alias map. With this export and the existing `gen` export
  from `@dj-meyers/gale-wings/calc`, consumers need no direct `@smogon/calc`
  dependency: the data package alone sets the calc version. A consumer that
  keeps a direct dependency must hold it at `^0.12.0`, or two copies of the
  calc are installed.
- **Known issues (accepted).** `0.12.0` predates Regulation M-D. Upstream
  `smogon/damage-calc` has the fixes (#866), but no npm release has them
  yet. Tests in `compute-damage.test.ts` pin the current behavior and fail
  when a calc release changes it.
  - **Special Order** (Tatsugiri-Curly-Mega) does not get its +1 Sp. Atk.
    Workaround: type the boost, for example `+1 MTatsu Muddy Water`.
  - **Toxic Boost** (Zangoose) uses the old 1.5x multiplier. Champions
    v1.3.0 changed it to 2.0x. No workaround.
  - The other December 2026 ability changes (permanent Flash Fire on Megas,
    Stalwart) are also absent.

### 4.0.0

- **VGC 2026 Regulation Set M-D** (live 2026-12-02 to 2027-03-03 UTC,
  Champions v1.3.0). Adds `vgc2026_MD` as a sibling export of `vgc2026_MC`
  and re-points `currentRegulation` at it. M-D is a strict superset of M-C:
  every M-C species and item stays legal, plus 28 species entries and 12
  items. New species (24 base entries): Heatran, Latias, Latios, Dondozo,
  Tatsugiri, Greninja-Bond (Battle Bond), Regirock, Regice, Registeel, Regieleki, Regidrago,
  Regigigas, Cobalion, Terrakion, Virizion, Porygon-Z, Flygon, Grumpig,
  Zangoose, Seviper, Kecleon, Cryogonal, Flamigo, Grafaiai. New Megas (4):
  Heatran-Mega (Water Compaction), Latias-Mega, Latios-Mega, and
  Tatsugiri-Curly-Mega (Special Order). Upstream also un-flags
  Tatsugiri-Droopy, Tatsugiri-Stretchy, and their two Megas. They are
  identical in battle to the Curly form and are left out on purpose. New items: Choice Band, Choice Specs,
  Assault Vest, Weakness Policy, Toxic Orb, Flame Orb, Mirror Herb,
  Adrenaline Orb, Heatranite, Latiasite, Latiosite, Tatsugirinite. The
  delta is derived from the Showdown commit `273d6e76` ("Implement
  Champions v1.3.0 data"). Porygon2 stays illegal. 28 curated species
  defaults added on top of M-C's 114 (hand-curated; no defaults CSV).
  **Breaking:** anything inferred off `currentRegulation.legalSpecies` /
  `.legalItems` widens to the M-D literal unions (`Vgc2026_MDSpecies` /
  `Vgc2026_MDItem`), and `RegulationId` gains `'vgc2026_MD'`. All four
  regulations remain exported.
- **Bump `@pkmn/{dex,mods,data}` to `^0.11.2`.** Upstream `0.11.2`
  (2026-12-06) ships the M-C and M-D Champions data, the December 2026
  balance changes (Rock Slide 95% accuracy and 20% flinch; Frost Breath,
  Steel Wing, Screech, and Metal Sound 100% accuracy), the M-D signature
  moves (Order Up, Magma Storm, Mist Ball, Luster Purge, Dragon Energy,
  Thunder Cage, Crush Grip, Doodle, Conversion, Conversion 2), and the new
  `Special Order` ability. The generated Showdown delta in
  `src/constants/champions/showdown-patch/` is regenerated at pin
  `20923d43` and is now **empty**: npm matches Showdown master. The
  overlay wiring and its parity test stay in place for the next regulation.
  `all-species.ts` and `all-items.ts` are re-snapshotted (2 new species
  names, 4 new item names from upstream).
- **Fix: empty learnset for Tatsugiri-Droopy-Mega and
  Tatsugiri-Stretchy-Mega.** `effectiveLearnset` took one hop to the forme
  a Mega reverts to. Those two Megas revert to formes that hold no learnset
  themselves, so the result was empty. The walk is now recursive
  (Mega → Droopy/Stretchy → base Tatsugiri).
- **Sprite manifest refresh** to `smogon/sprites@5eb182dd`. Adds the M-D
  sprites.
- **Alias updates.** Species: Dozo, Tatsu/Giri, Tran, PZ/PoryZ/Pory-Z,
  Eleki, Drago, Gigas, Terrak, Zang/Goose, Migo/Flamingo, Kec. Cobalion
  gets no `Coba` alias (reserved for Coba Berry). Items: WP, FOrb, TOrb,
  AOrb. `band`, `specs`, `vest`, and `av` existed already and resolve now
  that the items are legal.
- **Removed aliases.** `ZAbsol` / `AbsolZ` (Absol-Mega-Z), `Zarchomp`
  (Garchomp-Mega-Z), and `Zucario` / `LucarioZ` / `LucZ` (Lucario-Mega-Z): mega shorthands belong to the api
  parser's mega-shorthand builder, and curated rows collide with it. For
  the same reason Mega Tatsugiri gets no curated alias, and the
  `Meowstic-Mega` → Meowstic-F-Mega row is removed: bare `Meowstic-Mega`
  now resolves through the upstream dex alias (the male form; the stats
  are identical). `plate` no longer resolves to Life Orb.
- **Not included:** `@smogon/calc` stays at `^0.11.0`, so damage results
  do not yet reflect the December ability changes (Toxic Boost, permanent
  Flash Fire on Megas, Stalwart) or Special Order.

### 3.0.1

- **`Zarchomp` alias for Garchomp-Mega-Z.** Completes the Z-Mega portmanteau
  set alongside `Zucario` and `ZAbsol`. Garchomp-Mega-Z had no curated row
  before; the mechanical forms (`ChompZ`, `Garchomp-Z`, `Mega Chomp Z`) are
  produced by the api parser's mega-shorthand builder and need no alias.

### 3.0.0

- **VGC 2026 Regulation Set M-C.** Adds `vgc2026_MC` as a sibling export of
  `vgc2026_MB` and re-points `currentRegulation` at it. M-C is a strict
  superset of M-B — every M-B species/item stays legal, plus 35 new species
  (29 new bare forms/formes: Rillaboom, Cinderace, Inteleon, Wigglytuff,
  Persian, Persian-Alola, Mr. Mime, Swalot, Gogoat, Thievul, Toxtricity,
  Toxtricity-Low-Key, Grapploct, Perrserker, Pincurchin, Indeedee,
  Indeedee-F, Arboliva, all four Squawkabilly plumages, Mabosstiff, Pawmot,
  Farfetch’d, Sirfetch’d, Salamence, Golisopod, Baxcalibur + 6 new Megas:
  Salamence-Mega, Golisopod-Mega, Baxcalibur-Mega, Absol-Mega-Z,
  Garchomp-Mega-Z, Lucario-Mega-Z), 12 newly-legal general items (Leek,
  Rocky Helmet, Air Balloon, Red Card, Binding Band, Eject Button, Normal
  Gem, Terrain Extender, Electric/Psychic/Misty/Grassy Seed), and 6 new
  Mega stones (Salamencite, Golisopite, Baxcalibrite, Absolite Z,
  Garchompite Z, Lucarionite Z). The delta is derived from the Showdown
  "Add Champions Regulation M-C" commit (`812501ed`) at the Showdown pin
  below — **Farfetch'd-Galar and Mr. Mime-Galar are NOT legal** (still
  `isNonstandard:'Past'` upstream) despite early web reports. 19 curated
  species defaults added on top of M-B's 95. **Breaking:** anything
  inferred off `currentRegulation.legalSpecies` / `.legalItems` widens to
  the M-C literal unions (`Vgc2026_MCSpecies` / `Vgc2026_MCItem`). All
  three regulations remain exported and the `regulations` registry keys
  all three ids; the single point of change is still
  `data/src/constants/champions/regulation/index.ts`.
- **Generated Showdown delta over `@pkmn/mods/champions`.** `@pkmn/mods`
  (0.10.11, June) predates M-C and npm has not caught up, so the installed
  Champions mod is now overlaid with a small generated patch —
  `src/constants/champions/showdown-patch/` — that holds only the entries
  where `smogon/pokemon-showdown` at a pinned SHA (`a5df8274`, see
  `meta.json`) differs from the installed data: 19 move overrides (the M-C
  signature-move un-flags — Pyro Ball, Snipe Shot, Overdrive, Meteor
  Assault, Double Shock, Glaive Rush — plus Slash and Milk Drink), 19 item
  un-flags (the 12 new general items + 6 stones + Golisopite), 35
  formats-data legality flips, 5 Mega ability corrections, and per-species
  learnset `add`/`remove` deltas for 58 species (the 26 M-C species'
  Champions learnsets, incl. Wigglytuff Moonblast and Grapploct Storm
  Throw, and the Slash grants to 32 M-B species). The generator is a
  one-off tool kept out of the repo (see `showdown-patch/index.ts` for the
  design and how to regenerate); the patch shrinks by itself once
  `@pkmn/mods` ships the same data, and its test fails loudly if either
  `@pkmn/mods` or `@pkmn/dex` is bumped without regenerating. With network, the test also verifies provenance hashes and
  full parity of the effective dex against upstream at the pin, and warns
  when master drifts. Hidden Power / Tera Blast remain rejected.
- **Champions Mega ability corrections.** The installed `@pkmn/dex` ships
  stale pre-release Legends Z-A abilities for the new Megas; the patch's
  Species overlay (ability-only, `inherit: true` — stats/types/weights are
  identical upstream) sets Absol-Mega-Z → Sharpness, Golisopod-Mega → Tough
  Claws, Garchomp-Mega-Z → Levitate, Baxcalibur-Mega → forced single
  Thermal Exchange, and Lucario-Mega-Z → its real `Aura Guard` (no
  stand-in: `@smogon/calc@0.12.0` implements it, and older calcs treat an
  unknown ability as a no-op). Salamence-Mega is official Gen 6 data — no
  patch.
- **New dex accessors `getMove(name)` / `getAbility(name)`**, mirroring
  `getItem`.
- **Alias updates.** Species aliases add the 19 M-C CSV rows (Rilla, Bax,
  Mence, Sir, ZAbsol, LucZ, …). `Goat` retargets from Incineroar (easter
  egg) to Gogoat — Incineroar keeps `Incin` / `Wolfe`; `Pawmo` / `Pawmi`
  were dropped (real species, Pawmot's pre-evolutions) and Pawmot keeps
  `Paw`. Item aliases add shorthands for the new general items (Helmet,
  Balloon, RCard, BBand, Eject/EButton, NGem, Extender, E/P/M/GSeed);
  bare `Gem` stays reserved for the move Power Gem. No stone aliases,
  matching the M-B precedent.

### 2.3.0

- **Export a canonical `TYPES` / `PokemonType` from `./constants`.** The 18
  damage types plus Stellar (excluding the legacy typeless `'???'`) now live in
  one place instead of being re-listed per consumer. `teraTypeSchema` derives
  its accepted values from `TYPES` (plus `''` for not-terastallized), so the
  list can't drift, and the client can reuse `PokemonType` for type-name props
  rather than narrowing `@smogon/calc`'s wider `TypeName` at each UI boundary.
- **Export `TYPE_COLORS` / `typeColor` from `./constants`.** The standard
  type-color palette (keyed exhaustively by `PokemonType`) and its lookup helper
  move out of the client into the shared package, so any consumer renders
  type-hued UI from one source of truth.
- **`teraTypeSchema` no longer accepts `'???'`.** The typeless placeholder is an
  edge-case type, never a real Tera type, so it's dropped from the Tera field's
  accepted values.

### 2.2.0

- **Add `isSingleTarget?: boolean` to `ParsedPokemon`.** The parser now
  recognizes a `single target` (two-word) or `single-target` (hyphenated)
  token on the attacker side and surfaces it on the parse result. Consumers
  forward it into `computeDamage`'s existing `isSingleTarget` option, which
  skips the 0.75× spread modifier on spread moves (Heat Wave, Earthquake,
  Dazzling Gleam, …) — answering "what if this only hit one Pokémon". Mirrors
  the Single Target toggle already in the sandbox UI; typing the keyword and
  flipping the toggle now reach the calc by one path.

### 2.1.2

- **Refactor `vgc2026_MB` to inherit from `vgc2026_MA`.** Champions formats
  are additive — each regulation strictly extends the previous — so M-B now
  spreads `vgc2026_MA.legalSpecies` / `legalItems` and appends a
  `m_b_additions` delta of net new species/items. Future regulation diffs
  surface as a short additions list rather than a full re-listed snapshot,
  and items can no longer accidentally drop from M-B by being omitted from
  a manually-maintained full list. Sorting + dedup are derived at module
  load and remain asserted by `regulation.test.ts`; two new assertions check
  `m_b_additions` itself is sorted and doesn't redeclare M-A entries.
- **Add `Eelektross-Mega` + `Eelektrossite` to `m_b_additions`.** Eelektross
  was legal in M-B but its Mega form and mega stone were omitted, so the api
  parser's mega-shorthand builder (which iterates
  `currentRegulation.legalSpecies`) never produced `MEelektross` / `Eel-Mega` /
  `EelektrossM` / etc. — they fell through to `prefixMatchSpecies` as
  unmatched tokens.
- **Remove non-legal entries from `vgc2026_MA.legalSpecies`** (and M-B
  inherits the removal): `Eiscue-Noice`, the four `Ogerpon-*-Tera` forms,
  and `Terapagos-Terastal`. None are available in Champions; they survived
  from an earlier copy-paste seed. Item lists in both regulations are
  validated clean against
  [Serebii's Champions items list](https://www.serebii.net/pokemonchampions/items.shtml).

### 2.1.1

- **Bump `@pkmn/{dex,mods,data}` to `^0.10.11`.** Upstream `0.10.11` (2026-06-18)
  resyncs the Champions-Mega ability tables from PS master. Before the bump,
  10 species in VGC 2026 M-B's legal pool inherited the base species'
  full ability table instead of their forced single-ability forme value —
  affecting Barbaracle-Mega, Dragalge-Mega, Falinks-Mega, Malamar-Mega,
  Pyroar-Mega, Raichu-Mega-X, Raichu-Mega-Y, Scolipede-Mega, Scrafty-Mega,
  and Staraptor-Mega. `0.10.11` also adds the `Fire Mane` ability (Pyroar-Mega's
  forced ability) to the bundled abilities table. No code changes in this
  package; the fix flows entirely through the dependency bump.

### 2.1.0

- **New `@dj-meyers/gale-wings/calc` subpath.** The damage-calc machinery
  that lived in `gale-wings--client/app/{calc,utils,data}/` moves into the
  data package so non-browser consumers (the Discord bot, future integrations)
  can run the calc without porting the @smogon/calc wrapping. Exports:
  - `computeDamage(attacker, defender, moveName, field, options?)` —
    Champions-aware wrapper around `@smogon/calc`'s `calculate`. Hardcodes
    `gameType: 'Doubles'` and `level: 50`. Returns `null` on unknown
    species / move.
  - `toCalcPokemon(pokemon, params, alliesFainted?)` — Champions Pokémon
    → @smogon/calc Pokemon adapter, including the non-linear stat-point →
    EV conversion and the Champions-mega items/species fall-throughs.
  - `parsedPokemonToCalcSide(parsed)` — `ParsedPokemon` (parser output)
    → `CalcSide` (calc input). Returns `null` when `species` or `ability`
    is missing. Lets clients of the api parser feed `computeDamage` by
    one path.
  - `gen` (Gen 9, Champions-aware), `hasSpecies`, `toSmogonName`,
    `toDisplayName`, `speciesOverride` — the Champions/@smogon/calc
    species name mapping.
  - `statPointToEv`, `statPointsToEvs` — non-linear stat-point conversion.
  - `isSpreadMove`, `multiHitRange`, `defaultHits` — move-shape lookups.
  - `conditionalBasePower`, `relevantConditions`, `MoveConditions`,
    `ConditionId`, `ConditionControl` — the history-dependent move
    registry (Last Respects, Rage Fist, doubling moves, base-power
    overrides, multi-hit overrides).
  - `computeCurHp`, `shouldActivateAbility`, `CalcSide`,
    `ComputeDamageOptions`, `DamageCalcResult` — supporting types and
    helpers exposed alongside `computeDamage`.

  Additive; existing entry points unchanged. `@smogon/calc@^0.11.0` was
  already a runtime dep of this package, so the move adds no new transitive
  deps to consumers.

### 2.0.1

- **Berry aliases filtered to Champions-legal items.** `item-aliases.ts`
  previously derived `"<X> Berry" → "<x>"` shorthands from the full
  `allItemNames` upstream snapshot, which includes ~50 legacy/contest-only
  berries (Gold, Bluk, Kee, Kelpsy, Pamtre, Pomeg, Wiki, …) flagged
  `isNonstandard:'Past'` in `@pkmn/mods/champions`. The auto-derived aliases
  were dead in practice (the items aren't legal in Champions) and one of
  them collided with an M-B species shorthand: `Gold Berry → 'gold'`
  shadowed `Gholdengo → 'Gold'`. Switched the derivation to
  `currentRegulation.legalItems`, so only the 28 Champions-legal berries
  get shorthand and the Gholdengo collision is resolved.
- **Poison Barb shorthand: `barb` → `PBarb`.** Renamed to avoid colliding
  with `Barbaracle → 'Barb'` (M-B species, parser order is item-before-
  species so the species shorthand was silently dead).

### 2.0.0

- **VGC 2026 Regulation Set M-B.** Adds `vgc2026_MB` as a sibling export of
  `vgc2026_MA` and re-points `currentRegulation` at it. M-B is a strict
  superset of M-A — every M-A species/item stays legal, plus 33 new species
  (19 new bare forms: Annihilape, Barbaracle, Blaziken, Dragalge, Eelektross,
  Falinks, Gholdengo, Grimmsnarl, Houndstone, Malamar, Mawile, Metagross,
  Overqwil, Pyroar, Sceptile, Scolipede, Scrafty, Staraptor, Swampert + 14
  new Megas), 15 newly-legal general items (Big Root, Damp/Heat/Icy/Smooth
  Rock, Expert Belt, Iron Ball, Life Orb, Light Clay, Metronome, Muscle Band,
  Shed Shell, Wide Lens, Wise Glasses, Zoom Lens), and 15 new Mega stones
  (Sceptilite, Blazikenite, Swampertite, Mawilite, Metagrossite, Raichunite
  X/Y, Staraptite, Scolipite, Scraftinite, Pyroarite, Malamarite, Barbaracite,
  Dragalgite, Falinksite). 30 curated species defaults added on top of M-A's
  73. Global alias maps (`species-aliases.ts`, `item-aliases.ts`) extended
  with the M-B CSV rows. **Breaking:** anything inferred off
  `currentRegulation.legalSpecies` / `.legalItems` now widens to the M-B
  literal unions (`Vgc2026_MBSpecies` / `Vgc2026_MBItem`). Consumers typed
  against `Vgc2026_MASpecies` / `…MAItem` directly continue to compile —
  both regulations remain exported and the `regulations` registry now keys
  both ids. The single point of change is still
  `data/src/constants/champions/regulation/index.ts`.
- **Upstream catch-up: bumps + drop `mega-species-patch.ts`.** `@smogon/calc`
  0.10.0 → 0.11.0, `@pkmn/{data,dex,mods}` 0.10.9 → 0.10.10, and
  `smogon/sprites` SHA pin advanced to `32a4c59…`. `@pkmn/mods/champions`
  0.10.10 now ships Pokedex/Species data for all 34 Champions Megas (the
  24 carried in M-A + the 10 added in M-B), so the local patch table is
  gone and `dex.species.get('pyroarmega'|'raichumegax'|'floettemega'|…)`
  resolves natively. The new sprite SHA fills sprite entries for the 10
  M-B Champions-custom Megas; the drift test now asserts every legal mega
  in `currentRegulation` has a sprite, with no per-mega carve-outs.
  Two Champions-new abilities the calc still doesn't know (`Fire Mane` on
  Pyroar-Mega, `Eelevate` on Eelektross) continue to be stubbed with the
  forme's forced ability (Rivalry / Levitate) until upstream catches up.
- **Mega defaults: ability fields stripped.** `Raichu-Mega-X` /
  `Raichu-Mega-Y` no longer carry an explicit `ability` field in
  `vgc2026_MBDefaults`. The forme has a single forced ability and
  `dex.attachDefaults` falls back to `species.abilities[0]` for those rows,
  matching the CSV convention every other mega already followed.
- **Battle-only learnset walk.** `effectiveLearnset` now prefers
  `species.battleOnly` over `species.baseSpecies` when walking up for
  additive/empty-own formes. Upstream `@pkmn/mods/champions` 0.10.10 sets
  `Floette-Mega.baseSpecies = 'Floette'` (generic) but
  `battleOnly = 'Floette-Eternal'` (the actual mega-stone holder); the
  walk now lands on Floette-Eternal's pool, so Light of Ruin remains
  legal on Floette-Mega via the per-species schema. Same fix covers
  Meowstic-F-Mega → Meowstic-F, plus Zygarde-Mega, Magearna-Original-Mega,
  and the two Tatsugiri-Mega formes (none currently in M-B legal pool,
  but the routing is correct if they ever land in a future regulation).
  Array-valued `battleOnly` (Zygarde-Mega) picks the first entry.
- **Format-illegal moves filtered out of learnsets.** `effectiveLearnset`,
  `getOwnMoveNamesOf`, and `getEffectiveMoveNamesOf` now drop move IDs
  whose `Moves[id].isNonstandard` is truthy ('Past', 'Future', 'CAP',
  'Custom', 'Gigantamax', 'LGPE'). The Champions mod bans Hidden Power,
  Tera Blast, Happy Hour, and ~400 other moves at the move level via
  `isNonstandard:'Past'`, but only trims them out of the per-species
  Learnsets table for species explicitly overridden by the mod. Species
  that inherit Gen 9 vanilla learnsets (Floette, Annihilape, Pyroar,
  Eelektross, Sceptile, Blaziken, Gholdengo, …) were leaking these moves
  into both the global `championsMovesSchema` pool and per-species move
  validation. Global `legalMoves` count drops 595 → 490 under M-B.

### 1.6.0

- **`/test-fixtures` subpath export.** Adds `PARSE_CORPUS`, a shared
  cross-repo fixture corpus for `parseVs`. Each fixture is a `parseVs` input
  paired with its expected `VsParseResult` (`{ attacker, defender,
  fieldConditions }`) plus free-form `exercises` tags describing what the
  fixture is meant to cover. The corpus is the single source of truth for
  parser behavior — api parser tests, client `applyParseResult` tests, and
  post-deploy smoke jobs all loop the same fixtures, so adding one row
  extends coverage at every layer. Ships with 15 fixtures across five
  buckets (minimal / alias-heavy / field-condition-heavy / negative /
  kitchen-sink). Type exports: `ParseFixture`, `VsParseFixtureExpected`.
  **Consumer contract: use `toMatchObject`, not `toEqual`** — fixtures
  intentionally omit `pokemon.fieldConditions` from per-side blocks because
  that's parser-internal transport state, not stable contract. Only
  top-level `expected.fieldConditions` is asserted.

### 1.5.0

- **HP fields on `ParsedPokemon`: `hpPercent`, `currentHp`, `maxHp`.** Lets the
  parser surface current HP from two user-friendly input forms. A fraction
  like `165/177` populates `currentHp` and `maxHp` (and derives `hpPercent`);
  a percent like `85%` populates `hpPercent` only. All three are optional and
  carry no defaults — the parser only emits them when an HP token is present.
  The fields feed HP-scaling moves (Eruption / Water Spout / Reversal /
  Flail). The fraction form is preferred where the user provides it because
  `@smogon/calc` takes a raw `curHP`, not a percentage, so the fraction path
  avoids the percent→raw rounding the `%` form requires. When only
  `hpPercent` is set, the client converts to raw `curHP` using its locally
  computed max HP for the spread; when `currentHp`/`maxHp` are set, the
  client can cross-check `maxHp` against its own computed value and hand
  `currentHp` to the calc verbatim.

### 1.4.1

- **`alliesFainted` and `hits` on parse results and calc parameters.** Adds two
  optional fields in a single release. `alliesFainted?: number` (Supreme
  Overlord-style fallen-ally scaling) is bound to integers `0..5`, exported as
  `ALLIES_FAINTED_MIN` / `ALLIES_FAINTED_MAX`. `hits?: number` (multi-hit move
  override, e.g. Icicle Spear) is bound to the permissive global integer range
  `1..10`, exported as `HITS_MIN` / `HITS_MAX`; per-move validity (a move's own
  multihit range) is enforced parser-side. Both land on the `ParsedPokemon` type
  and on `calcParametersSchema`. Like `basePowerOverride`, both are optional with
  **no** default — "absent" stays distinguishable from "set" (including an
  explicit `0`), since the parser only emits each field when its matching token
  is present. Because `championsPokemonWithCalcParametersSchema` spreads
  `calcParametersSchema.shape`, saved calcs round-trip both fields with no
  further change.

### 1.4.0

- **`basePowerOverride` on parse results and calc parameters.** Adds an optional
  `basePowerOverride?: number` to the `ParsedPokemon` type and a matching
  `basePowerOverride` field on `calcParametersSchema`
  (`z.number().int().min(1).max(999).optional()`). The `1..999` sanity bound is
  exported as `BASE_POWER_OVERRIDE_MIN` / `BASE_POWER_OVERRIDE_MAX` so the
  `gale-wings--api` parser can reuse the exact same numbers when validating a
  `<n>BP` token instead of duplicating them. The field is optional with **no**
  default — "absent" stays distinguishable from "set," since the parser only
  emits it when a base-power token is present. Because
  `championsPokemonWithCalcParametersSchema` spreads `calcParametersSchema.shape`,
  saved calcs round-trip the override with no further change.

### 1.3.0

- **Per-regulation species defaults on `getSpecies()`.** The regulation now
  carries a curated `speciesDefaults` table (nature / signature move /
  ability per legal species), and `getSpecies(name)` attaches the active
  regulation's seed values directly to the returned `Species` as
  `defaultNature`, `defaultMove`, and `defaultAbility` — ready to drop into
  a form prefill without a second lookup. `defaultAbility` falls back to
  `species.abilities[0]` when the forme has a single forced ability (most
  Megas), so the curated table can omit ability for those rows. The
  defaults table is typed `Partial<Record<Vgc2026_MASpecies,
  SpeciesDefault>>`, so a species with no curated entry just yields
  `undefined` defaults (no validation failure). `SpeciesDefault` is derived
  from `speciesDefaultSchema` (`z.infer`), with `move` narrowed against
  `allMoveNames` — typos and out-of-pool moves fail `regulationSchema.parse`.
  73 species seeded for VGC 2026 Regulation Set M-A from the public
  community spread sheet; future regulations add a sibling
  `vgc-2026-m-*-defaults.ts` and re-point `currentRegulation`.

### 1.2.0

- **`/sprites` subpath export.** New `getSpriteUrl(name, { shiny? })` returns a
  jsDelivr URL pointing at `smogon/sprites/src/champions/<sid>.png` for any
  Champions-legal species, or `undefined` for unknown input. Backed by a
  generated `manifest.json` (321 entries, covering all 24 Champions-only
  Megas) whose `baseUrl` is pinned to a 40-char `smogon/sprites` commit SHA
  so jsDelivr can cache responses indefinitely. String inputs route through
  `getSpecies()`, so aliases like `KG` and `Meowstic-Mega` resolve to the
  right URL without a second alias table. The manifest is regenerated
  manually via `pnpm build:sprites` (with `SMOGON_SPRITES_SHA=<sha>`) — not
  wired into `pnpm build` or CI, so SHA bumps are intentional. A drift test
  asserts every species in `championsMegaSpeciesPatch` has a sprite, so
  future patch additions without a manifest refresh fail CI.

### 1.1.0

- **Champions mega species patch.** Add stats/types/abilities/weights for 24
  Champions-only Megas that `@pkmn/dex` and `@pkmn/mods/champions` ship
  without Pokedex/Species data (Clefable-Mega, Victreebel-Mega, Starmie-Mega,
  Dragonite-Mega, Meganium-Mega, Feraligatr-Mega, Skarmory-Mega,
  Chimecho-Mega, Froslass-Mega, Emboar-Mega, Excadrill-Mega, Chandelure-Mega,
  Golurk-Mega, Chesnaught-Mega, Delphox-Mega, Greninja-Mega, Floette-Mega,
  Meowstic-M-Mega, Meowstic-F-Mega, Hawlucha-Mega, Crabominable-Mega,
  Drampa-Mega, Scovillain-Mega, Glimmora-Mega). `dex.species.get(...)` on
  these IDs now returns a populated `Species` instead of an empty one.
  Stats/abilities sourced from Pikalytics's `CHAMPIONS_POKEDEX_PATCH`; stone
  item names from vgcmulticalc (only `Floettite` is Pikalytics-confirmed —
  expect the other 23 to be revised when authoritative Champions item names
  ship).
- **Meowstic-Mega gender default.** `Meowstic-Mega` (no gender specified)
  now resolves to `Meowstic-F-Mega` through both `dex.species.get(...)` and
  the `SPECIES_ALIASES` map. Upstream `@pkmn/dex` defaults the bare alias to
  the male form; stats are identical across genders.
- **Typed alias map folded into the dex resolver.** Every entry in
  `SPECIES_ALIASES` (built from `src/aliases/species-aliases.ts`) is now
  registered as a `@pkmn/dex` alias on the constructed dex, so nicknames
  like `Zard`, `Clef`, `KG` resolve through `dex.species.get(...)` in
  addition to the existing application-level `SPECIES_ALIASES.get(...)`
  lookup. `ModData.Aliases` is silently dropped by `Dex.mod`, so the
  override has to happen post-construction.

### 1.0.0

- Initial standalone release. Repo split from the monorepo; package renamed
  from `@dj-meyers/galewings` to `@dj-meyers/gale-wings`; `/router` entry
  point dropped; build/publish workflow ported.
