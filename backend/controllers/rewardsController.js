const User = require('../models/User');
const XpTransaction = require('../models/XpTransaction');
const { evaluateUserBadges } = require('../utils/badges');
const { successResponse, errorResponse } = require('../utils/apiResponse');

const getOrSyncUserRewards = async (userId) => {
  const user = await User.findById(userId).select('xp unlockedBadges');
  if (!user) return null;

  const totalXp = user.xp || 0;
  const evaluation = evaluateUserBadges(totalXp, user.unlockedBadges);

  if (evaluation.newlyUnlocked.length > 0) {
    user.unlockedBadges = evaluation.nextUnlockedEntries;
    await user.save();
  }

  return { totalXp, evaluation };
};

/**
 * @desc    Get current user's XP summary, badges, progress, and recent activity
 * @route   GET /api/rewards/summary
 * @access  Private
 */
const getRewardsSummary = async (req, res, next) => {
  try {
    const result = await getOrSyncUserRewards(req.user._id);
    if (!result) {
      return errorResponse(res, 404, 'User not found');
    }

    const recentActivity = await XpTransaction.find({ userId: req.user._id })
      .sort({ completedAt: -1 })
      .limit(15);

    return successResponse(res, 200, 'Rewards summary retrieved successfully', {
      totalXp: result.totalXp,
      currentBadge: result.evaluation.currentBadge,
      nextBadge: result.evaluation.nextBadge,
      progress: result.evaluation.progress,
      badges: result.evaluation.badges,
      recentActivity,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current user's XP transaction history
 * @route   GET /api/rewards/history
 * @access  Private
 */
const getRewardsHistory = async (req, res, next) => {
  try {
    const transactions = await XpTransaction.find({ userId: req.user._id })
      .sort({ completedAt: -1 })
      .limit(50);

    return successResponse(res, 200, 'XP history retrieved successfully', {
      count: transactions.length,
      transactions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current user's earned badges and progress
 * @route   GET /api/rewards/badges
 * @access  Private
 */
const getBadges = async (req, res, next) => {
  try {
    const result = await getOrSyncUserRewards(req.user._id);
    if (!result) {
      return errorResponse(res, 404, 'User not found');
    }

    return successResponse(res, 200, 'Badges retrieved successfully', {
      totalXp: result.totalXp,
      currentBadge: result.evaluation.currentBadge,
      nextBadge: result.evaluation.nextBadge,
      progress: result.evaluation.progress,
      badges: result.evaluation.badges,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRewardsSummary,
  getRewardsHistory,
  getBadges,
};

