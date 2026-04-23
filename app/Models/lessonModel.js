import connection from "../Storage/db.js";

export const LessonModel = {

  create: (data, callback) => {
    const sql = `CALL sp_create_lesson(?, ?, ?, ?, ?, ?, ?, ?)`;
    const params = [
      data.id,
      data.section_id,
      data.course_id,
      data.title,
      data.video_url,
      data.duration,
      data.order_index,
      data.preview,
    ];
    connection.query(sql, params, (err, results) => callback(err, results));
  },


  update: (data, callback) => {
    const sql = `CALL sp_update_lesson(?, ?, ?, ?, ?, ?, ?, ?)`;
    const params = [
      data.id,
      data.section_id,
      data.course_id,
      data.title,
      data.video_url,
      data.duration,
      data.order_index,
      data.preview,
    ];
    connection.query(sql, params, (err, results) => callback(err, results));
  },


  delete: (id, callback) => {
    const sql = `CALL sp_delete_lesson(?)`;
    connection.query(sql, [id], (err, results) => callback(err, results));
  },


  getById: (id, callback) => {
    const sql = `CALL sp_get_lesson_by_id(?)`;
    connection.query(sql, [id], (err, results) => callback(err, results[0]));
  },


  getPaged: (keyword, section_id, page, limit, callback) => {
    const sql = `CALL sp_search_lessons(?, ?, ?, ?)`;
    connection.query(sql, [keyword, section_id, page, limit], (err, results) => callback(err, results[0]));
},
};
