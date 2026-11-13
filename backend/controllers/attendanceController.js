const Attendance = require('../models/Attendance');
const Subject = require('../models/Subject');
const { successResponse, errorResponse } = require('../utils/apiResponse');

/**
 * Normalize date to UTC Midnight (00:00:00.000) to ensure accurate one-per-day indexing
 */
const normalizeDate = (inputDate) => {
  const d = inputDate ? new Date(inputDate) : new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
};

/**
 * @desc    Get attendance records for the authenticated user
 * @route   GET /api/attendance
 * @access  Private
 */
const getAttendance = async (req, res, next) => {
  try {
    const { subjectId, startDate, endDate } = req.query;
    const query = { userId: req.user._id };

    if (subjectId) {
      query.subjectId = subjectId;
    }

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = normalizeDate(startDate);
      if (endDate) query.date.$lte = normalizeDate(endDate);
    }

    const records = await Attendance.find(query)
      .populate('subjectId', 'subjectName subjectCode color')
      .sort({ date: -1 });

    return successResponse(res, 200, 'Attendance records retrieved successfully', {
      count: records.length,
      records,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark attendance for a subject (with optional GPS coordinates)
 * @route   POST /api/attendance
 * @access  Private
 */
const markAttendance = async (req, res, next) => {
  try {
    const { subjectId, status, date, location } = req.body;

    // Strict validation: Verify subject exists and belongs to the authenticated user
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

    const attendanceDate = normalizeDate(date);

    const locationData = {
      latitude: location && typeof location.latitude === 'number' ? location.latitude : null,
      longitude: location && typeof location.longitude === 'number' ? location.longitude : null,
    };
    const locationCapturedAt = locationData.latitude !== null ? new Date() : null;

    // Check if attendance is already recorded for this subject on this date
    let record = await Attendance.findOne({
      userId: req.user._id,
      subjectId,
      date: attendanceDate,
    });

    let statusCode = 200;
    let message = 'Attendance updated successfully';

    if (record) {
      // Update existing record
      record.status = status;
      if (locationData.latitude !== null) {
        record.location = locationData;
        record.locationCapturedAt = locationCapturedAt;
      }
      await record.save();
    } else {
      // Create new attendance entry
      record = await Attendance.create({
        userId: req.user._id,
        subjectId,
        date: attendanceDate,
        status,
        location: locationData,
        locationCapturedAt,
      });
      statusCode = 201;
      message = 'Attendance marked successfully';
    }

    const populated = await record.populate('subjectId', 'subjectName subjectCode color');

    return successResponse(res, statusCode, message, {
      attendance: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get overall attendance summary and subject-wise breakdown
 * @route   GET /api/attendance/summary
 * @access  Private
 */
const getAttendanceSummary = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // 1. Fetch all subjects belonging to user
    const subjects = await Subject.find({ userId }).sort({ subjectName: 1 });

    // 2. Fetch all attendance records for user
    const allRecords = await Attendance.find({ userId });

    const totalClasses = allRecords.length;
    const totalPresent = allRecords.filter((r) => r.status === 'Present').length;
    const totalAbsent = allRecords.filter((r) => r.status === 'Absent').length;

    // Calculate overall percentage safely (handling 0 records)
    const overallPercentage = totalClasses > 0
      ? Math.round((totalPresent / totalClasses) * 100)
      : 0;

    // 3. Compute subject-wise breakdown
    const subjectBreakdown = subjects.map((subj) => {
      const subjectRecords = allRecords.filter(
        (r) => r.subjectId.toString() === subj._id.toString()
      );
      const total = subjectRecords.length;
      const present = subjectRecords.filter((r) => r.status === 'Present').length;
      const absent = subjectRecords.filter((r) => r.status === 'Absent').length;
      const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

      return {
        subjectId: subj._id,
        subjectName: subj.subjectName,
        subjectCode: subj.subjectCode,
        color: subj.color,
        totalClasses: total,
        presentCount: present,
        absentCount: absent,
        percentage,
      };
    });

    return successResponse(res, 200, 'Attendance summary retrieved successfully', {
      overall: {
        totalClasses,
        presentCount: totalPresent,
        absentCount: totalAbsent,
        percentage: overallPercentage,
      },
      subjectBreakdown,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get attendance records and stats for a specific subject
 * @route   GET /api/attendance/subject/:subjectId
 * @access  Private
 */
const getSubjectAttendance = async (req, res, next) => {
  try {
    const { subjectId } = req.params;

    // Verify subject belongs to user
    const subject = await Subject.findOne({
      _id: subjectId,
      userId: req.user._id,
    });

    if (!subject) {
      return errorResponse(res, 404, 'Subject not found');
    }

    const records = await Attendance.find({
      userId: req.user._id,
      subjectId,
    }).sort({ date: -1 });

    const total = records.length;
    const present = records.filter((r) => r.status === 'Present').length;
    const absent = records.filter((r) => r.status === 'Absent').length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

    return successResponse(res, 200, 'Subject attendance retrieved successfully', {
      subject: {
        _id: subject._id,
        subjectName: subject.subjectName,
        subjectCode: subject.subjectCode,
        color: subject.color,
      },
      stats: {
        totalClasses: total,
        presentCount: present,
        absentCount: absent,
        percentage,
      },
      records,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAttendance,
  markAttendance,
  getAttendanceSummary,
  getSubjectAttendance,
  normalizeDate,
};

