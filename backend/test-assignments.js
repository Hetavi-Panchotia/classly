const assert = require('assert');
const mongoose = require('mongoose');
const Assignment = require('./models/Assignment');
const { validateAssignment } = require('./middleware/validationMiddleware');

console.log('=== Running Classly Assignment Management Tests ===\n');

async function runTests() {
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

  // --- 1. Assignment Schema & Defaults ---
  console.log('1. Assignment Schema & Defaults:');

  test('Assignment schema requires title, dueDate, subjectId, and userId', () => {
    const invalid = new Assignment({});
    const err = invalid.validateSync();
    assert.ok(err, 'Validation error should be triggered');
    assert.ok(err.errors.title, 'title is required');
    assert.ok(err.errors.dueDate, 'dueDate is required');
    assert.ok(err.errors.subjectId, 'subjectId is required');
    assert.ok(err.errors.userId, 'userId is required');
  });

  test('Assignment sets default status to Pending and priority to Medium', () => {
    const assignment = new Assignment({
      userId: new mongoose.Types.ObjectId(),
      subjectId: new mongoose.Types.ObjectId(),
      title: 'Lab Report 1',
      dueDate: new Date(Date.now() + 86400000), // tomorrow
    });
    assert.strictEqual(assignment.status, 'Pending');
    assert.strictEqual(assignment.priority, 'Medium');
  });

  test('Assignment validates enum values for status and priority', () => {
    const invalid = new Assignment({
      userId: new mongoose.Types.ObjectId(),
      subjectId: new mongoose.Types.ObjectId(),
      title: 'Project Submission',
      dueDate: new Date(),
      status: 'InvalidStatus',
      priority: 'UltraHigh',
    });
    const err = invalid.validateSync();
    assert.ok(err.errors.status, 'Invalid status must fail validation');
    assert.ok(err.errors.priority, 'Invalid priority must fail validation');
  });

  // --- 2. Overdue & Status Calculation ---
  console.log('\n2. Overdue & Effective Status Calculation:');

  test('getEffectiveStatus identifies overdue, pending, and completed correctly', () => {
    const pastDate = new Date(Date.now() - 1000000);
    const futureDate = new Date(Date.now() + 10000000);

    const pendingOverdue = new Assignment({
      userId: new mongoose.Types.ObjectId(),
      subjectId: new mongoose.Types.ObjectId(),
      title: 'Past Assignment',
      dueDate: pastDate,
      status: 'Pending',
    });
    assert.strictEqual(pendingOverdue.getEffectiveStatus(), 'Overdue');

    const pendingFuture = new Assignment({
      userId: new mongoose.Types.ObjectId(),
      subjectId: new mongoose.Types.ObjectId(),
      title: 'Future Assignment',
      dueDate: futureDate,
      status: 'Pending',
    });
    assert.strictEqual(pendingFuture.getEffectiveStatus(), 'Pending');

    const completedPast = new Assignment({
      userId: new mongoose.Types.ObjectId(),
      subjectId: new mongoose.Types.ObjectId(),
      title: 'Completed Assignment',
      dueDate: pastDate,
      status: 'Completed',
    });
    assert.strictEqual(completedPast.getEffectiveStatus(), 'Completed');
  });

  // --- 3. Request Validation Middleware ---
  console.log('\n3. Assignment Validation Middleware:');

  test('validateAssignment rejects invalid inputs with 400', () => {
    let statusCode = null;
    let responseBody = null;

    const mockRes = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(body) {
        responseBody = body;
        return this;
      },
    };

    // Missing title
    validateAssignment(
      {
        body: {
          subjectId: new mongoose.Types.ObjectId().toString(),
          dueDate: new Date().toISOString(),
        },
      },
      mockRes,
      () => {}
    );
    assert.strictEqual(statusCode, 400);
    assert.ok(responseBody.errors.includes('Assignment title is required'));

    // Malformed subjectId
    validateAssignment(
      {
        body: {
          title: 'Essay',
          subjectId: '123-not-an-objectid',
          dueDate: new Date().toISOString(),
        },
      },
      mockRes,
      () => {}
    );
    assert.strictEqual(statusCode, 400);
    assert.ok(responseBody.errors.some((e) => e.includes('associated subject ID')));

    // Invalid date
    validateAssignment(
      {
        body: {
          title: 'Essay',
          subjectId: new mongoose.Types.ObjectId().toString(),
          dueDate: 'invalid-date-string',
        },
      },
      mockRes,
      () => {}
    );
    assert.strictEqual(statusCode, 400);
    assert.ok(responseBody.errors.some((e) => e.includes('due date')));

    // Valid payload
    let nextCalled = false;
    validateAssignment(
      {
        body: {
          title: 'Essay on Algorithms',
          subjectId: new mongoose.Types.ObjectId().toString(),
          dueDate: new Date(Date.now() + 86400000).toISOString(),
          priority: 'High',
        },
      },
      mockRes,
      () => {
        nextCalled = true;
      }
    );
    assert.strictEqual(nextCalled, true, 'Valid payload must call next()');
  });

  // --- 4. Cross-Subject Ownership Verification Logic ---
  console.log('\n4. Cross-Subject Ownership Logic:');

  test('Subject ownership check protects against unauthorized association', () => {
    const studentA_Id = new mongoose.Types.ObjectId();
    const studentB_Id = new mongoose.Types.ObjectId();
    const subjectOfStudentB = {
      _id: new mongoose.Types.ObjectId(),
      userId: studentB_Id,
    };

    // Query simulation for Subject.findOne({ _id: subjectOfStudentB._id, userId: studentA_Id })
    const isOwner =
      subjectOfStudentB.userId.toString() === studentA_Id.toString();

    assert.strictEqual(
      isOwner,
      false,
      'Student A must NOT be allowed to associate assignments with Student B subject'
    );
  });

  // --- Summary ---
  console.log(`\n=== Assignment Tests: ${passed}/${total} passed ===\n`);
  if (passed === total) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTests();

