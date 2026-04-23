// Controllers/quizController.js
import db from "../Storage/db.js";

const quizController = {
    // Get all quizzes
    getAllQuizzes: (callback) => {
        db.query('CALL sp_get_quizzes()', [], (err, results) => {
            if (err) {
                console.error('Error getting quizzes:', err);
                return callback(err, null);
            }
            callback(null, results[0]);
        });
    },

    // Get quiz by ID
    getQuizById: (quizId, callback) => {
        db.query('CALL sp_get_quiz_by_id(?)', [quizId], (err, results) => {
            if (err) {
                console.error('Error getting quiz:', err);
                return callback(err, null);
            }
            callback(null, results[0][0]);
        });
    },

    // Get quiz with full details (questions & answers)
    getQuizFullDetails: (quizId, callback) => {
        db.query('CALL sp_get_quiz_full_details(?)', [quizId], (err, results) => {
            if (err) {
                console.error('Error getting quiz details:', err);
                return callback(err, null);
            }

            const quizData = {
                quiz: results[0][0],
                questions: results[1],
                answers: results[2]
            };

            callback(null, quizData);
        });
    },

    // Trong getQuizzesByCourse
    getQuizzesByCourse: (courseId, callback) => {
        const query = `
    SELECT 
      q.id,
      q.title,
      q.time_limit,
      q.passing_score,
      q.created_at,
      COALESCE(COUNT(qq.id), 0) AS total_questions
    FROM quizzes q
    LEFT JOIN quiz_questions qq ON qq.quiz_id = q.id
    WHERE q.course_id = ?
      AND q.is_active = TRUE
    GROUP BY q.id, q.title, q.time_limit, q.passing_score, q.created_at
    ORDER BY q.created_at DESC;
  `;

        db.query(query, [courseId], (err, rows) => {
            if (err) {
                console.error('Error getting quizzes by course:', err);
                return callback(err, null);
            }

            const quizzes = rows.map(row => ({
                id: row.id,
                title: row.title,
                total_questions: Number(row.total_questions),
                time_limit: row.time_limit ? Math.floor(row.time_limit / 60) : null, // QUY ĐỔI GIÂY → PHÚT
                passing_score: Number(row.passing_score),
                created_at: row.created_at.toISOString()
            }));

            callback(null, quizzes);
        });
    },

    // Create or update quiz
    saveQuiz: (quizData, callback) => {
        const {
            id,
            course_id,
            lesson_id,
            title,
            time_limit,
            passing_score,
            max_attempts,
            is_active
        } = quizData;

        db.query('CALL sp_save_quiz(?, ?, ?, ?, ?, ?, ?, ?)',
            [id, course_id, lesson_id, title, time_limit, passing_score, max_attempts, is_active],
            (err, results) => {
                if (err) {
                    console.error('Error saving quiz:', err);
                    return callback(err, null);
                }
                callback(null, results[0][0]);
            }
        );
    },

    // Delete quiz
    deleteQuiz: (quizId, callback) => {
        db.query('CALL sp_delete_quiz(?)', [quizId], (err, results) => {
            if (err) {
                console.error('Error deleting quiz:', err);
                return callback(err, null);
            }
            callback(null, { message: 'Quiz deleted successfully', deletedId: quizId });
        });
    },

    // Question management
    getQuestionsByQuiz: (quizId, callback) => {
        db.query('CALL sp_get_questions_by_quiz(?)', [quizId], (err, results) => {
            if (err) {
                console.error('Error getting questions:', err);
                return callback(err, null);
            }
            callback(null, results[0]);
        });
    },

    saveQuestion: (questionData, callback) => {
        const {
            id,
            quiz_id,
            question_text,
            question_type,
            explanation,
            points,
            order_index
        } = questionData;

        db.query('CALL sp_save_question(?, ?, ?, ?, ?, ?, ?)',
            [id, quiz_id, question_text, question_type, explanation, points, order_index],
            (err, results) => {
                if (err) {
                    console.error('Error saving question:', err);
                    return callback(err, null);
                }
                callback(null, results[0][0]);
            }
        );
    },

    deleteQuestion: (questionId, callback) => {
        db.query('CALL sp_delete_question(?)', [questionId], (err, results) => {
            if (err) {
                console.error('Error deleting question:', err);
                return callback(err, null);
            }
            callback(null, { message: 'Question deleted successfully', deletedId: questionId });
        });
    },

    // Answer management
    getAnswersByQuestion: (questionId, callback) => {
        db.query('CALL sp_get_answers_by_question(?)', [questionId], (err, results) => {
            if (err) {
                console.error('Error getting answers:', err);
                return callback(err, null);
            }
            callback(null, results[0]);
        });
    },

    saveAnswer: (answerData, callback) => {
        const {
            id,
            question_id,
            answer_text,
            is_correct,
            order_index
        } = answerData;

        db.query('CALL sp_save_answer(?, ?, ?, ?, ?)',
            [id, question_id, answer_text, is_correct, order_index],
            (err, results) => {
                if (err) {
                    console.error('Error saving answer:', err);
                    return callback(err, null);
                }
                callback(null, results[0][0]);
            }
        );
    },

    saveMultipleAnswers: (answers, callback) => {
        if (!answers || answers.length === 0) {
            return callback(null, []);
        }

        let completed = 0;
        const results = [];
        const errors = [];

        answers.forEach((answer, index) => {
            quizController.saveAnswer(answer, (err, result) => {
                if (err) {
                    errors.push({ index, error: err });
                } else {
                    results.push(result);
                }

                completed++;
                if (completed === answers.length) {
                    if (errors.length > 0) {
                        callback(errors, results);
                    } else {
                        callback(null, results);
                    }
                }
            });
        });
    },

    deleteAnswersByQuestion: (questionId, callback) => {
        db.query('CALL sp_delete_answers_by_question(?)', [questionId], (err, results) => {
            if (err) {
                console.error('Error deleting answers:', err);
                return callback(err, null);
            }
            callback(null, { message: 'Answers deleted successfully', questionId });
        });
    }
};

// Export as default
export default quizController;