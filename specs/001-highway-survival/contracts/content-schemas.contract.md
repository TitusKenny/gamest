# Contract: Data-Driven Content Schemas (`src/data/`)

**Feature**: `001-highway-survival` (v2) | **Boundary**: Content Definitions <-> Simulation & Tests

All content tables MUST pass referential integrity checks in `tests/unit/dataIntegrity.test.ts`.

## 1. `VehicleChassisDef` (`src/data/chassis.ts`) — 6 Tiers
```ts
export type ChassisLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface VehicleChassisDef {
  level: ChassisLevel;
  name: string;                 // e.g. "Ô Tô Con Cũ" ... "Xe Bus Sinh Tồn" ... "Pháo Đài Di Động"
  spriteId: string;
  widthPx: number;              // virtual pixel width (e.g. 48 -> 96 px)
  heightPx: number;             // virtual pixel height (e.g. 22 -> 40 px)
  baseMaxSpeed: number;
  baseMaxFuel: number;
  baseMaxDurability: number;
  baseArmor: number;
  baseCargoSlots: number;
  seatCapacity: number;         // 2, 3, 4, 6, 7, 8
  maxPartLevelAllowed: number;  // caps part upgrades per chassis tier (e.g. 1, 2, 3, 4, 5, 5)
  minTotalPartLevels: number;   // required sum of installed part levels to evolve INTO this tier
  evolutionCost?: IngredientCost[];
  partAnchors: Record<VehiclePartKey, { x: number; y: number }>; // integer pixel offsets on chassis sprite
}
```

## 2. `VehiclePartDef` (`src/data/vehicleParts.ts`) — 6 Modular Tracks
```ts
export type VehiclePartKey =
  | 'engine'
  | 'fuelTank'
  | 'armorBumper'
  | 'roofTurret'
  | 'cargoCabin'
  | 'powerSolar';

export interface VehiclePartTierDef {
  level: 1 | 2 | 3 | 4 | 5;
  label: string;                // e.g. "Cản Gai Thép", "Pháo Máy Vulcan", "Tấm Pin Mặt Trời Lõi Kép"
  spriteOverlayId: string;      // rendered on chassis at partAnchors[partKey]
  cost: IngredientCost[];
  bonuses: {
    maxSpeed?: number;
    fuelEfficiency?: number;    // 0..0.4 burn reduction
    maxFuel?: number;
    maxEnergy?: number;
    solarRechargePerSec?: number;
    maxDurability?: number;
    armor?: number;
    ramDamage?: number;
    turretDps?: number;
    turretRangePx?: number;
    turretEnergyPerShot?: number;
    cargoSlots?: number;
    warmthInsulation?: number;
    heatInsulation?: number;
    acidResistance?: number;
    nightVisionBonus?: number;
    rareLootBonus?: number;
  };
}
```

## 3. `HeroTemplateDef` (`src/data/heroes.ts`) — 5 Roles
```ts
export type HeroRole = 'marksman' | 'mechanic' | 'medic_chef' | 'scout' | 'vanguard';

export interface HeroTemplateDef {
  id: string;
  name: string;
  role: HeroRole;
  spriteId: string;
  baseMaxHp: number;
  baseAttack: number;
  skillName: string;
  skillDescription: string;
  passiveBonus: {
    autoRepairPerSec?: number;      // Mechanic
    craftDiscount?: number;         // Mechanic (e.g. 0.15)
    consumableBoost?: number;       // Medic/Chef (e.g. 0.25)
    hungerDecayReduction?: number;  // Medic/Chef
    rareLootBonus?: number;         // Scout
    ramDefenseBonus?: number;       // Vanguard
    fireRateBonus?: number;         // Marksman
  };
}
```

## 4. `MonsterDef` (`src/data/monsters.ts`)
```ts
export type MonsterType = 'walker' | 'runner' | 'spitter' | 'raider' | 'boss_juggernaut';

export interface MonsterDef {
  type: MonsterType;
  name: string;
  spriteId: string;
  isBoss: boolean;
  baseHp: number;
  baseSpeed: number;
  baseDamage: number;
  xpReward: number;
  minDay: number;
  dropTable: LootEntry[];
}
```

## 5. `ItemDef`, `LootTableDef`, `CraftingRecipeDef`, `EncounterDef`
- `ItemDef` (`src/data/items.ts`): includes `food`, `water`, `medical`, `fuel`, `repair`, `material`, `monster_core`, `blueprint`.
- `LootTableDef` (`src/data/lootTables.ts`): 4 chest tiers (`wood`, `iron`, `silver`, `gold`).
- `CraftingRecipeDef` (`src/data/recipes.ts`): survival consumables & crafting components.
- `EncounterDef` (`src/data/encounters.ts`): includes SOS Hero Rescue encounters (`grantHeroTemplateId`), Trader, Military Wreck, Gas Station, Bandit/Zombie Ambush.
