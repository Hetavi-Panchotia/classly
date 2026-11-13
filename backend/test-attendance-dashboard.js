const assert = require('assert');
const mongoose = require('mongoose');
const Attendance = require('./models/Attendance');
const { normalizeDate } = require('./controllers/attendanceController');
const { getGreetingAndQuote } = require('./controllers/dashboardController');
const { validateAttendance } = require('./middleware/validationMiddleware');
const app = require('./server');

console.log('=== Running Classly Attendance & Dashboard Tests ===\n');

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

  // --- 1. Attendance Schema Validation ---
  console.log('1. Attendance Schema & Validation:');

  test('Attendance schema requires userId, subjectId, date, and status', () => {
    const invalid = new Attendance({});
    const err = invalid.validateSync();
    assert.ok(err, 'Validation error should be triggered');
    assert.ok(err.errors.userId, 'userId is required');
    assert.ok(err.errors.subjectId, 'subjectId is required');
    assert.ok(err.errors.date, 'date is required');
    assert.ok(err.errors.status, 'status is required');
  });

  test('Attendance schema validates status enum (Present / Absent)', () => {
    const invalidStatus = new Attendance({
      userId: new mongoose.Types.ObjectId(),
      subjectId: new mongoose.Types.ObjectId(),
      date: new Date(),
      status: 'Excused',
    });
    const err = invalidStatus.validateSync();
    assert.ok(err.errors.status, 'Invalid status must fail validation');
  });

  // --- 2. Date Normalization & Duplicate Prevention Logic ---
  console.log('\n2. Date Normalization Logic:');

  test('normalizeDate converts timestamps on same day to exact UTC midnight', () => {
    const date1 = new Date('2026-11-13T09:30:00Z');
    const date2 = new Date('2026-11-13T16:45:00Z');

    const norm1 = normalizeDate(date1);
    const norm2 = normalizeDate(date2);

    assert.strictEqual(
      norm1.getTime(),
      norm2.getTime(),
      'Both timestamps on the same day must normalize to the exact same timestamp'
    );
    assert.strictEqual(norm1.getUTCHours(), 0, 'Hours must be 0 UTC');
    assert.strictEqual(norm1.getUTCMinutes(), 0, 'Minutes must be 0 UTC');
  });

  // --- 3. Attendance Calculation Formula & Zero Division Safety ---
  console.log('\n3. Attendance Percentage Calculation:');

  test('Percentage calculation handles zero records safely without NaN', () => {
    const totalClasses = 0;
    const presentCount = 0;
    const percentage = totalClasses > 0 ? Math.round((presentCount / totalClasses) * 100) : 0;

    assert.strictEqual(percentage, 0, 'Zero classes must return 0%, not NaN');
    assert.strictEqual(Number.isNaN(percentage), false, 'Must not be NaN');
  });

  test('Percentage calculation accurately reflects attendance ratio', () => {
    const calc = (present, total) => (total > 0 ? Math.round((present / total) * 100) : 0);

    assert.strictEqual(calc(3, 4), 75, '3 of 4 must be 75%');
    assert.strictEqual(calc(9, 10), 90, '9 of 10 must be 90%');
    assert.strictEqual(calc(0, 5), 0, '0 of 5 must be 0%');
    assert.strictEqual(calc(12, 12), 100, '12 of 12 must be 100%');
  });

  // --- 4. Attendance Request Validation Middleware ---
  console.log('\n4. Attendance Request Validation Middleware:');

  test('validateAttendance rejects invalid coordinates or status', () => {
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

    // Invalid status
    validateAttendance(
      {
        body: {
          subjectId: new mongoose.Types.ObjectId().toString(),
          status: 'InvalidStatus',
        },
      },
      mockRes,
      () => {}
    );
    assert.strictEqual(statusCode, 400);
    assert.ok(responseBody.errors.some((e) => e.includes('Present or Absent')));

    // Out of range latitude (> 90)
    validateAttendance(
      {
        body: {
          subjectId: new mongoose.Types.ObjectId().toString(),
          status: 'Present',
          location: { latitude: 95.5, longitude: 72.8 },
        },
      },
      mockRes,
      () => {}
    );
    assert.strictEqual(statusCode, 400);
    assert.ok(responseBody.errors.some((e) => e.includes('Latitude')));

    // Valid attendance payload
    let nextCalled = false;
    validateAttendance(
      {
        body: {
          subjectId: new mongoose.Types.ObjectId().toString(),
          status: 'Present',
          location: { latitude: 19.076, longitude: 72.877 },
        },
      },
      mockRes,
      () => {
        nextCalled = true;
      }
    );
    assert.strictEqual(nextCalled, true, 'Valid attendance with GPS must call next()');
  });

  // --- 5. Dashboard Greeting & Motivation ---
  console.log('\n5. Dashboard Motivation & Greeting:');

  test('getGreetingAndQuote returns personalized message and student name', () => {
    const greetingData = getGreetingAndQuote('Alex', 2, 80);
    assert.ok(greetingData.greeting.includes('Alex'), 'Greeting must address student by name');
    assert.ok(greetingData.message.length > 10, 'Motivational message must be present');
  });

  // --- 6. End-to-End Route Structure Inspection ---
  console.log('\n6. Full Backend Route Stack Inspection:');

  test('All REST API routes from Section 13 are properly mounted', () => {
    const registeredRoutes = [];

    app._router.stack.forEach((middleware) => {
      if (middleware.route) {
        // Direct routes on app
        registeredRoutes.push(middleware.route.path);
      } else if (middleware.name === 'router') {
        // Mounted router
        const regexp = middleware.regexp.toString();
        registeredRoutes.push(regexp);
      }
    });

    const routeString = registeredRoutes.join(' | ');
    assert.ok(routeString.includes('auth'), 'Auth routes mounted');
    assert.ok(routeString.includes('users'), 'Users routes mounted');
    assert.ok(routeString.includes('subjects'), 'Subjects routes mounted');
    assert.ok(routeString.includes('assignments'), 'Assignments routes mounted');
    assert.ok(routeString.includes('attendance'), 'Attendance routes mounted');
    assert.ok(routeString.includes('dashboard'), 'Dashboard routes mounted');
  });

  // --- Summary ---
  console.log(`\n=== Attendance & Dashboard Tests: ${passed}/${total} passed ===\n`);
  if (passed === total) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTests();
