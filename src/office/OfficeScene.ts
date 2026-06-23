import Phaser from 'phaser';
import {
  CHARACTER_NAMES, MALE_CHARACTERS, FEMALE_CHARACTERS, avatarKeys, avatarPath,
  DESK_PATHS, FURNITURE_PATHS, type CharacterName,
} from './assetKeys';
import { CELL_W, CELL_H, MARGIN, WALL_H, COLORS } from './palette';
import { RoomBuilder } from './RoomBuilder';
import { AgentSprite } from './AgentSprite';
import { useSquadStore } from '@/store/useSquadStore';
import type { Agent } from '@/types/state';

// ─── helpers ─────────────────────────────────────────────────────────────────

function assignCharacters(agents: Agent[]): Map<string, CharacterName> {
  const out = new Map<string, CharacterName>();
  let m = 0, f = 0;
  for (const a of agents) {
    if (a.gender === 'male') {
      out.set(a.id, MALE_CHARACTERS[m % MALE_CHARACTERS.length]); m++;
    } else {
      out.set(a.id, FEMALE_CHARACTERS[f % FEMALE_CHARACTERS.length]); f++;
    }
  }
  return out;
}

function allFromStore(): Agent[] {
  const all: Agent[] = [];
  for (const s of useSquadStore.getState().activeStates.values()) {
    for (const a of s.agents) all.push(a);
  }
  return all;
}

// ─── scene ───────────────────────────────────────────────────────────────────

export class OfficeScene extends Phaser.Scene {
  private agentSprites: Map<string, AgentSprite> = new Map();
  private roomBuilder!: RoomBuilder;
  private storeUnsub?: () => void;

  constructor() { super({ key: 'OfficeScene' }); }

  preload(): void {
    for (const [key, path] of Object.entries(DESK_PATHS))      this.load.image(key, path);
    for (const [key, path] of Object.entries(FURNITURE_PATHS)) this.load.image(key, path);
    for (const name of CHARACTER_NAMES) {
      const k = avatarKeys(name);
      this.load.image(k.blink, avatarPath(name, 'blink'));
      this.load.image(k.talk,  avatarPath(name, 'talk'));
      this.load.image(k.wave1, avatarPath(name, 'wave1'));
      this.load.image(k.wave2, avatarPath(name, 'wave2'));
    }
    this.load.on('loaderror', (f: Phaser.Loader.File) =>
      console.error('Asset load error:', f.key, f.url));
  }

  create(): void {
    // Crisp pixel art
    Object.values(this.textures.list).forEach((tex) => {
      if (tex.key !== '__DEFAULT' && tex.key !== '__MISSING')
        tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    });

    this.roomBuilder = new RoomBuilder(this);

    // ── Subscribe directly to Zustand — bypasses React event timing ──
    this.storeUnsub = useSquadStore.subscribe(() => {
      this.refresh();
    });

    // Also accept external event (legacy / pipeline runner)
    this.events.on('allAgentsUpdate', () => this.refresh());

    // Initial render
    this.refresh();

    // Clean up subscription when scene shuts down
    this.events.on('shutdown', () => this.storeUnsub?.());
  }

  private refresh(): void {
    const agents = allFromStore();
    this.renderScene(agents);
  }

  private renderScene(agents: Agent[]): void {
    // Auto-layout if positions are all identical
    const allSame = agents.length > 1 &&
      agents.every(a => a.desk.col === agents[0].desk.col && a.desk.row === agents[0].desk.row);
    if (allSame) {
      const cols = Math.min(agents.length, 4);
      agents = agents.map((a, i) => ({
        ...a, desk: { col: (i % cols) + 1, row: Math.floor(i / cols) + 1 },
      }));
    }

    let maxCol = 0, maxRow = 0;
    for (const a of agents) {
      maxCol = Math.max(maxCol, a.desk.col);
      maxRow = Math.max(maxRow, a.desk.row);
    }
    if (maxCol === 0) maxCol = 4;
    if (maxRow === 0) maxRow = 3;

    const cellW = CELL_W + 64;
    const cellH = CELL_H + 80;
    const roomW = maxCol * cellW + MARGIN * 2;
    const roomH = maxRow * cellH + MARGIN * 2 + WALL_H + (CELL_H + 48);

    this.clearScene();
    this.roomBuilder.build(roomW, roomH);

    const charMap = assignCharacters(agents);
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      const x = (a.desk.col - 1) * cellW + MARGIN + cellW / 2;
      const y = (a.desk.row - 1) * cellH + MARGIN + WALL_H + cellH / 2;
      const sprite = new AgentSprite(this, x, y, charMap.get(a.id)!, i % 2 === 0 ? 'black' : 'white', a);
      this.agentSprites.set(a.id, sprite);
    }

    // Fill the full viewport — scale to height, extend width with floor color
    const cam = this.cameras.main;
    const zoom = Math.min(cam.height / roomH, cam.width / roomW, 2.4);
    cam.setZoom(zoom);
    cam.centerOn(roomW / 2, roomH / 2);

    // Dark background outside the room
    cam.setBackgroundColor(COLORS.background);
  }

  private clearScene(): void {
    for (const s of this.agentSprites.values()) s.destroy();
    this.agentSprites.clear();
    this.children.removeAll(true);
  }
}
