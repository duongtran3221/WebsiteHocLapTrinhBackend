import db from "../Storage/db.js";
import { genUid } from "../utils/uid.js";

export const EnrollmentController = {
  // CHECK ENROLL
  checkEnrollment: (req, res) => {
    const { userId, courseId } = req.query;

    db.query(
      `SELECT * FROM enrollments WHERE user_id=? AND course_id=? AND status='active'`,
      [userId, courseId],
      (err, rows) => {
        if (err) return res.status(500).json(err);

        res.json({
          enrolled: rows.length > 0,
          status: rows[0]?.status || null
        });
      }
    );
  },

  enrollFree: (req, res) => {
    const { user_id, course_id } = req.body;
    const id = genUid();

    // 1. Check tồn tại
    db.query(
      `SELECT id FROM enrollments WHERE user_id=? AND course_id=?`,
      [user_id, course_id],
      (err, rows) => {
        if (err) return res.status(500).json(err);

        // Đã enroll rồi
        if (rows.length > 0) {
          return res.json({
            success: true,
            message: "Bạn đã đăng ký khóa học này",
            alreadyEnrolled: true
          });
        }

        // 2. Insert mới
        db.query(
          `INSERT INTO enrollments (id, user_id, course_id)
         VALUES (?,?,?)`,
          [id, user_id, course_id],
          (err) => {
            if (err) return res.status(500).json(err);

            res.json({
              success: true,
              message: "Enroll miễn phí thành công"
            });
          }
        );
      }
    );
  },
  // GET ENROLLED COURSES BY USER
  getEnrolledCourses: (req, res) => {
    const userId = req.params.userId;

    if (!userId) {
      return res.status(400).json({ success: false, message: "Thiếu userId" });
    }

    // Sửa query trong getEnrolledCourses
    const query = `
  SELECT 
    c.id AS course_id,
    c.title,
    c.thumbnail,
    c.price,
    c.is_free,
    COALESCE(SUM(l.duration), 0) AS total_duration,
    u.full_name AS instructor_name,
    MAX(e.enrolled_at) AS enrolled_at
  FROM 
    enrollments e
  JOIN 
    courses c ON e.course_id = c.id
  JOIN 
    users u ON c.instructor_id = u.id
  LEFT JOIN 
    lessons l ON l.course_id = c.id
  WHERE 
    e.user_id = ? AND e.status = 'active'
  GROUP BY 
    c.id, c.title, c.thumbnail, c.price, c.is_free, u.full_name
  ORDER BY 
    MAX(e.enrolled_at) DESC;
`;

    db.query(query, [userId], (err, rows) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: "Lỗi server" });
      }

      // Tách riêng free và paid
      const freeCourses = rows.filter(course => course.is_free || course.price === 0);
      const paidCourses = rows.filter(course => !course.is_free && course.price > 0);

      res.json({
        success: true,
        total: rows.length,
        freeCourses,
        paidCourses
      });
    });
  },
  getCoursesWithStats: (req, res) => {
    const { search = '' } = req.query;
    let whereClause = '';
    let params = [];

    if (search) {
      const searchLike = `%${search}%`;
      whereClause = 'WHERE c.title LIKE ? OR u.full_name LIKE ? OR c.description LIKE ?';
      params = [searchLike, searchLike, searchLike];
    }

    const query = `
      SELECT 
        c.id,
        c.title,
        c.description,
        c.thumbnail,
        c.price,
        c.is_free,
        c.status,
        c.created_at,
        u.full_name AS instructor_name,
        COUNT(e.id) AS total_enrollments
      FROM courses c
      LEFT JOIN enrollments e ON c.id = e.course_id AND e.status = 'active'
      JOIN users u ON c.instructor_id = u.id
      ${whereClause}
      GROUP BY c.id
      ORDER BY total_enrollments DESC, c.created_at DESC;
    `;

    db.query(query, params, (err, rows) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: "Lỗi server" });
      }

      const formattedCourses = rows.map(row => ({
        id: row.id,
        title: row.title,
        description: row.description || "",
        instructor_name: row.instructor_name,
        thumbnail: row.thumbnail || null,
        price: Number(row.price),
        is_free: row.is_free === 1,
        status: row.status,
        total_enrollments: Number(row.total_enrollments),
        created_at: row.created_at.toISOString()
      }));

      res.json({
        success: true,
        data: formattedCourses
      });
    });
  },

  // ADMIN: Lấy danh sách học viên đăng ký cho một khóa học cụ thể
  getEnrollmentsByCourse: (req, res) => {
    const { courseId } = req.params;

    if (!courseId) {
      return res.status(400).json({ success: false, message: "Thiếu courseId" });
    }

    const query = `
      SELECT
        e.id,
        e.user_id,
        e.enrolled_at,
        e.status,
        e.last_accessed,
        u.full_name AS user_name,
        u.email,
        u.avatar AS user_avatar,
        CASE
          WHEN COUNT(DISTINCT l.id) = 0 THEN 0
          ELSE ROUND(100 * SUM(CASE WHEN lp.watched = TRUE THEN 1 ELSE 0 END) / COUNT(DISTINCT l.id))
        END AS progress
      FROM enrollments e
      JOIN users u ON e.user_id = u.id
      LEFT JOIN lessons l ON l.course_id = e.course_id
      LEFT JOIN lesson_progress lp ON lp.user_id = e.user_id AND lp.lesson_id = l.id
      WHERE e.course_id = ? AND e.status IN ('active', 'completed')
      GROUP BY e.id
      ORDER BY e.enrolled_at DESC;
    `;

    db.query(query, [courseId], (err, rows) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: "Lỗi server" });
      }

      const formattedEnrollments = rows.map(row => ({
        id: row.id,
        user_id: row.user_id,
        user_name: row.user_name,
        email: row.email,
        user_avatar: row.user_avatar || null,
        enrolled_at: row.enrolled_at.toISOString(),
        progress: Number(row.progress || 0),
        status: row.status,
        last_accessed: row.last_accessed ? row.last_accessed.toISOString() : null
      }));

      res.json({
        success: true,
        data: formattedEnrollments
      });
    });
  },

  // ADMIN: Cập nhật tiến độ học cho một người đăng ký
  updateEnrollmentProgress: (req, res) => {
    const { id } = req.params;
    const { progress, status } = req.body;

    if (!id) {
      return res.status(400).json({ success: false, message: "Thiếu enrollment id" });
    }

    const updates = [];
    const params = [];

    if (progress !== undefined) {
      updates.push("progress = ?");
      params.push(Number(progress));
    }
    if (status !== undefined) {
      updates.push("status = ?");
      params.push(status);
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: "Không có giá trị để cập nhật" });
    }

    const sql = `UPDATE enrollments SET ${updates.join(", ")}, updated_at = NOW() WHERE id = ?`;
    params.push(id);

    db.query(sql, params, (err) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: "Lỗi cập nhật tiến độ" });
      }

      res.json({ success: true, message: "Cập nhật tiến độ thành công" });
    });
  }
};
