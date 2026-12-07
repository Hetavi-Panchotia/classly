const express = require('express');
const router = express.Router();
const {
  getRewardsSummary,
  getRewardsHistory,
  getBadges,
} = require('../controllers/rewardsController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/summary', getRewardsSummary);
router.get('/history', getRewardsHistory);
router.get('/badges', getBadges);

module.exports = router;

