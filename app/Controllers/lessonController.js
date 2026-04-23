import { LessonModel } from "../Models/lessonModel.js";
import { genUid } from "../utils/uid.js";

export const LessonController = {
  create: (req, res) => {
    const data = {
      id: genUid(),
      section_id: req.body.section_id,
      course_id: req.body.course_id,
      title: req.body.title,
      video_url: req.body.video_url || "",
      duration: req.body.duration || 0,
      order_index: req.body.order_index || 1,
      preview: req.body.preview || false,
    };

    LessonModel.create(data, (err, result) => {
      if (err) return res.status(500).json({ message: "Lỗi thêm bài học", error: err });
      res.status(201).json({ message: "Thêm bài học thành công", result });
    });
  },

  update: (req, res) => {
    const data = {
      id: req.params.id,
      section_id: req.body.section_id,
      course_id: req.body.course_id,
      title: req.body.title,
      video_url: req.body.video_url,
      duration: req.body.duration,
      order_index: req.body.order_index,
      preview: req.body.preview,
    };

    LessonModel.update(data, (err, result) => {
      if (err) return res.status(500).json({ message: "Lỗi cập nhật bài học", error: err });
      res.status(200).json({ message: "Cập nhật thành công", result });
    });
  },

  delete: (req, res) => {
    LessonModel.delete(req.params.id, (err, result) => {
      if (err) return res.status(500).json({ message: "Lỗi xóa bài học", error: err });
      res.status(200).json({ message: "Xóa bài học thành công", result });
    });
  },

  getById: (req, res) => {
    LessonModel.getById(req.params.id, (err, result) => {
      if (err) return res.status(500).json({ message: "Lỗi lấy chi tiết bài học", error: err });
      res.status(200).json(result);
    });
  },

  getPaged: (req, res) => {
    const { keyword = '', section_id = '', page = 1, limit = 10 } = req.query;
    LessonModel.getPaged(keyword, section_id, parseInt(page), parseInt(limit), (err, result) => {
        if (err) return res.status(500).json({ message: "Lỗi phân trang", error: err });
        res.status(200).json(result);
    });
},
};
