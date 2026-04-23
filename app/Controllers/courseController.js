import { CourseModel } from "../Models/courseModel.js";
import { genUid } from "../utils/uid.js";

export const CourseController = {
  create: (req, res) => {
    const id = genUid();
    const data = { id, ...req.body };

    CourseModel.create(data, (err, result) => {
      if (err) {
        console.error("Lỗi khi tạo course:", err);
        return res.status(500).json({ message: "Lỗi khi tạo khóa học!" });
      }
      res.status(201).json({ message: "Tạo khóa học thành công!", data: result });
    });
  },

  update: (req, res) => {
    const { id } = req.params;
    const data = { id, ...req.body };

    CourseModel.update(data, (err, result) => {
      if (err) {
        console.error("Lỗi khi cập nhật:", err);
        return res.status(500).json({ message: "Lỗi khi cập nhật khóa học!" });
      }
      res.json({ message: "Cập nhật thành công!", data: result });
    });
  },

  delete: (req, res) => {
    const { id } = req.params;
    CourseModel.delete(id, (err, result) => {
      if (err) {
        console.error("Lỗi khi xóa:", err);
        return res.status(500).json({ message: "Lỗi khi xóa khóa học!" });
      }
      res.json({ message: "Xóa khóa học thành công!" });
    });
  },

  getById: (req, res) => {
    const { id } = req.params;
    CourseModel.getById(id, (err, result) => {
      if (err) {
        console.error("Lỗi khi lấy dữ liệu:", err);
        return res.status(500).json({ message: "Lỗi khi lấy chi tiết khóa học!" });
      }
      res.json(result[0]);
    });
  },

  searchPaged: (req, res) => {
    const { keyword = "",category_id = "", page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    CourseModel.searchPaged(keyword,category_id, parseInt(limit), offset, (err, result) => {
      if (err) {
        console.error("Lỗi khi tìm kiếm:", err);
        return res.status(500).json({ message: "Lỗi khi tìm kiếm khóa học!" });
      }
      res.json(result[0]);
    });
  },
  getPaidCourses: (req, res) => {
    CourseModel.getPaidCourses((err, data) => {
      if (err) {
        console.error("Lỗi lấy khóa học có phí:", err);
        return res.status(500).json({ message: "Lỗi server", error: err });
      }
      res.json({ message: "Danh sách khóa học có phí", data });
    });
  },

  getFreeCourses: (req, res) => {
    CourseModel.getFreeCourses((err, data) => {
      if (err) {
        console.error("Lỗi lấy khóa học miễn phí:", err);
        return res.status(500).json({ message: "Lỗi server", error: err });
      }
      res.json({ message: "Danh sách khóa học miễn phí", data });
    });
  },
  
  getCourseDetail: (req, res) => {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ message: "Thiếu course id" });
    }

    CourseModel.getCourseDetail(id, (err, data) => {
      if (err) {
        console.error("Lỗi lấy chi tiết khóa học:", err);
        return res.status(500).json({ message: "Lỗi server", error: err });
      }

      if (!data.course) {
        return res.status(404).json({ message: "Không tìm thấy khóa học" });
      }

      res.json({
        message: "Chi tiết khóa học",
        course: data.course,
        sections: data.items,
      });
    });
  },
  getAllSimple: (req, res) => {
    CourseModel.getAllSimple((err, data) => {
      if (err) {
        console.error("Lỗi lấy danh sách courses:", err);
        return res.status(500).json({ 
          success: false,
          message: "Lỗi server", 
          error: err 
        });
      }
      res.json({ 
        success: true,
        message: "Danh sách courses", 
        data 
      });
    });
  },

  getLessonsByCourse: (req, res) => {
    const { courseId } = req.params;
    if (!courseId) {
      return res.status(400).json({ 
        success: false,
        message: "Thiếu course id" 
      });
    }

    CourseModel.getLessonsByCourse(courseId, (err, data) => {
      if (err) {
        console.error("Lỗi lấy danh sách lessons:", err);
        return res.status(500).json({ 
          success: false,
          message: "Lỗi server", 
          error: err 
        });
      }
      res.json({ 
        success: true,
        message: "Danh sách lessons", 
        data 
      });
    });
  },

  getAllLessonsSimple: (req, res) => {
    CourseModel.getAllLessonsSimple((err, data) => {
      if (err) {
        console.error("Lỗi lấy danh sách lessons:", err);
        return res.status(500).json({ 
          success: false,
          message: "Lỗi server", 
          error: err 
        });
      }
      res.json({ 
        success: false,
        message: "Danh sách lessons", 
        data 
      });
    });
  }
};
