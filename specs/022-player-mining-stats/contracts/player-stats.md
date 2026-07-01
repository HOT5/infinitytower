# Contract: `computePlayerStats` + combination rules

**Module**: `src/engine/mining/stats.ts` (NEW, pure — no `Math.random()`, no
`Date.now()`, no module-level mutable state).

```ts
export function computePlayerStats(
  content: MiningContent,
  sources: { equippedPickaxeId: string; statUpgradeLevels: Record<string, number> },
): PlayerStats;
```

## 1. Modifier gathering (order-independent)

Active modifiers = concat of:

1. **Base** — the starting point, not a modifier (`content.baseStats`).
2. **Equipped pickaxe** — `content.pickaxes.find(id === equippedPickaxeId).modifiers`.
   An unknown id contributes nothing (defensive; never throws).
3. **Stat upgrades** — for each `content.statUpgrades[i]` with level
   `L = statUpgradeLevels[id] ?? 0`, `L > 0` yields one modifier
   `{ stat, op, value: valuePerLevel × L }`. `L` is clamped to `[0, maxLevel]`.

Only the **equipped** pickaxe contributes (equipping replaces — US2 scenario 2).
Owned-but-unequipped pickaxes contribute nothing. Each active source is counted
**exactly once** (FR-007).

## 2. Combination per stat

Let, for a stat `s`, `flat(s) = Σ value` over active modifiers with
`stat===s, op==="flat"`, and `pct(s) = Σ value` over `op==="pct"`.

### 2.1 Additive stats — `hitPower`, `yieldMin`, `yieldMax`, `luck`

```
effective(s) = (base[s] + flat(s)) × (1 + pct(s))
```

Post-processing:
- `hitPower`: `Math.max(1, effective.round().toNumber())` — floored at 1 (FR-004;
  spec "tiny base, only pct" edge case).
- `luck`: `Decimal.min(base.luckCap, Decimal.max(0, effective))` — clamped to
  `[0, luckCap]`.
- `yieldMin`, `yieldMax`: kept as `Decimal`; after combination, enforce
  `yieldMax = Decimal.max(yieldMin, yieldMax)` (a pathological modifier set can
  never invert the range — the roll requires `min ≤ max`).

### 2.2 Capability stats — `hardnessCap`, `densityCap` (op `cap`)

```
effective(s) = max( base[s], max over active `cap` modifiers on s of value )
```

Returned as `number` (tier integer via `.toNumber()`). `flat`/`pct` modifiers on a
capability stat are rejected by validation and MUST NOT appear at runtime.

### 2.3 Zero-modifier identity

With no active modifiers, `flat = 0` and `pct = 0`, so
`effective = (base + 0) × (1 + 0) = base` exactly, and capability `= max(base) =
base`. Effective equals base with no drift (SC-001, edge case "zero upgrades").

## 3. Luck consumption (in `hitExtract`)

On a block break the yield roll is:

```ts
rollDecimal(rng, stats.yieldMin, stats.yieldMax, stats.luck)
```

Binding properties (already guaranteed by `src/engine/rng.ts`, unit-tested in
`tests/unit/rng.test.ts`):

- `luck` is clamped to `[0, 1]` inside `rollDecimal`.
- `luck = 0` → uniform draw across `[yieldMin, yieldMax]`.
- Higher `luck` → higher expected yield (bias `roll·(1−luck) + luck`).
- The result is **always** within `[yieldMin, yieldMax]` — never exceeds `max`
  (FR-005 / SC-004), for any luck up to the cap.

## 4. Purity & determinism

- `computePlayerStats` depends only on `content` + `sources` — same inputs →
  identical `PlayerStats` on every machine (FR-011 / SC-007).
- No randomness in stat computation; all variance is in the seeded yield roll.

## 5. Required checks (ponytail — one runnable check per non-trivial path)

`tests/unit/mining/stats.test.ts`:
- zero modifiers → effective === base for every stat (identity).
- one pickaxe flat + one pct on the same stat → `(base+flat)×(1+pct)` (SC-002).
- two sources (pickaxe + stat upgrade) on one stat → both counted once (SC-003);
  removing one drops to base + the remaining source.
- `hitPower` floored at 1 when base+mods would compute `< 1`.
- capability best-of: `max(base, sources)`; a higher-cap source unlocks its ore
  tier (FR-006).

`tests/unit/mining/stats.luck.test.ts`:
- fixed seed, ≥ 1000 breaks at `luck = luckCap` vs `luck = 0`: every roll ≤
  `yieldMax`; average(luckCap) > average(0) (SC-004).
