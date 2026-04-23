import pool from '../Storage/db.js'

export const RolesModel = {
  create: (data, cb) => {
    const sql = "CALL sp_roles_create(?, ?, ?)";
    pool.query(sql, [data.id, data.name, data.description || null], (err, results) => cb(err, results));
  },

  update: (data, cb) => {
    const sql = "CALL sp_roles_update(?, ?, ?)";
    pool.query(sql, [data.id, data.name, data.description || null], (err, results) => cb(err, results));
  },

  delete: (id, cb) => {
    const sql = "CALL sp_roles_delete(?)";
    pool.query(sql, [id], (err, results) => cb(err, results));
  },

  getById: (id, cb) => {
    const sql = "CALL sp_roles_get_by_id(?)";
    pool.query(sql, [id], (err, results) => {
      if (err) return cb(err);
      cb(null, results[0][0]); // lấy dòng đầu tiên
    });
  },

  searchPaged: (search, page, pageSize, cb) => {
    const sql = "CALL sp_roles_search_paged(?, ?, ?)";
    const params = [search || "", page || 1, pageSize || 10];
    pool.query(sql, params, (err, results) => cb(err, results ? results[0] : []));
  },
};
