import React, { useRef, useEffect, useCallback } from 'react';

const COLORS = [
  '#FF6B6B','#FFD93D','#6BCB77','#4D96FF','#FF922B',
  '#CC5DE8','#20C997','#F06595','#FFA8A8','#74C0FC',
  '#B9FBC0','#A9DEF9','#FDE4CF','#E4C1F9','#CAFFBF',
];

export default function SpinWheel({ segments, currentAngle, size = 380 }) {
  const canvasRef = useRef(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !segments.length) return;
    const ctx = canvas.getContext('2d');
    const cx = size / 2, cy = size / 2, r = size / 2 - 10;
    ctx.clearRect(0, 0, size, size);

    // Bóng ngoài
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.restore();

    const n = segments.length;
    const arc = (2 * Math.PI) / n;

    for (let i = 0; i < n; i++) {
      const start = currentAngle + i * arc;
      const end = start + arc;
      const color = segments[i].color || COLORS[i % COLORS.length];

      // Ô chính
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, end);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      // Viền sáng
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, end);
      ctx.closePath();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Hiệu ứng shimmer nhẹ
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, end);
      ctx.closePath();
      const shimmerGrad = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, r);
      shimmerGrad.addColorStop(0, 'rgba(255,255,255,0.18)');
      shimmerGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = shimmerGrad;
      ctx.fill();
      ctx.restore();

      // Text
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(start + arc / 2);
      const textR = r * 0.66;
      ctx.translate(textR, 0);
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#fff';
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 5;

      const maxW = Math.max(20, r * arc * 0.8 - 8);
      const fontSize = Math.max(10, Math.min(16, (maxW / 5)));
      ctx.font = `800 ${fontSize}px Nunito, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      let label = segments[i].name;
      while (ctx.measureText(label).width > maxW && label.length > 1) {
        label = label.slice(0, -1);
      }
      if (label !== segments[i].name) label = label.slice(0, -1) + '…';
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }

    // Vành ngoài decorative
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Vành border
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(180,120,60,0.35)';
    ctx.lineWidth = 8;
    ctx.stroke();

    // Center button bg
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    const cg = ctx.createRadialGradient(cx - 6, cy - 6, 2, cx, cy, 34);
    cg.addColorStop(0, '#FFE066');
    cg.addColorStop(1, '#FF6B6B');
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.stroke();
  }, [segments, currentAngle, size]);

  useEffect(() => { draw(); }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{ display: 'block', borderRadius: '50%' }}
    />
  );
}
