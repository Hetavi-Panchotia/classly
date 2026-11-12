const assert = require('assert');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const generateToken = require('./utils/generateToken');
const { validateRegister, validateLogin, validateProfileUpdate } = require('./middleware/validationMiddleware');
const { protect } = require('./middleware/authMiddleware');
const app = require('./server');

console.log('=== Running Classly Authentication & User Tests ===\n');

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

  async function asyncTest(name, fn) {
    total++;
    try {
      await fn();
      console.log(`  ✓ ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ✗ ${name}`);
      console.error(`    ${err.message}`);
    }
  }

  // --- 1. User Model & Password Hashing ---
  console.log('1. User Model & Security:');

  await asyncTest('bcrypt password hashing and verification', async () => {
    const plain = 'SecretPassword123!';
    const hash = await User.hashPassword(plain);
    assert.notStrictEqual(plain, hash, 'Password hash should not match plain text');

    const tempUser = new User({
      fullName: 'Test Student',
      email: 'student@example.com',
      passwordHash: hash,
    });

    const isMatch = await tempUser.matchPassword(plain);
    assert.strictEqual(isMatch, true, 'Correct password must match hash');

    const isWrongMatch = await tempUser.matchPassword('WrongPass');
    assert.strictEqual(isWrongMatch, false, 'Incorrect password must be rejected');
  });

  test('User schema validates required fields', () => {
    const invalidUser = new User({});
    const validationError = invalidUser.validateSync();
    assert.ok(validationError, 'Validation error should be triggered for empty user');
    assert.ok(validationError.errors.fullName, 'fullName is required');
    assert.ok(validationError.errors.email, 'email is required');
    assert.ok(validationError.errors.passwordHash, 'passwordHash is required');
  });

  test('User schema validates email format', () => {
    const invalidEmailUser = new User({
      fullName: 'Test Student',
      email: 'not-an-email',
      passwordHash: 'somehash',
    });
    const err = invalidEmailUser.validateSync();
    assert.ok(err.errors.email, 'Invalid email must trigger validation error');
  });

  test('toJSON transform removes sensitive passwordHash', () => {
    const user = new User({
      fullName: 'Alex River',
      email: 'alex@classly.edu',
      passwordHash: '$2a$10$hashedstringgoeshere',
    });
    const json = user.toJSON();
    assert.strictEqual(json.passwordHash, undefined, 'passwordHash must never be exposed in JSON');
    assert.strictEqual(json.__v, undefined, '__v should be stripped');
    assert.strictEqual(json.fullName, 'Alex River');
  });

  // --- 2. JWT Generation & Verification ---
  console.log('\n2. JWT Token Generation:');

  test('generateToken produces valid verifiable JWT', () => {
    const userId = '654321098765432109876543';
    const email = 'student@classly.edu';
    const token = generateToken(userId, email);

    assert.ok(token && typeof token === 'string', 'Token must be a non-empty string');

    const secret = process.env.JWT_SECRET || 'classly_super_secure_jwt_secret_dev_key_2026_lavender_luxe';
    const decoded = jwt.verify(token, secret);

    assert.strictEqual(decoded.id, userId, 'Decoded ID must match user ID');
    assert.strictEqual(decoded.email, email, 'Decoded email must match user email');
    assert.ok(decoded.exp, 'Token must contain expiration timestamp');
  });

  // --- 3. Request Validation Middleware ---
  console.log('\n3. Request Validation Middleware:');

  test('validateRegister catches missing fields and password mismatch', () => {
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

    // Test mismatched passwords
    const reqMismatched = {
      body: {
        fullName: 'Alex River',
        email: 'alex@example.com',
        password: 'Password123',
        confirmPassword: 'DifferentPassword',
      },
    };

    validateRegister(reqMismatched, mockRes, () => {});
    assert.strictEqual(statusCode, 400);
    assert.strictEqual(responseBody.success, false);
    assert.ok(responseBody.errors.includes('Passwords do not match'));

    // Test missing full name
    const reqMissingName = {
      body: {
        fullName: '',
        email: 'alex@example.com',
        password: 'Password123',
      },
    };
    validateRegister(reqMissingName, mockRes, () => {});
    assert.strictEqual(statusCode, 400);
    assert.ok(responseBody.errors.includes('Full name is required'));

    // Test valid registration payload
    let nextCalled = false;
    const reqValid = {
      body: {
        fullName: 'Alex River',
        email: 'alex@example.com',
        password: 'Password123',
        confirmPassword: 'Password123',
      },
    };
    validateRegister(reqValid, mockRes, () => {
      nextCalled = true;
    });
    assert.strictEqual(nextCalled, true, 'Valid register request should call next()');
  });

  test('validateLogin catches missing email or password', () => {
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

    const reqEmpty = { body: {} };
    validateLogin(reqEmpty, mockRes, () => {});
    assert.strictEqual(statusCode, 400);
    assert.strictEqual(responseBody.success, false);

    let nextCalled = false;
    const reqValid = {
      body: {
        email: 'alex@example.com',
        password: 'Password123',
      },
    };
    validateLogin(reqValid, mockRes, () => {
      nextCalled = true;
    });
    assert.strictEqual(nextCalled, true, 'Valid login request should call next()');
  });

  // --- 4. Auth Middleware Protection ---
  console.log('\n4. Auth Middleware Protection:');

  await asyncTest('protect middleware rejects missing or invalid token with 401', async () => {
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

    // No authorization header
    await protect({ headers: {} }, mockRes, () => {});
    assert.strictEqual(statusCode, 401);
    assert.strictEqual(responseBody.success, false);
    assert.ok(responseBody.message.includes('No authentication token provided'));

    // Invalid token format
    await protect({ headers: { authorization: 'Bearer invalid.jwt.token' } }, mockRes, () => {});
    assert.strictEqual(statusCode, 401);
    assert.ok(responseBody.message.includes('Invalid authentication token'));
  });

  // --- Summary ---
  console.log(`\n=== Authentication Tests: ${passed}/${total} passed ===\n`);
  if (passed === total) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTests();

