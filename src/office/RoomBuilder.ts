import Phaser from 'phaser';
import { COLORS, TILE, MARGIN, WALL_H } from './palette';
import { FURNITURE_KEYS } from './assetKeys';

export class RoomBuilder {
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  build(roomW: number, roomH: number): void {
    this.drawFloor(roomW, roomH);
    this.drawWalls(roomW);
    this.drawRoomBorder(roomW, roomH);
    this.drawAmbientLights(roomW, roomH);
    this.placeFurniture(roomW, roomH);
  }

  private drawFloor(roomW: number, roomH: number): void {
    const g = this.scene.add.graphics();

    // Base floor
    g.fillStyle(COLORS.floor, 1);
    g.fillRect(0, WALL_H, roomW, roomH - WALL_H);

    // Subtle checkerboard — darker variant for depth perception
    g.fillStyle(COLORS.floorAlt, 0.45);
    for (let y = WALL_H; y < roomH; y += TILE) {
      for (let x = 0; x < roomW; x += TILE) {
        if ((x / TILE + y / TILE) % 2 === 0) g.fillRect(x, y, TILE, TILE);
      }
    }

    // Vignette fade on sides
    g.fillStyle(0x000000, 0.18);
    g.fillRect(0, WALL_H, 16, roomH - WALL_H);
    g.fillRect(roomW - 16, WALL_H, 16, roomH - WALL_H);

    // Shadow at wall base
    g.fillStyle(0x000000, 0.40);
    g.fillRect(0, WALL_H, roomW, 14);
    g.fillStyle(0x000000, 0.18);
    g.fillRect(0, WALL_H + 14, roomW, 8);

    // Bottom fade
    g.fillStyle(0x000000, 0.25);
    g.fillRect(0, roomH - 10, roomW, 10);

    // Cyan accent line at wall/floor junction
    g.fillStyle(0x00d4ff, 0.10);
    g.fillRect(0, WALL_H, roomW, 2);

    g.setDepth(-2);
  }

  private drawWalls(roomW: number): void {
    const g = this.scene.add.graphics();

    // Wall fill
    g.fillStyle(COLORS.wall, 1);
    g.fillRect(0, 0, roomW, WALL_H);

    // Lighter upper band (ceiling gradient illusion)
    g.fillStyle(0x0d1220, 1);
    g.fillRect(0, 0, roomW, WALL_H * 0.4);

    // Very subtle tech scan lines
    g.fillStyle(0x00d4ff, 0.03);
    for (let y = 4; y < WALL_H; y += 8) g.fillRect(0, y, roomW, 1);

    // Baseboard trim
    g.fillStyle(COLORS.wallTrim, 1);
    g.fillRect(0, WALL_H - 5, roomW, 5);

    // Cyan micro-glow on baseboard
    g.fillStyle(0x00d4ff, 0.18);
    g.fillRect(0, WALL_H - 6, roomW, 1);
    g.fillStyle(0x00d4ff, 0.06);
    g.fillRect(0, WALL_H - 8, roomW, 2);

    g.setDepth(-1);
  }

  private drawRoomBorder(roomW: number, roomH: number): void {
    const g   = this.scene.add.graphics();
    const bg  = COLORS.background;
    const pad = 300;

    // Mask outside the room
    g.fillStyle(bg, 1);
    g.fillRect(-pad, -pad, roomW + pad * 2, pad);
    g.fillRect(-pad, roomH, roomW + pad * 2, pad);
    g.fillRect(-pad, -pad, pad, roomH + pad * 2);
    g.fillRect(roomW, -pad, pad, roomH + pad * 2);

    // Outer glow border — two lines, different opacities
    g.lineStyle(2, 0x00d4ff, 0.25);
    g.strokeRect(0, 0, roomW, roomH);
    g.lineStyle(1, 0x00d4ff, 0.08);
    g.strokeRect(3, 3, roomW - 6, roomH - 6);

    // Corner accent dots
    const corners = [[0, 0], [roomW, 0], [0, roomH], [roomW, roomH]] as const;
    g.fillStyle(0x00d4ff, 0.5);
    for (const [cx, cy] of corners) g.fillRect(cx - 2, cy - 2, 4, 4);

    g.setDepth(1000);
  }

  private drawAmbientLights(roomW: number, roomH: number): void {
    const g = this.scene.add.graphics();

    // Soft warm glow from the lounge area (bottom center)
    const loungeX = roomW / 2;
    const loungeY = roomH - TILE * 1.5;
    // Multi-ring radial gradient approximation
    g.fillStyle(0x3a2a10, 0.06);
    g.fillEllipse(loungeX, loungeY, 260, 120);
    g.fillStyle(0x3a2a10, 0.04);
    g.fillEllipse(loungeX, loungeY, 360, 160);

    // Cool blue-purple ambient from back wall (ceiling reflection)
    g.fillStyle(0x001a33, 0.12);
    g.fillRect(0, 0, roomW, WALL_H * 1.5);

    // Faint neon cyan spill on floor near wall
    g.fillStyle(0x00d4ff, 0.03);
    g.fillRect(0, WALL_H, roomW, TILE * 1.5);

    g.setDepth(-0.5);
  }

  placeFurniture(roomW: number, roomH: number): void {
    const s          = this.scene;
    const centerX    = roomW / 2;
    const deskAreaBottom = roomH - MARGIN;
    const loungeY    = deskAreaBottom - TILE * 0.5;

    // ── Wall decorations ─────────────────────────────────────────────────────
    const section = roomW / 5;
    s.add.image(section * 0.6,  WALL_H + 5,  FURNITURE_KEYS.blindsLargeWhite)
      .setOrigin(0.5, 1).setScale(1.8).setDepth(0);
    s.add.image(section * 1.8,  WALL_H + 40, FURNITURE_KEYS.bookshelfPurpleTall)
      .setOrigin(0.5, 1).setScale(2).setDepth(0);
    s.add.image(section * 3.2,  WALL_H + 40, FURNITURE_KEYS.whiteboardStandGraph)
      .setOrigin(0.5, 1).setScale(2).setDepth(0);
    s.add.image(section * 4.4,  WALL_H + 5,  FURNITURE_KEYS.blindsLargeWhite)
      .setOrigin(0.5, 1).setScale(1.8).setDepth(0);

    // ── Corner plants ────────────────────────────────────────────────────────
    s.add.image(MARGIN / 2 + 8,     WALL_H + TILE * 2, FURNITURE_KEYS.monstera)
      .setOrigin(0.5, 1).setScale(1.3).setDepth(WALL_H + TILE * 2);
    s.add.image(roomW - MARGIN / 4, WALL_H + TILE * 2, FURNITURE_KEYS.waterCooler)
      .setOrigin(0.5, 1).setScale(1.5).setDepth(WALL_H + TILE * 2 + 1);
    s.add.image(MARGIN / 2,          roomH - TILE * 0.5, FURNITURE_KEYS.plant3)
      .setOrigin(0.5, 1).setScale(1.8).setDepth(roomH - TILE * 0.5);
    s.add.image(roomW - MARGIN / 2.5, roomH - TILE * 0.5, FURNITURE_KEYS.plantPoof)
      .setOrigin(0.5, 1).setScale(1.8).setDepth(roomH - TILE * 0.5);
    s.add.image(roomW - MARGIN / 4,  roomH - TILE * 2, FURNITURE_KEYS.treasurechestGold)
      .setOrigin(0.5, 1).setScale(1.4).setDepth(1);

    const midY = WALL_H + (roomH - WALL_H) / 2;
    s.add.image(MARGIN / 2,       midY, FURNITURE_KEYS.monsteraSmall)
      .setOrigin(0.5, 1).setScale(1.5).setDepth(midY);
    s.add.image(roomW - MARGIN / 2, midY, FURNITURE_KEYS.plant1)
      .setOrigin(0.5, 1).setScale(1.5).setDepth(midY);

    // ── Lounge area ──────────────────────────────────────────────────────────
    s.add.image(centerX, loungeY + TILE * 0.9, FURNITURE_KEYS.fancyRugWide)
      .setOrigin(0.5, 0.5).setScale(0.7).setDepth(-0.5);

    const couchY = loungeY + TILE * 0.3;
    s.add.image(centerX, couchY, FURNITURE_KEYS.couchTanDown)
      .setOrigin(0.5, 1).setScale(1.8).setDepth(couchY);
    s.add.image(centerX - 26, couchY - 28, FURNITURE_KEYS.cushionBlue)
      .setOrigin(0.5, 0.5).setScale(1.5).setDepth(couchY + 1);
    s.add.image(centerX + 26, couchY - 28, FURNITURE_KEYS.cushionTan)
      .setOrigin(0.5, 0.5).setScale(1.5).setDepth(couchY + 1);
    s.add.image(centerX - 95, loungeY + TILE * 0.8, FURNITURE_KEYS.armchairTanDown)
      .setOrigin(0.5, 1).setScale(1.8).setDepth(loungeY + TILE * 0.8);
    s.add.image(centerX + 95, loungeY + TILE * 0.8, FURNITURE_KEYS.armchairTanDown)
      .setOrigin(0.5, 1).setScale(1.8).setDepth(loungeY + TILE * 0.8);
    s.add.image(centerX, loungeY + TILE * 1.5, FURNITURE_KEYS.coffeeTable)
      .setOrigin(0.5, 1).setScale(1.4).setDepth(loungeY + TILE * 1.5);
    s.add.image(centerX + 12, loungeY + TILE * 1.3, FURNITURE_KEYS.coffeeMugBlue)
      .setOrigin(0.5, 1).setDepth(loungeY + TILE * 1.5 + 1);

    const stationX = centerX + TILE * 6;
    const stationY = loungeY + TILE * 1.9;
    s.add.image(stationX, stationY,     FURNITURE_KEYS.coffeetableBlackH)
      .setOrigin(0.5, 1).setScale(1.5).setDepth(stationY);
    s.add.image(stationX, stationY + 5, FURNITURE_KEYS.coffeepotRight)
      .setOrigin(0.5, 1).setScale(1.2).setDepth(stationY + 1);
  }
}
