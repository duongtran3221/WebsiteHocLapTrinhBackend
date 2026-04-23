// Routers/quizRouter.js
import express from 'express';
import quizController from '../Controllers/quizController.js';

const router = express.Router();

router.get('/', (req, res) => {
    quizController.getAllQuizzes((err, quizzes) => {
        if (err) {
            return res.status(500).json({ 
                success: false, 
                message: 'Error fetching quizzes',
                error: err.message 
            });
        }
        res.json({ success: true, data: quizzes });
    });
});

router.get('/:id', (req, res) => {
    const quizId = req.params.id;
    quizController.getQuizById(quizId, (err, quiz) => {
        if (err) {
            return res.status(500).json({ 
                success: false, 
                message: 'Error fetching quiz',
                error: err.message 
            });
        }
        if (!quiz) {
            return res.status(404).json({ 
                success: false, 
                message: 'Quiz not found' 
            });
        }
        res.json({ success: true, data: quiz });
    });
});

router.get('/:id/full', (req, res) => {
    const quizId = req.params.id;
    quizController.getQuizFullDetails(quizId, (err, quizData) => {
        if (err) {
            return res.status(500).json({ 
                success: false, 
                message: 'Error fetching quiz details',
                error: err.message 
            });
        }
        if (!quizData.quiz) {
            return res.status(404).json({ 
                success: false, 
                message: 'Quiz not found' 
            });
        }
        res.json({ success: true, data: quizData });
    });
});

// NEW: Get quizzes by course ID
router.get('/course/:courseId', (req, res) => {
    const courseId = req.params.courseId;
    quizController.getQuizzesByCourse(courseId, (err, quizzes) => {
        if (err) {
            return res.status(500).json({ 
                success: false, 
                message: 'Error fetching quizzes by course',
                error: err.message 
            });
        }
        res.json({ 
            success: true, 
            count: quizzes.length,
            data: quizzes 
        });
    });
});

router.post('/', (req, res) => {
    const quizData = req.body;
    quizController.saveQuiz(quizData, (err, savedQuiz) => {
        if (err) {
            return res.status(500).json({ 
                success: false, 
                message: 'Error saving quiz',
                error: err.message 
            });
        }
        res.json({ 
            success: true, 
            message: 'Quiz saved successfully',
            data: savedQuiz 
        });
    });
});

router.put('/:id', (req, res) => {
    const quizId = req.params.id;
    const quizData = { ...req.body, id: quizId };
    quizController.saveQuiz(quizData, (err, savedQuiz) => {
        if (err) {
            return res.status(500).json({ 
                success: false, 
                message: 'Error updating quiz',
                error: err.message 
            });
        }
        res.json({ 
            success: true, 
            message: 'Quiz updated successfully',
            data: savedQuiz 
        });
    });
});

router.delete('/:id', (req, res) => {
    const quizId = req.params.id;
    quizController.deleteQuiz(quizId, (err, result) => {
        if (err) {
            return res.status(500).json({ 
                success: false, 
                message: 'Error deleting quiz',
                error: err.message 
            });
        }
        res.json({ 
            success: true, 
            message: 'Quiz deleted successfully',
            data: result 
        });
    });
});

// Question routes
router.get('/:quizId/questions', (req, res) => {
    const quizId = req.params.quizId;
    quizController.getQuestionsByQuiz(quizId, (err, questions) => {
        if (err) {
            return res.status(500).json({ 
                success: false, 
                message: 'Error fetching questions',
                error: err.message 
            });
        }
        res.json({ success: true, data: questions });
    });
});

router.post('/questions', (req, res) => {
    const questionData = req.body;
    quizController.saveQuestion(questionData, (err, savedQuestion) => {
        if (err) {
            return res.status(500).json({ 
                success: false, 
                message: 'Error saving question',
                error: err.message 
            });
        }
        res.json({ 
            success: true, 
            message: 'Question saved successfully',
            data: savedQuestion 
        });
    });
});

router.put('/questions/:questionId', (req, res) => {
    const questionId = req.params.questionId;
    const questionData = { ...req.body, id: questionId };
    quizController.saveQuestion(questionData, (err, savedQuestion) => {
        if (err) {
            return res.status(500).json({ 
                success: false, 
                message: 'Error updating question',
                error: err.message 
            });
        }
        res.json({ 
            success: true, 
            message: 'Question updated successfully',
            data: savedQuestion 
        });
    });
});

router.delete('/questions/:questionId', (req, res) => {
    const questionId = req.params.questionId;
    quizController.deleteQuestion(questionId, (err, result) => {
        if (err) {
            return res.status(500).json({ 
                success: false, 
                message: 'Error deleting question',
                error: err.message 
            });
        }
        res.json({ 
            success: true, 
            message: 'Question deleted successfully',
            data: result 
        });
    });
});

// Answer routes
router.get('/questions/:questionId/answers', (req, res) => {
    const questionId = req.params.questionId;
    quizController.getAnswersByQuestion(questionId, (err, answers) => {
        if (err) {
            return res.status(500).json({ 
                success: false, 
                message: 'Error fetching answers',
                error: err.message 
            });
        }
        res.json({ success: true, data: answers });
    });
});

router.post('/questions/:questionId/answers', (req, res) => {
    const answerData = { ...req.body, question_id: req.params.questionId };
    quizController.saveAnswer(answerData, (err, savedAnswer) => {
        if (err) {
            return res.status(500).json({ 
                success: false, 
                message: 'Error saving answer',
                error: err.message 
            });
        }
        res.json({ 
            success: true, 
            message: 'Answer saved successfully',
            data: savedAnswer 
        });
    });
});

router.post('/questions/:questionId/answers/bulk', (req, res) => {
    const answers = req.body.map(answer => ({
        ...answer,
        question_id: req.params.questionId
    }));
    
    quizController.saveMultipleAnswers(answers, (err, savedAnswers) => {
        if (err) {
            return res.status(500).json({ 
                success: false, 
                message: 'Error saving answers',
                error: err 
            });
        }
        res.json({ 
            success: true, 
            message: 'Answers saved successfully',
            data: savedAnswers 
        });
    });
});

router.delete('/questions/:questionId/answers', (req, res) => {
    const questionId = req.params.questionId;
    quizController.deleteAnswersByQuestion(questionId, (err, result) => {
        if (err) {
            return res.status(500).json({ 
                success: false, 
                message: 'Error deleting answers',
                error: err.message 
            });
        }
        res.json({ 
            success: true, 
            message: 'Answers deleted successfully',
            data: result 
        });
    });
});

export default router;