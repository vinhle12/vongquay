const express = require('express');
const router = express.Router();
const { Wheel, Winner } = require('../models');
const adminAuth = require('../middleware/auth');

// Tất cả route admin đều yêu cầu header x-admin-secret
router.use(adminAuth);

// GET full config (bao gồm cả weight, mode, fixedSequence)
router.get('/config', async (req, res) => {
  try {
    let wheel = await Wheel.findOne();
    if (!wheel) wheel = await Wheel.create({ segments: [] });
    res.json(wheel);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT cập nhật toàn bộ config
router.put('/config', async (req, res) => {
  try {
    const {
      segments, maxSpins, spinDuration,
      mode, fixedSequence, fixedSequenceIndex, forceSegmentIndex
    } = req.body;

    let wheel = await Wheel.findOne();
    if (!wheel) wheel = new Wheel();

    if (segments !== undefined) wheel.segments = segments;
    if (maxSpins !== undefined) wheel.maxSpins = maxSpins;
    if (spinDuration !== undefined) wheel.spinDuration = spinDuration;
    if (mode !== undefined) wheel.mode = mode;
    if (fixedSequence !== undefined) wheel.fixedSequence = fixedSequence;
    if (fixedSequenceIndex !== undefined) wheel.fixedSequenceIndex = fixedSequenceIndex;
    if (forceSegmentIndex !== undefined) wheel.forceSegmentIndex = forceSegmentIndex;

    await wheel.save();
    res.json({ success: true, wheel });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST xử lý logic quay (tính toán ô trúng phía server)
router.post('/spin-result', async (req, res) => {
  try {
    const wheel = await Wheel.findOne();
    if (!wheel) return res.status(404).json({ error: 'Wheel not found' });

    const totalSpins = await Winner.countDocuments();
    if (wheel.maxSpins > 0 && totalSpins >= wheel.maxSpins) {
      return res.status(400).json({ error: 'Đã hết lượt quay' });
    }

    let targetIndex = -1;

    if (wheel.mode === 'force' && wheel.forceSegmentIndex >= 0) {
      // ép ô cụ thể
      targetIndex = wheel.forceSegmentIndex;
      // reset sau khi dùng
      wheel.forceSegmentIndex = -1;
      await wheel.save();

    } else if (wheel.mode === 'fixed' && wheel.fixedSequence.length > 0) {
      // thứ tự cố định
      const entry = wheel.fixedSequence[wheel.fixedSequenceIndex % wheel.fixedSequence.length];
      const asNum = parseInt(entry);
      if (!isNaN(asNum) && asNum >= 0 && asNum < wheel.segments.length) {
        targetIndex = asNum;
      } else {
        targetIndex = wheel.segments.findIndex(s => s.name === entry);
      }
      if (targetIndex < 0) targetIndex = weightedRandom(wheel.segments);

      wheel.fixedSequenceIndex = (wheel.fixedSequenceIndex + 1) % wheel.fixedSequence.length;
      await wheel.save();

    } else {
      // tự nhiên theo weight
      targetIndex = weightedRandom(wheel.segments);
    }

    if (targetIndex < 0 || targetIndex >= wheel.segments.length) {
      targetIndex = 0;
    }

    const winner = await Winner.create({
      segmentName: wheel.segments[targetIndex].name,
      segmentIndex: targetIndex,
      spinNumber: totalSpins + 1,
    });

    res.json({
      targetIndex,
      segmentName: wheel.segments[targetIndex].name,
      spinNumber: totalSpins + 1,
      winnerId: winner._id,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE xóa toàn bộ lịch sử
router.delete('/winners', async (req, res) => {
  try {
    await Winner.deleteMany();
    const wheel = await Wheel.findOne();
    if (wheel) {
      wheel.fixedSequenceIndex = 0;
      wheel.forceSegmentIndex = -1;
      await wheel.save();
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE xóa 1 winner
router.delete('/winners/:id', async (req, res) => {
  try {
    await Winner.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function weightedRandom(segments) {
  const total = segments.reduce((s, seg) => s + Math.max(0.001, seg.weight), 0);
  let r = Math.random() * total;
  for (let i = 0; i < segments.length; i++) {
    r -= Math.max(0.001, segments[i].weight);
    if (r <= 0) return i;
  }
  return 0;
}

module.exports = router;
