const Assignment = require('../models/Assignment');
const Subject = require('../models/Subject');
const { successResponse, errorResponse } = require('../utils/apiResponse');
const { awardAssignmentCompletionXp } = require('../utils/rewardsService');

/**
 * @desc    Get all assignments for the authenticated user
 * @route   GET /api/assignments
 * @access  Private
 */
const getAssignments = async (req, res, next) => {
  try {
    const { status, subjectId, sortBy = 'dueDate', sortOrder = 'asc' } = req.query;

    const query = { userId: req.user._id };

    // Filter by subject if specified
    if (subjectId) {
      query.subjectId = subjectId;
    }

    // Filter by status if specified
    if (status) {
      query.status = status;
    }

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Automatically check & update overdue pending assignments
    const now = new Date();
    await Assignment.updateMany(
      {
        userId: req.user._id,
        status: 'Pending',
        dueDate: { $lt: now },
      },
      {
        $set: { status: 'Overdue' },
      }
    );

    const assignments = await Assignment.find(query)
      .populate('subjectId', 'subjectName subjectCode color')
      .sort(sortOptions);

    return successResponse(res, 200, 'Assignments retrieved successfully', {
      count: assignments.length,
      assignments,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single assignment by ID
 * @route   GET /api/assignments/:id
 * @access  Private
 */
const getAssignmentById = async (req, res, next) => {
  try {
    const assignment = await Assignment.findOne({
      _id: req.params.id,
      userId: req.user._id, // Enforce strict ownership
    }).populate('subjectId', 'subjectName subjectCode color');

    if (!assignment) {
      return errorResponse(res, 404, 'Assignment not found');
    }

    return successResponse(res, 200, 'Assignment details retrieved successfully', { assignment });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new assignment
 * @route   POST /api/assignments
 * @access  Private
 */
const createAssignment = async (req, res, next) => {
  try {
    const { title, description, subjectId, dueDate, priority, notificationId } = req.body;

    // Strict validation: Verify subject exists AND belongs to the authenticated user
    const subject = await Subject.findOne({
      _id: subjectId,
      userId: req.user._id,
    });

    if (!subject) {
      return errorResponse(
        res,
        400,
        'Associated subject does not exist or does not belong to your account'
      );
    }

    // Check initial status based on due date
    const isPastDue = new Date(dueDate) < new Date();
    const initialStatus = isPastDue ? 'Overdue' : 'Pending';

    const assignment = await Assignment.create({
      userId: req.user._id, // Enforce ownership from verified JWT
      subjectId,
      title: title.trim(),
      description: description ? description.trim() : '',
      dueDate: new Date(dueDate),
      status: initialStatus,
      priority: priority || 'Medium',
      notificationId: notificationId || null,
    });

    // Populate subject before returning
    const populated = await assignment.populate('subjectId', 'subjectName subjectCode color');

    return successResponse(res, 201, 'Assignment created successfully', {
      assignment: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an existing assignment
 * @route   PUT /api/assignments/:id
 * @access  Private
 */
const updateAssignment = async (req, res, next) => {
  try {
    const { title, description, subjectId, dueDate, priority, status, notificationId } = req.body;

    const assignment = await Assignment.findOne({
      _id: req.params.id,
      userId: req.user._id, // Enforce strict ownership
    });

    if (!assignment) {
      return errorResponse(res, 404, 'Assignment not found or unauthorized');
    }

    const previousStatus = assignment.status;

    // If subjectId is changing, verify the new subject belongs to the user
    if (subjectId && subjectId.toString() !== assignment.subjectId.toString()) {
      const subject = await Subject.findOne({
        _id: subjectId,
        userId: req.user._id,
      });

      if (!subject) {
        return errorResponse(
          res,
          400,
          'New associated subject does not exist or does not belong to your account'
        );
      }
      assignment.subjectId = subjectId;
    }

    if (title !== undefined) assignment.title = title.trim();
    if (description !== undefined) assignment.description = description.trim();
    if (priority !== undefined) assignment.priority = priority;
    if (notificationId !== undefined) assignment.notificationId = notificationId;

    if (dueDate !== undefined) {
      assignment.dueDate = new Date(dueDate);
      // If assignment is not completed, re-evaluate status against updated due date
      if (assignment.status !== 'Completed') {
        assignment.status = new Date(dueDate) < new Date() ? 'Overdue' : 'Pending';
      }
    }

    if (status !== undefined) {
      assignment.status = status;
      if (status === 'Completed' && !assignment.completedAt) {
        assignment.completedAt = new Date();
      } else if (status !== 'Completed') {
        assignment.completedAt = null;
      }
    }

    const updatedAssignment = await assignment.save();
    const populated = await updatedAssignment.populate('subjectId', 'subjectName subjectCode color');

    let reward = null;
    if (previousStatus !== 'Completed' && updatedAssignment.status === 'Completed') {
      reward = await awardAssignmentCompletionXp({
        userId: req.user._id,
        assignment: populated,
        completedAt: updatedAssignment.completedAt || new Date(),
      });
    }

    return successResponse(res, 200, 'Assignment updated successfully', {
      assignment: populated,
      ...(reward ? { reward } : {}),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Toggle assignment completion status
 * @route   PATCH /api/assignments/:id/complete
 * @access  Private
 */
const toggleComplete = async (req, res, next) => {
  try {
    const existing = await Assignment.findOne({
      _id: req.params.id,
      userId: req.user._id, // Enforce strict ownership
    });

    if (!existing) {
      return errorResponse(res, 404, 'Assignment not found or unauthorized');
    }

    if (existing.status === 'Completed') {
      // Reopen assignment without modifying previously earned XP
      const isPastDue = new Date(existing.dueDate) < new Date();
      existing.status = isPastDue ? 'Overdue' : 'Pending';
      existing.completedAt = null;

      const saved = await existing.save();
      const populated = await saved.populate('subjectId', 'subjectName subjectCode color');

      return successResponse(
        res,
        200,
        `Assignment marked as ${saved.status.toLowerCase()}`,
        {
          assignment: populated,
          reward: { awarded: false, reason: 'reopened', xpEarned: 0, newlyUnlockedBadges: [] },
        }
      );
    }

    // Atomically transition uncompleted assignment to Completed to avoid concurrent awards
    const completedAt = new Date();
    const updated = await Assignment.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user._id,
        status: { $ne: 'Completed' },
      },
      {
        $set: {
          status: 'Completed',
          completedAt,
        },
      },
      { new: true }
    ).populate('subjectId', 'subjectName subjectCode color');

    if (!updated) {
      // Another concurrent request completed the assignment first
      const current = await Assignment.findOne({
        _id: req.params.id,
        userId: req.user._id,
      }).populate('subjectId', 'subjectName subjectCode color');

      return successResponse(res, 200, 'Assignment marked as completed', {
        assignment: current,
        reward: { awarded: false, reason: 'already_completed', xpEarned: 0, newlyUnlockedBadges: [] },
      });
    }

    const reward = await awardAssignmentCompletionXp({
      userId: req.user._id,
      assignment: updated,
      completedAt,
    });

    return successResponse(
      res,
      200,
      `Assignment marked as ${updated.status.toLowerCase()}`,
      {
        assignment: updated,
        reward,
      }
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete an assignment
 * @route   DELETE /api/assignments/:id
 * @access  Private
 */
const deleteAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id, // Enforce strict ownership
    });

    if (!assignment) {
      return errorResponse(res, 404, 'Assignment not found or unauthorized');
    }

    return successResponse(res, 200, 'Assignment deleted successfully', {
      deletedId: req.params.id,
      notificationId: assignment.notificationId, // Return so client can cancel local notification
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAssignments,
  getAssignmentById,
  createAssignment,
  updateAssignment,
  toggleComplete,
  deleteAssignment,
};

