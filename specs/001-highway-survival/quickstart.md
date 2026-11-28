# Quickstart & Validation Guide: Highway Apocalypse Survival (GameST)

**Feature**: `001-highway-survival` (v2) | **Date**: 2026-11-28

## 1. Prerequisites
- Node.js `>= 20` and `npm` installed.
- Modern desktop browser (Chrome, Edge, Firefox) with Web Audio and `localStorage` enabled.

## 2. Setup & Commands (after `/speckit-implement`)
```bash
npm install
npm run dev          # Start Vite dev server (default http://localhost:5173)
npm run typecheck    # TypeScript strict check (tsc --noEmit)
npm test             # Run Vitest unit & deterministic simulation tests
npm run build        # Production web bundle verification
```

## 3. End-to-End Validation Scenarios

### Scenario A — Pixel-Perfect Highway, Monsters & Supply Chests (P1)
1. Launch dev server and click **"Bắt đầu sinh tồn"**.
2. Verify crisp `480x270` pixel-art rendering (`image-rendering: pixelated`) at 60 FPS.
3. Drive (`D` throttle, `W/S` lane switch, `Space` brake), avoid/ram highway zombies, stop near a roadside Supply Chest (`E`), and verify loot + survival stats update accurately.

### Scenario B — Modular Parts & 6-Tier Chassis Evolution (P2)
1. Open **Xưởng Độ Xe** (`U`), upgrade **Cản gai trước (`armorBumper`)** and **Tháp pháo nóc xe (`roofTurret`)**.
2. Verify the pixel overlays render directly onto the vehicle chassis and the turret auto-fires at oncoming monsters.
3. Meet the part-level + material/blueprint requirements and evolve chassis from **Cấp 1 (Ô tô con cũ)** -> **Cấp 2 (Bán tải độ)** (and verified via tests all the way to **Cấp 4 Xe Bus** -> **Cấp 6 Pháo Đài Di Động**), confirming sprite size, cargo slots, and seat capacity increase while keeping installed parts.

### Scenario C — Hero Squad Recruitment & Tollbooth Boss Fight (P2)
1. Trigger an **SOS Hero Rescue** encounter and recruit a **Xạ thủ (Marksman)** and **Thợ cơ khí (Mechanic)**.
2. Open **Tổ Đội Anh Hùng** (`H`) and verify seat count, passive buffs (auto-repair), and Marksman auto-firing alongside the turret.
3. Reach a **Boss Trạm thu phí** milestone, verify Boss HP bar appears, defeat the Boss, and collect the Chassis Blueprint + Gold Chest loot.

### Scenario D — Day/Night, Disasters & Auto-Save Resume (P3)
1. Survive into Night (toggle headlights `L`) and through a disaster (e.g., Acid Rain).
2. Reload the tab (`F5`), click **"Tiếp tục hành trình"**, and confirm full squad, 6 modular part levels, chassis tier, inventory, and km/Day restore identically.
