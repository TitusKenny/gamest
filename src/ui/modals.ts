import { CHASSIS_TIERS } from '../data/chassis';
import { ENCOUNTERS } from '../data/encounters';
import {
  EQUIP_SLOTS,
  EQUIP_SLOT_LABELS,
  GEAR_DEFS,
  GEAR_RARITY_COLORS,
  type GearDef,
} from '../data/equipment';
import { HERO_TEMPLATES } from '../data/heroes';
import { INTRO_STORY_SLIDES } from '../data/introStory';
import { ITEMS } from '../data/items';
import { MINI_MAP_RARITIES, MINI_MAPS } from '../data/miniMaps';
import { getMissingMissionItemIds } from '../data/missions';
import type { VehiclePartTierDef } from '../data/vehicleParts';
import { ZONE_BY_TIER } from '../data/zones';
import { GRAPHICS_PRESETS, type GraphicsQuality } from '../render/graphicsConfig';
import {
  drawChassisPreview,
  drawEquipmentIcon,
  drawHeroPortrait,
  drawPartPreview,
} from '../render/uiSprites';
import { BATTLE_STAGES, type BattleArenaState } from '../sim/battleArena';
import { getItemCount, hasItems } from '../sim/inventory';
import {
  getCraftableRecipes,
  getNextChassisEvolution,
  getPartUpgradeStatuses,
} from '../sim/selectors';
import { getSquadCombatPower } from '../sim/miniMaps';
import { defaultPositionForRole, getHeroEffectiveStats, HERO_POSITION_LABELS } from '../sim/squad';
import type {
  EquipSlot,
  GameState,
  GearRarity,
  HeroPosition,
  ItemStack,
  VehiclePartKey,
  ZoneDifficultyTier,
} from '../sim/types';
import { getEffectiveVehicleStats } from '../sim/vehicleStats';
import type { ActiveModalTab } from './hud';

function formatGearChips(def: GearDef): string {
  const b = def.bonuses;
  const chips: string[] = [];
  if (b.attack) chips.push(`⚔+${b.attack}`);
  if (b.maxHp) chips.push(`❤+${b.maxHp}`);
  if (b.defense) chips.push(`🛡+${b.defense}`);
  if (b.fireRateBonus) chips.push(`🎯+${Math.round(b.fireRateBonus * 100)}%`);
  return chips.map((c) => `<span class="stat-chip">${c}</span>`).join('');
}

function formatPartBonusChips(tier: VehiclePartTierDef | null): string {
  if (!tier) return '<span class="stat-chip">MAX</span>';
  const b = tier.bonuses;
  const chips: string[] = [];
  if (b.maxSpeed) chips.push(`🚀 +${b.maxSpeed}`);
  if (b.fuelEfficiency) chips.push(`⛽ -${Math.round(b.fuelEfficiency * 100)}%`);
  if (b.maxFuel) chips.push(`⛽ +${b.maxFuel}`);
  if (b.maxEnergy) chips.push(`⚡ +${b.maxEnergy}`);
  if (b.solarRechargePerSec) chips.push(`☀ +${b.solarRechargePerSec}/s`);
  if (b.maxDurability) chips.push(`🛡 +${b.maxDurability}`);
  if (b.armor) chips.push(`Giáp +${Math.round(b.armor * 100)}%`);
  if (b.ramDamage) chips.push(`💥 Húc +${b.ramDamage}`);
  if (b.turretDps) chips.push(`🔫 DPS ${b.turretDps}`);
  if (b.cargoSlots) chips.push(`🎒 +${b.cargoSlots} ô`);
  if (b.warmthInsulation) chips.push(`🔥 +${Math.round(b.warmthInsulation * 100)}%`);
  if (b.rareLootBonus) chips.push(`📦 +${Math.round(b.rareLootBonus * 100)}%`);
  return chips.map((c) => `<span class="stat-chip">${c}</span>`).join('');
}

export interface ModalCallbacks {
  hasSave: boolean;
  graphicsQuality: GraphicsQuality;
  bgmMuted: boolean;
  introSlideIndex: number;
  onSetGraphics: (q: GraphicsQuality) => void;
  onToggleMute: () => void;
  onOpenStory: () => void;
  onIntroPrev: () => void;
  onIntroNext: () => void;
  onIntroFinish: () => void;
  onStartNew: () => void;
  onStartNewWithIntro: () => void;
  onContinueSave: () => void;
  onCloseModal: () => void;
  onUseItem: (itemId: string) => void;
  onDropItem: (itemId: string) => void;
  onCraftRecipe: (recipeId: string) => void;
  onUpgradePart: (partKey: VehiclePartKey) => void;
  onEvolveChassis: () => void;
  selectedHeroId: string | null;
  onSelectHero: (heroId: string | null) => void;
  onBroadcastSosRecruit: () => void;
  onDismissHero: (memberId: string) => void;
  onEquipGear: (heroId: string, gearUid: string) => void;
  onUnequipGear: (heroId: string, slot: EquipSlot) => void;
  onUseHeroSkill: (heroId: string) => void;
  onAbsorbCrystal: (heroId: string) => void;
  onSetHeroPosition: (heroId: string, pos: HeroPosition) => void;
  battleArena: BattleArenaState | null;
  onStartBattleStage: (stageId: string) => void;
  onTriggerBattleSkill: (heroId: string) => void;
  onLeaveBattleArena: () => void;
  onResolveEncounter: (choiceId: string) => void;
  onEnterMiniMap: () => void;
  onMiniMapMove: (dx: number, dy: number) => void;
  onMiniMapChoice: (choiceId: string) => void;
  onLeaveMiniMap: () => void;
  onChooseRouteZone: (tier: ZoneDifficultyTier) => void;
}

function formatCost(cost: readonly ItemStack[], discount = 0, state?: GameState): string {
  return cost
    .map((c) => {
      const need = Math.max(1, Math.ceil(c.quantity * (1 - discount)));
      const name = ITEMS[c.itemId]?.name ?? c.itemId;
      if (!state) return `${need}x ${name}`;
      const have = getItemCount(state, c.itemId);
      const ok = have >= need;
      return `<span style="color:${ok ? '#7ae59b' : '#ff8a96'}">${name} (${have}/${need})</span>`;
    })
    .join(' · ');
}

export function renderModal(
  root: HTMLElement,
  state: GameState,
  activeTab: ActiveModalTab,
  cb: ModalCallbacks,
): void {
  // 0. Opening Story Cutscene Modal (can open from Title or Start New)
  if (activeTab === 'intro') {
    const idx = Math.max(0, Math.min(INTRO_STORY_SLIDES.length - 1, cb.introSlideIndex));
    const slide = INTRO_STORY_SLIDES[idx];
    const isFirst = idx === 0;
    const isLast = idx === INTRO_STORY_SLIDES.length - 1;
    const dots = INTRO_STORY_SLIDES.map(
      (_, i) =>
        `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${i === idx ? slide.accentColor : '#3a4258'};margin:0 3px;"></span>`,
    ).join('');

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card" style="max-width:600px;border-color:${slide.accentColor};">
          <div class="modal-header" style="color:${slide.accentColor};">
            <span>📖 CỐT TRUYỆN MỞ ĐẦU · ${slide.chapter}</span>
            <div style="display:flex;gap:6px;">
              <button class="px-btn" data-btn="toggle-mute">${cb.bgmMuted ? '🔇 Tắt Nhạc' : '🔊 Nhạc Nền'}</button>
              <button class="px-btn" data-btn="intro-skip">⏭ Bỏ Qua</button>
            </div>
          </div>
          <div class="modal-body" style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;align-items:center;gap:12px;padding:10px 12px;background:#101420;border:2px solid ${slide.accentColor};">
              <div style="font-size:36px;line-height:1;">${slide.icon}</div>
              <div>
                <div style="font-size:10.5px;color:var(--muted);letter-spacing:0.6px;">${slide.chapter}</div>
                <h3 style="margin:2px 0 0;color:${slide.accentColor};font-size:16px;">${slide.title}</h3>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;font-size:13px;line-height:1.6;color:var(--text);padding:4px 2px;">
              ${slide.paragraphs.map((p) => `<p style="margin:0;">${p}</p>`).join('')}
            </div>
            <div class="card-item" style="border-color:${slide.accentColor};background:#121826;padding:8px 10px;">
              <span style="font-size:12px;color:#ffe5a3;">${slide.highlightTip}</span>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px;gap:8px;">
              <button class="px-btn" data-btn="intro-prev" ${isFirst ? 'disabled' : ''}>⬅ Chương Trước</button>
              <div>${dots}</div>
              ${
                isLast
                  ? `<button class="px-btn primary ready-glow" data-btn="intro-finish">🚀 Khởi Hành Sinh Tồn!</button>`
                  : `<button class="px-btn primary" data-btn="intro-next">Tiếp Theo ➡</button>`
              }
            </div>
          </div>
        </div>
      </div>
    `;
    root.querySelector('[data-btn="toggle-mute"]')?.addEventListener('click', cb.onToggleMute);
    root.querySelector('[data-btn="intro-prev"]')?.addEventListener('click', cb.onIntroPrev);
    root.querySelector('[data-btn="intro-next"]')?.addEventListener('click', cb.onIntroNext);
    root.querySelector('[data-btn="intro-finish"]')?.addEventListener('click', cb.onIntroFinish);
    root.querySelector('[data-btn="intro-skip"]')?.addEventListener('click', cb.onIntroFinish);
    return;
  }

  // 1. Title Screen
  if (state.mode === 'title') {
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card title-screen">
          <h1>TOÀN DÂN SINH TỒN TRÊN ĐƯỜNG CAO TỐC</h1>
          <div class="subtitle">Năm 2039 · Màn Sương Dị Biến cuốn nhân loại vào Cao Tốc Vô Tận · Độ Xe 6 Cấp & Hợp Tổ Đội Anh Hùng</div>
          <div class="title-actions">
            ${cb.hasSave ? `<button class="px-btn primary" data-btn="continue">▶ Tiếp Tục Hành Trình</button>` : ''}
            <button class="px-btn ${cb.hasSave ? '' : 'primary'}" data-btn="new-intro">🚗 Bắt Đầu Sinh Tồn Mới</button>
            <button class="px-btn" data-btn="open-story">📖 Xem Cốt Truyện</button>
            <button class="px-btn" data-btn="toggle-mute">${cb.bgmMuted ? '🔇 Nhạc: Tắt' : '🔊 Nhạc: Bật'}</button>
          </div>
          <div style="display:flex;justify-content:center;gap:6px;align-items:center;margin:8px 0;">
            <span style="font-size:11px;color:var(--muted)">🎨 Chế độ đồ họa:</span>
            ${(['low', 'medium', 'high'] as const)
              .map(
                (q) =>
                  `<button class="px-btn ${cb.graphicsQuality === q ? 'active' : ''}" data-gfx="${q}">${GRAPHICS_PRESETS[q].shortLabel}</button>`,
              )
              .join('')}
          </div>
          <div class="controls-hint">
            <b>Điều khiển:</b> <b>Xe tự động chạy khi còn xăng</b> · [W/S] hoặc [↑/↓] Chuyển làn né vật cản · [D/→] Tăng tốc · [A/←/Space] Phanh ·
            <b>Mỗi 1.5km chọn Ngã Rẽ · Mỗi 3km gặp Bản Đồ Lớn (6 phẩm chất tới Truyền Thuyết)</b> ·
            <b>Khi Siêu Thiên Tai không thể rời xe lục soát</b> · [1–8] Kỹ Năng · [I] Kho · [U] Độ Xe · [H] Tổ Đội · [G] Máy Phát · [K] Khiên.
          </div>
        </div>
      </div>
    `;
    root.querySelector('[data-btn="new-intro"]')?.addEventListener('click', cb.onStartNewWithIntro);
    root.querySelector('[data-btn="continue"]')?.addEventListener('click', cb.onContinueSave);
    root.querySelector('[data-btn="open-story"]')?.addEventListener('click', cb.onOpenStory);
    root.querySelector('[data-btn="toggle-mute"]')?.addEventListener('click', cb.onToggleMute);
    root.querySelectorAll('[data-gfx]').forEach((b) =>
      b.addEventListener('click', () => cb.onSetGraphics(b.getAttribute('data-gfx') as GraphicsQuality)),
    );
    return;
  }

  // 2. Game Over Screen
  if (state.mode === 'gameover') {
    const chassis = CHASSIS_TIERS[state.vehicle.chassisLevel];
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card title-screen">
          <h1 style="color:var(--danger)">HÀNH TRÌNH SINH TỒN KẾT THÚC</h1>
          <div class="subtitle">${state.stats.deathReason}</div>
          <div class="controls-hint">
            <div>📅 Số ngày sống sót: <b>Ngày ${state.clock.day}</b></div>
            <div>🛣 Quãng đường đã đi: <b>${(state.distanceMeters / 1000).toFixed(2)} km</b></div>
            <div>🚚 Cấp xe đạt được: <b>Cấp ${chassis.level} — ${chassis.name}</b></div>
            <div>📦 Rương đã mở: <b>${state.stats.chestsOpened}</b> · ☠ Quái đã hạ: <b>${state.stats.monstersKilled}</b> (Boss: ${state.stats.bossesKilled})</div>
          </div>
          <div class="title-actions">
            <button class="px-btn primary" data-btn="restart">🔄 Bắt Đầu Lượt Sinh Tồn Mới</button>
          </div>
        </div>
      </div>
    `;
    root.querySelector('[data-btn="restart"]')?.addEventListener('click', cb.onStartNew);
    return;
  }

  // 3. Road Encounter Modal
  if (state.mode === 'encounter' && state.activeEncounter) {
    const def = ENCOUNTERS[state.activeEncounter.encounterId];
    const offeredHero = state.activeEncounter.offeredHeroTemplateId
      ? HERO_TEMPLATES[state.activeEncounter.offeredHeroTemplateId]
      : null;

    if (def) {
      root.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="modal-header"><span>⚡ SỰ KIỆN CAO TỐC: ${def.title}</span></div>
            <div class="modal-body">
              <p>${def.description}</p>
              ${
                offeredHero
                  ? `<div class="card-item" style="margin-bottom:10px;border-color:var(--energy)">
                       <div class="hero-card-row">
                         <canvas class="px-preview" data-hero-portrait="${offeredHero.id}" style="width:48px;height:48px;"></canvas>
                         <div>
                           <h4>${offeredHero.name} <span class="badge">${offeredHero.roleLabel}</span></h4>
                           <div class="stat-chips">
                             <span class="stat-chip">❤ ${offeredHero.baseMaxHp}</span>
                             <span class="stat-chip">⚔ ${offeredHero.baseAttack}</span>
                             <span class="stat-chip">${offeredHero.skillShort}</span>
                           </div>
                         </div>
                       </div>
                     </div>`
                  : ''
              }
              <div style="display:flex;flex-direction:column;gap:6px;">
                ${(() => {
                  const missingIds = getMissingMissionItemIds(state);
                  return def.choices
                    .map((c) => {
                      const ok = !c.requiredItem || hasItems(state, [c.requiredItem]);
                      const best = c.outcomes[0];
                      const rewardParts: string[] = [];
                      const matchedMissing: string[] = [];
                      if (best?.delta?.fuel && best.delta.fuel > 0) rewardParts.push(`+${best.delta.fuel} Xăng`);
                      if (best?.delta?.energy && best.delta.energy > 0) rewardParts.push(`+${best.delta.energy}⚡`);
                      for (const g of best?.grantItems ?? []) {
                        const nm = ITEMS[g.itemId]?.name ?? g.itemId;
                        rewardParts.push(`+${g.quantity}x ${nm}`);
                        if (missingIds.has(g.itemId)) matchedMissing.push(nm);
                      }
                      const priorityBadge =
                        matchedMissing.length > 0
                          ? ` <span class="badge" style="border-color:var(--ok);color:#7ae59b;">⭐ ƯU TIÊN NV (${matchedMissing.join(', ')})</span>`
                          : '';
                      const hintLine =
                        rewardParts.length > 0
                          ? `<div style="font-size:10.5px;color:#7ae59b;font-weight:400;margin-top:2px;">🎁 Nhận: ${rewardParts.join(', ')}</div>`
                          : '';
                      return `<button class="px-btn ${ok ? 'primary' : ''} ${matchedMissing.length > 0 ? 'ready-glow' : ''}" style="text-align:left;" data-choice="${c.id}" ${ok ? '' : 'disabled'}>
                        <div>${c.label}${priorityBadge}</div>
                        ${hintLine}
                      </button>`;
                    })
                    .join('');
                })()}
              </div>
            </div>
          </div>
        </div>
      `;
      root.querySelectorAll<HTMLCanvasElement>('[data-hero-portrait]').forEach((c) => {
        drawHeroPortrait(c, c.getAttribute('data-hero-portrait')!);
      });
      root.querySelectorAll('[data-choice]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-choice');
          if (id) cb.onResolveEncounter(id);
        });
      });
      return;
    }
  }

  // 3b. Multi-Stage Mini-Map Dungeon Modal (Combat / Horror / Puzzle / Scavenge · 6 Rarity Tiers)
  if (state.mode === 'minimap' && state.activeMiniMap) {
    const active = state.activeMiniMap;
    const def = MINI_MAPS[active.miniMapId];
    const rDef = MINI_MAP_RARITIES[active.rarity ?? 'common'];
    if (def) {
      const squadPower = getSquadCombatPower(state);
      const rarityBadge = `<span class="badge" style="border-color:${rDef.color};color:${rDef.color};font-weight:700;">★ ${rDef.label.toUpperCase()}</span>`;
      const scaledXp = Math.round(def.rewardXp * rDef.rewardMultiplier);

      if (!active.entered) {
        const scaledRewardsText = [
          ...def.rewardItems.map(
            (it) => `+${Math.max(1, Math.round(it.quantity * rDef.rewardMultiplier))}x ${ITEMS[it.itemId]?.name ?? it.itemId}`,
          ),
          ...(rDef.bonusBlueprintQty > 0 ? [`+${rDef.bonusBlueprintQty}x Bản Thiết Kế Khung Gầm`] : []),
          `+${scaledXp} XP`,
        ].join(' · ');

        root.innerHTML = `
          <div class="modal-backdrop">
            <div class="modal-card" style="border-color:${rDef.color}">
              <div class="modal-header" style="color:${rDef.color}">
                <span>${def.mapLabel} — ${def.title} ${rarityBadge}</span>
              </div>
              <div class="modal-body">
                <p style="margin-top:0;">${def.summary}</p>
                <div class="card-item" style="margin-bottom:10px;border-color:${rDef.color}">
                  <h4>🗺 Quy Mô Bản Đồ: Lưới ${active.gridCols}×${active.gridRows} · ${active.roomsRequired} khu vực · ⏳ ${rDef.timeLimitSec}s</h4>
                  <div class="stat-chips" style="margin-bottom:5px;">
                    <span class="stat-chip" style="color:${rDef.color}">Phẩm chất: ${rDef.label}</span>
                    <span class="stat-chip">☠ Độ khó x${rDef.difficultyMultiplier}</span>
                    <span class="stat-chip">🎁 Thưởng x${rDef.rewardMultiplier}</span>
                    <span class="stat-chip">⚔ Công đội: ${squadPower}</span>
                    <span class="stat-chip">⚡ Pin: ${Math.round(state.vehicle.energy)}</span>
                  </div>
                  <p style="color:#ffe5a3;margin:0;">🎁 Dự kiến: ${scaledRewardsText}</p>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button class="px-btn primary" data-mm="enter">🚪 Vào Bản Đồ (${rDef.label})</button>
                  <button class="px-btn" data-mm="leave">🚗 Bỏ Qua, Đi Tiếp</button>
                </div>
              </div>
            </div>
          </div>
        `;
        root.querySelector('[data-mm="enter"]')?.addEventListener('click', cb.onEnterMiniMap);
        root.querySelector('[data-mm="leave"]')?.addEventListener('click', cb.onLeaveMiniMap);
        return;
      }

      if (active.completed) {
        root.innerHTML = `
          <div class="modal-backdrop">
            <div class="modal-card" style="border-color:${rDef.color}">
              <div class="modal-header" style="color:${rDef.color}">
                <span>🏆 HOÀN THÀNH MAP ${rDef.label.toUpperCase()}: ${def.title}</span>
              </div>
              <div class="modal-body">
                ${active.lastResultText ? `<p style="color:#c8ffec">${active.lastResultText}</p>` : ''}
                <div class="card-item" style="margin-bottom:10px;border-color:${rDef.color}">
                  <h4>🎁 Tổng Phần Thưởng Đã Nhận (+${scaledXp} XP Tổ Đội · Thưởng x${rDef.rewardMultiplier})</h4>
                  <div class="stat-chips">
                    ${active.earnedSummary.map((s) => `<span class="stat-chip">${s}</span>`).join('')}
                  </div>
                </div>
                <button class="px-btn primary" data-mm="leave">🚗 Quay Lại Đường Cao Tốc</button>
              </div>
            </div>
          </div>
        `;
        root.querySelector('[data-mm="leave"]')?.addEventListener('click', cb.onLeaveMiniMap);
        return;
      }

      const activeNode = active.activeNodeIndex !== null ? active.nodes[active.activeNodeIndex] : null;
      const stage = activeNode ? def.stages[activeNode.stageIndex] : null;
      const nodeIcon =
        def.kind === 'combat' ? '⚔' : def.kind === 'horror' ? '👻' : def.kind === 'puzzle' ? '🧩' : '📦';
      const exitUnlocked = active.roomsCleared >= active.roomsRequired;
      const cellSize = active.gridCols >= 8 ? 32 : active.gridCols >= 7 ? 36 : 40;

      const gridCells: string[] = [];
      for (let gy = 0; gy < active.gridRows; gy++) {
        for (let gx = 0; gx < active.gridCols; gx++) {
          const isPlayer = gx === active.playerX && gy === active.playerY;
          const node = active.nodes.find((n) => n.x === gx && n.y === gy);
          const dist = Math.abs(gx - active.playerX) + Math.abs(gy - active.playerY);
          const isAdj = dist === 1 && !stage;

          let cls = 'mm-cell';
          let icon = '·';
          if (isPlayer) {
            cls += ' player';
            icon = '🧑';
          } else if (node) {
            if (node.cleared) {
              cls += ' cleared';
              icon = '✓';
            } else if (node.kind === 'exit') {
              cls += ' exit';
              icon = exitUnlocked ? '🏁' : '🔒';
            } else {
              cls += ' event';
              icon = nodeIcon;
            }
          }
          if (isAdj) cls += ' adj';

          const dx = gx - active.playerX;
          const dy = gy - active.playerY;
          gridCells.push(
            `<button class="${cls}" ${isAdj ? `data-mm-move="${dx},${dy}"` : 'disabled'}>${icon}</button>`,
          );
        }
      }

      root.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card" style="border-color:${rDef.color}">
            <div class="modal-header" style="color:${rDef.color}">
              <span>${def.mapLabel} ${rarityBadge} · ${active.roomsCleared}/${active.roomsRequired} khu vực</span>
              <span class="badge" data-mm-timer style="border-color:${active.timeRemainingSec <= 15 ? 'var(--danger)' : rDef.color};color:${active.timeRemainingSec <= 15 ? '#ff7b89' : '#ffe5a3'}">
                ⏳ ${Math.ceil(active.timeRemainingSec)}s · ⚔ ${squadPower} · ⚡ ${Math.round(state.vehicle.energy)}
              </span>
            </div>
            <div class="modal-body">
              <div class="mm-layout">
                <div>
                  <div class="mm-grid" style="grid-template-columns:repeat(${active.gridCols},${cellSize}px);grid-template-rows:repeat(${active.gridRows},${cellSize}px);">${gridCells.join('')}</div>
                  <div style="font-size:10px;color:var(--muted);margin-top:4px;text-align:center;">
                    🤖 Tự động di chuyển (${active.gridCols}×${active.gridRows}) · ${exitUnlocked ? '🏁 Đang tiến tới Cổng Kho Báu!' : `Đang khám phá ${nodeIcon} (${active.roomsCleared}/${active.roomsRequired})`}
                  </div>
                </div>
                <div>
                  ${
                    active.lastResultText
                      ? `<div class="card-item" style="margin-bottom:8px;border-color:${active.lastResultTone === 'danger' || active.lastResultTone === 'warn' ? 'var(--danger)' : 'var(--ok)'}">
                           <p style="color:${active.lastResultTone === 'danger' || active.lastResultTone === 'warn' ? '#ffb3ba' : '#c8ffec'}">${active.lastResultText}</p>
                         </div>`
                      : ''
                  }
                  ${
                    stage
                      ? `<h4 style="margin:0 0 4px;color:${rDef.color}">${stage.title}</h4>
                         <p style="font-size:12px;color:var(--text);margin:0 0 8px;">${stage.prompt}</p>
                         <div style="display:flex;flex-direction:column;gap:5px;">
                           ${(() => {
                             const missingIds = getMissingMissionItemIds(state);
                             return stage.options
                               .map((o) => {
                                 const ok = !o.energyCost || state.vehicle.energy >= o.energyCost;
                                 const matchedMissing: string[] = [];
                                 const rewardStr = (o.stageBonusItems ?? [])
                                   .map((it) => {
                                     const nm = ITEMS[it.itemId]?.name ?? it.itemId;
                                     const scaledQty = Math.max(1, Math.round(it.quantity * rDef.rewardMultiplier));
                                     if (missingIds.has(it.itemId)) matchedMissing.push(nm);
                                     return `+${scaledQty}x ${nm}`;
                                   })
                                   .join(', ');
                                 const priorityBadge =
                                   matchedMissing.length > 0
                                     ? ` <span class="badge" style="border-color:var(--ok);color:#7ae59b;">⭐ ƯU TIÊN NV (${matchedMissing.join(', ')})</span>`
                                     : '';
                                 const scaledDmg = Math.round((o.failHpDamage ?? 14) * rDef.difficultyMultiplier);
                                 const scaledPower =
                                   o.combatMinPower !== undefined
                                     ? Math.round(o.combatMinPower * rDef.difficultyMultiplier)
                                     : null;
                                 const scaledAmbush =
                                   o.ambushChance !== undefined
                                     ? Math.min(85, Math.round((o.ambushChance + rDef.ambushBonus) * 100))
                                     : null;
                                 const riskStr = scaledAmbush !== null
                                   ? `⚠ ${scaledAmbush}% quái (-${scaledDmg} HP)`
                                   : scaledPower !== null
                                     ? `⚔ Yêu cầu Công ≥ ${scaledPower} (Thất bại -${scaledDmg} HP)`
                                     : o.energyCost
                                       ? `⚡ -${o.energyCost}⚡ (An toàn)`
                                       : '';
                                 return `<button class="px-btn ${ok ? 'primary' : ''} ${matchedMissing.length > 0 ? 'ready-glow' : ''}" style="text-align:left;" data-mm-choice="${o.id}" ${ok ? '' : 'disabled'}>
                                   <div>${o.label}${priorityBadge}</div>
                                   ${
                                     rewardStr || riskStr
                                       ? `<div style="font-size:10.5px;font-weight:400;margin-top:2px;color:#c8ffec;">${rewardStr ? `🎁 ${rewardStr}` : ''}${rewardStr && riskStr ? ' · ' : ''}${riskStr ? `<span style="color:#ffd166;">${riskStr}</span>` : ''}</div>`
                                       : ''
                                   }
                                 </button>`;
                               })
                               .join('');
                           })()}
                         </div>`
                      : `<div class="card-item">
                           <h4>🧭 Đang Di Chuyển Trong ${def.mapLabel} (${rDef.label})</h4>
                           <p>Di chuyển nhân vật <b>🧑</b> vào tất cả <b>${active.roomsRequired}</b> ô <b>${nodeIcon}</b>, sau đó tiến tới <b>🏁</b> để nhận kho báu x${rDef.rewardMultiplier} trước khi hết giờ!</p>
                         </div>`
                  }
                  <button class="px-btn danger" style="margin-top:8px;" data-mm="leave">🏃 Rút Lui Về Xe</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
      root.querySelectorAll('[data-mm-move]').forEach((btn) =>
        btn.addEventListener('click', () => {
          const [dx, dy] = btn.getAttribute('data-mm-move')!.split(',').map(Number);
          cb.onMiniMapMove(dx, dy);
        }),
      );
      root.querySelectorAll('[data-mm-choice]').forEach((btn) =>
        btn.addEventListener('click', () => cb.onMiniMapChoice(btn.getAttribute('data-mm-choice')!)),
      );
      root.querySelector('[data-mm="leave"]')?.addEventListener('click', cb.onLeaveMiniMap);
      return;
    }
  }

  // 3c. Route Fork Modal (Choose Easy +1 / Medium +2 / Hard +3 Zone & Background)
  if (state.mode === 'route_fork') {
    const baseDiff = state.zone.baseDifficulty;
    const tiers: ZoneDifficultyTier[] = ['easy', 'medium', 'hard'];
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card" style="border-color:var(--border-hi)">
          <div class="modal-header">
            <span>🗺 NGÃ RẼ CAO TỐC — CHỌN KHU VỰC TIẾP THEO (Độ khó gốc: ${baseDiff})</span>
          </div>
          <div class="modal-body">
            <p style="margin-top:0;color:var(--muted)">
              Chọn tuyến đường để đổi địa hình, tăng phần thưởng & quyết định <b>tỉ lệ phẩm chất Map lớn (3km/lần)</b> trong chặng <b>1.5 km</b>! Tuyến càng khó, tỉ lệ gặp Map Sử Thi / Huyền Thoại / Truyền Thuyết càng cao. Sau khi vượt qua sẽ tăng cố định Độ khó gốc lên <b>${baseDiff + 1}</b>.
            </p>
            <div class="modal-grid">
              ${tiers
                .map((tier) => {
                  const z = ZONE_BY_TIER[tier];
                  const labelTier = tier === 'easy' ? '🟢 DỄ' : tier === 'medium' ? '🟡 VỪA' : '🔴 KHÓ';
                  return `
                    <div class="card-item" style="border-color:${z.badgeColor}">
                      <div>
                        <h4 style="color:${z.badgeColor}">${labelTier} · ${z.name}</h4>
                        <div class="stat-chips">
                          <span class="stat-chip">Độ khó: ${baseDiff + z.difficultyDelta} (+${z.difficultyDelta})</span>
                          <span class="stat-chip">🎁 Thưởng x${z.rewardMultiplier}</span>
                          <span class="stat-chip">🛣 ${z.segmentLengthMeters}m</span>
                        </div>
                        <p style="margin-top:5px;">${z.description}</p>
                        <p style="color:#ffe5a3;margin-top:3px;">Thưởng vượt chặng: ${formatCost(z.completionBonusItems)}${z.completionGearTier ? ' + ⚔ Trang bị' : ''}</p>
                      </div>
                      <button class="px-btn primary" data-route-tier="${tier}">Đi Tuyến Này</button>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>
      </div>
    `;
    root.querySelectorAll('[data-route-tier]').forEach((b) =>
      b.addEventListener('click', () => cb.onChooseRouteZone(b.getAttribute('data-route-tier') as ZoneDifficultyTier)),
    );
    return;
  }

  if (activeTab === 'none') {
    root.innerHTML = '';
    return;
  }

  // 4. Pause Modal (includes Graphics Mode Selector)
  if (activeTab === 'pause') {
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card title-screen">
          <h1>TẠM DỪNG</h1>
          <div class="subtitle">Tiến trình đã được tự động lưu trên trình duyệt.</div>
          <div style="display:flex;justify-content:center;gap:6px;align-items:center;margin:10px 0;">
            <span style="font-size:11px;color:var(--muted)">🎨 Đồ họa:</span>
            ${(['low', 'medium', 'high'] as const)
              .map(
                (q) =>
                  `<button class="px-btn ${cb.graphicsQuality === q ? 'active' : ''}" data-gfx="${q}">${GRAPHICS_PRESETS[q].label}</button>`,
              )
              .join('')}
          </div>
          <div class="title-actions">
            <button class="px-btn primary" data-btn="close">▶ Tiếp Tục Lái Xe</button>
            <button class="px-btn danger" data-btn="new">🔄 Chơi Lại Từ Đầu</button>
          </div>
        </div>
      </div>
    `;
    root.querySelector('[data-btn="close"]')?.addEventListener('click', cb.onCloseModal);
    root.querySelector('[data-btn="new"]')?.addEventListener('click', cb.onStartNew);
    root.querySelectorAll('[data-gfx]').forEach((b) =>
      b.addEventListener('click', () => cb.onSetGraphics(b.getAttribute('data-gfx') as GraphicsQuality)),
    );
    return;
  }

  // 4b. Full Scrollable Survival Log Modal
  if (activeTab === 'log') {
    const entries = [...state.log].reverse();
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">
            <span>📜 NHẬT KÝ SINH TỒN ĐẦY ĐỦ (${entries.length} thông báo gần nhất)</span>
            <button class="px-btn" data-btn="close">Đóng [Esc]</button>
          </div>
          <div class="modal-body">
            <div style="display:flex;flex-direction:column;gap:6px;">
              ${
                entries.length === 0
                  ? '<p>Chưa có thông báo nào.</p>'
                  : entries
                      .map(
                        (l) => `
                          <div class="card-item" style="padding:6px 10px;">
                            <div class="log-item ${l.tone}" style="font-size:12.5px;"><b>[Ngày ${l.day}]</b> ${l.text}</div>
                          </div>
                        `,
                      )
                      .join('')
              }
            </div>
          </div>
        </div>
      </div>
    `;
    root.querySelector('[data-btn="close"]')?.addEventListener('click', cb.onCloseModal);
    return;
  }

  // 5. Inventory & Crafting Modal
  if (activeTab === 'inventory') {
    const stats = getEffectiveVehicleStats(state.vehicle, state.squad);
    const recipes = getCraftableRecipes(state);
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">
            <span>🎒 KHO XE (${state.inventory.slots.length}/${stats.cargoSlots} ô) & CHẾ TẠO</span>
            <button class="px-btn" data-btn="close">Đóng [Esc]</button>
          </div>
          <div class="modal-body">
            <h4 style="margin:0 0 6px;color:var(--border-hi)">Vật Tư Trong Kho</h4>
            <div class="modal-grid" style="margin-bottom:12px;">
              ${
                state.inventory.slots.length === 0
                  ? '<p>Kho xe trống rỗng. Hãy mở Rương Tiếp Tế ven đường!</p>'
                  : state.inventory.slots
                      .map((slot) => {
                        const def = ITEMS[slot.itemId];
                        return `
                          <div class="card-item">
                            <div>
                              <h4>${def?.name ?? slot.itemId} <span class="badge">x${slot.quantity}/${def?.stackLimit ?? 99}</span></h4>
                              <p>${def?.description ?? ''}</p>
                            </div>
                            <div style="display:flex;gap:4px;">
                              ${
                                def?.effects
                                  ? `<button class="px-btn primary" style="flex:1;" data-use="${slot.itemId}">Sử dụng</button>`
                                  : `<span class="badge" style="flex:1;text-align:center;">Nguyên liệu</span>`
                              }
                              <button class="px-btn danger" data-drop="${slot.itemId}" title="Bỏ 1 cái để trống kho">🗑 -1</button>
                            </div>
                          </div>
                        `;
                      })
                      .join('')
              }
            </div>

            <h4 style="margin:0 0 6px;color:var(--energy)">Bàn Chế Tạo Sinh Tồn</h4>
            <div class="modal-grid">
              ${recipes
                .map(
                  ({ recipe, meetsChassis, canCraft, discount }) => `
                    <div class="card-item">
                      <div>
                        <h4>${recipe.name} (x${recipe.outputQty})</h4>
                        <p>Cần: ${formatCost(recipe.ingredients, discount, state)}</p>
                        ${!meetsChassis ? `<p style="color:var(--danger)">🔒 Yêu cầu Tiến Hóa Xe (Khung Gầm) lên Cấp ${recipe.requiredChassisLevel} (${CHASSIS_TIERS[recipe.requiredChassisLevel as 1 | 2 | 3 | 4 | 5 | 6]?.shortName ?? ''}) trong Xưởng [U]</p>` : ''}
                      </div>
                      <button class="px-btn ${canCraft ? 'primary' : ''}" data-craft="${recipe.id}" ${canCraft ? '' : 'disabled'}>Chế Tạo</button>
                    </div>
                  `,
                )
                .join('')}
            </div>
          </div>
        </div>
      </div>
    `;
    root.querySelector('[data-btn="close"]')?.addEventListener('click', cb.onCloseModal);
    root.querySelectorAll('[data-use]').forEach((b) =>
      b.addEventListener('click', () => cb.onUseItem(b.getAttribute('data-use')!)),
    );
    root.querySelectorAll('[data-drop]').forEach((b) =>
      b.addEventListener('click', () => cb.onDropItem(b.getAttribute('data-drop')!)),
    );
    root.querySelectorAll('[data-craft]').forEach((b) =>
      b.addEventListener('click', () => cb.onCraftRecipe(b.getAttribute('data-craft')!)),
    );
    return;
  }

  // 6. Modular Garage & 6-Tier Chassis Evolution Modal (Visual-first Pixel Previews)
  if (activeTab === 'garage') {
    const chassis = CHASSIS_TIERS[state.vehicle.chassisLevel];
    const parts = getPartUpgradeStatuses(state);
    const evo = getNextChassisEvolution(state);

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">
            <span>🔧 XƯỞNG ĐỘ XE — Cấp ${chassis.level}/6: ${chassis.name}</span>
            <button class="px-btn" data-btn="close">Đóng [Esc]</button>
          </div>
          <div class="modal-body">
            ${
              evo
                ? `<div class="card-item" style="margin-bottom:10px;border-color:${evo.canEvolve ? 'var(--ok)' : 'var(--border-hi)'}">
                     <div style="font-size:11px;color:var(--energy);font-weight:700;margin-bottom:4px;">
                       🚗 TIẾN HÓA XE (KHUNG GẦM) — Nâng cấp thân xe để mở trần linh kiện Lv.${evo.nextChassis.maxPartLevelAllowed}, thêm ghế & kho đồ
                     </div>
                     <div class="evo-preview-row">
                       <div class="evo-visuals">
                         <canvas class="px-preview" data-chassis-preview="${chassis.level}" style="width:116px;height:56px;"></canvas>
                         <span class="evo-arrow">➜</span>
                         <canvas class="px-preview" data-chassis-preview="${evo.nextChassis.level}" style="width:116px;height:56px;border-color:var(--border-hi)"></canvas>
                       </div>
                       <div style="flex:1;min-width:190px;">
                         <h4>Cấp ${evo.nextChassis.level}: ${evo.nextChassis.name}</h4>
                         <div class="stat-chips">
                           <span class="stat-chip">🔧 Trần linh kiện Lv.${evo.nextChassis.maxPartLevelAllowed}</span>
                           <span class="stat-chip">🪑 ${evo.nextChassis.seatCapacity} ghế</span>
                           <span class="stat-chip">🎒 ${evo.nextChassis.baseCargoSlots} ô</span>
                           <span class="stat-chip">🛡 ${evo.nextChassis.baseMaxDurability}</span>
                         </div>
                         <p style="margin-top:4px;">
                           <b>Điều kiện 1 (Độ xe):</b> <span style="color:${evo.meetsParts ? '#7ae59b' : '#ff8a96'}">Tổng bậc linh kiện ${evo.totalParts}/${evo.nextChassis.minTotalPartLevels}${evo.meetsParts ? ' ✓' : ' (hãy nâng các linh kiện bên dưới)'}</span>
                         </p>
                         <p style="margin-top:2px;"><b>Điều kiện 2 (Nguyên liệu):</b> ${formatCost(evo.nextChassis.evolutionCost ?? [], evo.discount, state)}</p>
                       </div>
                       <button class="px-btn ${evo.canEvolve ? 'primary ready-glow' : ''}" data-btn="evolve" ${evo.canEvolve ? '' : 'disabled'}>
                         🚀 Tiến Hóa Xe
                       </button>
                     </div>
                   </div>`
                : `<div class="card-item" style="margin-bottom:10px;border-color:var(--energy)">
                     <div class="evo-preview-row">
                       <canvas class="px-preview" data-chassis-preview="6" style="width:130px;height:62px;border-color:var(--energy)"></canvas>
                       <div>
                         <h4>👑 PHÁO ĐÀI DI ĐỘNG TẬN THẾ (Cấp 6/6)</h4>
                         <div class="stat-chips">
                           <span class="stat-chip">🪑 8 ghế</span>
                           <span class="stat-chip">🔫 Tháp pháo đôi</span>
                           <span class="stat-chip">🎒 42+ ô</span>
                         </div>
                       </div>
                     </div>
                   </div>`
            }

            <div class="modal-grid">
              ${parts
                .map((p) => {
                  const previewLv = p.isMax ? 5 : p.currentLevel + 1;
                  return `
                    <div class="card-item">
                      <div class="part-head">
                        <canvas class="px-preview" data-part-preview="${p.key}:${previewLv}" style="width:54px;height:42px;"></canvas>
                        <div style="flex:1;">
                          <h4>${p.name} <span class="badge">Lv.${p.currentLevel}/5</span></h4>
                          <div class="stat-chips">${formatPartBonusChips(p.nextTier)}</div>
                        </div>
                      </div>
                      ${
                        p.nextTier
                          ? `<p style="color:#d6dce8">${p.nextTier.label} · ${formatCost(p.nextTier.cost, p.discount, state)}</p>`
                          : `<p style="color:var(--ok)">Đã đạt cấp tối đa</p>`
                      }
                      ${
                        p.lockedByChassis
                          ? `<p style="color:var(--danger)">🔒 Đạt trần xe Cấp ${chassis.level} (tối đa Lv.${chassis.maxPartLevelAllowed}) — Bấm "🚀 Tiến Hóa Xe" lên Cấp ${chassis.level + 1} ở khung trên!</p>`
                          : ''
                      }
                      <button class="px-btn ${p.canUpgrade ? 'primary' : ''}" data-part="${p.key}" ${p.canUpgrade ? '' : 'disabled'}>
                        ${p.isMax ? 'MAX' : `Nâng Lv.${p.currentLevel + 1}`}
                      </button>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>
      </div>
    `;
    root.querySelectorAll<HTMLCanvasElement>('[data-chassis-preview]').forEach((c) => {
      const lv = Number(c.getAttribute('data-chassis-preview')) as 1 | 2 | 3 | 4 | 5 | 6;
      drawChassisPreview(c, lv, state.vehicle.parts);
    });
    root.querySelectorAll<HTMLCanvasElement>('[data-part-preview]').forEach((c) => {
      const [key, lvStr] = c.getAttribute('data-part-preview')!.split(':');
      drawPartPreview(c, key as VehiclePartKey, Number(lvStr));
    });
    root.querySelector('[data-btn="close"]')?.addEventListener('click', cb.onCloseModal);
    root.querySelector('[data-btn="evolve"]')?.addEventListener('click', cb.onEvolveChassis);
    root.querySelectorAll('[data-part]').forEach((b) =>
      b.addEventListener('click', () => cb.onUpgradePart(b.getAttribute('data-part') as VehiclePartKey)),
    );
    return;
  }

  // 7. Hero Squad & RPG Character Equipment Sheet Modal
  if (activeTab === 'squad') {
    const stats = getEffectiveVehicleStats(state.vehicle, state.squad);
    const selectedHero = cb.selectedHeroId
      ? state.squad.members.find((m) => m.id === cb.selectedHeroId) ?? null
      : null;

    if (selectedHero) {
      const tpl = HERO_TEMPLATES[selectedHero.templateId];
      const hs = getHeroEffectiveStats(selectedHero);
      const skillReady = selectedHero.skillCooldownSec <= 0;

      root.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="modal-header">
              <span>⚔ NHÂN VẬT & TRANG BỊ — ${selectedHero.name}</span>
              <div style="display:flex;gap:6px;">
                <button class="px-btn" data-btn="back-squad">⬅ Tổ Đội</button>
                <button class="px-btn" data-btn="close">Đóng [Esc]</button>
              </div>
            </div>
            <div class="modal-body">
              <div class="char-sheet">
                <div>
                  <div class="card-item" style="margin-bottom:8px;">
                    <div class="hero-card-row">
                      <canvas class="px-preview" data-hero-portrait="${selectedHero.templateId}" style="width:60px;height:60px;"></canvas>
                      <div style="flex:1;">
                        <h4>${selectedHero.name} <span class="badge">Lv.${selectedHero.level}</span></h4>
                        <div class="stat-chips">
                          <span class="stat-chip">${tpl?.roleLabel ?? selectedHero.role}</span>
                          <span class="stat-chip">❤ ${Math.ceil(selectedHero.hp)}/${hs.maxHp}</span>
                          <span class="stat-chip">⚔ ${hs.attack}</span>
                          <span class="stat-chip">🛡 ${hs.defense}</span>
                          <span class="stat-chip">🎯 +${Math.round(hs.fireRateBonus * 100)}%</span>
                        </div>
                      </div>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:4px;">
                      <span style="font-size:11px;color:#c8ffec"><b>Kỹ năng:</b> ${tpl?.skillName ?? ''} (${tpl?.skillShort ?? ''})</span>
                      <button class="px-btn ${skillReady ? 'primary' : ''}" data-btn="use-skill" ${skillReady ? '' : 'disabled'}>
                        ${skillReady ? '⚡ Dùng Kỹ Năng' : `⏳ ${Math.ceil(selectedHero.skillCooldownSec)}s`}
                      </button>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:6px;padding-top:6px;border-top:1px solid #2b3245;flex-wrap:wrap;">
                      <span style="font-size:11px;color:#4de6b8;"><b>💎 Tinh Thể đã hấp thụ:</b> Cấp #${selectedHero.crystalPower ?? 0} (Trong kho: ${getItemCount(state, 'energy_crystal')})</span>
                      <button class="px-btn ${getItemCount(state, 'energy_crystal') > 0 ? 'primary ready-glow' : ''}" data-btn="absorb-crystal" ${getItemCount(state, 'energy_crystal') > 0 ? '' : 'disabled'}>
                        💎 Hấp Thụ (+4⚔, +16❤)
                      </button>
                    </div>
                    <div style="display:flex;align-items:center;gap:4px;margin-top:6px;flex-wrap:wrap;">
                      <span style="font-size:11px;color:var(--muted);">Vị trí đội hình:</span>
                      ${(['frontline', 'backline', 'support'] as const)
                        .map((pos) => {
                          const curPos = selectedHero.position ?? defaultPositionForRole(selectedHero.role);
                          return `<button class="px-btn ${curPos === pos ? 'active' : ''}" style="padding:2px 6px;font-size:10.5px;" data-set-pos="${pos}">${HERO_POSITION_LABELS[pos]}</button>`;
                        })
                        .join('')}
                    </div>
                  </div>

                  <h4 style="margin:0 0 4px;color:var(--border-hi)">5 Ô Trang Bị Nhân Vật</h4>
                  <div class="equip-slot-list">
                    ${EQUIP_SLOTS.map((slot) => {
                      const equipped = selectedHero.equipment?.[slot] ?? null;
                      const def = equipped ? GEAR_DEFS[equipped.defId] : null;
                      const rarity = def ? def.rarity : 'empty';
                      const borderStyle = def ? `border-color:${GEAR_RARITY_COLORS[def.rarity]}` : '';
                      return `
                        <div class="equip-slot-row" style="${borderStyle}">
                          <div class="hero-card-row" style="flex:1;">
                            <canvas class="px-preview" data-gear-icon="${slot}:${rarity}" style="width:34px;height:34px;"></canvas>
                            <div>
                              <div style="font-size:11px;font-weight:700;color:${def ? GEAR_RARITY_COLORS[def.rarity] : 'var(--muted)'}">
                                ${EQUIP_SLOT_LABELS[slot]}: ${def ? def.name : 'Trống'}
                              </div>
                              ${def ? `<div class="stat-chips">${formatGearChips(def)}</div>` : ''}
                            </div>
                          </div>
                          ${
                            def
                              ? `<button class="px-btn danger" data-unequip="${slot}">Tháo</button>`
                              : `<span class="badge">Trống</span>`
                          }
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>

                <div>
                  <h4 style="margin:0 0 6px;color:var(--energy)">🎒 Kho Trang Bị (${state.gearBag.length} món)</h4>
                  <div class="gear-bag-list">
                    ${
                      state.gearBag.length === 0
                        ? '<div class="card-item"><p>Kho trang bị trống. Hãy mở Rương Tiếp Tế hoặc hạ Boss để nhận trang bị!</p></div>'
                        : state.gearBag
                            .map((item) => {
                              const def = GEAR_DEFS[item.defId];
                              if (!def) return '';
                              return `
                                <div class="equip-slot-row" style="border-color:${GEAR_RARITY_COLORS[def.rarity]}">
                                  <div class="hero-card-row" style="flex:1;">
                                    <canvas class="px-preview" data-gear-icon="${def.slot}:${def.rarity}" style="width:34px;height:34px;"></canvas>
                                    <div>
                                      <div style="font-size:11px;font-weight:700;color:${GEAR_RARITY_COLORS[def.rarity]}">${def.name}</div>
                                      <div class="stat-chips">
                                        <span class="stat-chip">${EQUIP_SLOT_LABELS[def.slot]}</span>
                                        ${formatGearChips(def)}
                                      </div>
                                    </div>
                                  </div>
                                  <button class="px-btn primary" data-equip="${item.uid}">Mặc</button>
                                </div>
                              `;
                            })
                            .join('')
                    }
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      root.querySelectorAll<HTMLCanvasElement>('[data-hero-portrait]').forEach((c) => {
        drawHeroPortrait(c, c.getAttribute('data-hero-portrait')!);
      });
      root.querySelectorAll<HTMLCanvasElement>('[data-gear-icon]').forEach((c) => {
        const [slot, rarity] = c.getAttribute('data-gear-icon')!.split(':');
        drawEquipmentIcon(c, slot as EquipSlot, rarity as GearRarity | 'empty');
      });
      root.querySelector('[data-btn="back-squad"]')?.addEventListener('click', () => cb.onSelectHero(null));
      root.querySelector('[data-btn="close"]')?.addEventListener('click', cb.onCloseModal);
      root.querySelector('[data-btn="use-skill"]')?.addEventListener('click', () => cb.onUseHeroSkill(selectedHero.id));
      root.querySelector('[data-btn="absorb-crystal"]')?.addEventListener('click', () => cb.onAbsorbCrystal(selectedHero.id));
      root.querySelectorAll('[data-set-pos]').forEach((b) =>
        b.addEventListener('click', () =>
          cb.onSetHeroPosition(selectedHero.id, b.getAttribute('data-set-pos') as HeroPosition),
        ),
      );
      root.querySelectorAll('[data-equip]').forEach((b) =>
        b.addEventListener('click', () => cb.onEquipGear(selectedHero.id, b.getAttribute('data-equip')!)),
      );
      root.querySelectorAll('[data-unequip]').forEach((b) =>
        b.addEventListener('click', () =>
          cb.onUnequipGear(selectedHero.id, b.getAttribute('data-unequip') as EquipSlot),
        ),
      );
      return;
    }

    const seatUnlockTier = (slotNum: number) => {
      for (const lv of [1, 2, 3, 4, 5, 6] as const) {
        if (CHASSIS_TIERS[lv].seatCapacity >= slotNum) return CHASSIS_TIERS[lv];
      }
      return CHASSIS_TIERS[6];
    };

    const slotCards: string[] = [];
    for (let i = 0; i < 8; i++) {
      const slotNum = i + 1;
      const m = state.squad.members[i];
      if (m) {
        const tpl = HERO_TEMPLATES[m.templateId];
        const hs = getHeroEffectiveStats(m);
        const equippedCount = EQUIP_SLOTS.filter((s) => Boolean(m.equipment?.[s])).length;
        slotCards.push(`
          <div class="card-item">
            <div class="hero-card-row">
              <canvas class="px-preview" data-hero-portrait="${m.templateId}" style="width:48px;height:48px;"></canvas>
              <div style="flex:1;">
                <h4>#${slotNum} ${m.name} <span class="badge">Lv.${m.level}</span></h4>
                <div class="stat-chips">
                  <span class="stat-chip">${tpl?.roleLabel ?? m.role}</span>
                  <span class="stat-chip">${HERO_POSITION_LABELS[m.position ?? defaultPositionForRole(m.role)]}</span>
                  <span class="stat-chip">❤ ${Math.ceil(m.hp)}/${hs.maxHp}</span>
                  <span class="stat-chip">⚔ ${hs.attack}</span>
                  <span class="stat-chip">💎#${m.crystalPower ?? 0}</span>
                  <span class="stat-chip">🎽 ${equippedCount}/5</span>
                </div>
              </div>
            </div>
            <p style="color:#c8ffec">${tpl?.skillShort ?? ''}</p>
            <div style="display:flex;gap:4px;">
              <button class="px-btn primary" style="flex:1;" data-inspect-hero="${m.id}">⚔ Trang Bị & Kỹ Năng</button>
              ${m.isLeader ? '' : `<button class="px-btn danger" data-dismiss="${m.id}">Rời</button>`}
            </div>
          </div>
        `);
      } else if (slotNum <= stats.seatCapacity) {
        const canSos = state.vehicle.energy >= 15;
        slotCards.push(`
          <div class="card-item" style="border-style:dashed;border-color:var(--energy);background:#141e26;">
            <div>
              <h4 style="color:var(--energy)">🟢 Vị Trí #${slotNum} — Đã Mở</h4>
              <p>Ghế trống sẵn sàng đón Anh hùng mới.</p>
            </div>
            <button class="px-btn ${canSos ? 'primary' : ''}" data-btn="sos-recruit" ${canSos ? '' : 'disabled'}>
              📡 Phát SOS Chiêu Mộ (15⚡)
            </button>
          </div>
        `);
      } else {
        const reqChassis = seatUnlockTier(slotNum);
        slotCards.push(`
          <div class="card-item" style="opacity:0.55;border-style:dashed;border-color:#444b60;background:#11131b;">
            <div>
              <h4 style="color:var(--muted)">🔒 Vị Trí #${slotNum} — Bị Khóa</h4>
              <p>Tiến hóa lên <b>Cấp ${reqChassis.level}: ${reqChassis.shortName}</b> để mở ghế này.</p>
            </div>
            <span class="badge">Cần Xe Cấp ${reqChassis.level}</span>
          </div>
        `);
      }
    }

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">
            <span>👥 TỔ ĐỘI (${state.squad.members.length}/${stats.seatCapacity} ghế) · 🎒 Kho Trang Bị: ${state.gearBag.length}</span>
            <button class="px-btn" data-btn="close">Đóng [Esc]</button>
          </div>
          <div class="modal-body">
            <div class="modal-grid">
              ${slotCards.join('')}
            </div>
          </div>
        </div>
      </div>
    `;
    root.querySelectorAll<HTMLCanvasElement>('[data-hero-portrait]').forEach((c) => {
      drawHeroPortrait(c, c.getAttribute('data-hero-portrait')!);
    });
    root.querySelector('[data-btn="close"]')?.addEventListener('click', cb.onCloseModal);
    root.querySelectorAll('[data-inspect-hero]').forEach((b) =>
      b.addEventListener('click', () => cb.onSelectHero(b.getAttribute('data-inspect-hero')!)),
    );
    root.querySelectorAll('[data-btn="sos-recruit"]').forEach((b) =>
      b.addEventListener('click', cb.onBroadcastSosRecruit),
    );
    root.querySelectorAll('[data-dismiss]').forEach((b) =>
      b.addEventListener('click', () => cb.onDismissHero(b.getAttribute('data-dismiss')!)),
    );
    return;
  }

  // 8. Animated Battle Map Arena Modal (Live Canvas Combat + Formation + Skills + Crystal Rewards!)
  if (activeTab === 'battle') {
    const arena = cb.battleArena;
    const inDisaster = state.weather.activeDisaster !== 'none';

    if (!arena) {
      root.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-card" style="max-width:680px;border-color:#ff6b6b;">
            <div class="modal-header" style="color:#ff6b6b;">
              <span>⚔ MAP CHIẾN ĐẤU TRỰC TIẾP — KIẾM 💎 TINH THỂ NĂNG LƯỢNG</span>
              <button class="px-btn" data-btn="close">Đóng [Esc]</button>
            </div>
            <div class="modal-body">
              ${
                inDisaster
                  ? `<div class="card-item" style="margin-bottom:10px;border-color:var(--danger);background:#2a1418;">
                       <p style="margin:0;color:#ffb3ba;">⛈ <b>Đang có Siêu Thiên Tai!</b> Không thể rời xe tiến vào Map Chiến Đấu lúc này — Hãy đợi hết thiên tai rồi quay lại.</p>
                     </div>`
                  : ''
              }
              <h4 style="margin:0 0 6px;color:var(--energy);">Đội Hình Xuất Kích (Bấm để đổi vị trí Tiền Tuyến / Hậu Tuyến / Hỗ Trợ)</h4>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
                ${state.squad.members
                  .map((m) => {
                    const pos = m.position ?? defaultPositionForRole(m.role);
                    const nextPos: HeroPosition =
                      pos === 'frontline' ? 'backline' : pos === 'backline' ? 'support' : 'frontline';
                    const tpl = HERO_TEMPLATES[m.templateId];
                    return `<button class="px-btn" data-cycle-pos="${m.id}:${nextPos}" title="Bấm để đổi vị trí">
                      ${m.name.split(' ')[0]} (${tpl?.roleLabel ?? m.role}) · <b>${HERO_POSITION_LABELS[pos]}</b>
                    </button>`;
                  })
                  .join('')}
              </div>

              <div class="modal-grid">
                ${BATTLE_STAGES.map(
                  (st) => `
                    <div class="card-item" style="border-color:${st.difficulty === 3 ? '#ff4757' : st.difficulty === 2 ? '#ffd166' : '#5cd67d'};">
                      <div>
                        <h4>${st.name}</h4>
                        <div class="stat-chips" style="margin-bottom:5px;">
                          <span class="stat-chip">🧟 ${st.enemyCount} quái + 1 Boss</span>
                          <span class="stat-chip">💎 +${st.crystalReward} Tinh Thể</span>
                          <span class="stat-chip">🧱 +${st.alloyReward} Hợp Kim</span>
                          <span class="stat-chip">⭐ +${st.xpReward} XP</span>
                        </div>
                        <p style="margin:0;color:var(--muted);">Tổ đội xuất kích với hoạt ảnh chiến đấu trực tiếp theo vị trí Tiền Tuyến / Hậu Tuyến / Hỗ Trợ.</p>
                      </div>
                      <button class="px-btn primary" data-start-battle="${st.id}" ${inDisaster ? 'disabled' : ''}>
                        ⚔ Xuất Kích
                      </button>
                    </div>
                  `,
                ).join('')}
              </div>
            </div>
          </div>
        </div>
      `;
      root.querySelector('[data-btn="close"]')?.addEventListener('click', cb.onCloseModal);
      root.querySelectorAll('[data-cycle-pos]').forEach((b) =>
        b.addEventListener('click', () => {
          const [heroId, pos] = b.getAttribute('data-cycle-pos')!.split(':');
          cb.onSetHeroPosition(heroId, pos as HeroPosition);
        }),
      );
      root.querySelectorAll('[data-start-battle]').forEach((b) =>
        b.addEventListener('click', () => cb.onStartBattleStage(b.getAttribute('data-start-battle')!)),
      );
      return;
    }

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card" style="max-width:640px;border-color:${arena.finished ? (arena.victory ? 'var(--ok)' : 'var(--danger)') : '#ff6b6b'};">
          <div class="modal-header" style="color:${arena.finished ? (arena.victory ? 'var(--ok)' : 'var(--danger)') : '#ffd166'};">
            <span>⚔ ${arena.stage.name} ${arena.finished ? (arena.victory ? '— 🏆 CHIẾN THẮNG!' : '— ⚠ RÚT LUI') : '— ĐANG GIAO CHIẾN'}</span>
            <button class="px-btn danger" data-btn="leave-battle">🚗 Rời Trận</button>
          </div>
          <div class="modal-body" style="display:flex;flex-direction:column;gap:8px;">
            <canvas id="battle-arena-canvas" width="460" height="180" style="width:100%;height:auto;image-rendering:pixelated;border:2px solid var(--border-hi);background:#101420;"></canvas>
            ${
              arena.finished
                ? `<div class="card-item" style="border-color:${arena.victory ? 'var(--ok)' : 'var(--danger)'};">
                     <h4>${arena.victory ? '🏆 Toàn Bộ Địch Đã Bị Tiêu Diệt!' : '⚠ Tổ Đội Kiệt Sức & Đã Rút Về Xe An Toàn'}</h4>
                     ${
                       arena.rewardSummary.length > 0
                         ? `<div class="stat-chips" style="margin:6px 0;">${arena.rewardSummary.map((r) => `<span class="stat-chip">${r}</span>`).join('')}</div>`
                         : '<p style="margin:4px 0;">Hãy nâng cấp trang bị hoặc hấp thụ 💎 Tinh Thể Năng Lượng trong Tổ Đội [H] rồi quay lại!</p>'
                     }
                     <div style="display:flex;gap:8px;margin-top:6px;">
                       <button class="px-btn primary" data-btn="leave-battle">🚗 Quay Lại Cao Tốc</button>
                     </div>
                   </div>`
                : `<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
                     <span style="font-size:11px;color:var(--muted);">⚡ Kỹ năng trong trận:</span>
                     ${arena.heroes
                       .map(
                         (u) =>
                           `<button class="px-btn primary" data-arena-skill="${u.heroId}" ${u.hp <= 0 || u.skillCooldownSec > 0 ? 'disabled' : ''}>
                             ⚡ ${u.name} (${HERO_POSITION_LABELS[u.position].split(' ')[0]})
                           </button>`,
                       )
                       .join('')}
                   </div>`
            }
          </div>
        </div>
      </div>
    `;
    root.querySelectorAll('[data-btn="leave-battle"]').forEach((b) =>
      b.addEventListener('click', cb.onLeaveBattleArena),
    );
    root.querySelectorAll('[data-arena-skill]').forEach((b) =>
      b.addEventListener('click', () => cb.onTriggerBattleSkill(b.getAttribute('data-arena-skill')!)),
    );
  }
}
