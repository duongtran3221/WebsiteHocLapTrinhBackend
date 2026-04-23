import db from "../Storage/db.js";
import { genUid } from "../utils/uid.js";

const UserLessonProgressModel = {
  // Lấy tiến độ học của user trong một khóa học
  getUserProgress: (userId, courseId, callback) => {
    const sql = `
      SELECT lp.*, l.title as lesson_title, l.order_index
      FROM lesson_progress lp
      JOIN lessons l ON lp.lesson_id = l.id
      WHERE lp.user_id = ? AND l.course_id = ?
      ORDER BY l.order_index ASC
    `;
    db.query(sql, [userId, courseId], (err, results) => {
      if (err) return callback(err, null);
      callback(null, results);
    });
  },

  // Kiểm tra xem user có thể truy cập lesson không
  canAccessLesson: (userId, lessonId, callback) => {
    const getLessonSQL = `
      SELECT l.*, c.id as course_id, s.order_index AS section_order_index
      FROM lessons l
      JOIN courses c ON l.course_id = c.id
      JOIN sections s ON l.section_id = s.id
      WHERE l.id = ?
    `;

    db.query(getLessonSQL, [lessonId], (err, lessonResults) => {
      if (err) return callback(err, null);
      if (lessonResults.length === 0) return callback(null, false);

      const lesson = lessonResults[0];
      const courseId = lesson.course_id;
      const orderIndex = lesson.order_index;
      const sectionOrderIndex = lesson.section_order_index;

      const totalPreviousSQL = `
        SELECT COUNT(*) AS total_previous
        FROM lessons prev_l
        JOIN sections prev_s ON prev_l.section_id = prev_s.id
        WHERE prev_l.course_id = ?
          AND (
            prev_s.order_index < ?
            OR (prev_s.order_index = ? AND prev_l.order_index < ?)
          )
      `;

      db.query(totalPreviousSQL, [courseId, sectionOrderIndex, sectionOrderIndex, orderIndex], (err, totalResults) => {
        if (err) return callback(err, null);

        const totalPrevious = totalResults[0].total_previous || 0;
        if (totalPrevious === 0) return callback(null, true);

        const checkPreviousSQL = `
          SELECT COUNT(*) as completed_count
          FROM lesson_progress lp
          JOIN lessons l ON lp.lesson_id = l.id
          JOIN sections s ON l.section_id = s.id
          WHERE lp.user_id = ?
            AND l.course_id = ?
            AND (
              s.order_index < ?
              OR (s.order_index = ? AND l.order_index < ?)
            )
            AND (
              lp.watched = TRUE
              OR lp.progress_percent >= 95
            )
        `;

        db.query(checkPreviousSQL, [userId, courseId, sectionOrderIndex, sectionOrderIndex, orderIndex], (err, countResults) => {
          if (err) return callback(err, null);

          const completedPrevious = countResults[0].completed_count;
          callback(null, completedPrevious >= totalPrevious);
        });
      });
    });
  },

  // Cập nhật tiến độ học
  updateProgress: (userId, lessonId, progressData, callback) => {
    const watched = progressData.watched || false;
    const watched_seconds = progressData.watched_seconds || 0;
    const progress_percent = progressData.progress_percent || 0.0;

    const getLessonSQL = `
      SELECT l.course_id
      FROM lessons l
      WHERE l.id = ?
    `;

    db.query(getLessonSQL, [lessonId], (err, lessonResults) => {
      if (err) return callback(err, null);
      if (lessonResults.length === 0) return callback(new Error('Lesson not found'), null);

      const { course_id } = lessonResults[0];

      const findSQL = `SELECT id FROM lesson_progress WHERE user_id = ? AND lesson_id = ?`;
      db.query(findSQL, [userId, lessonId], (err, rows) => {
        if (err) return callback(err, null);

        if (rows.length > 0) {
          const updateSQL = `
            UPDATE lesson_progress
            SET watched = ?, watched_seconds = ?, progress_percent = ?, updated_at = NOW(), completed_at = CASE WHEN ? = TRUE THEN NOW() ELSE completed_at END
            WHERE user_id = ? AND lesson_id = ?
          `;
          db.query(updateSQL, [watched, watched_seconds, progress_percent, watched, userId, lessonId], (err) => {
            if (err) return callback(err, null);
            callback(null, { success: true, message: 'Progress updated' });
          });
        } else {
          const insertSQL = `
            INSERT INTO lesson_progress (id, user_id, lesson_id, watched_seconds, progress_percent, watched, completed_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `;
          const completedAt = watched ? new Date() : null;
          db.query(insertSQL, [genUid(), userId, lessonId, watched_seconds, progress_percent, watched, completedAt], (err) => {
            if (err) return callback(err, null);
            callback(null, { success: true, message: 'Progress created' });
          });
        }
      });
    });
  },

  // Lấy danh sách lessons với trạng thái unlock/lock cho user
  getLessonsWithAccessStatus: (userId, courseId, callback) => {
    const sql = `
      SELECT
        l.*,
        s.order_index AS section_order_index,
        CASE
          WHEN (
            SELECT COUNT(*)
            FROM lessons prev_l
            JOIN sections prev_s ON prev_l.section_id = prev_s.id
            WHERE prev_l.course_id = l.course_id
              AND (
                prev_s.order_index < s.order_index
                OR (prev_s.order_index = s.order_index AND prev_l.order_index < l.order_index)
              )
          ) = 0 THEN TRUE
          WHEN (
            SELECT COUNT(*)
            FROM lesson_progress lp
            JOIN lessons prev_l ON lp.lesson_id = prev_l.id
            JOIN sections prev_s ON prev_l.section_id = prev_s.id
            WHERE lp.user_id = ?
              AND prev_l.course_id = l.course_id
              AND (
                prev_s.order_index < s.order_index
                OR (prev_s.order_index = s.order_index AND prev_l.order_index < l.order_index)
              )
              AND (
                lp.watched = TRUE
                OR lp.progress_percent >= 95
              )
          ) = (
            SELECT COUNT(*)
            FROM lessons prev_l2
            JOIN sections prev_s2 ON prev_l2.section_id = prev_s2.id
            WHERE prev_l2.course_id = l.course_id
              AND (
                prev_s2.order_index < s.order_index
                OR (prev_s2.order_index = s.order_index AND prev_l2.order_index < l.order_index)
              )
          ) THEN TRUE
          ELSE FALSE
        END as can_access,
        CASE
          WHEN lp.watched = TRUE OR lp.progress_percent >= 95 THEN TRUE
          ELSE FALSE
        END as completed,
        lp.watched_seconds,
        lp.progress_percent,
        lp.completed_at,
        lp.updated_at
      FROM lessons l
      JOIN sections s ON l.section_id = s.id
      LEFT JOIN lesson_progress lp ON l.id = lp.lesson_id AND lp.user_id = ?
      WHERE l.course_id = ?
      ORDER BY s.order_index ASC, l.order_index ASC
    `;

    db.query(sql, [userId, userId, courseId], (err, results) => {
      if (err) return callback(err, null);
      callback(null, results);
    });
  }
};

export default UserLessonProgressModel;