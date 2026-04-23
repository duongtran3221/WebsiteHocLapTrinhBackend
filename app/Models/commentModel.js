import db from "../Storage/db.js";

export const CommentModel = {
  searchPaged: (keyword, limit, offset, callback) => {
    db.query(`CALL sp_search_comments(?, ?, ?)`, [keyword, limit, offset], callback);
  },

  getById: (id, callback) => {
    db.query(`CALL sp_get_comment_by_id(?)`, [id], callback);
  },

  create: (data, callback) => {
    const { id, user_id, course_id, parent_id, content } = data;
    db.query(`CALL sp_create_comment(?, ?, ?, ?, ?)`, [id, user_id, course_id, parent_id, content], callback);
  },

  update: (data, callback) => {
    const { id, content } = data;
    db.query(`CALL sp_update_comment(?, ?)`, [id, content], callback);
  },

  delete: (id, callback) => {
    db.query(`CALL sp_delete_comment(?)`, [id], callback);
  },

  deleteMultiple: (commentIds, callback) => {
    const placeholders = commentIds.map(() => '?').join(',');
    const sql = `DELETE FROM comments WHERE id IN (${placeholders})`;
    db.query(sql, commentIds, callback);
  },

  getStats: (callback) => {
    db.query(`CALL sp_get_comment_stats()`, callback);
  }, getByCourseId: (courseId, callback) => {
    db.query(
      `CALL sp_get_comments_by_course_id(?)`,
      [courseId],
      callback
    );
  },

};