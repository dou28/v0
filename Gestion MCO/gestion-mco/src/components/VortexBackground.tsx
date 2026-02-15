import { useEffect, useRef } from "react";
import { createNoise3D } from "simplex-noise";
import { motion } from "motion/react";

interface VortexProps {
  children?: React.ReactNode;
  className?: string;
  containerClassName?: string;
  particleCount?: number;
  rangeY?: number;
  baseHue?: number;
  baseSpeed?: number;
  rangeSpeed?: number;
  baseRadius?: number;
  rangeRadius?: number;
  backgroundColor?: string;
}

export const VortexBackground = ({
  children,
  className,
  containerClassName,
  particleCount = 1500,
  rangeY = 100,
  baseHue = 260,
  baseSpeed = 0.0,
  rangeSpeed = 2,
  baseRadius = 1.5,
  rangeRadius = 2.5,
  backgroundColor = "#000000",
}: VortexProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const particlePropCount = 9;
  const particlePropsLength = particleCount * particlePropCount;
  const rangeYRef = useRef(rangeY);
  const baseHueRef = useRef(baseHue);
  const baseSpeedRef = useRef(baseSpeed);
  const rangeSpeedRef = useRef(rangeSpeed);
  const baseRadiusRef = useRef(baseRadius);
  const rangeRadiusRef = useRef(rangeRadius);
  const noise3D = createNoise3D();
  let particleProps: Float32Array;
  let center: [number, number] = [0, 0];
  let tick = 0;
  let simplexNoise3D = noise3D;

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const { innerWidth, innerHeight } = window;
      canvas.width = innerWidth;
      canvas.height = innerHeight;
      center[0] = 0.5 * canvas.width;
      center[1] = 0.5 * canvas.height;
    };

    const initParticles = () => {
      tick = 0;
      particleProps = new Float32Array(particlePropsLength);
      
      for (let i = 0; i < particlePropsLength; i += particlePropCount) {
        initParticle(i);
      }
    };

    const initParticle = (i: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      let x, y, vx, vy, life, ttl, speed, radius, hue;

      x = Math.random() * canvas.width;
      y = Math.random() * canvas.height;
      vx = 0;
      vy = 0;
      life = 0;
      ttl = baseSpeedRef.current + Math.random() * rangeSpeedRef.current;
      speed = baseSpeedRef.current + Math.random() * rangeSpeedRef.current;
      radius = baseRadiusRef.current + Math.random() * rangeRadiusRef.current;
      hue = baseHueRef.current + Math.random() * 100;

      particleProps.set([x, y, vx, vy, life, ttl, speed, radius, hue], i);
    };

    const drawParticles = () => {
      const canvas = canvasRef.current;
      if (!canvas || !ctx) return;

      tick++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.beginPath();
      ctx.lineWidth = 0;
      ctx.strokeStyle = "transparent";

      for (let i = 0; i < particlePropsLength; i += particlePropCount) {
        updateParticle(i, ctx);
      }
      
      ctx.closePath();
    };

    const updateParticle = (i: number, ctx: CanvasRenderingContext2D) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      let i2 = 1 + i,
        i3 = 2 + i,
        i4 = 3 + i,
        i5 = 4 + i,
        i6 = 5 + i,
        i7 = 6 + i,
        i8 = 7 + i,
        i9 = 8 + i;

      let n, x, y, vx, vy, life, ttl, speed, x2, y2, radius, hue;

      x = particleProps[i];
      y = particleProps[i2];
      n = simplexNoise3D(x * 0.00125, y * 0.00125, tick * 0.0005) * 4; // Noise scale
      vx = Math.cos(n) * 0.5 + Math.cos(n) * 0.5; // Flow field vector
      vy = Math.sin(n) * 0.5 + Math.sin(n) * 0.5;
      
      // Force movement towards center to create vortex effect
      const dx = center[0] - x;
      const dy = center[1] - y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx);
      
      // Spiral motion (pas d'attraction vers le centre pour éviter la forme centrale)
      vx += Math.cos(angle + Math.PI / 2) * 5;
      vy += Math.sin(angle + Math.PI / 2) * 5;
      const pullStrength = distance < 280 ? 0 : 0.4;
      vx += Math.cos(angle) * pullStrength;
      vy += Math.sin(angle) * pullStrength;

      life = particleProps[i5];
      ttl = particleProps[i6];
      speed = particleProps[i7];
      x2 = x + vx * speed * 0.5; // Faster
      y2 = y + vy * speed * 0.5;
      radius = particleProps[i8];
      hue = particleProps[i9];

      drawParticle(x, y, x2, y2, life, ttl, radius, hue, ctx);

      life++;

      particleProps[i] = x2;
      particleProps[i2] = y2;
      particleProps[i3] = vx;
      particleProps[i4] = vy;
      particleProps[i5] = life;

      (checkBounds(x, y, canvas) || life > ttl) && initParticle(i);
    };

    const drawParticle = (
      x: number,
      y: number,
      x2: number,
      y2: number,
      life: number,
      ttl: number,
      radius: number,
      hue: number,
      ctx: CanvasRenderingContext2D
    ) => {
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const dist = Math.hypot((x + x2) / 2 - cx, (y + y2) / 2 - cy);
      const hideRadius = 220;
      const fadeRadius = 320;
      const centerFade = dist <= hideRadius ? 0 : dist <= fadeRadius ? (dist - hideRadius) / (fadeRadius - hideRadius) : 1;
      if (centerFade <= 0) return;
      const alpha = fadeInOut(life, ttl) * centerFade;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineWidth = radius;
      ctx.strokeStyle = `hsla(${hue},100%,60%,${alpha})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.closePath();
      ctx.restore();
    };

    const checkBounds = (x: number, y: number, canvas: HTMLCanvasElement) => {
      // Particles are reborn in random positions, so bounds check is less strict
      // but we want them to stay somewhat visible
      return x > canvas.width * 1.5 || x < -canvas.width * 0.5 || y > canvas.height * 1.5 || y < -canvas.height * 0.5;
    };

    const fadeInOut = (life: number, ttl: number) => {
      const halfTTL = ttl / 2;
      const alpha = life < halfTTL ? life / halfTTL : 1 - (life - halfTTL) / halfTTL;
      return alpha;
    };

    const render = () => {
        drawParticles();
        requestAnimationFrame(render);
    }

    resize();
    initParticles();
    render();

    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [particleCount]);

  return (
    <div className={`fixed inset-0 ${containerClassName || ''}`} style={{ pointerEvents: 'none', zIndex: 0 }}>
      <motion.canvas
        ref={canvasRef}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
        className="absolute inset-0 w-full h-full bg-black"
        style={{ zIndex: 0, pointerEvents: 'none' }}
      />
      {children && <div style={{ pointerEvents: 'auto' }}>{children}</div>}
    </div>
  );
};
