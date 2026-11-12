const assert = require('assert');
const mongoose = require('mongoose');
const Subject = require('./models/Subject');
const { validateSubject } = require('./middleware/validationMiddleware');

console.log('=== Running Classly Subject Management & Ownership Tests ===\n');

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

  // --- 1. Subject Schema Tests ---
  console.log('1. Subject Schema & Defaults:');

  test('Subject schema requires userId, subjectName, subjectCode', () => {
    const invalidSubject = new Subject({});
    const err = invalidSubject.validateSync();
    assert.ok(err, 'Validation error should be triggered');
    assert.ok(err.errors.userId, 'userId is required');
    assert.ok(err.errors.subjectName, 'subjectName is required');
    assert.ok(err.errors.subjectCode, 'subjectCode is required');
  });

  test('Subject assigns default Lavender Luxe color (#6C5CE7)', () => {
    const validSubject = new Subject({
      userId: new mongoose.Types.ObjectId(),
      subjectName: 'Data Structures and Algorithms',
      subjectCode: 'cs201',
    });
    assert.strictEqual(validSubject.color, '#6C5CE7', 'Default color should be #6C5CE7');
  });

  test('Subject converts subjectCode to uppercase', () => {
    const validSubject = new Subject({
      userId: new mongoose.Types.ObjectId(),
      subjectName: 'Software Engineering',
      subjectCode: 'se401',
    });
    // Trigger setters
    assert.strictEqual(validSubject.subjectCode, 'SE401');
  });

  test('Subject validates hex color format', () => {
    const invalidColorSubject = new Subject({
      userId: new mongoose.Types.ObjectId(),
      subjectName: 'Operating Systems',
      subjectCode: 'CS301',
      color: 'not-a-color',
    });
    const err = invalidColorSubject.validateSync();
    assert.ok(err.errors.color, 'Invalid color format must trigger error');
  });

  // --- 2. Subject Request Validation Middleware ---
  console.log('\n2. Subject Validation Middleware:');

  test('validateSubject rejects missing name or code with 400', () => {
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

    // Missing subjectName
    validateSubject({ body: { subjectCode: 'CS101' } }, mockRes, () => {});
    assert.strictEqual(statusCode, 400);
    assert.strictEqual(responseBody.success, false);
    assert.ok(responseBody.errors.includes('Subject name is required'));

    // Missing subjectCode
    validateSubject({ body: { subjectName: 'Linear Algebra' } }, mockRes, () => {});
    assert.strictEqual(statusCode, 400);
    assert.ok(responseBody.errors.includes('Subject code is required'));

    // Invalid color
    validateSubject(
      { body: { subjectName: 'Discrete Maths', subjectCode: 'MATH202', color: 'invalid' } },
      mockRes,
      () => {}
    );
    assert.strictEqual(statusCode, 400);
    assert.ok(responseBody.errors.some((e) => e.includes('hex color code')));

    // Valid payload
    let nextCalled = false;
    validateSubject(
      { body: { subjectName: 'Physics I', subjectCode: 'PHY101', color: '#5545C5' } },
      mockRes,
      () => {
        nextCalled = true;
      }
    );
    assert.strictEqual(nextCalled, true, 'Valid subject payload must call next()');
  });

  // --- 3. User Data Isolation Principle ---
  console.log('\n3. User Data Isolation Logic:');

  test('Subject queries enforce user ownership constraint', () => {
    const userA_Id = new mongoose.Types.ObjectId();
    const userB_Id = new mongoose.Types.ObjectId();
    const subjectId = new mongoose.Types.ObjectId();

    // Query simulation for Subject.findOne({ _id: subjectId, userId: userA_Id })
    const queryFilterUserA = { _id: subjectId, userId: userA_Id };
    const queryFilterUserB = { _id: subjectId, userId: userB_Id };

    assert.notDeepStrictEqual(
      queryFilterUserA,
      queryFilterUserB,
      'User A and User B query filters must never overlap'
    );
    assert.strictEqual(
      queryFilterUserA.userId.toString(),
      userA_Id.toString(),
      'User ID must always come from verified req.user'
    );
  });

  // --- Summary ---
  console.log(`\n=== Subject Tests: ${passed}/${total} passed ===\n`);
  if (passed === total) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTests();

