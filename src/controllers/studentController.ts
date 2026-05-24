import { Request, Response } from 'express';
import Student from '../models/Student';
import { encryptLevel2, decryptLevel2 } from '../utils/crypto';

// ─── Types ───────────────────────────────────────────────────────────────────

interface RegisterBody {
  // All fields encrypted with Level 1 by frontend
  fullName: string;
  email: string;
  phoneNumber: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  courseEnrolled: string;
  password: string;
  // SHA-256 hashes for auth (not reversible, sent separately by frontend)
  emailHash: string;
  passwordHash: string;
}

interface LoginBody {
  emailHash: string;
  passwordHash: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Apply Level 2 encryption to all data fields (Level 1 already applied by frontend)
 */
const applyLevel2Encryption = (data: Omit<RegisterBody, 'emailHash' | 'passwordHash'>) => {
  return {
    fullName: encryptLevel2(data.fullName),
    email: encryptLevel2(data.email),
    phoneNumber: encryptLevel2(data.phoneNumber),
    dateOfBirth: encryptLevel2(data.dateOfBirth),
    gender: encryptLevel2(data.gender),
    address: encryptLevel2(data.address),
    courseEnrolled: encryptLevel2(data.courseEnrolled),
    password: encryptLevel2(data.password),
  };
};

/**
 * Remove Level 2 encryption from all data fields
 * Returns Level 1 encrypted data (still encrypted) to send to frontend
 */
const removeLevel2Encryption = (student: any) => {
  return {
    _id: student._id,
    fullName: decryptLevel2(student.fullName),
    email: decryptLevel2(student.email),
    phoneNumber: decryptLevel2(student.phoneNumber),
    dateOfBirth: decryptLevel2(student.dateOfBirth),
    gender: decryptLevel2(student.gender),
    address: decryptLevel2(student.address),
    courseEnrolled: decryptLevel2(student.courseEnrolled),
    password: decryptLevel2(student.password),
    createdAt: student.createdAt,
    updatedAt: student.updatedAt,
  };
};

// ─── Controllers ─────────────────────────────────────────────────────────────

/**
 * POST /api/login
 * Validates email + password hashes against stored records
 */
export const loginStudent = async (req: Request, res: Response): Promise<void> => {
  try {
    const { emailHash, passwordHash } = req.body as LoginBody;

    if (!emailHash || !passwordHash) {
      res.status(400).json({ success: false, message: 'Email and password are required' });
      return;
    }

    const student = await Student.findOne({ emailHash });
    if (!student) {
      res.status(401).json({ success: false, message: 'Invalid email or password' });
      return;
    }

    if (student.passwordHash !== passwordHash) {
      res.status(401).json({ success: false, message: 'Invalid email or password' });
      return;
    }

    // Return Level1-encrypted data (backend strips Level2)
    const decryptedStudent = removeLevel2Encryption(student);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: decryptedStudent,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * POST /api/register
 * Receives Level1-encrypted data from frontend
 * Applies Level2 encryption and stores double-encrypted data in MongoDB
 */
export const registerStudent = async (req: Request, res: Response): Promise<void> => {
  try {
    const body = req.body as RegisterBody;
    const {
      fullName, email, phoneNumber, dateOfBirth,
      gender, address, courseEnrolled, password,
      emailHash, passwordHash,
    } = body;

    // Validate required fields
    if (!fullName || !email || !phoneNumber || !dateOfBirth ||
        !gender || !address || !courseEnrolled || !password ||
        !emailHash || !passwordHash) {
      res.status(400).json({ success: false, message: 'All fields are required' });
      return;
    }

    // Check duplicate email
    const existing = await Student.findOne({ emailHash });
    if (existing) {
      res.status(409).json({ success: false, message: 'Student with this email already exists' });
      return;
    }

    // Apply Level2 encryption on top of Level1-encrypted data
    const doubleEncrypted = applyLevel2Encryption({
      fullName, email, phoneNumber, dateOfBirth,
      gender, address, courseEnrolled, password,
    });

    const student = new Student({
      ...doubleEncrypted,
      emailHash,
      passwordHash,
    });

    await student.save();

    res.status(201).json({
      success: true,
      message: 'Student registered successfully',
      data: { _id: student._id },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * GET /api/students
 * Fetches all students, strips Level2 encryption, returns Level1-encrypted data
 * Frontend is responsible for decrypting Level1
 */
export const getAllStudents = async (_req: Request, res: Response): Promise<void> => {
  try {
    const students = await Student.find().sort({ createdAt: -1 });

    const decryptedStudents = students.map(removeLevel2Encryption);

    res.status(200).json({
      success: true,
      data: decryptedStudents,
    });
  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * PUT /api/student/:id
 * Updates a student — receives new Level1-encrypted data, applies Level2
 */
export const updateStudent = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const body = req.body as RegisterBody;
    const {
      fullName, email, phoneNumber, dateOfBirth,
      gender, address, courseEnrolled, password,
      emailHash, passwordHash,
    } = body;

    const student = await Student.findById(id);
    if (!student) {
      res.status(404).json({ success: false, message: 'Student not found' });
      return;
    }

    // Check if email is being changed to one that already exists
    if (emailHash !== student.emailHash) {
      const existing = await Student.findOne({ emailHash, _id: { $ne: id } });
      if (existing) {
        res.status(409).json({ success: false, message: 'Email already in use by another student' });
        return;
      }
    }

    // Re-apply Level2 encryption on updated Level1-encrypted data
    const doubleEncrypted = applyLevel2Encryption({
      fullName, email, phoneNumber, dateOfBirth,
      gender, address, courseEnrolled, password,
    });

    const updated = await Student.findByIdAndUpdate(
      id,
      { ...doubleEncrypted, emailHash, passwordHash },
      { new: true }
    );

    if (!updated) {
      res.status(404).json({ success: false, message: 'Student not found' });
      return;
    }

    const decryptedStudent = removeLevel2Encryption(updated);

    res.status(200).json({
      success: true,
      message: 'Student updated successfully',
      data: decryptedStudent,
    });
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * DELETE /api/student/:id
 */
export const deleteStudent = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const student = await Student.findByIdAndDelete(id);

    if (!student) {
      res.status(404).json({ success: false, message: 'Student not found' });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Student deleted successfully',
    });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
