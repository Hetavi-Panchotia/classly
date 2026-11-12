const jwt = require('jsonwebtoken');

/**
 * Generate a signed JWT for the authenticated user
 * @param {string} userId - MongoDB _id of user
 * @param {string} email - Email address
 * @returns {string} - Signed JWT string
 */
const generateToken = (userId, email) => {
  const secret = process.env.JWT_SECRET || 'classly_super_secure_jwt_secret_dev_key_2026_lavender_luxe';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  return jwt.sign(
    {
      id: userId,
      email,
    },
    secret,
    {
      expiresIn,
    }
  );
};

module.exports = generateToken;

