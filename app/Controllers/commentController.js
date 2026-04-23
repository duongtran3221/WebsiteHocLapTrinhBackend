import { CommentModel } from "../Models/commentModel.js";
import { genUid } from "../utils/uid.js";

export const CommentController = {
  searchPaged: (req, res) => {
    const { keyword = "", page = 1, limit = 5 } = req.query;
    const offset = (page - 1) * limit;

    CommentModel.searchPaged(keyword, parseInt(limit), offset, (err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ 
          success: false,
          message: "Lỗi khi tìm kiếm bình luận!" 
        });
      }

      const data = result[0] || [];
      const totalItems = data.length > 0 ? data[0].total_items : 0;

      res.json({
        success: true,
        data: data.map(item => {
          const { total_items, ...comment } = item;
          return comment;
        }),
        pagination: {
          page: parseInt(page),
          pageSize: parseInt(limit),
          totalItems: totalItems,
          totalPages: Math.ceil(totalItems / limit)
        }
      });
    });
  },

  getById: (req, res) => {
    const { id } = req.params;

    CommentModel.getById(id, (err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ 
          success: false,
          message: "Lỗi khi lấy dữ liệu bình luận!" 
        });
      }

      if (!result[0] || result[0].length === 0) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy bình luận!"
        });
      }

      res.json({
        success: true,
        data: result[0][0]
      });
    });
  },

  create: (req, res) => {
  const { user_id, course_id, parent_id, content } = req.body;
  const id = genUid();

  // Validation cơ bản
  if (!user_id || !course_id || !content) {
    return res.status(400).json({
      success: false,
      message: "user_id, course_id, và content là bắt buộc!"
    });
  }

  if (content.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: "Content không được để trống!"
    });
  }

  // Kiểm tra đã enroll khóa học chưa
  db.query(
    `SELECT COUNT(*) as enrolled_count 
     FROM enrollments 
     WHERE user_id = ? AND course_id = ? AND status = 'active'`,
    [user_id, course_id],
    (err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ 
          success: false,
          message: "Lỗi khi kiểm tra đăng ký khóa học!" 
        });
      }

      const enrolledCount = result[0].enrolled_count;

      if (enrolledCount === 0) {
        return res.status(403).json({
          success: false,
          message: "Bạn phải mua khóa học trước khi bình luận!"
        });
      }

      // Nếu đã enroll → tạo comment bình thường
      CommentModel.create({ id, user_id, course_id, parent_id, content }, (err, result) => {
        if (err) {
          console.error(err);
          return res.status(500).json({ 
            success: false,
            message: "Lỗi khi tạo bình luận!" 
          });
        }
        
        res.status(201).json({
          success: true,
          message: "Tạo bình luận thành công!", 
          data: result[0][0]
        });
      });
    }
  );
},

  update: (req, res) => {
    const { id } = req.params;
    const { content } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Content là bắt buộc và không được để trống!"
      });
    }

    CommentModel.update({ id, content }, (err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ 
          success: false,
          message: "Lỗi khi cập nhật bình luận!" 
        });
      }

      if (!result[0] || result[0].length === 0) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy bình luận!"
        });
      }

      res.json({
        success: true,
        message: "Cập nhật bình luận thành công!", 
        data: result[0][0]
      });
    });
  },

  delete: (req, res) => {
    const { id } = req.params;

    CommentModel.delete(id, (err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ 
          success: false,
          message: "Lỗi khi xóa bình luận!" 
        });
      }

      res.json({
        success: true,
        message: "Xóa bình luận thành công!"
      });
    });
  },

  deleteMultiple: (req, res) => {
    const { commentIds } = req.body;

    if (!commentIds || !Array.isArray(commentIds) || commentIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "commentIds là mảng bắt buộc và không được để trống!"
      });
    }

    CommentModel.deleteMultiple(commentIds, (err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ 
          success: false,
          message: "Lỗi khi xóa nhiều bình luận!" 
        });
      }

      res.json({
        success: true,
        message: `Xóa ${result.affectedRows} bình luận thành công!`
      });
    });
  },

  getStats: (req, res) => {
    CommentModel.getStats((err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ 
          success: false,
          message: "Lỗi khi lấy thống kê bình luận!" 
        });
      }

      res.json({
        success: true,
        data: result[0][0]
      });
    });
  },
  getByCourseId: (req, res) => {
  const { courseId } = req.params;

  if (!courseId) {
    return res.status(400).json({
      success: false,
      message: "courseId là bắt buộc!"
    });
  }

  CommentModel.getByCourseId(courseId, (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Lỗi khi lấy bình luận theo khóa học!"
      });
    }

    res.json({
      success: true,
      data: result[0] || []
    });
  });
},

};