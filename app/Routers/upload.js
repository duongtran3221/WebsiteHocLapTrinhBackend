import express from 'express';
import multer from 'multer';
import cloudinary from '../Storage/cloudinary.js';
import streamifier from 'streamifier';

const router = express.Router();

// Lưu file vào RAM thay vì lưu đĩa
const upload = multer({ storage: multer.memoryStorage() });

router.post('/video', upload.single('video'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "Không có file video nào được tải lên!" });
  }

  try {
    // Promise để upload video qua stream (không ghi file tạm)
    const result = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: "video",
          folder: "courses_videos"
        },
        (error, result) => {
          if (error) return reject(error);
          resolve(result);
        }
      );

      // Đẩy dữ liệu video buffer lên Cloudinary
      streamifier.createReadStream(req.file.buffer).pipe(uploadStream);
    });

    // Cloudinary tự trả về duration
    res.json({
      message: "Upload thành công!",
      url: result.secure_url,
      duration: Math.round(result.duration || 0)
    });

  } catch (error) {
    console.error("Lỗi upload video:", error);
    res.status(500).json({
      message: "Lỗi khi tải video lên Cloudinary",
      error: error.message
    });
  }
});

export default router;
