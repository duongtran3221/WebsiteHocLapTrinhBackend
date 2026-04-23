import UserLessonProgressModel from "../Models/userLessonProgressModel.js";

const UserLessonProgressController = {
  // Lấy tiến độ học của user trong khóa học
  getUserProgress: (req, res) => {
    const { userId, courseId } = req.params;

    if (!userId || !courseId) {
      return res.status(400).json({
        success: false,
        message: "Thiếu userId hoặc courseId"
      });
    }

    UserLessonProgressModel.getUserProgress(userId, courseId, (err, data) => {
      if (err) {
        console.error("Lỗi lấy tiến độ học:", err);
        return res.status(500).json({
          success: false,
          message: "Lỗi server"
        });
      }

      res.json({
        success: true,
        data
      });
    });
  },

  // Kiểm tra quyền truy cập lesson
  checkLessonAccess: (req, res) => {
    const { userId, lessonId } = req.params;

    if (!userId || !lessonId) {
      return res.status(400).json({
        success: false,
        message: "Thiếu userId hoặc lessonId"
      });
    }

    UserLessonProgressModel.canAccessLesson(userId, lessonId, (err, canAccess) => {
      if (err) {
        console.error("Lỗi kiểm tra quyền truy cập:", err);
        return res.status(500).json({
          success: false,
          message: "Lỗi server"
        });
      }

      res.json({
        success: true,
        can_access: canAccess
      });
    });
  },

  // Cập nhật tiến độ học
  updateProgress: (req, res) => {
    const { userId, lessonId } = req.params;
    const { watched, watched_seconds, progress_percent } = req.body;

    if (!userId || !lessonId) {
      return res.status(400).json({
        success: false,
        message: "Thiếu userId hoặc lessonId"
      });
    }

    const progressData = {
      watched: watched === true || watched === 'true',
      watched_seconds: Number(watched_seconds) || 0,
      progress_percent: Number(progress_percent) || 0.0
    };

    UserLessonProgressModel.updateProgress(userId, lessonId, progressData, (err, result) => {
      if (err) {
        console.error("Lỗi cập nhật tiến độ:", err);
        return res.status(500).json({
          success: false,
          message: "Lỗi server"
        });
      }

      res.json({
        success: true,
        message: "Cập nhật tiến độ thành công"
      });
    });
  },

  // Lấy danh sách lessons với trạng thái truy cập
  getLessonsWithAccess: (req, res) => {
    const { userId, courseId } = req.params;

    if (!userId || !courseId) {
      return res.status(400).json({
        success: false,
        message: "Thiếu userId hoặc courseId"
      });
    }

    UserLessonProgressModel.getLessonsWithAccessStatus(userId, courseId, (err, data) => {
      if (err) {
        console.error("Lỗi lấy danh sách lessons:", err);
        return res.status(500).json({
          success: false,
          message: "Lỗi server"
        });
      }

      res.json({
        success: true,
        data
      });
    });
  }
};

export default UserLessonProgressController;