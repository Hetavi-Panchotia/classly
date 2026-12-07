/**
 * Classly XP — Single Source of Truth for Badges and Milestones
 */

const BADGES = [
  {
    id: 'first_step',
    name: 'First Step',
    requiredXp: 10,
    description: 'Your first assignment completed',
    icon: 'footsteps-outline',
  },
  {
    id: 'getting_started',
    name: 'Getting Started',
    requiredXp: 50,
    description: 'Building a study habit',
    icon: 'flame-outline',
  },
  {
    id: 'academic_achiever',
    name: 'Academic Achiever',
    requiredXp: 150,
    description: 'Consistent academic progress',
    icon: 'ribbon-outline',
  },
  {
    id: 'classly_champion',
    name: 'Classly Champion',
    requiredXp: 300,
    description: 'A Classly productivity milestone',
    icon: 'trophy-outline',
  },
];

/**
 * Compute unlocked badges list (preserving previously earned badges) and detect newly unlocked ones
 */
const evaluateUserBadges = (totalXp = 0, existingUnlockedBadges = [], now = new Date()) => {
  const existingMap = new Map();
  if (Array.isArray(existingUnlockedBadges)) {
    existingUnlockedBadges.forEach((entry) => {
      if (entry && entry.id) {
        existingMap.set(entry.id, entry.unlockedAt || now);
      }
    });
  }

  const newlyUnlocked = [];
  const nextUnlockedEntries = [];

  BADGES.forEach((badge) => {
    const previouslyUnlockedAt = existingMap.get(badge.id);
    if (previouslyUnlockedAt) {
      nextUnlockedEntries.push({
        id: badge.id,
        unlockedAt: previouslyUnlockedAt,
      });
    } else if (totalXp >= badge.requiredXp) {
      nextUnlockedEntries.push({
        id: badge.id,
        unlockedAt: now,
      });
      newlyUnlocked.push({
        ...badge,
        unlocked: true,
        unlockedAt: now,
      });
    }
  });

  const unlockedSet = new Set(nextUnlockedEntries.map((b) => b.id));
  const unlockedAtMap = new Map(nextUnlockedEntries.map((b) => [b.id, b.unlockedAt]));

  const badges = BADGES.map((badge) => ({
    ...badge,
    unlocked: unlockedSet.has(badge.id),
    unlockedAt: unlockedAtMap.get(badge.id) || null,
  }));

  const currentBadge = [...badges].reverse().find((b) => b.unlocked) || null;
  const nextBadge = badges.find((b) => !b.unlocked) || null;

  const progress = nextBadge
    ? {
        currentXp: totalXp,
        nextMilestoneXp: nextBadge.requiredXp,
        remainingXp: Math.max(0, nextBadge.requiredXp - totalXp),
        progressPercent: Math.min(100, Math.round((totalXp / nextBadge.requiredXp) * 100)),
        allUnlocked: false,
      }
    : {
        currentXp: totalXp,
        nextMilestoneXp: BADGES[BADGES.length - 1].requiredXp,
        remainingXp: 0,
        progressPercent: 100,
        allUnlocked: true,
      };

  return {
    badges,
    currentBadge,
    nextBadge,
    progress,
    newlyUnlocked,
    nextUnlockedEntries,
  };
};

module.exports = {
  BADGES,
  evaluateUserBadges,
};

