const assert = require('assert');
const mongoose = require('mongoose');
const XpTransaction = require('./models/XpTransaction');
const User = require('./models/User');
const { BADGES, evaluateUserBadges } = require('./utils/badges');
const { calculateCompletionXp, ON_TIME_XP, LATE_XP } = require('./utils/rewardsService');
const app = require('./server');

console.log('=== Running Classly XP & Rewards Tests ===\n');

function runTests() {
  let passed = 0;
  let total = 0;

  function test(name, fn) {
    total++;
    try {
      fn();
      console.log(`  ✓ ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ✗ ${name}`);
      console.error(`    ${err.message}`);
    }
  }

  // --- 1. XP Calculation Rules ---
  console.log('1. XP Calculation Rules:');

  test('Awards +10 XP when completed before the deadline', () => {
    const dueDate = new Date('2026-12-10T18:00:00Z');
    const completedAt = new Date('2026-12-09T12:00:00Z');
    const result = calculateCompletionXp(dueDate, completedAt);
    assert.strictEqual(result.xpAwarded, ON_TIME_XP);
    assert.strictEqual(result.xpAwarded, 10);
    assert.strictEqual(result.completionType, 'on-time');
  });

  test('Awards +10 XP when completed exactly on the deadline', () => {
    const dueDate = new Date('2026-12-10T18:00:00Z');
    const completedAt = new Date('2026-12-10T18:00:00Z');
    const result = calculateCompletionXp(dueDate, completedAt);
    assert.strictEqual(result.xpAwarded, 10);
    assert.strictEqual(result.completionType, 'on-time');
  });

  test('Awards +5 XP when completed after the deadline', () => {
    const dueDate = new Date('2026-12-10T18:00:00Z');
    const completedAt = new Date('2026-12-10T18:00:01Z');
    const result = calculateCompletionXp(dueDate, completedAt);
    assert.strictEqual(result.xpAwarded, LATE_XP);
    assert.strictEqual(result.xpAwarded, 5);
    assert.strictEqual(result.completionType, 'late');
  });

  // --- 2. Badge & Progress Rules ---
  console.log('\n2. Badge Unlocking & Progress:');

  test('At 0 XP, no badges are unlocked and next milestone is First Step (10 XP)', () => {
    const res = evaluateUserBadges(0, []);
    assert.strictEqual(res.currentBadge, null);
    assert.strictEqual(res.nextBadge.name, 'First Step');
    assert.strictEqual(res.progress.remainingXp, 10);
    assert.strictEqual(res.badges.filter((b) => b.unlocked).length, 0);
  });

  test('At 80 XP, First Step and Getting Started are unlocked, remaining to 150 is 70 XP', () => {
    const res = evaluateUserBadges(80, []);
    const unlockedNames = res.badges.filter((b) => b.unlocked).map((b) => b.name);
    assert.deepStrictEqual(unlockedNames, ['First Step', 'Getting Started']);
    assert.strictEqual(res.currentBadge.name, 'Getting Started');
    assert.strictEqual(res.nextBadge.name, 'Academic Achiever');
    assert.strictEqual(res.progress.remainingXp, 70);
  });

  test('At 150 XP, first three badges are unlocked and next milestone is 300 XP', () => {
    const res = evaluateUserBadges(150, []);
    const unlockedNames = res.badges.filter((b) => b.unlocked).map((b) => b.name);
    assert.deepStrictEqual(unlockedNames, [
      'First Step',
      'Getting Started',
      'Academic Achiever',
    ]);
    assert.strictEqual(res.nextBadge.name, 'Classly Champion');
    assert.strictEqual(res.progress.remainingXp, 150);
  });

  test('At 300+ XP, all four badges are unlocked and remainingXp is never negative', () => {
    const res = evaluateUserBadges(340, []);
    assert.strictEqual(res.badges.filter((b) => b.unlocked).length, BADGES.length);
    assert.strictEqual(res.currentBadge.name, 'Classly Champion');
    assert.strictEqual(res.nextBadge, null);
    assert.strictEqual(res.progress.allUnlocked, true);
    assert.strictEqual(res.progress.remainingXp, 0);
  });

  test('Previously unlocked badges remain unlocked and are not duplicated', () => {
    const oldDate = new Date('2026-12-01T10:00:00Z');
    const res = evaluateUserBadges(15, [{ id: 'first_step', unlockedAt: oldDate }]);
    assert.strictEqual(res.newlyUnlocked.length, 0);
    assert.strictEqual(res.badges[0].unlocked, true);
    assert.strictEqual(res.badges[0].unlockedAt.getTime(), oldDate.getTime());
  });

  // --- 3. Schema & Duplicate Prevention Index ---
  console.log('\n3. Schema & Duplicate Prevention:');

  test('XpTransaction enforces unique (userId, assignmentId) index', () => {
    const indexes = XpTransaction.schema.indexes();
    const uniqueIdx = indexes.find(
      ([fields, opts]) => fields.userId === 1 && fields.assignmentId === 1 && opts.unique === true
    );
    assert.ok(uniqueIdx, 'Unique compound index on userId and assignmentId must exist');
  });

  test('XpTransaction preserves readable snapshot fields and validates xpAwarded enum', () => {
    const valid = new XpTransaction({
      userId: new mongoose.Types.ObjectId(),
      assignmentId: new mongoose.Types.ObjectId(),
      assignmentTitle: 'Algorithms Lab 2',
      subjectName: 'Algorithms',
      xpAwarded: 10,
      completionType: 'on-time',
      completedAt: new Date(),
    });
    assert.strictEqual(valid.validateSync(), undefined);

    const invalid = new XpTransaction({
      userId: new mongoose.Types.ObjectId(),
      assignmentId: new mongoose.Types.ObjectId(),
      assignmentTitle: 'Invalid',
      xpAwarded: 20,
      completionType: 'on-time',
      completedAt: new Date(),
    });
    assert.ok(invalid.validateSync().errors.xpAwarded);
  });

  test('User schema defaults xp to 0 and unlockedBadges to empty array', () => {
    const user = new User({
      fullName: 'Test Student',
      email: 'xp@classly.edu',
      passwordHash: 'hashed',
    });
    assert.strictEqual(user.xp, 0);
    assert.deepStrictEqual(user.unlockedBadges, []);
  });

  // --- 4. Rewards Route Mounting ---
  console.log('\n4. Rewards Route Mounting:');

  test('Rewards routes are mounted on /api/rewards', () => {
    const mounted = app._router.stack
      .filter((m) => m.name === 'router')
      .map((m) => m.regexp.toString())
      .join(' | ');
    assert.ok(mounted.includes('rewards'), '/api/rewards router must be mounted');
  });

  console.log(`\n=== Rewards Tests: ${passed}/${total} passed ===\n`);
  process.exit(passed === total ? 0 : 1);
}

runTests();

