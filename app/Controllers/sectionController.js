import { SectionModel } from "../Models/sectionModel.js";
import { genUid } from "../utils/uid.js";

export const SectionController = {
    create: (req, res) => {
        const id = genUid();
        const data = { id, ...req.body };

        SectionModel.create(data, (err) => {
            if (err) return res.status(500).json({ message: "Lỗi khi tạo section", error: err.message });
            res.status(201).json({ message: "Tạo section thành công", id });
        });
    },

    update: (req, res) => {
        const id = req.params.id;
        const data = req.body;

        SectionModel.update(id, data, (err) => {
            if (err) return res.status(500).json({ message: "Lỗi khi cập nhật section", error: err.message });
            res.status(200).json({ message: "Cập nhật section thành công" });
        });
    },

    delete: (req, res) => {
        const id = req.params.id;

        SectionModel.delete(id, (err) => {
            if (err) return res.status(500).json({ message: "Lỗi khi xóa section", error: err.message });
            res.status(200).json({ message: "Xóa section thành công" });
        });
    },

    getById: (req, res) => {
        const id = req.params.id;

        SectionModel.getById(id, (err, results) => {
            if (err) return res.status(500).json({ message: "Lỗi khi lấy section", error: err.message });
            res.status(200).json(results[0][0] || {});
        });
    },

    searchPaged: (req, res) => {
        const keyword = req.query.keyword || "";
        const course_id = req.query.course_id || "";
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        SectionModel.searchPaged(keyword,course_id, page, limit, (err, results) => {
            if (err) return res.status(500).json({ message: "Lỗi khi tìm kiếm section", error: err.message });
            res.status(200).json(results[0]);
        });
    }
};
