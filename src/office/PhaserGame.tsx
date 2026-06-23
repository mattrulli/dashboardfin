import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { OfficeScene } from './OfficeScene';

export function PhaserGame() {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef      = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;
    const container = containerRef.current;

    const game = new Phaser.Game({
      type            : Phaser.AUTO,
      parent          : container,
      width           : container.clientWidth  || 1200,
      height          : container.clientHeight || 800,
      pixelArt        : false,
      antialias       : false,
      roundPixels     : true,
      backgroundColor : '#080c14',   // matches dark canvas background
      scene           : [OfficeScene],
      scale           : { mode: Phaser.Scale.NONE },
    });

    gameRef.current = game;

    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const { width, height } = e.contentRect;
        if (width > 0 && height > 0) {
          game.scale.resize(width, height);
          // Re-render scene to recalculate zoom for new canvas size
          const scene = game.scene.getScene('OfficeScene') as OfficeScene | null;
          scene?.events.emit('allAgentsUpdate');
        }
      }
    });
    ro.observe(container);

    return () => { ro.disconnect(); game.destroy(true); gameRef.current = null; };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        width     : '100%',
        height    : '100%',
        overflow  : 'hidden',
        background: '#080c14',   // dark — matches canvas background
      }}
    />
  );
}
