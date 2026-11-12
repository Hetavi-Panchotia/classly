const express = require('express');
const router = express.Router();
const {
  getSubjects,
  getSubjectById,
  createSubject,
  updateSubject,
  deleteSubject,
} = require('../controllers/subjectController');
const { protect } = require('../middleware/authMiddleware');
const { validateSubject } = require('../middleware/validationMiddleware');

// All subject routes require authenticated user session
router.use(protect);

router.route('/')
  .get(getSubjects)
  .post(validateSubject, createSubject);

router.route('/:id')
  .get(getSubjectById)
  .put(validateSubject, updateSubject)
  .delete(deleteSubject);

module.exports = router;

