const express = require('express');
const router = express.Router();
const {
  getAssignments,
  getAssignmentById,
  createAssignment,
  updateAssignment,
  toggleComplete,
  deleteAssignment,
} = require('../controllers/assignmentController');
const { protect } = require('../middleware/authMiddleware');
const { validateAssignment } = require('../middleware/validationMiddleware');

// All assignment routes require authenticated user session
router.use(protect);

router.route('/')
  .get(getAssignments)
  .post(validateAssignment, createAssignment);

router.route('/:id')
  .get(getAssignmentById)
  .put(validateAssignment, updateAssignment)
  .delete(deleteAssignment);

router.patch('/:id/complete', toggleComplete);

module.exports = router;

