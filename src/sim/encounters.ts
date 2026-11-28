import { ENCOUNTERS } from '../data/encounters';
import { addItem, collectLootItem, hasItems, removeItems } from './inventory';
import { pickWeighted } from './prng';
import { pickRecruitableHeroId, recruitHero } from './squad';
import type { GameState, SimEvent } from './types';
import { getEffectiveVehicleStats } from './vehicleStats';

export function startEncounter(
  state: GameState,
  encounterId: string,
  events: SimEvent[],
  sourceEntityId?: number,
): void {
  const def = ENCOUNTERS[encounterId];
  if (!def) return;

  state.mode = 'encounter';
  state.vehicle.speed = 0;
  state.activeEncounter = {
    encounterId,
    sourceEntityId,
    offeredHeroTemplateId: def.isHeroRescue ? pickRecruitableHeroId(state) : undefined,
  };
  events.push({ type: 'encounter_started', encounterId });
}

export function resolveEncounterChoice(
  state: GameState,
  choiceId: string,
  events: SimEvent[],
): { ok: boolean; message: string; tone: 'info' | 'good' | 'warn' | 'danger' } {
  const active = state.activeEncounter;
  if (!active) return { ok: false, message: 'Không có sự kiện nào đang diễn ra.', tone: 'info' };

  const def = ENCOUNTERS[active.encounterId];
  const choice = def?.choices.find((c) => c.id === choiceId);
  if (!def || !choice) return { ok: false, message: 'Lựa chọn không hợp lệ.', tone: 'warn' };

  if (choice.requiredItem && !hasItems(state, [choice.requiredItem])) {
    return { ok: false, message: 'Bạn không đủ vật phẩm để chọn phương án này.', tone: 'warn' };
  }

  if (choice.requiredItem) {
    removeItems(state, [choice.requiredItem]);
  }

  const [nextRng, outcome] = pickWeighted(state.rngState, choice.outcomes);
  state.rngState = nextRng;

  const stats = getEffectiveVehicleStats(state.vehicle, state.squad);
  if (outcome.delta) {
    const d = outcome.delta;
    if (d.hp) {
      for (const m of state.squad.members) {
        if (m.hp > 0) m.hp = Math.max(0, Math.min(m.maxHp, m.hp + d.hp));
      }
    }
    if (d.hunger) state.squad.hunger = Math.max(0, Math.min(100, state.squad.hunger + d.hunger));
    if (d.thirst) state.squad.thirst = Math.max(0, Math.min(100, state.squad.thirst + d.thirst));
    if (d.fuel) state.vehicle.fuel = Math.max(0, Math.min(stats.maxFuel, state.vehicle.fuel + d.fuel));
    if (d.energy) state.vehicle.energy = Math.max(0, Math.min(stats.maxEnergy, state.vehicle.energy + d.energy));
    if (d.durability) {
      state.vehicle.durability = Math.max(
        0,
        Math.min(stats.maxDurability, state.vehicle.durability + d.durability),
      );
    }
  }

  if (outcome.grantItems) {
    for (const item of outcome.grantItems) {
      collectLootItem(state, item.itemId, item.quantity, 0.78);
    }
  }

  let message = outcome.logText;
  if (outcome.recruitOfferedHero && active.offeredHeroTemplateId) {
    const res = recruitHero(state, active.offeredHeroTemplateId, events);
    if (res.ok) {
      message = res.message;
    } else {
      // If seats full, grant supplies instead so player isn't blocked
      addItem(state, 'alloy_plate', 2);
      addItem(state, 'battery_pack', 1);
      message = `${res.message} Họ tặng lại 2 Tấm Hợp Kim & 1 Pin Năng Lượng cảm ơn.`;
    }
  }

  state.stats.encountersResolved += 1;
  state.activeEncounter = null;

  const anyAlive = state.squad.members.some((m) => m.hp > 0);
  if (!anyAlive) {
    state.mode = 'gameover';
    state.stats.deathReason = 'Tổ đội gục ngã trong sự kiện trên cao tốc.';
    events.push({ type: 'game_over', reason: state.stats.deathReason });
  } else {
    state.mode = 'driving';
  }

  return { ok: true, message, tone: outcome.tone };
}
