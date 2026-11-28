import { RetroBgm } from './audio/bgm';
import { RetroSfx } from './audio/sfx';
import { INTRO_STORY_SLIDES } from './data/introStory';
import { getMissionQuickAction } from './data/missions';
import {
  loadGraphicsQuality,
  nextGraphicsQuality,
  saveGraphicsQuality,
  type GraphicsQuality,
} from './render/graphicsConfig';
import { GameRenderer, VIRTUAL_HEIGHT, VIRTUAL_WIDTH, laneToScreenY } from './render/renderer';
import { drawHeroPortrait } from './render/uiSprites';
import {
  createBattleArena,
  renderBattleArena,
  stepBattleArena,
  triggerArenaHeroSkill,
  type BattleArenaState,
} from './sim/battleArena';
import { createNewGame } from './sim/createGame';
import { dispatchAction, stepSimulation } from './sim/stepSimulation';
import type { FrameInput, GameState, SimEvent } from './sim/types';
import { SaveRepository } from './storage/saveRepository';
import { bindHudEvents, renderHud, type ActiveModalTab } from './ui/hud';
import { renderModal } from './ui/modals';

const FIXED_DT = 1 / 60;
const AUTO_SAVE_INTERVAL_SEC = 30;

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hudRoot = document.getElementById('hud-root') as HTMLElement;
const modalRoot = document.getElementById('modal-root') as HTMLElement;

canvas.width = VIRTUAL_WIDTH;
canvas.height = VIRTUAL_HEIGHT;

let graphicsQuality: GraphicsQuality = loadGraphicsQuality();
const renderer = new GameRenderer(graphicsQuality);
const sfx = new RetroSfx();
const bgm = new RetroBgm();
const saveRepo = new SaveRepository();

function applyGraphicsQuality(q: GraphicsQuality): void {
  graphicsQuality = q;
  renderer.setQuality(q);
  saveGraphicsQuality(q);
  syncUi();
}

let state: GameState = createNewGame(Date.now(), false);
let activeModal: ActiveModalTab = 'none';
let battleArena: BattleArenaState | null = null;
let introSlideIndex = 0;
let introStartsNewGame = false;
let selectedHeroId: string | null = null;
let toastText = '';
let toastTimerSec = 0;
let autoSaveTimer = 0;
let uiSyncTimer = 0;

function syncBgmMood(): void {
  if (state.mode === 'title' || activeModal === 'intro') {
    bgm.setMood('story');
    return;
  }
  const hasBoss = state.monsters.some((m) => m.isBoss && m.hp > 0);
  const hasDisaster = state.weather.activeDisaster !== 'none';
  const hasHorde = Boolean(state.horde?.active);
  const inBattle = Boolean(battleArena && battleArena.running);
  bgm.setMood(hasBoss || hasDisaster || hasHorde || inBattle ? 'boss' : 'highway');
}

function toggleAllAudio(): void {
  const muted = sfx.toggleMute();
  bgm.setMuted(muted);
  if (!muted) {
    bgm.start();
    syncBgmMood();
  }
  syncUi();
}

function showToast(msg: string, durationSec = 3.5): void {
  toastText = msg;
  toastTimerSec = durationSec;
}

const heldKeys = new Set<string>();
const pendingEdge = { laneUp: false, laneDown: false, interact: false };

function getHudCallbacks() {
  return {
    graphicsQuality,
    toastText,
    onCycleGraphics: () => applyGraphicsQuality(nextGraphicsQuality(graphicsQuality)),
    onQuickUse: (itemId: string) => {
      dispatchAction(state, { type: 'USE_ITEM', itemId });
      const latest = state.log[state.log.length - 1];
      if (latest) showToast(latest.text, 2.2);
      saveRepo.save(state);
      syncUi();
    },
    onMissionQuickAction: () => {
      const qa = getMissionQuickAction(state);
      if (!qa) return;
      const res = dispatchAction(state, qa.action);
      handleSimEvents(res.events);
      sfx.playUpgrade();
      const latest = state.log[state.log.length - 1];
      if (latest) showToast(latest.text, 3.5);
      saveRepo.save(state);
      syncUi();
    },
    onUseHeroSkill: (heroId: string) => {
      dispatchAction(state, { type: 'USE_HERO_SKILL', heroId });
      sfx.playUpgrade();
      const latest = state.log[state.log.length - 1];
      if (latest) showToast(latest.text, 2.8);
      saveRepo.save(state);
      syncUi();
    },
    onOpenModal: (tab: ActiveModalTab) => {
      activeModal = tab;
      if (state.mode === 'driving') dispatchAction(state, { type: 'SET_PAUSED', paused: true });
      syncUi();
    },
    onToggleGenerator: () => {
      dispatchAction(state, { type: 'TOGGLE_GENERATOR' });
      const latest = state.log[state.log.length - 1];
      if (latest) showToast(latest.text, 2.4);
      syncUi();
    },
    onToggleClimateShield: () => {
      dispatchAction(state, { type: 'TOGGLE_CLIMATE_SHIELD' });
      syncUi();
    },
    onToggleMute: toggleAllAudio,
    onInteract: () => {
      pendingEdge.interact = true;
    },
    onEmergencyScavenge: () => {
      dispatchAction(state, { type: 'EMERGENCY_SCAVENGE' });
      saveRepo.save(state);
      syncUi();
    },
  };
}

function syncUi(): void {
  renderHud(hudRoot, state, sfx.muted, getHudCallbacks());

  renderModal(modalRoot, state, activeModal, {
    hasSave: saveRepo.hasSave(),
    graphicsQuality,
    bgmMuted: sfx.muted,
    introSlideIndex,
    onSetGraphics: applyGraphicsQuality,
    onToggleMute: toggleAllAudio,
    onOpenStory: () => {
      introSlideIndex = 0;
      introStartsNewGame = false;
      activeModal = 'intro';
      bgm.start('story');
      syncUi();
    },
    onIntroPrev: () => {
      introSlideIndex = Math.max(0, introSlideIndex - 1);
      syncUi();
    },
    onIntroNext: () => {
      introSlideIndex = Math.min(INTRO_STORY_SLIDES.length - 1, introSlideIndex + 1);
      sfx.playUpgrade();
      syncUi();
    },
    onIntroFinish: () => {
      activeModal = 'none';
      if (introStartsNewGame) {
        introStartsNewGame = false;
        saveRepo.clear();
        state = createNewGame(Date.now(), true);
        selectedHeroId = null;
        saveRepo.save(state);
        bgm.start('highway');
      }
      syncBgmMood();
      syncUi();
    },
    selectedHeroId,
    onSelectHero: (heroId) => {
      selectedHeroId = heroId;
      syncUi();
    },
    onStartNewWithIntro: () => {
      introSlideIndex = 0;
      introStartsNewGame = true;
      activeModal = 'intro';
      bgm.start('story');
      syncUi();
    },
    onStartNew: () => {
      saveRepo.clear();
      state = createNewGame(Date.now(), true);
      activeModal = 'none';
      selectedHeroId = null;
      saveRepo.save(state);
      bgm.start('highway');
      syncBgmMood();
      syncUi();
    },
    onContinueSave: () => {
      const res = saveRepo.load();
      if (res.ok && res.snapshot) {
        state = res.snapshot.state;
        activeModal = 'none';
        selectedHeroId = null;
      } else {
        state = createNewGame(Date.now(), true);
      }
      bgm.start('highway');
      syncBgmMood();
      syncUi();
    },
    onCloseModal: () => {
      activeModal = 'none';
      selectedHeroId = null;
      if (state.mode === 'paused') dispatchAction(state, { type: 'SET_PAUSED', paused: false });
      syncUi();
    },
    onUseItem: (itemId) => {
      dispatchAction(state, { type: 'USE_ITEM', itemId });
      saveRepo.save(state);
      syncUi();
    },
    onDropItem: (itemId) => {
      dispatchAction(state, { type: 'DROP_ITEM', itemId });
      saveRepo.save(state);
      syncUi();
    },
    onCraftRecipe: (recipeId) => {
      dispatchAction(state, { type: 'CRAFT_RECIPE', recipeId });
      sfx.playUpgrade();
      saveRepo.save(state);
      syncUi();
    },
    onUpgradePart: (partKey) => {
      const res = dispatchAction(state, { type: 'UPGRADE_VEHICLE_PART', partKey });
      handleSimEvents(res.events);
      saveRepo.save(state);
      syncUi();
    },
    onEvolveChassis: () => {
      const res = dispatchAction(state, { type: 'EVOLVE_CHASSIS' });
      handleSimEvents(res.events);
      saveRepo.save(state);
      syncUi();
    },
    onBroadcastSosRecruit: () => {
      const res = dispatchAction(state, { type: 'BROADCAST_SOS_RECRUIT' });
      handleSimEvents(res.events);
      sfx.playUpgrade();
      saveRepo.save(state);
      syncUi();
    },
    onDismissHero: (memberId) => {
      dispatchAction(state, { type: 'DISMISS_HERO', memberId });
      if (selectedHeroId === memberId) selectedHeroId = null;
      saveRepo.save(state);
      syncUi();
    },
    onEquipGear: (heroId, gearUid) => {
      dispatchAction(state, { type: 'EQUIP_GEAR', heroId, gearUid });
      sfx.playUpgrade();
      saveRepo.save(state);
      syncUi();
    },
    onUnequipGear: (heroId, slot) => {
      dispatchAction(state, { type: 'UNEQUIP_GEAR', heroId, slot });
      saveRepo.save(state);
      syncUi();
    },
    onUseHeroSkill: (heroId) => {
      dispatchAction(state, { type: 'USE_HERO_SKILL', heroId });
      sfx.playUpgrade();
      saveRepo.save(state);
      syncUi();
    },
    onAbsorbCrystal: (heroId) => {
      dispatchAction(state, { type: 'ABSORB_ENERGY_CRYSTAL', heroId });
      sfx.playUpgrade();
      const latest = state.log[state.log.length - 1];
      if (latest) showToast(latest.text, 3.0);
      saveRepo.save(state);
      syncUi();
    },
    onSetHeroPosition: (heroId, pos) => {
      dispatchAction(state, { type: 'SET_HERO_POSITION', heroId, position: pos });
      saveRepo.save(state);
      syncUi();
    },
    battleArena,
    onStartBattleStage: (stageId) => {
      battleArena = createBattleArena(state, stageId);
      bgm.start('boss');
      syncUi();
    },
    onTriggerBattleSkill: (heroId) => {
      if (battleArena && triggerArenaHeroSkill(battleArena, heroId)) {
        sfx.playUpgrade();
        syncUi();
      }
    },
    onLeaveBattleArena: () => {
      battleArena = null;
      activeModal = 'none';
      if (state.mode === 'paused') dispatchAction(state, { type: 'SET_PAUSED', paused: false });
      saveRepo.save(state);
      syncBgmMood();
      syncUi();
    },
    onResolveEncounter: (choiceId) => {
      const res = dispatchAction(state, { type: 'RESOLVE_ENCOUNTER', choiceId });
      handleSimEvents(res.events);
      saveRepo.save(state);
      syncUi();
    },
    onEnterMiniMap: () => {
      dispatchAction(state, { type: 'ENTER_MINIMAP' });
      syncUi();
    },
    onMiniMapMove: (dx, dy) => {
      const res = dispatchAction(state, { type: 'MINIMAP_MOVE', dx, dy });
      handleSimEvents(res.events);
      syncUi();
    },
    onMiniMapChoice: (choiceId) => {
      const res = dispatchAction(state, { type: 'MINIMAP_CHOICE', choiceId });
      handleSimEvents(res.events);
      saveRepo.save(state);
      syncUi();
    },
    onLeaveMiniMap: () => {
      dispatchAction(state, { type: 'LEAVE_MINIMAP' });
      saveRepo.save(state);
      syncUi();
    },
    onChooseRouteZone: (tier) => {
      const res = dispatchAction(state, { type: 'CHOOSE_ROUTE_ZONE', tier });
      handleSimEvents(res.events);
      sfx.playUpgrade();
      saveRepo.save(state);
      syncUi();
    },
  });
}

function handleSimEvents(events: SimEvent[]): void {
  let shouldSave = false;
  let shouldSyncModal = false;
  const vy = laneToScreenY(state.vehicle.laneOffsetY);

  for (const ev of events) {
    switch (ev.type) {
      case 'turret_fired':
        sfx.playShot();
        renderer.particles.spawn(116, vy - 14, 30, -8, '#fff5ad', 2, 0.12);
        break;
      case 'collision':
        sfx.playCollision();
        renderer.particles.burst(124, vy - 6, '#ff9f43', 7);
        break;
      case 'monster_killed':
        sfx.playCollision();
        renderer.particles.burst(200, vy - 8, ev.isBoss ? '#ffe066' : '#ff4757', ev.isBoss ? 18 : 8);
        if (ev.isBoss) shouldSave = true;
        break;
      case 'chest_opened':
        sfx.playChest();
        renderer.particles.burst(116, 150, '#ffe066', 10);
        if (state.log.length > 0) showToast(state.log[state.log.length - 1].text, 3.6);
        shouldSave = true;
        break;
      case 'part_upgraded':
      case 'chassis_evolved':
      case 'hero_recruited':
      case 'hero_leveled_up':
        sfx.playUpgrade();
        if (state.log.length > 0) showToast(state.log[state.log.length - 1].text, 3.5);
        shouldSave = true;
        break;
      case 'boss_spawned':
      case 'disaster_started':
      case 'wave_started':
        sfx.playAlert();
        break;
      case 'encounter_started':
      case 'game_over':
        shouldSyncModal = true;
        shouldSave = true;
        break;
      case 'milestone_reached':
        shouldSave = true;
        break;
    }
  }

  if (shouldSave) saveRepo.save(state);
  if (shouldSyncModal) syncUi();
}

window.addEventListener('keydown', (e) => {
  const code = e.code;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
    e.preventDefault();
  }
  heldKeys.add(code);

  if (state.mode === 'title' || state.mode === 'gameover') return;

  if (code === 'Escape') {
    if (activeModal !== 'none') {
      activeModal = 'none';
      if (state.mode === 'paused') dispatchAction(state, { type: 'SET_PAUSED', paused: false });
      syncUi();
    } else if (state.mode === 'driving') {
      activeModal = 'pause';
      dispatchAction(state, { type: 'SET_PAUSED', paused: true });
      syncUi();
    }
    return;
  }

  if (state.mode === 'minimap' && state.activeMiniMap?.entered && !state.activeMiniMap.completed && state.activeMiniMap.activeNodeIndex === null) {
    if (code === 'KeyW' || code === 'ArrowUp') {
      const res = dispatchAction(state, { type: 'MINIMAP_MOVE', dx: 0, dy: -1 });
      handleSimEvents(res.events);
      syncUi();
    } else if (code === 'KeyS' || code === 'ArrowDown') {
      const res = dispatchAction(state, { type: 'MINIMAP_MOVE', dx: 0, dy: 1 });
      handleSimEvents(res.events);
      syncUi();
    } else if (code === 'KeyA' || code === 'ArrowLeft') {
      const res = dispatchAction(state, { type: 'MINIMAP_MOVE', dx: -1, dy: 0 });
      handleSimEvents(res.events);
      syncUi();
    } else if (code === 'KeyD' || code === 'ArrowRight') {
      const res = dispatchAction(state, { type: 'MINIMAP_MOVE', dx: 1, dy: 0 });
      handleSimEvents(res.events);
      syncUi();
    }
    return;
  }

  if (state.mode === 'encounter' || state.mode === 'minimap' || state.mode === 'route_fork') return;

  if (code === 'KeyI' || code === 'KeyC') {
    activeModal = activeModal === 'inventory' ? 'none' : 'inventory';
    dispatchAction(state, { type: 'SET_PAUSED', paused: activeModal !== 'none' });
    syncUi();
    return;
  }
  if (code === 'KeyU') {
    activeModal = activeModal === 'garage' ? 'none' : 'garage';
    dispatchAction(state, { type: 'SET_PAUSED', paused: activeModal !== 'none' });
    syncUi();
    return;
  }
  if (code === 'KeyH') {
    activeModal = activeModal === 'squad' ? 'none' : 'squad';
    dispatchAction(state, { type: 'SET_PAUSED', paused: activeModal !== 'none' });
    syncUi();
    return;
  }
  if (code === 'KeyJ') {
    activeModal = activeModal === 'log' ? 'none' : 'log';
    dispatchAction(state, { type: 'SET_PAUSED', paused: activeModal !== 'none' });
    syncUi();
    return;
  }
  if (code === 'KeyP') {
    activeModal = activeModal === 'pause' ? 'none' : 'pause';
    dispatchAction(state, { type: 'SET_PAUSED', paused: activeModal !== 'none' });
    syncUi();
    return;
  }
  if (code === 'KeyM') {
    sfx.toggleMute();
    syncUi();
    return;
  }

  if (state.mode !== 'driving') return;

  if (code === 'KeyW' || code === 'ArrowUp') pendingEdge.laneUp = true;
  if (code === 'KeyS' || code === 'ArrowDown') pendingEdge.laneDown = true;
  if (code === 'KeyE') pendingEdge.interact = true;
  if (code === 'KeyG') {
    dispatchAction(state, { type: 'TOGGLE_GENERATOR' });
    syncUi();
  }
  if (code === 'KeyK') {
    dispatchAction(state, { type: 'TOGGLE_CLIMATE_SHIELD' });
    syncUi();
  }
  // Hotkeys 1..8 trigger alive squad hero active skills directly!
  if (code.startsWith('Digit')) {
    const num = Number(code.replace('Digit', ''));
    if (num >= 1 && num <= 8) {
      const alive = state.squad.members.filter((m) => m.hp > 0);
      const hero = alive[num - 1];
      if (hero && hero.skillCooldownSec <= 0) {
        dispatchAction(state, { type: 'USE_HERO_SKILL', heroId: hero.id });
        sfx.playUpgrade();
        const latest = state.log[state.log.length - 1];
        if (latest) showToast(latest.text, 2.8);
        syncUi();
      }
    }
  }
});

window.addEventListener('keyup', (e) => {
  heldKeys.delete(e.code);
});

// Auto-pause if browser tab hidden > 2 seconds (prevents unfair death)
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    hiddenAt = performance.now();
  } else if (hiddenAt > 0 && performance.now() - hiddenAt > 2000 && state.mode === 'driving') {
    activeModal = 'pause';
    dispatchAction(state, { type: 'SET_PAUSED', paused: true });
    syncUi();
  }
});

let lastTime = performance.now();
let accumulator = 0;
let uiAnimTick = 0;

function frame(now: number): void {
  const rawDt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  uiAnimTick += 1;
  if (toastTimerSec > 0) {
    toastTimerSec = Math.max(0, toastTimerSec - rawDt);
    if (toastTimerSec === 0) toastText = '';
  }

  // Animate full-body pixel heroes inside any open modal (Squad / Character Sheet / SOS)
  if (uiAnimTick % 4 === 0) {
    modalRoot.querySelectorAll<HTMLCanvasElement>('[data-hero-portrait]').forEach((c, idx) => {
      const tplId = c.getAttribute('data-hero-portrait');
      if (tplId) drawHeroPortrait(c, tplId, uiAnimTick + idx * 13);
    });
  }

  if (state.mode === 'minimap' && state.activeMiniMap?.entered && !state.activeMiniMap.completed) {
    const prevSec = Math.ceil(state.activeMiniMap.timeRemainingSec);
    const prevX = state.activeMiniMap.playerX;
    const prevY = state.activeMiniMap.playerY;
    const prevNode = state.activeMiniMap.activeNodeIndex;
    const prevCompleted = state.activeMiniMap.completed;

    const res = stepSimulation(
      state,
      { accelerate: false, brake: false, laneUp: false, laneDown: false, interact: false },
      rawDt,
    );
    handleSimEvents(res.events);

    if (
      state.mode !== 'minimap' ||
      !state.activeMiniMap ||
      state.activeMiniMap.playerX !== prevX ||
      state.activeMiniMap.playerY !== prevY ||
      state.activeMiniMap.activeNodeIndex !== prevNode ||
      state.activeMiniMap.completed !== prevCompleted
    ) {
      syncUi();
    } else if (Math.ceil(state.activeMiniMap.timeRemainingSec) !== prevSec) {
      const timerEl = modalRoot.querySelector('[data-mm-timer]');
      if (timerEl) {
        timerEl.textContent = `⏳ ${Math.ceil(state.activeMiniMap.timeRemainingSec)}s · ⚡ ${Math.round(state.vehicle.energy)}`;
      }
    }
  }

  if (activeModal === 'battle' && battleArena) {
    const wasFinished = battleArena.finished;
    const arenaEvents: SimEvent[] = [];
    stepBattleArena(battleArena, state, rawDt, arenaEvents);
    if (arenaEvents.length > 0) handleSimEvents(arenaEvents);
    const arenaCanvas = modalRoot.querySelector<HTMLCanvasElement>('#battle-arena-canvas');
    if (arenaCanvas) {
      const aCtx = arenaCanvas.getContext('2d');
      if (aCtx) renderBattleArena(aCtx, battleArena);
    }
    if (!wasFinished && battleArena.finished) {
      saveRepo.save(state);
      syncUi();
    }
  }

  if (state.mode === 'driving') {
    accumulator += rawDt;
    while (accumulator >= FIXED_DT) {
      const input: FrameInput = {
        accelerate: heldKeys.has('KeyD') || heldKeys.has('ArrowRight'),
        brake: heldKeys.has('KeyA') || heldKeys.has('ArrowLeft') || heldKeys.has('Space'),
        laneUp: pendingEdge.laneUp,
        laneDown: pendingEdge.laneDown,
        interact: pendingEdge.interact,
      };
      pendingEdge.laneUp = false;
      pendingEdge.laneDown = false;
      pendingEdge.interact = false;

      const res = stepSimulation(state, input, FIXED_DT);
      handleSimEvents(res.events);
      accumulator -= FIXED_DT;
    }

    autoSaveTimer += rawDt;
    if (autoSaveTimer >= AUTO_SAVE_INTERVAL_SEC) {
      autoSaveTimer = 0;
      saveRepo.save(state);
    }
  }

  renderer.updateEffects(state, rawDt);
  renderer.render(canvas, state);

  uiSyncTimer += rawDt;
  if (uiSyncTimer >= 0.15 && state.mode === 'driving') {
    uiSyncTimer = 0;
    syncBgmMood();
    renderHud(hudRoot, state, sfx.muted, getHudCallbacks());
  }

  requestAnimationFrame(frame);
}

bindHudEvents(hudRoot, getHudCallbacks);
syncUi();
requestAnimationFrame(frame);
