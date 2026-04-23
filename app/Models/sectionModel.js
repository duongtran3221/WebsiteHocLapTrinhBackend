import connection from "../Storage/db.js";

export const SectionModel = {
    create: (data, callback) => {
        connection.query(
            "CALL sp_create_section(?, ?, ?, ?)",
            [data.id, data.course_id, data.title, data.order_index || 0],
            callback
        );
    },

    update: (id, data, callback) => {
        connection.query(
            "CALL sp_update_section(?, ?, ?, ?)",
            [id, data.course_id, data.title, data.order_index || 0],
            callback
        );
    },

    delete: (id, callback) => {
        connection.query("CALL sp_delete_section(?)", [id], callback);
    },

    getById: (id, callback) => {
        connection.query("CALL sp_get_section_by_id(?)", [id], callback);
    },

    searchPaged: (keyword,course_id, page, limit, callback) => {
        const offset = (page - 1) * limit;
        connection.query(
            "CALL sp_search_sections(?, ?, ?, ?)",
            [keyword, course_id,limit, offset],
            callback
        );
    }
};
