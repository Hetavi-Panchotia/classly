const User = require('../models/User');
const XpTransaction = require('../models/XpTransaction');
const { evaluateUserBadges } = require('./badges');

const ON_TIME_XP = 10;
const LATE_XP = 5;

/**
 * Calculate XP for an assignment completed at completedAt against its dueDate
 */
const calculateCompletionXp = (dueDate, completedAt) => {
  const deadlineMs = new Date(dueDate).getTime();
  const completedMs = new Date(completedAt).getTime();
  const isOnTime = completedMs <= deadlineMs;

  return {
    xpAwarded: isOnTime ? ON_TIME_XP : LATE_XP,
    completionType: isOnTime ? 'on-time' : 'late',
  };
};

/**
 * Award XP once when an assignment transitions into Completed.
 * Uses XpTransaction's unique (userId, assignmentId) index to prevent duplicate awards.
 */
const awardAssignmentCompletionXp = async ({ userId, assignment, completedAt }) => {
  const { xpAwarded, completionType } = calculateCompletionXp(assignment.dueDate, completedAt);

  const subjectName =
    assignment.subjectId && typeof assignment.subjectId === 'object'
      ? assignment.subjectId.subjectName || ''
      : '';

  let transaction;
  try {
    transaction = await XpTransaction.create({
      userId,
      assignmentId: assignment._id,
      assignmentTitle: assignment.title,
      subjectName,
      xpAwarded,
      completionType,
      completedAt,
    });
  } catch (err) {
    // Duplicate key error means XP was already awarded for this assignment earlier
    if (err && err.code === 11000) {
      return {
        awarded: false,
        reason: 'already_awarded',
        xpEarned: 0,
        newlyUnlockedBadges: [],
      };
    }
    throw err;
  }

  try {
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $inc: { xp: xpAwarded } },
      { new: true }
    );

    if (!updatedUser) {
      await XpTransaction.deleteOne({ _id: transaction._id });
      return {
        awarded: false,
        reason: 'user_not_found',
        xpEarned: 0,
        newlyUnlockedBadges: [],
      };
    }

    const totalXp = updatedUser.xp || 0;
    const evaluation = evaluateUserBadges(totalXp, updatedUser.unlockedBadges, completedAt);

    if (evaluation.newlyUnlocked.length > 0) {
      updatedUser.unlockedBadges = evaluation.nextUnlockedEntries;
      await updatedUser.save();
    }

    return {
      awarded: true,
      xpEarned: xpAwarded,
      completionType,
      totalXp,
      completedAt: transaction.completedAt,
      transactionId: transaction._id,
      newlyUnlockedBadges: evaluation.newlyUnlocked,
    };
  } catch (err) {
    // Roll back transaction if user XP update failed so totals never drift
    await XpTransaction.deleteOne({ _id: transaction._id }).catch(() => {});
    throw err;
  }
};

module.exports = {
  ON_TIME_XP,
  LATE_XP,
  calculateCompletionXp,
  awardAssignmentCompletionXp,
};

