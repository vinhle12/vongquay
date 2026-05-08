import React, { useState, useEffect } from 'react';
import { adminApi } from '../utils/api';

const COLORS = [
  '#FF6B6B','#FFD93D','#6BCB77','#4D96FF','#FF922B',
  '#CC5DE8','#20C997','#F06595','#FFA8A8','#74C0FC',
];

export default function AdminPanel({ onClose, onConfigChange }) {
  const [cfg, setCfg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [activeTab, setActiveTab] = useState('segments');

  // Form states
  const [segments, setSegments] = useState([]);
  const [mode, setMode] = useState('natural');
  const [fixedSequenceRaw, setFixedSequenceRaw] = useState('');
  const [forceIndex, setForceIndex] = useState(0);
  const [maxSpins, setMaxSpins] = useState(0);
  const [spinDuration, setSpinDuration] = useState(4);

  useEffect(() => {
    loadConfig();
  }, []);

  async function loadConfig() {
    try {
      const { data } = await adminApi.get('/config');
      setCfg(data);
      setSegments(data.segments.map(s => ({ ...s })));
      setMode(data.mode || 'natural');
      setFixedSequenceRaw((data.fixedSequence || []).join(', '));
      setForceIndex(data.forceSegmentIndex >= 0 ? data.forceSegmentIndex : 0);
      setMaxSpins(data.maxSpins || 0);
      setSpinDuration(data.spinDuration || 4);
    } catch {
      setMsg('❌ Lỗi tải config. Kiểm tra ADMIN_SECRET.');
    } finally {
      setLoading(false);
    }
  }

  async function save() {
    setSaving(true);
    try {
      const fixedSequence = fixedSequenceRaw
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

      await adminApi.put('/config', {
        segments: segments.map((s, i) => ({ ...s, order: i })),
        mode,
        fixedSequence,
        forceSegmentIndex: mode === 'force' ? parseInt(forceIndex) : -1,
        maxSpins: parseInt(maxSpins) || 0,
        spinDuration: parseFloat(spinDuration) || 4,
      });
      setMsg('✅ Đã lưu!');
      onConfigChange && onConfigChange();
      setTimeout(() => setMsg(''), 2500);
    } catch {
      setMsg('❌ Lưu thất bại!');
    } finally {
      setSaving(false);
    }
  }

  async function resetWinners() {
    if (!window.confirm('Reset toàn bộ lịch sử trúng?')) return;
    await adminApi.delete('/winners');
    setMsg('✅ Đã reset!');
    onConfigChange && onConfigChange();
    setTimeout(() => setMsg(''), 2000);
  }

  function addSegment() {
    const name = prompt('Tên ô mới:');
    if (!name) return;
    setSegments(prev => [
      ...prev,
      { name, weight: 1, color: COLORS[prev.length % COLORS.length], order: prev.length }
    ]);
  }

  function removeSegment(i) {
    setSegments(prev => prev.filter((_, idx) => idx !== i));
  }

  function updateSeg(i, field, value) {
    setSegments(prev => {
      const next = [...prev];
      next[i] = { ...next[i], [field]: field === 'weight' ? parseFloat(value) || 1 : value };
      return next;
    });
  }

  function moveSeg(i, dir) {
    setSegments(prev => {
      const next = [...prev];
      const j = i + dir;
      if (j < 0 || j >= next.length) return next;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  if (loading) return (
    <div className="admin-panel">
      <div style={{ color: '#aaa', textAlign: 'center', padding: 40 }}>Đang tải...</div>
    </div>
  );

  const fixedPreview = fixedSequenceRaw
    .split(',').map(s => s.trim()).filter(Boolean);

  return (
    <div className="admin-panel">
      <div className="admin-header">
        <h2>⚙️ Bảng Điều Khiển</h2>
        <button className="admin-close" onClick={onClose}>✕</button>
      </div>

      {msg && <div className="admin-msg">{msg}</div>}

      <div className="admin-tabs">
        {['segments', 'control', 'settings'].map(tab => (
          <button
            key={tab}
            className={`admin-tab${activeTab === tab ? ' active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {{ segments: '🎪 Ô Quay', control: '🎯 Kết Quả', settings: '⚙️ Cài Đặt' }[tab]}
          </button>
        ))}
      </div>

      {activeTab === 'segments' && (
        <div className="admin-content">
          <div className="admin-hint">
            Thêm/sửa/xóa các ô. Weight chỉ dùng cho chế độ "Tự nhiên" và không hiển thị công khai.
          </div>
          <div className="seg-editor">
            {segments.map((seg, i) => (
              <div className="seg-row" key={i}>
                <input
                  className="seg-input name"
                  value={seg.name}
                  onChange={e => updateSeg(i, 'name', e.target.value)}
                  placeholder="Tên"
                />
                <div className="seg-weight-wrap">
                  <span className="seg-label">W</span>
                  <input
                    className="seg-input weight"
                    type="number"
                    min="0.01"
                    step="0.1"
                    value={seg.weight}
                    onChange={e => updateSeg(i, 'weight', e.target.value)}
                    title="Weight xác suất (ẩn với người dùng)"
                  />
                </div>
                <input
                  type="color"
                  value={seg.color || COLORS[i % COLORS.length]}
                  onChange={e => updateSeg(i, 'color', e.target.value)}
                  className="seg-color"
                  title="Màu ô"
                />
                <div className="seg-actions">
                  <button onClick={() => moveSeg(i, -1)} disabled={i === 0} title="Lên">▲</button>
                  <button onClick={() => moveSeg(i, 1)} disabled={i === segments.length - 1} title="Xuống">▼</button>
                  <button className="danger" onClick={() => removeSegment(i)} title="Xóa">✕</button>
                </div>
              </div>
            ))}
          </div>
          <button className="admin-btn success" onClick={addSegment}>+ Thêm ô</button>
        </div>
      )}

      {activeTab === 'control' && (
        <div className="admin-content">
          <div className="admin-hint">
            Kiểm soát kết quả quay. Người xem bình thường không biết chế độ này tồn tại.
          </div>

          <div className="mode-selector">
            {[
              { v: 'natural', label: '🎲 Tự nhiên', desc: 'Ngẫu nhiên theo weight' },
              { v: 'fixed', label: '📋 Thứ tự cố định', desc: 'Lần lượt theo danh sách' },
              { v: 'force', label: '🎯 Ép kết quả', desc: 'Chỉ định ô cho lần quay tiếp' },
            ].map(opt => (
              <div
                key={opt.v}
                className={`mode-card${mode === opt.v ? ' active' : ''}`}
                onClick={() => setMode(opt.v)}
              >
                <div className="mode-label">{opt.label}</div>
                <div className="mode-desc">{opt.desc}</div>
              </div>
            ))}
          </div>

          {mode === 'fixed' && (
            <div className="mode-detail">
              <label className="detail-label">
                Thứ tự trúng (tên hoặc số thứ tự 0-based, cách nhau bằng dấu phẩy):
              </label>
              <textarea
                className="admin-textarea"
                value={fixedSequenceRaw}
                onChange={e => setFixedSequenceRaw(e.target.value)}
                placeholder="VD: An, Bình, Chi, Dũng&#10;hoặc: 0, 2, 1, 3"
                rows={3}
              />
              {fixedPreview.length > 0 && (
                <div className="fixed-preview">
                  <div className="preview-title">Thứ tự sẽ trúng:</div>
                  {fixedPreview.map((name, i) => (
                    <div key={i} className="preview-item">
                      <span className="preview-num">{i + 1}</span>
                      <span>{name}</span>
                    </div>
                  ))}
                  <div className="preview-note">
                    * Sau khi hết danh sách sẽ lặp lại từ đầu.
                  </div>
                </div>
              )}
            </div>
          )}

          {mode === 'force' && (
            <div className="mode-detail">
              <label className="detail-label">Ô sẽ trúng lần tiếp theo:</label>
              <select
                className="admin-select"
                value={forceIndex}
                onChange={e => setForceIndex(e.target.value)}
              >
                {segments.map((s, i) => (
                  <option key={i} value={i}>#{i} — {s.name}</option>
                ))}
              </select>
              <div className="admin-hint" style={{ marginTop: 8 }}>
                Sau lần quay đó sẽ tự động về chế độ Tự nhiên.
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="admin-content">
          <div className="settings-row">
            <label>Tổng lượt quay (0 = không giới hạn):</label>
            <input
              className="admin-input-sm"
              type="number" min="0"
              value={maxSpins}
              onChange={e => setMaxSpins(e.target.value)}
            />
          </div>
          <div className="settings-row">
            <label>Thời gian quay (giây):</label>
            <input
              className="admin-input-sm"
              type="number" min="1" max="15" step="0.5"
              value={spinDuration}
              onChange={e => setSpinDuration(e.target.value)}
            />
          </div>
          <div className="settings-actions">
            <button className="admin-btn danger" onClick={resetWinners}>
              🗑 Reset lịch sử trúng
            </button>
          </div>
        </div>
      )}

      <div className="admin-footer">
        <button className="admin-btn primary big" onClick={save} disabled={saving}>
          {saving ? 'Đang lưu...' : '💾 Lưu tất cả'}
        </button>
      </div>
    </div>
  );
}
