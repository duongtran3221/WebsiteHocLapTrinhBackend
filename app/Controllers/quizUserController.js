// Controllers/quizUserController.js
import db from "../Storage/db.js";
import { genUid } from "../utils/uid.js";

export const QuizUserController = {
    getQuizForTaking: (req, res) => {
        const { quizId } = req.params;

        if (!quizId) {
            return res.status(400).json({ success: false, message: "Thiếu quizId" });
        }

        const query = `
            SELECT 
                q.id, q.title, q.time_limit, q.passing_score, q.max_attempts
            FROM quizzes q
            WHERE q.id = ? AND q.is_active = TRUE;
        `;

        db.query(query, [quizId], (err, rows) => {
            if (err || rows.length === 0) {
                return res.status(404).json({ 
                    success: false, 
                    message: "Quiz không tồn tại hoặc đã bị tắt" 
                });
            }

            const quiz = rows[0];

            db.query(`
                SELECT id, question_text, question_type, explanation, points
                FROM quiz_questions 
                WHERE quiz_id = ?
                ORDER BY order_index ASC
            `, [quizId], (err, questionRows) => {
                if (err) {
                    return res.status(500).json({ success: false, message: "Lỗi lấy câu hỏi" });
                }

                // Random chọn 40 câu hỏi (hoặc ít hơn nếu tổng số câu ít hơn)
                const maxQuestions = 10;
                let selectedQuestions = questionRows;

                if (questionRows.length > maxQuestions) {
                    // Shuffle array và lấy maxQuestions câu đầu
                    const shuffled = [...questionRows].sort(() => 0.5 - Math.random());
                    selectedQuestions = shuffled.slice(0, maxQuestions);
                }

                const questions = selectedQuestions;

                const fetchAnswersPromises = questions.map(q => {
                    return new Promise(resolve => {
                        db.query(`
                            SELECT id, answer_text, is_correct 
                            FROM quiz_answers 
                            WHERE question_id = ?
                            ORDER BY RAND()
                        `, [q.id], (err, answerRows) => {
                            if (err) return resolve(q);
                            q.answers = answerRows;
                            resolve(q);
                        });
                    });
                });

                Promise.all(fetchAnswersPromises)
                    .then(questionsWithAnswers => {
                        res.json({
                            success: true,
                            data: {
                                quiz: {
                                    id: quiz.id,
                                    title: quiz.title,
                                    total_questions: questionsWithAnswers.length,
                                    time_limit: quiz.time_limit,
                                    passing_score: quiz.passing_score,
                                    max_attempts: quiz.max_attempts
                                },
                                questions: questionsWithAnswers
                            }
                        });
                    })
                    .catch(err => {
                        console.error("Lỗi xử lý đáp án:", err);
                        res.status(500).json({ 
                            success: false, 
                            message: "Lỗi server" 
                        });
                    });
            });
        });
    },

    // Bắt đầu một lần làm bài mới
    startAttempt: (req, res) => {
        const { quizId } = req.params;
        const { user_id } = req.body;

        if (!user_id) {
            return res.status(401).json({
                success: false,
                message: "Chưa đăng nhập"
            });
        }

        // Kiểm tra quiz tồn tại và lấy max_attempts
        db.query(`
            SELECT max_attempts, is_active 
            FROM quizzes 
            WHERE id = ?
        `, [quizId], (err, rows) => {
            if (err) {
                console.error("Lỗi query quiz:", err);
                return res.status(500).json({ 
                    success: false, 
                    message: "Lỗi hệ thống" 
                });
            }

            if (rows.length === 0 || !rows[0].is_active) {
                return res.status(404).json({
                    success: false,
                    message: "Quiz không tồn tại hoặc đã bị vô hiệu hóa"
                });
            }

            const maxAttempts = rows[0].max_attempts || 1;

            // Đếm số lần đã làm
            db.query(`
                SELECT COUNT(*) as attempts 
                FROM quiz_attempts 
                WHERE quiz_id = ? AND user_id = ? 
                AND status IN ('in_progress', 'completed')
            `, [quizId, user_id], (err, countRows) => {
                if (err) {
                    console.error("Lỗi đếm attempts:", err);
                    return res.status(500).json({ success: false });
                }

                const currentAttempts = countRows[0].attempts;

                if (currentAttempts >= maxAttempts) {
                    return res.status(403).json({
                        success: false,
                        message: `Đã hết lượt thi (tối đa ${maxAttempts} lần)`
                    });
                }

                const attemptId = `attempt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                const attemptNumber = currentAttempts + 1;

                db.query(`
                    INSERT INTO quiz_attempts 
                    (id, quiz_id, user_id, attempt_number, status) 
                    VALUES (?, ?, ?, ?, 'in_progress')
                `, [attemptId, quizId, user_id, attemptNumber], (err) => {
                    if (err) {
                        console.error("Lỗi tạo attempt:", err);
                        return res.status(500).json({
                            success: false,
                            message: "Không thể tạo phiên làm bài"
                        });
                    }

                    res.json({
                        success: true,
                        attempt_id: attemptId,
                        attempt_number: attemptNumber
                    });
                });
            });
        });
    },

    // Nộp bài
    submitAttempt: (req, res) => {
        const { quizId, attemptId } = req.params;
        const { user_id, answers, time_spent } = req.body;

        // Debug
        console.log('=== DEBUG SUBMIT ATTEMPT ===');
        console.log('Received answers:', JSON.stringify(answers, null, 2));

        // Lấy thông tin câu hỏi mà user đã trả lời
        const questionIds = Object.keys(answers);
        if (questionIds.length === 0) {
            return res.status(400).json({ 
                success: false, 
                message: "Không có câu trả lời nào" 
            });
        }

        // Lấy thông tin các câu hỏi user đã làm
        const placeholders = questionIds.map(() => '?').join(',');
        const query = `
            SELECT id AS question_id, points, question_type
            FROM quiz_questions
            WHERE quiz_id = ? AND id IN (${placeholders})
        `;

        const queryParams = [quizId, ...questionIds];

        db.query(query, queryParams, (err, questionRows) => {
            if (err || questionRows.length === 0) {
                console.error("Lỗi lấy câu hỏi:", err);
                return res.status(404).json({ 
                    success: false, 
                    message: "Không tìm thấy câu hỏi cho quiz này" 
                });
            }

            const totalQuestions = questionRows.length;
            let totalCorrect = 0;
            let earnedPoints = 0;
            const totalPoints = questionRows.reduce((sum, q) => sum + q.points, 0);

            const attemptAnswers = [];

            // Lấy đáp án đúng chỉ cho những câu hỏi user đã làm
            const correctQuery = `
                SELECT 
                    qq.id AS question_id,
                    GROUP_CONCAT(qa.id ORDER BY qa.id SEPARATOR ',') AS correct_answer_ids
                FROM quiz_questions qq
                LEFT JOIN quiz_answers qa ON qa.question_id = qq.id AND qa.is_correct = TRUE
                WHERE qq.quiz_id = ? AND qq.id IN (${placeholders})
                GROUP BY qq.id
            `;

            const correctParams = [quizId, ...questionIds];

            db.query(correctQuery, correctParams, (err, correctRows) => {
                if (err) {
                    console.error("Lỗi lấy đáp án đúng:", err);
                    return res.status(500).json({ success: false });
                }

                // Tạo map đáp án đúng
                const correctMap = {};
                correctRows.forEach(row => {
                    correctMap[row.question_id] = row.correct_answer_ids 
                        ? row.correct_answer_ids.split(',').filter(id => id) 
                        : [];
                });

                console.log('Correct answers map:', correctMap);

                // Tính điểm
                questionRows.forEach(q => {
                    const qid = q.question_id;
                    const userAns = answers[qid] || [];
                    const correctAns = correctMap[qid] || [];

                    let isCorrect = false;

                    if (q.question_type === 'single_choice' || q.question_type === 'true_false') {
                        isCorrect = userAns.length === 1 && correctAns.includes(userAns[0]);
                    }
                    // Có thể mở rộng sau cho multiple_choice

                    if (isCorrect) {
                        totalCorrect++;
                        earnedPoints += q.points;
                    }

                    // Lưu đáp án người dùng
                    userAns.forEach(ansId => {
                        attemptAnswers.push({
                            id: genUid(),
                            attempt_id: attemptId,
                            question_id: qid,
                            answer_id: ansId,
                            is_correct: correctAns.includes(ansId)
                        });
                    });
                });

                const scorePercent = totalPoints > 0 ? (earnedPoints / totalPoints) * 100 : 0;

                console.log('Tính điểm:', { earnedPoints, totalPoints, scorePercent, totalCorrect });

                // Cập nhật kết quả attempt
                db.query(`
                    UPDATE quiz_attempts 
                    SET score = ?, 
                        total_correct = ?, 
                        total_questions = ?, 
                        time_spent = ?, 
                        status = 'completed', 
                        completed_at = NOW()
                    WHERE id = ? AND user_id = ?
                `, [scorePercent, totalCorrect, totalQuestions, time_spent, attemptId, user_id], (err) => {
                    if (err) {
                        console.error("Lỗi cập nhật attempt:", err);
                        return res.status(500).json({ success: false });
                    }

                    // Lưu chi tiết đáp án
                    if (attemptAnswers.length > 0) {
                        const values = attemptAnswers.map(a => [
                            a.id, 
                            a.attempt_id, 
                            a.question_id, 
                            a.answer_id, 
                            a.is_correct
                        ]);

                        db.query(`
                            INSERT INTO quiz_attempt_answers 
                            (id, attempt_id, question_id, answer_id, is_correct) 
                            VALUES ?
                        `, [values], (err) => {
                            if (err) console.error("Lỗi lưu attempt_answers:", err);
                        });
                    }

                    res.json({
                        success: true,
                        score: scorePercent.toFixed(2),
                        total_correct: totalCorrect,
                        total_questions: totalQuestions
                    });
                });
            });
        });
    },

    // Lấy kết quả quiz của người dùng
    getUserQuizResults: (req, res) => {
        const { user_id } = req.params;

        if (!user_id) {
            return res.status(400).json({ 
                success: false, 
                message: "Thiếu user_id" 
            });
        }

        const query = `
            SELECT 
                qa.id as attempt_id,
                qa.quiz_id,
                q.title as quiz_title,
                qa.attempt_number,
                qa.score,
                qa.total_correct,
                qa.total_questions,
                qa.time_spent,
                qa.completed_at,
                qa.status,
                c.title as course_title
            FROM quiz_attempts qa
            JOIN quizzes q ON qa.quiz_id = q.id
            LEFT JOIN courses c ON q.course_id = c.id
            WHERE qa.user_id = ? AND qa.status = 'completed'
            ORDER BY qa.completed_at DESC
        `;

        db.query(query, [user_id], (err, rows) => {
            if (err) {
                console.error("Lỗi lấy kết quả quiz:", err);
                return res.status(500).json({ 
                    success: false, 
                    message: "Lỗi hệ thống" 
                });
            }

            const results = rows.map(row => ({
                attempt_id: row.attempt_id,
                quiz_id: row.quiz_id,
                quiz_title: row.quiz_title,
                course_title: row.course_title,
                attempt_number: row.attempt_number,
                score: parseFloat(row.score),
                total_correct: row.total_correct,
                total_questions: row.total_questions,
                time_spent: row.time_spent,
                completed_at: row.completed_at,
                status: row.status,
                passed: row.score >= (row.passing_score || 0)
            }));

            res.json({
                success: true,
                data: results
            });
        });
    },

    // Lấy chi tiết một lần làm bài
    getAttemptDetails: (req, res) => {
        const { attemptId } = req.params;

        if (!attemptId) {
            return res.status(400).json({ 
                success: false, 
                message: "Thiếu attemptId" 
            });
        }

        const attemptQuery = `
            SELECT 
                qa.*,
                q.title as quiz_title,
                q.passing_score,
                c.title as course_title
            FROM quiz_attempts qa
            JOIN quizzes q ON qa.quiz_id = q.id
            LEFT JOIN courses c ON q.course_id = c.id
            WHERE qa.id = ?
        `;

        db.query(attemptQuery, [attemptId], (err, attemptRows) => {
            if (err || attemptRows.length === 0) {
                console.error("Lỗi lấy attempt:", err);
                return res.status(404).json({ 
                    success: false, 
                    message: "Không tìm thấy kết quả làm bài" 
                });
            }

            const attempt = attemptRows[0];

            const detailsQuery = `
                SELECT 
                    qq.question_text,
                    qq.points,
                    qaa.is_correct,
                    qa.answer_text as user_answer,
                    (SELECT GROUP_CONCAT(qa2.answer_text SEPARATOR ' | ') 
                     FROM quiz_answers qa2 
                     WHERE qa2.question_id = qq.id AND qa2.is_correct = TRUE) as correct_answer
                FROM quiz_attempt_answers qaa
                JOIN quiz_questions qq ON qaa.question_id = qq.id
                LEFT JOIN quiz_answers qa ON qaa.answer_id = qa.id
                WHERE qaa.attempt_id = ?
                ORDER BY qq.order_index
            `;

            db.query(detailsQuery, [attemptId], (err, detailRows) => {
                if (err) {
                    console.error("Lỗi lấy chi tiết:", err);
                    return res.status(500).json({ success: false });
                }

                res.json({
                    success: true,
                    data: {
                        attempt: {
                            id: attempt.id,
                            quiz_title: attempt.quiz_title,
                            course_title: attempt.course_title,
                            score: parseFloat(attempt.score),
                            total_correct: attempt.total_correct,
                            total_questions: attempt.total_questions,
                            time_spent: attempt.time_spent,
                            completed_at: attempt.completed_at,
                            passed: attempt.score >= attempt.passing_score
                        },
                        details: detailRows.map(row => ({
                            question: row.question_text,
                            points: row.points,
                            user_answer: row.user_answer,
                            correct_answer: row.correct_answer,
                            is_correct: row.is_correct
                        }))
                    }
                });
            });
        });
    }
};