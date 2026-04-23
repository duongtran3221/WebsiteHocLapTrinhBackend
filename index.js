import express from "express";
import cors from "cors";
import roleRouter from "./app/Routers/roleRouter.js";
import userRouter from "./app/Routers/userRouter.js";
import categoryRouter from "./app/Routers/categoryRouter.js";
import courseRouter from "./app/Routers/courseRouter.js";
import sectionRouter from "./app/Routers/sectionRouter.js"
import lessonRouter from "./app/Routers/lessonRouter.js"
import quizRouter from "./app/Routers/quizRouter.js"
import commentRouter from "./app/Routers/commentRouter.js"
import uploadRoutes from "./app/Routers/upload.js";
import enrollmentRouter from "./app/Routers/enrollmentRouter.js";
import paymentRouter from "./app/Routers/paymentRouter.js";
import adminRouter from "./app/Routers/adminRouter.js";
import quizUserRouter from "./app/Routers/quizUserRouter.js";
import lessonProgressRouter from "./app/Routers/lessonProgressRouter.js";



const app = express();

const corsOptions = {
  origin: ["http://localhost:3000","http://localhost:3001", "http://localhost:3002", "http://localhost:8081"],
  credentials: true,
  optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));
app.use(express.json());

// Đăng ký route
app.use("/", roleRouter);
app.use("/", userRouter);
app.use("/", categoryRouter);
app.use("/", courseRouter);
app.use("/", sectionRouter);
app.use("/", lessonRouter);
app.use("/quizzes", quizRouter);
app.use("/comments", commentRouter);
app.use('/upload', uploadRoutes);
app.use("/enrollments", enrollmentRouter);
app.use("/api/payments", paymentRouter);
app.use("/api/admin", adminRouter);
app.use("/api/quizzes", quizUserRouter);
app.use("/api/lesson-progress", lessonProgressRouter);
// Middleware 404
app.use((req, res) => {
  res.status(404).send("Not Found");
});

// Middleware xử lý lỗi
app.use((err, req, res, next) => {
  console.error("❌ Server Error:", err.stack);
  res.status(500).send("Server Error");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server đang chạy tại port ${PORT}`);
});
