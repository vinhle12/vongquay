const express = require('express');
const router = express.Router();
const { Wheel, Winner } = require('../models');

// GET config công khai (không lộ thông tin admin)
router.get('/config', async (req, res) => {
  try {
    let wheel = await Wheel.findOne();
    if (!wheel) {
      wheel = await Wheel.create({
        segments: [
          { name: 'An', weight: 1, color: '#FF6B6B', order: 0 },
          { name: 'Bình', weight: 1, color: '#FFD93D', order: 1 },
          { name: 'Chi', weight: 1, color: '#6BCB77', order: 2 },
          { name: 'Dũng', weight: 1, color: '#4D96FF', order: 3 },
          { name: 'Em', weight: 1, color: '#FF922B', order: 4 },
          { name: 'Phong', weight: 1, color: '#CC5DE8', order: 5 },
        ]
      });
    }
    // chỉ trả ra thông tin public
    res.json({
      segments: wheel.segments.map(s => ({
        id: s._id,
        name: s.name,
        color: s.color,
        order: s.order
        // weight KHÔNG trả ra ngoài
      })),
      maxSpins: wheel.maxSpins,
      spinDuration: wheel.spinDuration,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET danh sách người thắng
router.get('/winners', async (req, res) => {
  try {
    const winners = await Winner.find().sort({ spinNumber: 1 });
    res.json(winners);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
