const Subject = require('../models/Subject');
const Assignment = require('../models/Assignment');
const Attendance = require('../models/Attendance');
const { successResponse } = require('../utils/apiResponse');

/**
 * Generate a personalized motivational message based on time and academic status
 */
const getGreetingAndQuote = (studentName, pendingCount, attendancePct) => {
  const hour = new Date().getHours();
  let greetingTime = 'Good morning';
  if (hour >= 12 && hour < 17) {
    greetingTime = 'Good afternoon';
  } else if (hour >= 17) {
    greetingTime = 'Good evening';
  }

  let motivationalMessage = 'Ready to conquer your academic goals today?';
  if (attendancePct >= 85 && pendingCount === 0) {
    motivationalMessage = 'Outstanding job! All assignments completed and attendance is thriving.';
  } else if (pendingCount > 0) {
    motivationalMessage = `You have ${pendingCount} assignment${pendingCount > 1 ? 's' : ''} to focus on today. Stay disciplined!`;
  } else if (attendancePct > 0 && attendancePct < 75) {
    motivationalMessage = 'Attendance is below 75%. Try attending your upcoming lectures to raise your score!';
  }

  return {
    greeting: `${greetingTime}, ${studentName || 'Student'}!`,
    message: motivationalMessage,
  };
};

/**
 * @desc    Get aggregated dashboard data for the authenticated student
 * @route   GET /api/dashboard
 * @access  Private
 */
const getDashboardData = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // 1. Automatically update any past-due pending assignments to Overdue
    const now = new Date();
    await Assignment.updateMany(
      {
        userId,
        status: 'Pending',
        dueDate: { $lt: now },
      },
      {
        $set: { status: 'Overdue' },
      }
    );

    // 2. Parallel aggregation of real database counts
    const [
      totalSubjects,
      totalAssignments,
      pendingAssignments,
      completedAssignments,
      overdueAssignments,
      allAttendanceRecords,
      userSubjects,
      upcomingAssignments,
    ] = await Promise.all([
      Subject.countDocuments({ userId }),
      Assignment.countDocuments({ userId }),
      Assignment.countDocuments({ userId, status: 'Pending' }),
      Assignment.countDocuments({ userId, status: 'Completed' }),
      Assignment.countDocuments({ userId, status: 'Overdue' }),
      Attendance.find({ userId }),
      Subject.find({ userId }).sort({ subjectName: 1 }),
      Assignment.find({
        userId,
        status: { $in: ['Pending', 'Overdue'] },
      })
        .populate('subjectId', 'subjectName subjectCode color')
        .sort({ dueDate: 1 })
        .limit(5),
    ]);

    // 3. Calculate overall attendance percentage safely
    const totalClasses = allAttendanceRecords.length;
    const presentCount = allAttendanceRecords.filter((r) => r.status === 'Present').length;
    const absentCount = allAttendanceRecords.filter((r) => r.status === 'Absent').length;
    const overallAttendancePercentage = totalClasses > 0
      ? Math.round((presentCount / totalClasses) * 100)
      : 0;

    // 4. Calculate subject-wise attendance breakdown
    const attendanceOverview = userSubjects.map((subj) => {
      const records = allAttendanceRecords.filter(
        (r) => r.subjectId.toString() === subj._id.toString()
      );
      const subTotal = records.length;
      const subPresent = records.filter((r) => r.status === 'Present').length;
      const subAbsent = records.filter((r) => r.status === 'Absent').length;
      const percentage = subTotal > 0 ? Math.round((subPresent / subTotal) * 100) : 0;

      return {
        subjectId: subj._id,
        subjectName: subj.subjectName,
        subjectCode: subj.subjectCode,
        color: subj.color,
        totalClasses: subTotal,
        presentCount: subPresent,
        absentCount: subAbsent,
        percentage,
      };
    });

    // 5. Greeting and motivational note
    const firstName = req.user.fullName ? req.user.fullName.split(' ')[0] : 'Student';
    const { greeting, message } = getGreetingAndQuote(
      firstName,
      pendingAssignments + overdueAssignments,
      overallAttendancePercentage
    );

    return successResponse(res, 200, 'Dashboard data retrieved successfully', {
      user: {
        _id: req.user._id,
        fullName: req.user.fullName,
        email: req.user.email,
        profileImage: req.user.profileImage,
      },
      greeting: {
        title: greeting,
        message,
        date: new Date().toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
      },
      statistics: {
        totalSubjects,
        totalAssignments,
        pendingAssignments,
        completedAssignments,
        overdueAssignments,
        overallAttendancePercentage,
      },
      upcomingAssignments,
      attendance: {
        overall: {
          totalClasses,
          presentCount,
          absentCount,
          percentage: overallAttendancePercentage,
        },
        subjects: attendanceOverview,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardData,
  getGreetingAndQuote,
};

