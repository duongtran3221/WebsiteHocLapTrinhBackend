import db from "../Storage/db.js";

export const UserModel = {
  create: (data, callback) => {
    const { id, full_name, email, password, avatar, bio, role_id } = data;
    const sql = `CALL sp_create_user(?, ?, ?, ?, ?, ?, ?)`;
    db.query(sql, [id, full_name, email, password, avatar, bio, role_id], callback);
  },

  update: (data, callback) => {
    const { id, full_name, email, avatar, bio, role_id, is_active } = data;
    const sql = `CALL sp_update_user(?, ?, ?, ?, ?, ?, ?)`;
    db.query(sql, [id, full_name, email, avatar, bio, role_id, is_active], callback);
  },

  delete: (id, callback) => {
    db.query(`CALL sp_delete_user(?)`, [id], callback);
  },

  getById: (id, callback) => {
    db.query(`CALL sp_get_user_by_id(?)`, [id], callback);
  },

  searchPaged(keyword, limit, offset, callback) {
  const sql = `CALL sp_search_users(?, ?, ?)`;
  db.query(sql, [keyword, limit, offset], (err, results) => {
    if (err) return callback(err);

    const data = results[0]; 
    const totalItems = results[1][0]?.totalItems || 0; 
    callback(null, { data, totalItems });
  });
}
,
};
