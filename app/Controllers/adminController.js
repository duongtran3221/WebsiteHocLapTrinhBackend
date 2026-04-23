// Controllers/adminController.js
import db from "../Storage/db.js";

export const AdminController = {
  // API: Lấy thống kê tổng quan (stats cards)
  getDashboardStats: (req, res) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayStr = today.toISOString().slice(0, 19).replace('T', ' ');

    const queries = {
      new_users_today: `
        SELECT COUNT(*) AS count 
        FROM users 
        WHERE created_at >= ?
      `,
      active_courses: `
        SELECT COUNT(*) AS count 
        FROM courses 
        WHERE status = 'published'
      `,
      revenue_today: `
        SELECT COALESCE(SUM(p.amount), 0) AS total 
        FROM payments p
        JOIN enrollments e ON p.enrollment_id = e.id
        WHERE p.status = 'success' 
          AND p.created_at >= ?
      `,
      enrollments_today: `
        SELECT COUNT(*) AS count 
        FROM enrollments 
        WHERE enrolled_at >= ?
      `
    };

    const results = {};

    let completed = 0;
    const totalQueries = Object.keys(queries).length;

    const checkComplete = () => {
      completed++;
      if (completed === totalQueries) {
        res.json({
          success: true,
          data: {
            new_users_today: Number(results.new_users_today),
            active_courses: Number(results.active_courses),
            revenue_today: Number(results.revenue_today),
            enrollments_today: Number(results.enrollments_today),
          }
        });
      }
    };

    // New users today
    db.query(queries.new_users_today, [todayStr], (err, rows) => {
      if (err) return res.status(500).json({ success: false, message: err.message });
      results.new_users_today = rows[0].count;
      checkComplete();
    });

    // Active courses
    db.query(queries.active_courses, (err, rows) => {
      if (err) return res.status(500).json({ success: false, message: err.message });
      results.active_courses = rows[0].count;
      checkComplete();
    });

    // Revenue today
    db.query(queries.revenue_today, [todayStr], (err, rows) => {
      if (err) return res.status(500).json({ success: false, message: err.message });
      results.revenue_today = rows[0].total;
      checkComplete();
    });

    // Enrollments today
    db.query(queries.enrollments_today, [todayStr], (err, rows) => {
      if (err) return res.status(500).json({ success: false, message: err.message });
      results.enrollments_today = rows[0].count;
      checkComplete();
    });
  },

  // API: Đăng ký gần đây (Recent Enrollments)
  getRecentEnrollments: (req, res) => {
    const query = `
      SELECT 
        e.id,
        u.full_name AS user_name,
        c.title AS course_name,
        DATE(e.enrolled_at) AS enrolled_at
      FROM enrollments e
      JOIN users u ON e.user_id = u.id
      JOIN courses c ON e.course_id = c.id
      WHERE e.status = 'active'
      ORDER BY e.enrolled_at DESC
      LIMIT 10
    `;

    db.query(query, (err, rows) => {
      if (err) return res.status(500).json({ success: false, message: err.message });

      const formatted = rows.map(row => ({
        id: row.id,
        user_name: row.user_name,
        course_name: row.course_name,
        enrolled_at: row.enrolled_at.toISOString().split('T')[0] // YYYY-MM-DD
      }));

      res.json({ success: true, data: formatted });
    });
  },

  // API: Top khóa học (theo số học viên đã đăng ký)
  getTopCourses: (req, res) => {
    const query = `
      SELECT 
        c.id,
        c.title,
        COUNT(e.user_id) AS total_students
      FROM courses c
      LEFT JOIN enrollments e ON c.id = e.course_id AND e.status = 'active'
      WHERE c.status = 'published'
      GROUP BY c.id, c.title
      ORDER BY total_students DESC
      LIMIT 10
    `;

    db.query(query, (err, rows) => {
      if (err) return res.status(500).json({ success: false, message: err.message });

      const formatted = rows.map((row, index) => ({
        id: row.id,
        title: row.title,
        total_students: Number(row.total_students)
      }));

      res.json({ success: true, data: formatted });
    });
  },

  // API: Bình luận mới nhất
  getRecentComments: (req, res) => {
    const query = `
      SELECT 
        cm.id,
        u.full_name AS user_name,
        c.title AS course_name,
        cm.content,
        DATE(cm.created_at) AS created_at
      FROM comments cm
      JOIN users u ON cm.user_id = u.id
      JOIN courses c ON cm.course_id = c.id
      WHERE cm.parent_id IS NULL
      ORDER BY cm.created_at DESC
      LIMIT 10
    `;

    db.query(query, (err, rows) => {
      if (err) return res.status(500).json({ success: false, message: err.message });

      const formatted = rows.map(row => ({
        id: row.id,
        user_name: row.user_name,
        course_name: row.course_name,
        content: row.content,
        created_at: row.created_at.toISOString().split('T')[0]
      }));

      res.json({ success: true, data: formatted });
    });
  },

  // Quiz Results Management
  getAllQuizResults: (req, res) => {
    const { page = 1, limit = 10, quiz_id, user_id, status } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const params = [];

    if (quiz_id) {
      whereClause += ' AND qa.quiz_id = ?';
      params.push(quiz_id);
    }

    if (user_id) {
      whereClause += ' AND qa.user_id = ?';
      params.push(user_id);
    }

    if (status) {
      whereClause += ' AND qa.status = ?';
      params.push(status);
    }

    const countQuery = `
      SELECT COUNT(*) as total
      FROM quiz_attempts qa
      ${whereClause}
    `;

    const dataQuery = `
      SELECT 
        qa.id as attempt_id,
        qa.quiz_id,
        q.title as quiz_title,
        qa.user_id,
        u.full_name as user_name,
        u.email as user_email,
        qa.attempt_number,
        qa.score,
        qa.total_correct,
        qa.total_questions,
        qa.time_spent,
        qa.status,
        qa.completed_at,
        c.title as course_title
      FROM quiz_attempts qa
      JOIN quizzes q ON qa.quiz_id = q.id
      JOIN users u ON qa.user_id = u.id
      LEFT JOIN courses c ON q.course_id = c.id
      ${whereClause}
      ORDER BY qa.completed_at DESC
      LIMIT ? OFFSET ?
    `;

    params.push(parseInt(limit), offset);

    db.query(countQuery, params.slice(0, -2), (err, countRows) => {
      if (err) {
        console.error('Error counting quiz results:', err);
        return res.status(500).json({ success: false, message: 'Lỗi hệ thống' });
      }

      const total = countRows[0].total;

      db.query(dataQuery, params, (err, rows) => {
        if (err) {
          console.error('Error getting quiz results:', err);
          return res.status(500).json({ success: false, message: 'Lỗi hệ thống' });
        }

        const results = rows.map(row => ({
          attempt_id: row.attempt_id,
          quiz_id: row.quiz_id,
          quiz_title: row.quiz_title,
          course_title: row.course_title,
          user: {
            id: row.user_id,
            name: row.user_name,
            email: row.user_email
          },
          attempt_number: row.attempt_number,
          score: parseFloat(row.score),
          total_correct: row.total_correct,
          total_questions: row.total_questions,
          time_spent: row.time_spent,
          status: row.status,
          completed_at: row.completed_at,
          created_at: row.created_at,
          passed: row.score >= (row.passing_score || 0)
        }));

        res.json({
          success: true,
          data: results,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            total_pages: Math.ceil(total / limit)
          }
        });
      });
    });
  },

  getQuizResultStats: (req, res) => {
    const queries = {
      total_attempts: 'SELECT COUNT(*) as count FROM quiz_attempts WHERE status = "completed"',
      average_score: 'SELECT AVG(score) as avg_score FROM quiz_attempts WHERE status = "completed"',
      pass_rate: `
        SELECT 
          (SUM(CASE WHEN qa.score >= q.passing_score THEN 1 ELSE 0 END) / COUNT(*)) * 100 as pass_rate
        FROM quiz_attempts qa
        JOIN quizzes q ON qa.quiz_id = q.id
        WHERE qa.status = "completed"
      `,
      total_quizzes: 'SELECT COUNT(*) as count FROM quizzes WHERE is_active = TRUE'
    };

    const results = {};
    let completed = 0;
    const totalQueries = Object.keys(queries).length;

    const checkComplete = () => {
      completed++;
      if (completed === totalQueries) {
        res.json({
          success: true,
          data: {
            total_attempts: Number(results.total_attempts),
            average_score: parseFloat(results.average_score || 0),
            pass_rate: parseFloat(results.pass_rate || 0),
            total_quizzes: Number(results.total_quizzes)
          }
        });
      }
    };

    Object.keys(queries).forEach(key => {
      db.query(queries[key], [], (err, rows) => {
        if (err) {
          console.error(`Error getting ${key}:`, err);
          results[key] = 0;
        } else {
          results[key] = rows[0][Object.keys(rows[0])[0]];
        }
        checkComplete();
      });
    });
  }
};