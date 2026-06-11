import { useEffect, useRef } from "react";

export function DotGrid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let time = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    
    window.addEventListener("resize", resize);
    resize();

    const draw = () => {
      time += 0.01;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const isDark = document.documentElement.classList.contains("dark");
      const dotColor = isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)";
      const highlightColor = isDark ? "rgba(0, 240, 255, 0.5)" : "rgba(0, 180, 210, 0.5)";

      const spacing = 30;
      const rows = Math.ceil(canvas.height / spacing);
      const cols = Math.ceil(canvas.width / spacing);

      for (let y = 0; y <= rows; y++) {
        for (let x = 0; x <= cols; x++) {
          const posX = x * spacing;
          const posY = y * spacing;
          
          const noise = Math.sin(x * 0.1 + time) * Math.cos(y * 0.1 + time);
          const size = 1 + (noise + 1) * 0.5;

          ctx.beginPath();
          ctx.arc(posX, posY, size, 0, Math.PI * 2);
          
          if (noise > 0.8) {
            ctx.fillStyle = highlightColor;
          } else {
            ctx.fillStyle = dotColor;
          }
          
          ctx.fill();
        }
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas 
      ref={canvasRef} 
      className="fixed inset-0 pointer-events-none -z-10 opacity-50"
    />
  );
}
