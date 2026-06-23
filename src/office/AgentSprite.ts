import Phaser from 'phaser';
import { avatarKeys, DESK_KEYS, FURNITURE_KEYS, type CharacterName } from './assetKeys';
import { COLORS } from './palette';
import type { Agent, AgentStatus } from '@/types/state';

const AVATAR_SCALE = 0.8;

// Per-status accent colors for glows, badges, monitor light
const STATUS_GLOW: Record<AgentStatus, number> = {
  idle:        0x2a3855,
  working:     0x0099ff,
  done:        0x00e676,
  checkpoint:  0xffb300,
  delivering:  0xaa55ff,
};

const STATUS_COLORS: Record<AgentStatus, number> = {
  idle:        COLORS.statusIdle,
  working:     COLORS.statusWorking,
  done:        COLORS.statusDone,
  checkpoint:  COLORS.statusCheckpoint,
  delivering:  0xaa55ff,
};

const STATUS_LABELS: Record<AgentStatus, string> = {
  idle:        'idle',
  working:     'working ·',
  done:        'done',
  checkpoint:  'waiting',
  delivering:  'delivering',
};

export class AgentSprite {
  private scene: Phaser.Scene;

  // Graphics layers
  private outerAura:    Phaser.GameObjects.Graphics;
  private innerAura:    Phaser.GameObjects.Graphics;
  private monitorGlow:  Phaser.GameObjects.Graphics;
  private deskShadow:   Phaser.GameObjects.Graphics;
  private badgeBg:      Phaser.GameObjects.Graphics;
  private statusDot:    Phaser.GameObjects.Graphics;

  // Sprites & text
  private deskTable:  Phaser.GameObjects.Image;
  private desk:       Phaser.GameObjects.Image;
  private coffeeMug:  Phaser.GameObjects.Image;
  private avatar:     Phaser.GameObjects.Image;
  private iconText:   Phaser.GameObjects.Text;
  private nameText:   Phaser.GameObjects.Text;
  private statusText: Phaser.GameObjects.Text;

  // Timers & tweens
  private animTimer?:  Phaser.Time.TimerEvent;
  private waveTimer?:  Phaser.Time.TimerEvent;
  private outerTween?: Phaser.Tweens.Tween;
  private innerTween?: Phaser.Tweens.Tween;
  private floatTween?: Phaser.Tweens.Tween;

  private agent:          Agent;
  private characterName:  CharacterName;
  private deskVariant:    'black' | 'white';
  private avatarDisplayH: number = 0;

  // Stored layout coords for updateStatus redraws
  private readonly cx:     number;   // agent centre x
  private readonly cy:     number;   // agent centre y (desk origin)
  private readonly labelY: number;   // badge top y
  private readonly avatarBaseY: number; // float origin for avatar

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    characterName: CharacterName,
    deskVariant: 'black' | 'white',
    agent: Agent,
  ) {
    this.scene         = scene;
    this.agent         = agent;
    this.characterName = characterName;
    this.deskVariant   = deskVariant;
    this.cx            = x;
    this.cy            = y;
    this.labelY        = y - 152;
    this.avatarBaseY   = y - 70;

    // ── Aura rings (behind avatar) ─────────────────────────────────────────
    this.outerAura = scene.add.graphics().setDepth(y - 2);
    this.innerAura = scene.add.graphics().setDepth(y - 1);
    this.redrawAuras(agent.status);

    // ── Avatar ─────────────────────────────────────────────────────────────
    this.avatar = scene.add
      .image(x, this.avatarBaseY, avatarKeys(characterName).talk)
      .setOrigin(0.5, 0.5)
      .setScale(AVATAR_SCALE)
      .setDepth(y);
    this.avatarDisplayH = this.avatar.displayHeight;

    // ── Desk shadow (kept for destroy compat) ──────────────────────────────
    this.deskShadow = scene.add.graphics().setDepth(y - 1);

    // ── Desk table surface ─────────────────────────────────────────────────
    this.deskTable = scene.add
      .image(x, y, FURNITURE_KEYS.deskWood)
      .setOrigin(0.5, 0.5)
      .setScale(1.3)
      .setDepth(y + 1);

    // ── Monitor screen ──────────────────────────────────────────────────────
    this.desk = scene.add
      .image(x, y - 30, this.getDeskKey(agent.status))
      .setOrigin(0.5, 0.5)
      .setScale(1.3)
      .setDepth(y + 2);

    // ── Monitor ambient glow ────────────────────────────────────────────────
    this.monitorGlow = scene.add.graphics().setDepth(y + 1.5);
    this.redrawMonitorGlow(agent.status);

    // ── Coffee mug ──────────────────────────────────────────────────────────
    this.coffeeMug = scene.add
      .image(x + 42, y + 8, 'furniture_coffee_mug')
      .setOrigin(0.5, 1)
      .setScale(1.4)
      .setDepth(y + 3);

    // ── Badge ───────────────────────────────────────────────────────────────
    this.badgeBg   = scene.add.graphics().setDepth(900);
    this.statusDot = scene.add.graphics().setDepth(902);

    this.iconText = scene.add
      .text(x, this.labelY + 6, agent.icon || '🤖', {
        fontSize: '13px',
        resolution: 2,
        align: 'center',
      })
      .setOrigin(0.5, 0)
      .setDepth(901);

    this.nameText = scene.add
      .text(x, this.labelY + 22, agent.name, {
        fontFamily : '"JetBrains Mono", "Fira Code", monospace',
        fontSize   : '13px',
        fontStyle  : 'bold',
        color      : '#dce8ff',
        align      : 'center',
        stroke     : '#00000088',
        strokeThickness: 3,
        resolution : 2,
      })
      .setOrigin(0.5, 0)
      .setDepth(901);

    this.statusText = scene.add
      .text(x, this.labelY + 38, STATUS_LABELS[agent.status], {
        fontFamily : '"JetBrains Mono", "Fira Code", monospace',
        fontSize   : '11px',
        color      : this.statusHexColor(agent.status),
        align      : 'center',
        stroke     : '#00000099',
        strokeThickness: 2,
        resolution : 2,
      })
      .setOrigin(0.5, 0)
      .setDepth(901);

    this.redrawBadge(agent.status);
    this.redrawStatusDot(agent.status);

    // ── Kick off animation & effects ────────────────────────────────────────
    this.startAnimation();
    this.startAuraTweens(agent.status);
    this.startFloatTween(agent.status);
  }

  // ── Private helpers ─────────────────────────────────────────────────────────

  private statusHexColor(status: AgentStatus): string {
    return '#' + (STATUS_COLORS[status] ?? COLORS.statusIdle).toString(16).padStart(6, '0');
  }

  private getDeskKey(_status: AgentStatus): string {
    return this.deskVariant === 'black' ? DESK_KEYS.blackCoding : DESK_KEYS.whiteCoding;
  }

  private setAvatarFrame(key: string): void {
    this.avatar.setTexture(key);
    // Keep display height locked to avoid jump when frame pixel dimensions differ
    this.avatar.setScale(this.avatarDisplayH / this.avatar.height);
  }

  // ── Aura rings ──────────────────────────────────────────────────────────────

  private redrawAuras(status: AgentStatus): void {
    const color = STATUS_GLOW[status] ?? STATUS_GLOW.idle;
    const ax = this.cx;
    const ay = this.avatarBaseY;

    this.outerAura.clear();
    this.innerAura.clear();

    if (status === 'idle') {
      this.outerAura.fillStyle(color, 0.04);
      this.outerAura.fillCircle(ax, ay, 30);
      return;
    }

    // Outer diffuse halo
    this.outerAura.fillStyle(color, 0.025);
    this.outerAura.fillCircle(ax, ay, 62);
    this.outerAura.fillStyle(color, 0.05);
    this.outerAura.fillCircle(ax, ay, 48);
    this.outerAura.fillStyle(color, 0.08);
    this.outerAura.fillCircle(ax, ay, 36);

    // Inner bright halo
    this.innerAura.fillStyle(color, 0.18);
    this.innerAura.fillCircle(ax, ay, 22);
    this.innerAura.fillStyle(color, 0.10);
    this.innerAura.fillCircle(ax, ay, 28);
  }

  // ── Monitor glow ────────────────────────────────────────────────────────────

  private redrawMonitorGlow(status: AgentStatus): void {
    this.monitorGlow.clear();
    const screenColor =
      status === 'working'    ? 0x002244 :
      status === 'delivering' ? 0x220033 :
      status === 'done'       ? 0x002211 :
      status === 'checkpoint' ? 0x332200 : 0x111122;
    // Soft screen ambient spread
    this.monitorGlow.fillStyle(screenColor, 0.55);
    this.monitorGlow.fillRoundedRect(this.cx - 22, this.cy - 52, 44, 34, 3);
    // Tiny scanline shimmer at the top edge
    this.monitorGlow.fillStyle(STATUS_GLOW[status] ?? 0x334466, 0.12);
    this.monitorGlow.fillRect(this.cx - 16, this.cy - 52, 32, 1);
  }

  // ── Badge ───────────────────────────────────────────────────────────────────

  private redrawBadge(status: AgentStatus): void {
    const g      = this.badgeBg;
    const glow   = STATUS_GLOW[status] ?? STATUS_GLOW.idle;
    const nameW  = Math.max(this.nameText.width, this.statusText.width + 22, 82);
    const bgW    = nameW + 32;
    const bgH    = 54;
    const bx     = this.cx - bgW / 2;
    const by     = this.labelY;

    g.clear();

    // Outermost glow halo (non-idle)
    if (status !== 'idle') {
      g.fillStyle(glow, 0.06);
      g.fillRoundedRect(bx - 5, by - 5, bgW + 10, bgH + 10, 10);
      g.lineStyle(1.5, glow, 0.35);
      g.strokeRoundedRect(bx - 2, by - 2, bgW + 4, bgH + 4, 8);
    }

    // Card body — very dark with subtle status tint
    const bodyColor =
      status === 'working'    ? 0x060d1a :
      status === 'delivering' ? 0x0c0614 :
      status === 'done'       ? 0x051008 :
      status === 'checkpoint' ? 0x0f0900 : 0x070a10;
    g.fillStyle(bodyColor, 0.97);
    g.fillRoundedRect(bx, by, bgW, bgH, 6);

    // Accent bar at top (status color stripe)
    if (status !== 'idle') {
      g.fillStyle(glow, 0.75);
      g.fillRoundedRect(bx + 6, by + 2, bgW - 12, 2, 1);
    }

    // Subtle inner border
    g.lineStyle(1, 0x1e2c44, 0.7);
    g.strokeRoundedRect(bx, by, bgW, bgH, 6);
  }

  private redrawStatusDot(status: AgentStatus): void {
    const g       = this.statusDot;
    const dotColor = STATUS_COLORS[status] ?? COLORS.statusIdle;
    const textW   = Math.max(this.statusText.width, 24);
    const dotX    = this.cx - textW / 2 - 8;
    const dotY    = this.statusText.y + this.statusText.height / 2;

    g.clear();

    // Soft glow behind dot
    g.fillStyle(dotColor, 0.22);
    g.fillCircle(dotX, dotY, 6);
    // Solid core dot
    g.fillStyle(dotColor, 1.0);
    g.fillCircle(dotX, dotY, 3.2);
  }

  // ── Animation ───────────────────────────────────────────────────────────────

  private startAnimation(): void {
    const keys = avatarKeys(this.characterName);

    // Irregular talk/blink cadence — feels alive, not robotic
    const sequence: Array<{ key: string; delay: number }> = [
      { key: keys.talk,  delay: 550 + Math.random() * 250 },
      { key: keys.blink, delay: 110 + Math.random() * 60  },
      { key: keys.talk,  delay: 700 + Math.random() * 400 },
      { key: keys.blink, delay: 90  + Math.random() * 50  },
      { key: keys.talk,  delay: 400 + Math.random() * 300 },
      { key: keys.blink, delay: 130 + Math.random() * 80  },
      { key: keys.talk,  delay: 800 + Math.random() * 500 },
    ];
    let phase = Math.floor(Math.random() * sequence.length); // stagger phase

    const tick = () => {
      const p = sequence[phase % sequence.length];
      this.setAvatarFrame(p.key);
      phase++;
      this.animTimer = this.scene.time.addEvent({
        delay: p.delay,
        callback: tick,
        callbackScope: this,
      });
    };
    tick();

    // Occasional spontaneous wave
    this.scheduleWave(keys);
  }

  private scheduleWave(keys: ReturnType<typeof avatarKeys>): void {
    const delay = 9000 + Math.random() * 8000;
    this.waveTimer = this.scene.time.addEvent({
      delay,
      callback: () => {
        // Pause main anim during wave
        this.animTimer?.destroy();

        const frames = [keys.wave1, keys.wave2, keys.wave1, keys.wave2, keys.talk];
        let fi = 0;
        const playNext = () => {
          if (fi >= frames.length) {
            // Resume normal animation
            this.startAnimation();
            return;
          }
          this.setAvatarFrame(frames[fi++]);
          this.scene.time.addEvent({ delay: 180, callback: playNext });
        };
        playNext();
      },
    });
  }

  // ── Tweens ───────────────────────────────────────────────────────────────────

  private startAuraTweens(status: AgentStatus): void {
    if (status === 'idle') return;

    const dur = 1600 + Math.random() * 800;

    this.outerTween = this.scene.tweens.add({
      targets  : this.outerAura,
      alpha    : { from: 0.65, to: 1.1 },
      duration : dur,
      ease     : 'Sine.easeInOut',
      yoyo     : true,
      repeat   : -1,
    });

    this.innerTween = this.scene.tweens.add({
      targets  : this.innerAura,
      alpha    : { from: 0.5, to: 1.0 },
      duration : dur * 0.85,
      ease     : 'Sine.easeInOut',
      yoyo     : true,
      repeat   : -1,
      delay    : dur * 0.2, // slight phase offset for organic feel
    });
  }

  private startFloatTween(status: AgentStatus): void {
    if (status === 'idle') return;

    const floatAmt = status === 'working' ? 3 : 2;
    const dur      = 2200 + Math.random() * 1000;

    // Float avatar only — badge stays anchored (cleaner read)
    this.floatTween = this.scene.tweens.add({
      targets  : this.avatar,
      y        : this.avatarBaseY - floatAmt,
      duration : dur,
      ease     : 'Sine.easeInOut',
      yoyo     : true,
      repeat   : -1,
    });
  }

  private stopAllTweens(): void {
    this.outerTween?.stop();
    this.innerTween?.stop();
    this.floatTween?.stop();
    this.outerTween = undefined;
    this.innerTween = undefined;
    this.floatTween = undefined;
  }

  // ── Public API ───────────────────────────────────────────────────────────────

  updateStatus(agent: Agent): void {
    if (this.agent.status === agent.status) return;
    this.agent = agent;

    // Reset avatar y to base before new float tween
    this.stopAllTweens();
    this.avatar.setY(this.avatarBaseY);

    this.desk.setTexture(this.getDeskKey(agent.status));

    // Update text
    this.statusText.setText(STATUS_LABELS[agent.status]);
    this.statusText.setColor(this.statusHexColor(agent.status));

    // Redraw all graphics
    this.redrawAuras(agent.status);
    this.redrawMonitorGlow(agent.status);
    this.redrawBadge(agent.status);
    this.redrawStatusDot(agent.status);

    // Restart effects
    this.startAuraTweens(agent.status);
    this.startFloatTween(agent.status);
  }

  destroy(): void {
    this.animTimer?.destroy();
    this.waveTimer?.destroy();
    this.stopAllTweens();

    this.outerAura.destroy();
    this.innerAura.destroy();
    this.deskShadow.destroy();
    this.deskTable.destroy();
    this.desk.destroy();
    this.monitorGlow.destroy();
    this.coffeeMug.destroy();
    this.avatar.destroy();
    this.badgeBg.destroy();
    this.statusDot.destroy();
    this.iconText.destroy();
    this.nameText.destroy();
    this.statusText.destroy();
  }
}
