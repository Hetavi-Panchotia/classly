const Subject = require('../models/Subject');
const { successResponse, errorResponse } = require('../utils/apiResponse');

/**
 * @desc    Get all subjects for the authenticated user
 * @route   GET /api/subjects
 * @access  Private
 */
const getSubjects = async (req, res, next) => {
  try {
    const subjects = await Subject.find({ userId: req.user._id }).sort({ createdAt: -1 });

    return successResponse(res, 200, 'Subjects retrieved successfully', {
      count: subjects.length,
      subjects,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single subject by ID (with strict user ownership verification)
 * @route   GET /api/subjects/:id
 * @access  Private
 */
const getSubjectById = async (req, res, next) => {
  try {
    const subject = await Subject.findOne({
      _id: req.params.id,
      userId: req.user._id, // Enforce strict ownership
    });

    if (!subject) {
      return errorResponse(res, 404, 'Subject not found');
    }

    return successResponse(res, 200, 'Subject details retrieved successfully', { subject });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new subject
 * @route   POST /api/subjects
 * @access  Private
 */
const createSubject = async (req, res, next) => {
  try {
    const { subjectName, subjectCode, description, color } = req.body;

    const subject = await Subject.create({
      userId: req.user._id, // Enforce ownership from verified JWT
      subjectName: subjectName.trim(),
      subjectCode: subjectCode.trim().toUpperCase(),
      description: description ? description.trim() : '',
      color: color || '#6C5CE7',
    });

    return successResponse(res, 201, 'Subject created successfully', { subject });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an existing subject
 * @route   PUT /api/subjects/:id
 * @access  Private
 */
const updateSubject = async (req, res, next) => {
  try {
    const { subjectName, subjectCode, description, color } = req.body;

    const subject = await Subject.findOne({
      _id: req.params.id,
      userId: req.user._id, // Enforce strict ownership
    });

    if (!subject) {
      return errorResponse(res, 404, 'Subject not found or unauthorized');
    }

    if (subjectName !== undefined) subject.subjectName = subjectName.trim();
    if (subjectCode !== undefined) subject.subjectCode = subjectCode.trim().toUpperCase();
    if (description !== undefined) subject.description = description.trim();
    if (color !== undefined) subject.color = color;

    const updatedSubject = await subject.save();

    return successResponse(res, 200, 'Subject updated successfully', { subject: updatedSubject });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a subject
 * @route   DELETE /api/subjects/:id
 * @access  Private
 */
const deleteSubject = async (req, res, next) => {
  try {
    const subject = await Subject.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id, // Enforce strict ownership
    });

    if (!subject) {
      return errorResponse(res, 404, 'Subject not found or unauthorized');
    }

    return successResponse(res, 200, 'Subject deleted successfully', {
      deletedId: req.params.id,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSubjects,
  getSubjectById,
  createSubject,
  updateSubject,
  deleteSubject,
};

