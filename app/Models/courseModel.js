import db from "../Storage/db.js";

export const CourseModel = {
  create: (data, callback) => {
    const {
      id, category_id, instructor_id, title, description,
      price, is_free, thumbnail, video_intro,
      language, status, requirements, benefits
    } = data;

    db.query(
      `CALL sp_create_course(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, category_id, instructor_id, title, description,
        price, is_free, thumbnail, video_intro,
        language, status, requirements, benefits],
      callback
    );
  },

  update: (data, callback) => {
    const {
      id, category_id, instructor_id, title, description,
      price, is_free, thumbnail, video_intro,
      language, status, requirements, benefits
    } = data;

    db.query(
      `CALL sp_update_course(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, category_id, instructor_id, title, description,
        price, is_free, thumbnail, video_intro,
        language, status, requirements, benefits],
      callback
    );
  },

  delete: (id, callback) => {
    db.query(`CALL sp_delete_course(?)`, [id], callback);
  },

  getById: (id, callback) => {
    db.query(`CALL sp_get_course_by_id(?)`, [id], callback);
  },

  searchPaged: (keyword, category_id, limit, offset, callback) => {
    db.query(`CALL sp_search_courses(?, ?, ?, ?)`, [keyword, category_id, limit, offset], callback);
  },
  getPaidCourses: (callback) => {
    const sql = "CALL sp_get_paid_courses()";
    db.query(sql, (err, results) => {
      if (err) return callback(err, null);
      callback(null, results[0]);
    });
  },

  getFreeCourses: (callback) => {
    const sql = "CALL sp_get_free_courses()";
    db.query(sql, (err, results) => {
      if (err) return callback(err, null);
      callback(null, results[0]);
    });
  },
  getCourseDetail: (courseId, callback) => {
    const sql = "CALL sp_get_course_detail(?)";
    db.query(sql, [courseId], (err, results) => {
      if (err) return callback(err, null);
      // results[0] = course info
      // results[1] = sections + lessons
      const course = results[0]?.[0];
      const items = results[1] || [];
      callback(null, { course, items });
    });
  },
  getAllSimple: (callback) => {
    const sql = "CALL sp_get_all_courses_simple()";
    db.query(sql, (err, results) => {
      if (err) return callback(err, null);
      callback(null, results[0]);
    });
  },

  getLessonsByCourse: (courseId, callback) => {
    const sql = "CALL sp_get_lessons_by_course(?)";
    db.query(sql, [courseId], (err, results) => {
      if (err) return callback(err, null);
      callback(null, results[0]);
    });
  },

  getAllLessonsSimple: (callback) => {
    const sql = "CALL sp_get_all_lessons_simple()";
    db.query(sql, (err, results) => {
      if (err) return callback(err, null);
      callback(null, results[0]);
    });
  }
};
