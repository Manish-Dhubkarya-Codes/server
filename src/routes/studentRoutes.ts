import { Router } from 'express';
import {
  loginStudent,
  registerStudent,
  getAllStudents,
  updateStudent,
  deleteStudent,
} from '../controllers/studentController';

const router = Router();

// Auth
router.post('/login', loginStudent);

// CRUD
router.post('/register', registerStudent);
router.get('/students', getAllStudents);
router.put('/student/:id', updateStudent);
router.delete('/student/:id', deleteStudent);

export default router;
