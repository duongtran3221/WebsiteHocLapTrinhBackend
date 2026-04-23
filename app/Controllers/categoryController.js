import { CategoryModel } from "../Models/categoryModel.js";
import { genUid } from "../utils/uid.js";

export const CategoryController = {
  create: (req, res) => {
    const { name, description } = req.body;
    const id = genUid();

    CategoryModel.create({ id, name, description }, (err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "Lỗi khi tạo category!" });
      }
      res.status(201).json({ message: "Tạo category thành công!", data: result });
    });
  },

  update: (req, res) => {
    const { id } = req.params;
    const { name, description } = req.body;

    CategoryModel.update({ id, name, description }, (err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "Lỗi khi cập nhật category!" });
      }
      res.json({ message: "Cập nhật thành công!", data: result });
    });
  },

  delete: (req, res) => {
    const { id } = req.params;

    CategoryModel.delete(id, (err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "Lỗi khi xóa category!" });
      }
      res.json({ message: "Xóa thành công!" });
    });
  },

  getById: (req, res) => {
    const { id } = req.params;

    CategoryModel.getById(id, (err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "Lỗi khi lấy dữ liệu!" });
      }
      res.json(result[0]);
    });
  },

  searchPaged: (req, res) => {
    const { keyword = "", page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    CategoryModel.searchPaged(keyword, parseInt(limit), offset, (err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "Lỗi khi tìm kiếm!" });
      }
      res.json(result[0]);
    });
  },
};
