const { errorResponse } = require('../utils/apiResponse');

/**
 * Validate Registration Payload
 */
const validateRegister = (req, res, next) => {
  const { fullName, email, password, confirmPassword } = req.body;
  const errors = [];

  if (!fullName || typeof fullName !== 'string' || fullName.trim().length === 0) {
    errors.push('Full name is required');
  } else if (fullName.trim().length < 2) {
    errors.push('Full name must be at least 2 characters');
  }

  const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
  if (!email || typeof email !== 'string' || !emailRegex.test(email.trim())) {
    errors.push('A valid email address is required');
  }

  if (!password || typeof password !== 'string') {
    errors.push('Password is required');
  } else if (password.length < 6) {
    errors.push('Password must be at least 6 characters');
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    errors.push('Passwords do not match');
  }

  if (errors.length > 0) {
    return errorResponse(res, 400, 'Validation failed', errors);
  }

  next();
};

/**
 * Validate Login Payload
 */
const validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  const errors = [];

  if (!email || typeof email !== 'string' || email.trim().length === 0) {
    errors.push('Email is required');
  }

  if (!password || typeof password !== 'string' || password.length === 0) {
    errors.push('Password is required');
  }

  if (errors.length > 0) {
    return errorResponse(res, 400, 'Validation failed', errors);
  }

  next();
};

/**
 * Validate Profile Update Payload
 */
const validateProfileUpdate = (req, res, next) => {
  const { fullName, profileImage } = req.body;
  const errors = [];

  if (fullName !== undefined) {
    if (typeof fullName !== 'string' || fullName.trim().length < 2) {
      errors.push('Full name must be at least 2 characters');
    }
  }

  if (profileImage !== undefined && typeof profileImage !== 'string') {
    errors.push('Profile image must be a valid string or URL');
  }

  if (errors.length > 0) {
    return errorResponse(res, 400, 'Validation failed', errors);
  }

  next();
};

/**
 * Validate Subject Payload
 */
const validateSubject = (req, res, next) => {
  const { subjectName, subjectCode, color } = req.body;
  const errors = [];

  if (!subjectName || typeof subjectName !== 'string' || subjectName.trim().length === 0) {
    errors.push('Subject name is required');
  }

  if (!subjectCode || typeof subjectCode !== 'string' || subjectCode.trim().length === 0) {
    errors.push('Subject code is required');
  }

  if (color && !/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(color)) {
    errors.push('Color must be a valid hex color code (e.g. #6C5CE7)');
  }

  if (errors.length > 0) {
    return errorResponse(res, 400, 'Validation failed', errors);
  }

  next();
};

/**
 * Validate Assignment Payload
 */
const validateAssignment = (req, res, next) => {
  const { title, subjectId, dueDate, priority, status } = req.body;
  const errors = [];

  if (!title || typeof title !== 'string' || title.trim().length === 0) {
    errors.push('Assignment title is required');
  }

  // Validate subjectId format (MongoDB ObjectId is a 24-character hex string)
  if (!subjectId || !/^[0-9a-fA-F]{24}$/.test(subjectId)) {
    errors.push('A valid associated subject ID is required');
  }

  if (!dueDate || isNaN(Date.parse(dueDate))) {
    errors.push('A valid due date is required');
  }

  if (priority && !['Low', 'Medium', 'High'].includes(priority)) {
    errors.push('Priority must be Low, Medium, or High');
  }

  if (status && !['Pending', 'Completed', 'Overdue'].includes(status)) {
    errors.push('Status must be Pending, Completed, or Overdue');
  }

  if (errors.length > 0) {
    return errorResponse(res, 400, 'Validation failed', errors);
  }

  next();
};

/**
 * Validate Attendance Payload
 */
const validateAttendance = (req, res, next) => {
  const { subjectId, status, date, location } = req.body;
  const errors = [];

  // Validate subjectId format
  if (!subjectId || !/^[0-9a-fA-F]{24}$/.test(subjectId)) {
    errors.push('A valid associated subject ID is required');
  }

  // Validate status
  if (!status || !['Present', 'Absent'].includes(status)) {
    errors.push('Attendance status must be Present or Absent');
  }

  // Validate date if provided
  if (date && isNaN(Date.parse(date))) {
    errors.push('Please provide a valid attendance date');
  }

  // Validate optional GPS coordinates
  if (location) {
    const { latitude, longitude } = location;
    if (latitude !== undefined && (typeof latitude !== 'number' || latitude < -90 || latitude > 90)) {
      errors.push('Latitude must be a valid number between -90 and 90');
    }
    if (longitude !== undefined && (typeof longitude !== 'number' || longitude < -180 || longitude > 180)) {
      errors.push('Longitude must be a valid number between -180 and 180');
    }
  }

  if (errors.length > 0) {
    return errorResponse(res, 400, 'Validation failed', errors);
  }

  next();
};

module.exports = {
  validateRegister,
  validateLogin,
  validateProfileUpdate,
  validateSubject,
  validateAssignment,
  validateAttendance,
};

