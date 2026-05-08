import React from 'react';

export default function WinnersList({ winners, onExport }) {
  return (
    <div className="card">
      <div className="card-header">
        <h3>🏅 Lịch Sử Trúng</h3>
        <button className="btn-small export" onClick={onExport}>📥 Xuất CSV</button>
      </div>
      <div className="winners-scroll">
        {winners.length === 0 && (
          <div className="empty-state">Chưa có ai trúng</div>
        )}
        {winners.map((w, i) => (
          <div className="winner-item" key={w._id || i}>
            <span className="winner-rank">#{w.spinNumber}</span>
            <span className="winner-name">{w.segmentName}</span>
            <span className="winner-time">
              {new Date(w.timestamp).toLocaleTimeString('vi-VN')}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
