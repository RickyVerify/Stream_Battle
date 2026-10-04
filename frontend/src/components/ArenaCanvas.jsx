import { useEffect } from "react";
import { W, H } from "@/lib/engine";

const SCALE = 2; // renders at 1080x1920 for Shorts-quality recordings

export const ArenaCanvas = ({ game, speedRef, canvasRef }) => {
  useEffect(() => {
    const ctx = canvasRef.current.getContext("2d");
    let raf;
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      game.update(dt, speedRef.current);
      ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      game.draw(ctx);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [game, speedRef, canvasRef]);

  return (
    <div className="arena-wrap" data-testid="arena-canvas-wrapper">
      <canvas ref={canvasRef} width={W * SCALE} height={H * SCALE} data-testid="arena-canvas" className="arena-canvas" />
    </div>
  );
};
