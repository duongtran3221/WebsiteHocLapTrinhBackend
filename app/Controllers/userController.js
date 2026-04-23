import { UserModel } from "../Models/userModel.js";
import { genUid } from "../utils/uid.js";
import crypto from "crypto";
import db from "../Storage/db.js"
export const UserController = {
  // Tạo user mới
  create: (req, res) => {
    const { full_name, email, password, avatar, bio, role_id } = req.body;
    const id = genUid();

    // Hash password trước khi lưu
    const hashedPassword = crypto.createHash("sha256").update(password).digest("hex");

    UserModel.create(
      { id, full_name, email, password: hashedPassword, avatar, bio, role_id },
      (err, result) => {
        if (err) {
          console.error(err);
          return res.status(500).json({ message: "Lỗi khi tạo user!" });
        }
        res.status(201).json({ message: "Tạo user thành công!", data: result });
      }
    );
  },

  // Cập nhật user
  update: (req, res) => {
    const { id } = req.params;
    const { full_name, email, avatar, bio, role_id, is_active } = req.body;

    UserModel.update({ id, full_name, email, avatar, bio, role_id, is_active }, (err, result) => {
      if (err) return res.status(500).json({ message: "Lỗi khi cập nhật user!" });
      res.status(200).json({ message: "Cập nhật user thành công!", data: result });
    });
  },

  // Xóa user
  delete: (req, res) => {
    const { id } = req.params;
    UserModel.delete(id, (err, result) => {
      if (err) return res.status(500).json({ message: "Lỗi khi xóa user!" });
      res.status(200).json({ message: "Xóa user thành công!" });
    });
  },

  // Lấy chi tiết user
  getById: (req, res) => {
    const { id } = req.params;
    UserModel.getById(id, (err, result) => {
      if (err) return res.status(500).json({ message: "Lỗi khi lấy thông tin user!" });
      res.status(200).json(result[0][0] || {});
    });
  },

  // Tìm kiếm + phân trang
  searchPaged: (req, res) => {
    const keyword = req.query.keyword || "";
    const limit = parseInt(req.query.limit) || 10;
    const page = parseInt(req.query.page) || 1;
    const offset = (page - 1) * limit;

    UserModel.searchPaged(keyword, limit, offset, (err, result) => {
      if (err) return res.status(500).json({ message: "Lỗi khi tìm kiếm user!" });

      res.status(200).json({
        data: result.data,
        totalItems: result.totalItems,
        currentPage: page,
        pageSize: limit,
      });
    });
  },
  login: (req, res) => {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: "Thiếu email hoặc mật khẩu!" });

    const hashedPassword = crypto.createHash("sha256").update(password).digest("hex");

    db.query(
      "SELECT id, full_name, email, avatar, bio, role_id FROM users WHERE email = ? AND password = ?",
      [email, hashedPassword],
      (err, result) => {
        if (err) return res.status(500).json({ message: "Lỗi khi đăng nhập!" });
        if (result.length === 0)
          return res.status(401).json({ message: "Sai email hoặc mật khẩu!" });

        db.query("UPDATE users SET last_login = NOW() WHERE email = ?", [email]);

        res.status(200).json({
          message: "Đăng nhập thành công!",
          user: result[0],
        });
      }
    )
  }
};
