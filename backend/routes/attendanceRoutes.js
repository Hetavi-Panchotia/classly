const express = require('express');
const router = express.Router();
const {
  getAttendance,
  markAttendance,
  getAttendanceSummary,
  getSubjectAttendance,
} = require('../controllers/attendanceController');
const { protect } = require('../middleware/authMiddleware');
const { validateAttendance } = require('../middleware/validationMiddleware');

// All attendance routes require authenticated user session
router.use(protect);

router.route('/')
  .get(getAttendance)
  .post(validateAttendance, markAttendance);

router.get('/summary', getAttendanceSummary);
router.get('/subject/:subjectId', getSubjectAttendance);

module.exports = router;

