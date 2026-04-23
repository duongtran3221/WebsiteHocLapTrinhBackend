import db from "../Storage/db.js";

export const CategoryModel = {
  create: (data, callback) => {
    const { id, name, description } = data;
    db.query(`CALL sp_create_category(?, ?, ?)`, [id, name, description], callback);
  },

  update: (data, callback) => {
    const { id, name, description } = data;
    db.query(`CALL sp_update_category(?, ?, ?)`, [id, name, description], callback);
  },

  delete: (id, callback) => {
    db.query(`CALL sp_delete_category(?)`, [id], callback);
  },

  getById: (id, callback) => {
    db.query(`CALL sp_get_category_by_id(?)`, [id], callback);
  },

  searchPaged: (keyword, limit, offset, callback) => {
    db.query(`CALL sp_search_categories(?, ?, ?)`, [keyword, limit, offset], callback);
  },
};
