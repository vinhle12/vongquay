const mongoose = require('mongoose');

const SegmentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  weight: { type: Number, default: 1, min: 0.01 },
  color: { type: String, default: '#FF6B6B' },
  order: { type: Number, default: 0 }
});

const WheelConfigSchema = new mongoose.Schema({
  segments: [SegmentSchema],
  maxSpins: { type: Number, default: 0 },
  spinDuration: { type: Number, default: 4 },
  // chế độ kiểm soát kết quả
  mode: { type: String, enum: ['natural', 'fixed', 'force'], default: 'natural' },
  // danh sách thứ tự cố định (index hoặc tên)
  fixedSequence: [{ type: String }],
  fixedSequenceIndex: { type: Number, default: 0 },
  // ép ô cụ thể cho lần quay tiếp theo
  forceSegmentIndex: { type: Number, default: -1 },
}, { timestamps: true });

const WinnerSchema = new mongoose.Schema({
  segmentName: { type: String, required: true },
  segmentIndex: { type: Number, required: true },
  spinNumber: { type: Number, required: true },
  timestamp: { type: Date, default: Date.now }
});

const Wheel = mongoose.model('Wheel', WheelConfigSchema);
const Winner = mongoose.model('Winner', WinnerSchema);

module.exports = { Wheel, Winner };
