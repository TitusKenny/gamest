import { GRAPHICS_PRESETS, type GraphicsQuality } from '../render/graphicsConfig';
import { getActiveBoss, getHudViewModel } from '../sim/selectors';
import type { GameState } from '../sim/types';

export type ActiveModalTab = 'none' | 'intro' | 'inventory' | 'garage' | 'squad' | 'battle' | 'log' | 'pause';

export interface HudCallbacks {
  graphicsQuality: GraphicsQuality;
  toastText: string;
  onCycleGraphics: () => void;
  onQuickUse: (itemId: string) => void;
  onMissionQuickAction: () => void;
  onUseHeroSkill: (heroId: string) => void;
  onOpenModal: (tab: ActiveModalTab) => void;
  onToggleGenerator: () => void;
  onToggleClimateShield: () => void;
  onToggleMute: () => void;
  onInteract: () => void;
  onEmergencyScavenge: () => void;
}

function barHtml(label: string, pct: number, colorVar: string): string {
  const clamped = Math.max(0, Math.min(100, pct));
  return `
    <div class="bar-row">
      <div class="bar-label"><span>${label}</span><span>${clamped}%</span></div>
      <div class="bar-track"><div class="bar-fill" style="width:${clamped}%;background:var(${colorVar});"></div></div>
    </div>
  `;
}

export function renderHud(
  root: HTMLElement,
  state: GameState,
  muted: boolean,
  cb: HudCallbacks,
): void {
  if (state.mode === 'title' || state.mode === 'gameover') {
    root.innerHTML = '';
    return;
  }

  const vm = getHudViewModel(state);
  const boss = getActiveBoss(state);
  const recentLogs = state.log.slice(-4);

  root.innerHTML = `
    <div class="hud-top">
      <div class="hud-box">
        <div class="hud-bars">
          ${barHtml('❤ Máu Đội', vm.hpPct, '--hp')}
          ${barHtml('⛽ Xăng', vm.fuelPct, '--fuel')}
          ${barHtml('🍖 Đói', vm.hungerPct, '--hunger')}
          ${barHtml('⚡ Năng Lượng', vm.energyPct, '--energy')}
          ${barHtml('💧 Khát', vm.thirstPct, '--thirst')}
          ${barHtml('🛡 Độ Bền Xe', vm.durabilityPct, '--durability')}
          ${barHtml('🔥 Thân Nhiệt', vm.warmthPct, '--warmth')}
        </div>
      </div>

      <div class="hud-box hud-center">
        <div class="hud-km">${vm.kmText} · ${vm.speedKmh} km/h</div>
        <div class="hud-phase">${vm.dayText}</div>
        <div class="hud-phase">${vm.chassisText} · ${vm.squadText}</div>
        <div class="hud-phase" style="color:${vm.zoneColor};font-weight:700;">🗺 ${vm.zoneText}</div>
        ${vm.alertBanner ? `<div class="hud-alert">${vm.alertBanner}</div>` : ''}
      </div>

      <div class="hud-box hud-resources">
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;">
          <span style="color:${vm.cargoUsed >= vm.cargoMax ? 'var(--danger)' : 'var(--border-hi)'}">🎒 Kho: ${vm.cargoUsed}/${vm.cargoMax} ô</span>
          <span style="color:var(--energy)">🎽 Trang bị: ${vm.gearCount}</span>
        </div>
        <div class="res-strip">
          <span class="res-chip" title="Gỗ Phế Liệu">🪵${vm.resources.wood}</span>
          <span class="res-chip" title="Sắt Phế Liệu">🔩${vm.resources.scrap}</span>
          <span class="res-chip" title="Linh Kiện Điện Tử">🔌${vm.resources.electronics}</span>
          <span class="res-chip" title="Tấm Hợp Kim">🧱${vm.resources.alloy}</span>
          <span class="res-chip" style="color:#4de6b8;" title="Tinh Thể Năng Lượng (vào Tổ Đội [H] cho Anh Hùng hấp thụ tăng sức mạnh)">💎${vm.resources.crystal}</span>
          <span class="res-chip" title="Bản Thiết Kế Khung Gầm">📜${vm.resources.blueprint}</span>
          ${vm.resources.fuelCan > 0 ? `<button class="res-chip usable" data-q-use="fuel_can" title="Dự phòng: Bấm nạp Xăng">⛽${vm.resources.fuelCan}</button>` : ''}
          ${vm.resources.battery > 0 ? `<button class="res-chip usable" data-q-use="battery_pack" title="Dự phòng: Bấm sạc Pin">⚡${vm.resources.battery}</button>` : ''}
          ${vm.resources.water > 0 ? `<button class="res-chip usable" data-q-use="water_bottle" title="Dự phòng: Bấm uống Nước">💧${vm.resources.water}</button>` : ''}
          ${vm.resources.food > 0 ? `<button class="res-chip usable" data-q-use="canned_food" title="Dự phòng: Bấm ăn">🍖${vm.resources.food}</button>` : ''}
        </div>
        <div class="evo-tracker ${vm.evoReady ? 'ready' : ''}">${vm.evoTrackerText}</div>
        ${
          vm.activeMission
            ? `<div class="evo-tracker" style="color:#8ce8ff;" title="${vm.activeMission.hint}">
                 📋 <b>NV:</b> ${vm.activeMission.title}<br/>
                 <span style="color:#7ae59b;">Thưởng: ${vm.activeMission.rewardText}</span>
                 ${
                   vm.activeMission.quickAction
                     ? `<div style="margin-top:4px;"><button class="px-btn primary ready-glow" style="width:100%;padding:4px 8px;font-size:11.5px;" data-action="mission-quick">${vm.activeMission.quickAction.label}</button></div>`
                     : ''
                 }
               </div>`
            : ''
        }
      </div>
    </div>

    ${
      cb.toastText && !boss
        ? `<div class="loot-toast">${cb.toastText}</div>`
        : ''
    }

    ${
      boss
        ? `<div class="boss-bar-wrap">
             <div class="boss-title"><span>☠ ${boss.name}</span><span>${Math.ceil(boss.hp)}/${boss.maxHp}</span></div>
             <div class="bar-track"><div class="bar-fill" style="width:${Math.max(0, Math.round((boss.hp / boss.maxHp) * 100))}%;background:var(--danger);"></div></div>
           </div>`
        : ''
    }

    <div class="hud-bottom">
      <div class="hud-box hud-log">
        <div class="hud-log-head">
          <span>📜 NHẬT KÝ SINH TỒN (${state.log.length})</span>
          <button class="res-chip usable" data-action="log">⤢ Mở rộng [J]</button>
        </div>
        <div class="hud-log-list">
          ${recentLogs.slice(-3).map((l) => `<div class="log-item ${l.tone}">[N${l.day}] ${l.text}</div>`).join('')}
        </div>
      </div>

      <div class="hud-right-bottom">
        <div class="skill-bar">
          ${vm.heroSkills
            .map(
              (s) =>
                `<button class="skill-btn ${s.ready ? 'ready' : ''}" data-hero-skill="${s.heroId}" ${s.ready ? '' : 'disabled'} title="${s.skillName}">
                  [${s.hotkey}] ${s.icon} ${s.shortName}${s.ready ? '' : ` (${s.cooldownSec}s)`}
                </button>`,
            )
            .join('')}
        </div>

        <div class="hud-actions">
          ${
            vm.needsEmergency
              ? `<button class="px-btn danger" data-action="emergency">${
                  vm.hasNearbyWreck ? '⛽ Hút Xăng Xác Xe Gần Đây' : '🚶 Đi Bộ Tìm Xăng (Rủi Ro)'
                }</button>`
              : ''
          }
          <button class="px-btn" data-action="inventory">🎒 Kho (${vm.cargoUsed}/${vm.cargoMax}) [I]</button>
          <button class="px-btn primary ${vm.evoReady || vm.canUpgradeAnyPart ? 'ready-glow' : ''}" data-action="garage">
            🔧 Độ Xe${vm.evoReady ? ' ★' : vm.canUpgradeAnyPart ? ' •' : ''} [U]
          </button>
          <button class="px-btn" data-action="squad">👥 Tổ Đội [H]</button>
          <button class="px-btn danger" data-action="battle" title="Vào Map Chiến Đấu trực tiếp với hoạt ảnh để kiếm Tinh Thể Năng Lượng">⚔ Chiến Đấu [B]</button>
          <button class="px-btn ${state.vehicle.generatorOn ? 'active' : ''}" data-action="generator" title="Đổi Xăng -> Năng Lượng cả ban đêm">⚙ Máy Phát [G]</button>
          <button class="px-btn ${state.vehicle.climateShieldOn ? 'active' : ''}" data-action="shield">🛡 Khiên [K]</button>
          <button class="px-btn" data-action="graphics">🎨 ${GRAPHICS_PRESETS[cb.graphicsQuality].shortLabel}</button>
          <button class="px-btn" data-action="mute">${muted ? '🔇' : '🔊'} [M]</button>
          <button class="px-btn" data-action="pause">⏸ [P]</button>
        </div>
      </div>
    </div>
  `;
}

export function bindHudEvents(root: HTMLElement, getCallbacks: () => HudCallbacks): void {
  root.addEventListener('pointerdown', (e) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const skillBtn = target.closest<HTMLButtonElement>('[data-hero-skill]');
    if (skillBtn && !skillBtn.disabled) {
      e.preventDefault();
      const heroId = skillBtn.getAttribute('data-hero-skill');
      if (heroId) getCallbacks().onUseHeroSkill(heroId);
      return;
    }

    const actionBtn = target.closest<HTMLElement>('[data-action]');
    if (actionBtn) {
      e.preventDefault();
      const cb = getCallbacks();
      const act = actionBtn.getAttribute('data-action');
      if (act === 'inventory') cb.onOpenModal('inventory');
      else if (act === 'garage') cb.onOpenModal('garage');
      else if (act === 'squad') cb.onOpenModal('squad');
      else if (act === 'battle') cb.onOpenModal('battle');
      else if (act === 'log') cb.onOpenModal('log');
      else if (act === 'pause') cb.onOpenModal('pause');
      else if (act === 'mission-quick') cb.onMissionQuickAction();
      else if (act === 'generator') cb.onToggleGenerator();
      else if (act === 'shield') cb.onToggleClimateShield();
      else if (act === 'graphics') cb.onCycleGraphics();
      else if (act === 'mute') cb.onToggleMute();
      else if (act === 'interact') cb.onInteract();
      else if (act === 'emergency') cb.onEmergencyScavenge();
      return;
    }

    const qBtn = target.closest<HTMLElement>('[data-q-use]');
    if (qBtn) {
      e.preventDefault();
      const id = qBtn.getAttribute('data-q-use');
      if (id) getCallbacks().onQuickUse(id);
    }
  });
}
