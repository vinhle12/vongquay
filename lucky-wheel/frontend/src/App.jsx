import React, { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import SpinWheel from './components/SpinWheel';
import WinnersList from './components/WinnersList';
import AdminPanel from './components/AdminPanel';
import { publicApi, adminApi, SOCKET_URL } from './utils/api';
import { launchParticles } from './utils/particles';
import { playTick, playWin, resumeAudio } from './utils/sounds';
import './App.css';

const WHEEL_SIZE = 400;

export default function App() {
  const [segments, setSegments] = useState([]);
  const [winners, setWinners] = useState([]);
  const [currentAngle, setCurrentAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const [maxSpins, setMaxSpins] = useState(0);
  const [spinsDone, setSpinsDone] = useState(0);
  const [spinDuration, setSpinDuration] = useState(4);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminClickCount, setAdminClickCount] = useState(0);
  const adminClickTimer = useRef(null);

  const particleCanvasRef = useRef(null);
  const animRef = useRef(null);
  const angleRef = useRef(0);
  const socketRef = useRef(null);

  useEffect(() => {
    loadConfig();
    loadWinners();
    const socket = io(SOCKET_URL);
    socketRef.current = socket;
    socket.on('spin-result', (data) => {
      // đồng bộ nếu có màn chiếu phụ
      if (data.winners) setWinners(data.winners);
    });
    return () => socket.disconnect();
  }, []);

  async function loadConfig() {
    try {
      const { data } = await publicApi.get('/config');
      setSegments(data.segments || []);
      setMaxSpins(data.maxSpins || 0);
      setSpinDuration(data.spinDuration || 4);
    } catch (e) {
      console.error('Load config error', e);
    }
  }

  async function loadWinners() {
    try {
      const { data } = await publicApi.get('/winners');
      setWinners(data);
      setSpinsDone(data.length);
    } catch (e) {
      console.error('Load winners error', e);
    }
  }

  // Easing function
  function easeOut(t) {
    return 1 - Math.pow(1 - t, 4);
  }

  const doSpin = useCallback(async () => {
    if (spinning || !segments.length) return;
    resumeAudio();

    if (maxSpins > 0 && spinsDone >= maxSpins) {
      alert('🎰 Đã hết lượt quay!');
      return;
    }

    setSpinning(true);
    setResult(null);

    let targetIndex, segName;
    try {
      // Server tính ô trúng (server biết mode/weight, client không biết)
      const { data } = await adminApi.post('/spin-result');
      targetIndex = data.targetIndex;
      segName = data.segmentName;
    } catch (e) {
      console.error('Spin result error:', e);
      setSpinning(false);
      return;
    }

    // Tính góc để dừng đúng ô
    const n = segments.length;
    const arc = (2 * Math.PI) / n;
    const currentNorm = (-(angleRef.current + Math.PI / 2) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    const segMid = targetIndex * arc + arc / 2;
    let diff = (segMid - currentNorm + 2 * Math.PI) % (2 * Math.PI);
    if (diff < 0.15) diff += 2 * Math.PI;
    const totalRotation = diff + (6 + Math.floor(Math.random() * 3)) * 2 * Math.PI;
    const startAngle = angleRef.current;
    const durationMs = spinDuration * 1000;
    let startTime = null;
    let lastTickAngle = 0;

    cancelAnimationFrame(animRef.current);

    function animate(timestamp) {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      const easedProgress = easeOut(progress);

      const newAngle = startAngle + totalRotation * easedProgress;
      angleRef.current = newAngle;
      setCurrentAngle(newAngle);

      // tick sound
      const tickInterval = arc / 2;
      if (newAngle - lastTickAngle > tickInterval) {
        playTick();
        lastTickAngle = newAngle;
      }

      if (progress < 1) {
        animRef.current = requestAnimationFrame(animate);
      } else {
        // Done
        setSpinning(false);
        setResult(segName);
        setSpinsDone(prev => prev + 1);
        playWin();
        launchParticles(particleCanvasRef);
        loadWinners();
        socketRef.current?.emit('spin-result', { segmentName: segName });
      }
    }

    animRef.current = requestAnimationFrame(animate);
  }, [spinning, segments, maxSpins, spinsDone, spinDuration]);

  // Admin panel: click góc dưới phải 5 lần liên tiếp
  function handleCornerClick() {
    setAdminClickCount(prev => {
      const next = prev + 1;
      clearTimeout(adminClickTimer.current);
      adminClickTimer.current = setTimeout(() => setAdminClickCount(0), 2000);
      if (next >= 5) {
        setAdminOpen(true);
        return 0;
      }
      return next;
    });
  }

  function exportWinners() {
    const rows = ['#,Tên,Thời gian'];
    winners.forEach(w => {
      rows.push(`${w.spinNumber},"${w.segmentName}",${new Date(w.timestamp).toLocaleString('vi-VN')}`);
    });
    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `winners_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const spinsLeft = maxSpins > 0 ? maxSpins - spinsDone : '∞';
  const canSpin = !spinning && (maxSpins === 0 || spinsDone < maxSpins);

  return (
    <div className="app-bg">
      <canvas
        ref={particleCanvasRef}
        id="particle-canvas"
        style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 999, display: 'none' }}
      />

      <div className="app-container">
        <header className="app-header">
          <h1>🎡 Vòng Quay May Mắn</h1>
          <p className="app-subtitle">Chúc bạn may mắn! ✨</p>
        </header>

        <div className="main-layout">
          {/* Wheel */}
          <div className="wheel-section">
            <div className="wheel-wrap">
              <SpinWheel
                segments={segments}
                currentAngle={currentAngle}
                size={WHEEL_SIZE}
              />
              {/* Mũi tên chỉ */}
              <div className="pointer-wrap">
                <div className="pointer" />
              </div>
              {/* Nút center */}
              <button className="center-btn" onClick={canSpin ? doSpin : undefined} disabled={!canSpin}>
                {spinning ? '⏳' : '🎰'}
              </button>
            </div>

            <button
              className={`spin-btn${!canSpin ? ' disabled' : ''}`}
              onClick={doSpin}
              disabled={!canSpin}
            >
              {spinning ? '🔄 Đang quay...' : '🎰 QUAY NGAY!'}
            </button>
          </div>

          {/* Right panel */}
          <div className="right-panel">
            {/* Kết quả */}
            <div className="card result-card">
              <h3>🏆 Kết Quả</h3>
              <div className={`result-display${result ? ' has-result' : ''}`}>
                {result ? (
                  <>
                    <div className="result-winner">{result}</div>
                    <div className="result-sub">🎉 Chúc mừng!</div>
                  </>
                ) : (
                  <div className="result-placeholder">
                    {spinning ? '🎡 Đang quay...' : '❓ Chưa có kết quả'}
                  </div>
                )}
              </div>
            </div>

            {/* Lượt quay */}
            <div className="card spins-card">
              <h3>🔢 Lượt Quay</h3>
              <div className="spins-display">
                <span className="spins-left">{spinsLeft}</span>
                <span className="spins-label">lượt còn lại</span>
              </div>
              {maxSpins > 0 && (
                <div className="spins-progress">
                  <div
                    className="spins-bar"
                    style={{ width: `${Math.min(100, (spinsDone / maxSpins) * 100)}%` }}
                  />
                </div>
              )}
            </div>

            {/* Danh sách ô */}
            <div className="card segs-card">
              <h3>🎪 Các Ô</h3>
              <div className="segs-grid">
                {segments.map((s, i) => (
                  <div className="seg-chip" key={i} style={{ background: (s.color || '#ccc') + '22', borderColor: s.color || '#ccc' }}>
                    <span className="seg-dot" style={{ background: s.color || '#ccc' }} />
                    {s.name}
                  </div>
                ))}
              </div>
            </div>

            {/* Winners */}
            <WinnersList winners={winners} onExport={exportWinners} />
          </div>
        </div>
      </div>

      {/* Admin trigger - invisible corner */}
      <div
        className="admin-trigger"
        onClick={handleCornerClick}
        title=""
      />

      {/* Admin Panel */}
      {adminOpen && (
        <>
          <div className="admin-overlay" onClick={() => setAdminOpen(false)} />
          <AdminPanel
            onClose={() => setAdminOpen(false)}
            onConfigChange={() => { loadConfig(); loadWinners(); }}
          />
        </>
      )}
    </div>
  );
}
