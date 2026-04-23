// Controllers/paymentController.js
import db from "../Storage/db.js";
import { genUid } from "../utils/uid.js";
import { PayOS } from "@payos/node";
import crypto from "crypto";

const payOS = new PayOS({
  clientId: process.env.PAYOS_CLIENT_ID,
  apiKey: process.env.PAYOS_API_KEY,
  checksumKey: process.env.PAYOS_CHECKSUM_KEY,
});

export const PaymentController = {
  // ==================== TẠO LINK THANH TOÁN PAYOS ====================
  createPayOSPayment: async (req, res) => {
    try {
      const { user_id, course_id } = req.body;

      if (!user_id || !course_id) {
        return res.status(400).json({ message: "Thiếu thông tin" });
      }

      // Kiểm tra đã enroll chưa
      const [existing] = await db.promise().query(
        "SELECT 1 FROM enrollments WHERE user_id = ? AND course_id = ?",
        [user_id, course_id]
      );
      if (existing.length > 0) {
        return res.status(400).json({ message: "Bạn đã sở hữu khóa học này rồi" });
      }

      // Lấy thông tin course
      const [[course]] = await db.promise().query(
        "SELECT title, price FROM courses WHERE id = ? AND status = 'published'",
        [course_id]
      );
      if (!course || Number(course.price) <= 0) {
        return res.status(400).json({ message: "Khóa học không hợp lệ để thanh toán" });
      }

      const amount = Number(course.price);
      const paymentId = genUid();
      const orderCode = Number(`${Date.now()}${Math.floor(Math.random() * 999)}`);

      const description = "Khoa hoc";

      const returnUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/course/${course_id}?payment=success&orderCode=${orderCode}`;
      const cancelUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/course/${course_id}?payment=cancel`;

      // Tạo signature theo docs PayOS
      const dataForSignature = [
        `amount=${amount}`,
        `cancelUrl=${cancelUrl}`,
        `description=${description}`,
        `orderCode=${orderCode}`,
        `returnUrl=${returnUrl}`,
      ].join("&");

      const signature = crypto
        .createHmac("sha256", process.env.PAYOS_CHECKSUM_KEY)
        .update(dataForSignature)
        .digest("hex");

      const paymentData = {
        orderCode,
        amount,
        description,
        items: [{ name: course.title, quantity: 1, price: amount }],
        returnUrl,
        cancelUrl,
        signature,
      };

      const paymentLinkResponse = await payOS.paymentRequests.create(paymentData);

      // Lưu payment pending (enrollment_id = NULL)
      await db.promise().query(
        `INSERT INTO payments 
         (id, enrollment_id, amount, method, status, transaction_id, user_id, course_id, created_at)
         VALUES (?, NULL, ?, 'bank', 'pending', ?, ?, ?, NOW())`,
        [paymentId, amount, orderCode, user_id, course_id]
      );

      res.json({
        success: true,
        checkoutUrl: paymentLinkResponse.checkoutUrl,
      });
    } catch (err) {
      console.error("Create payment error:", err);
      res.status(500).json({ message: "Tạo thanh toán thất bại" });
    }
  },

  // ==================== WEBHOOK PAYOS (ĐÃ FIX HOÀN TOÀN) ====================
  payOSWebhook: async (req, res) => {
    // Trả 200 ngay lập tức
    res.status(200).send("OK");

    (async () => {
      try {
        const body = req.body;

        console.log("📩 Webhook nhận được từ PayOS:", JSON.stringify(body, null, 2));

        // Validation request hoặc webhook không thành công → bỏ qua
        if (!body.data || body.code !== "00" || body.success !== true || body.data.code !== "00") {
          console.log("🔔 Validation request hoặc thanh toán không thành công");
          return;
        }

        const orderCode = String(body.data.orderCode); // Ép sang Number để an toàn

        // Tra cứu payment pending - dùng CAST để tránh lỗi convert cũ
        const [[payment]] = await db.promise().query(
          `SELECT user_id, course_id 
           FROM payments 
           WHERE transaction_id = ? AND status = 'pending'`,
          [orderCode]
        );

        if (!payment) {
          console.log("ℹ️ Payment đã xử lý hoặc không tồn tại (orderCode:", orderCode, ")");
          return;
        }

        const { user_id, course_id } = payment;
        const enrollmentId = genUid();

        // Tạo enrollment
        await db.promise().query(
          `INSERT INTO enrollments (id, user_id, course_id, enrolled_at, status)
           VALUES (?, ?, ?, NOW(), 'active')
           ON DUPLICATE KEY UPDATE status = 'active'`,
          [enrollmentId, user_id, course_id]
        );

        // Update payment - dùng CAST để tránh lỗi convert dữ liệu cũ
        await db.promise().query(
          `UPDATE payments 
           SET status = 'success', enrollment_id = ? 
           WHERE transaction_id = ? AND status = 'pending'`,
          [enrollmentId, orderCode]
        );

        console.log(`✅ THANH TOÁN THÀNH CÔNG & ĐÃ CẬP NHẬT DB HOÀN TOÀN!`);
        console.log(`   User ID: ${user_id}`);
        console.log(`   Course ID: ${course_id}`);
        console.log(`   Order Code: ${orderCode}`);
        console.log(`   Enrollment ID: ${enrollmentId}`);

      } catch (err) {
        console.error("Webhook processing error:", err);
      }
    })();
  },

  // ==================== CONFIRM WEBHOOK ====================
  confirmWebhook: async (req, res) => {
    try {
      const { webhookUrl } = req.body;
      if (!webhookUrl) return res.status(400).json({ message: "Thiếu webhookUrl" });

      const result = await payOS.webhooks.confirm(webhookUrl);
      console.log("✅ Đăng ký webhook thành công:", result);

      res.json({ success: true, data: result });
    } catch (err) {
      console.error("Confirm webhook error:", err);
      res.status(500).json({ message: "Đăng ký webhook thất bại" });
    }
  },

  // ==================== UPDATE PAYMENT STATUS ON SUCCESS RETURN ====================
  updatePaymentStatusOnSuccess: async (req, res) => {
    try {
      const { orderCode } = req.body;
      if (!orderCode) {
        return res.status(400).json({ success: false, message: "Thiếu orderCode" });
      }

      const [[payment]] = await db.promise().query(
        `SELECT id, user_id, course_id, status, enrollment_id
         FROM payments
         WHERE transaction_id = ?`,
        [String(orderCode)]
      );

      if (!payment) {
        return res.status(404).json({ success: false, message: "Không tìm thấy giao dịch" });
      }

      if (payment.status === 'success' && payment.enrollment_id) {
        return res.json({ success: true, message: 'Giao dịch đã được xác nhận trước đó' });
      }

      const enrollmentId = genUid();
      await db.promise().query(
        `INSERT INTO enrollments (id, user_id, course_id, enrolled_at, status)
         VALUES (?, ?, ?, NOW(), 'active')
         ON DUPLICATE KEY UPDATE status = 'active'`,
        [enrollmentId, payment.user_id, payment.course_id]
      );

      await db.promise().query(
        `UPDATE payments
         SET status = 'success', enrollment_id = ?
         WHERE id = ?`,
        [enrollmentId, payment.id]
      );

      res.json({ success: true, message: 'Thanh toán đã được xác nhận và cập nhật thành công' });
    } catch (err) {
      console.error('Lỗi update payment success:', err);
      res.status(500).json({ success: false, message: 'Lỗi hệ thống' });
    }
  },

  // ==================== GET PAYMENTS CHO ADMIN ====================
  getPayments: (req, res) => {
    // Giữ nguyên code cũ của bạn
    const { search = '', status = 'all', method = 'all' } = req.query;

    let whereClauses = [];
    let params = [];

    if (search) {
      const like = `%${search}%`;
      whereClauses.push(`(u.full_name LIKE ? OR u.email LIKE ? OR c.title LIKE ? OR p.transaction_id LIKE ?)`);
      params.push(like, like, like, like);
    }

    if (status !== 'all') {
      whereClauses.push(`p.status = ?`);
      params.push(status);
    }

    if (method !== 'all') {
      whereClauses.push(`p.method = ?`);
      params.push(method);
    }

    const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const query = `
      SELECT 
        p.*,
        u.id AS user_id, u.full_name, u.email, u.avatar,
        c.id AS course_id, c.title AS course_title, c.thumbnail,
        e.enrolled_at, e.status AS enrollment_status
      FROM payments p
      LEFT JOIN enrollments e ON p.enrollment_id = e.id
      LEFT JOIN users u ON p.user_id = u.id OR e.user_id = u.id
      LEFT JOIN courses c ON p.course_id = c.id OR e.course_id = c.id
      ${whereSql}
      ORDER BY p.created_at DESC
      LIMIT 200
    `;

    db.query(query, params, (err, rows) => {
      if (err) return res.status(500).json({ success: false, message: err.message });

      const formatted = rows.map(row => ({
        id: row.id,
        enrollment_id: row.enrollment_id,
        amount: Number(row.amount),
        method: row.method,
        status: row.status,
        transaction_id: row.transaction_id,
        created_at: row.created_at.toISOString(),
        user: row.user_id ? {
          id: row.user_id,
          name: row.full_name,
          email: row.email,
          avatar: row.avatar || "https://via.placeholder.com/150?text=Avatar"
        } : null,
        course: row.course_id ? {
          id: row.course_id,
          title: row.course_title,
          thumbnail: row.thumbnail || "https://via.placeholder.com/300x200?text=Course"
        } : null,
        enrollment: row.enrollment_id ? {
          enrolled_at: row.enrolled_at?.toISOString(),
          status: row.enrollment_status
        } : null
      }));

      res.json({ success: true, data: formatted });
    });
  },
  // Trong PaymentController
  updatePaymentStatusOnCancel: async (req, res) => {
    try {
      const { orderCode } = req.body; // frontend sẽ gửi orderCode lên

      if (!orderCode) {
        return res.status(400).json({ success: false, message: "Thiếu orderCode" });
      }

      // Tìm payment pending dựa trên transaction_id = orderCode
      const [[payment]] = await db.promise().query(
        `SELECT id FROM payments 
       WHERE transaction_id = ? AND status = 'pending'`,
        [String(orderCode)]
      );

      if (!payment) {
        return res.status(404).json({ success: false, message: "Không tìm thấy giao dịch pending" });
      }

      // Update thành failed
      await db.promise().query(
        `UPDATE payments 
       SET status = 'failed' 
       WHERE id = ?`,
        [payment.id]
      );

      console.log(`Payment ${orderCode} đã được cập nhật thành failed`);

      res.json({ success: true, message: "Đã hủy thanh toán" });
    } catch (err) {
      console.error("Lỗi update payment failed:", err);
      res.status(500).json({ success: false, message: "Lỗi hệ thống" });
    }
  },
};