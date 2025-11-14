import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db';
import { AuthRequest } from '../middleware/authMiddleware'; 

export const register = async (req: Request, res: Response) => {
  const {
    firstName,
    lastName,
    email,
    password,
    phone,
    dateOfBirth,
    gender,
    location,
    education,
    profession,
    height,
    maritalStatus,
    religion,
    motherTongue,
    aboutMe,
  } = req.body;
  const client = await pool.connect();

  try {
    // Start transaction
    await client.query('BEGIN');

    const userExists = await client.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userExists.rows.length > 0) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Insert into users table
    const newUserRes = await client.query(
      `INSERT INTO users (first_name, last_name, email, password, phone, date_of_birth, gender, location, education, profession, height, marital_status, religion, mother_tongue, about_me)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15) RETURNING user_id`,
      [
        firstName, lastName, email, hashedPassword, phone, dateOfBirth, gender, location, education,
        profession, height, maritalStatus, religion, motherTongue, aboutMe,
      ]
    );
    const newUserId = newUserRes.rows[0].user_id;
    const age = new Date().getFullYear() - new Date(dateOfBirth).getFullYear();

    // NOW, ALSO INSERT A CORRESPONDING PROFILE
    await client.query(
      `INSERT INTO profiles (user_id, name, age, location, education, profession, interests)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [newUserId, `${firstName} ${lastName}`, age, location, education, profession, []]
    );

    const token = jwt.sign({ id: newUserId }, process.env.JWT_SECRET as string, {
      expiresIn: '1h',
    });

    // Commit transaction
    await client.query('COMMIT');

    res.status(201).json({
      token,
      user: { id: newUserId, email },
    });
  } catch (error) {
    // Rollback transaction on error
    await client.query('ROLLBACK');
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  } finally {
    client.release();
  }
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  try {
    const user = await pool.query('SELECT * FROM users WHERE email = $1', [email]);

    if (user.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.rows[0].password);

    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.rows[0].user_id }, process.env.JWT_SECRET as string, {
      expiresIn: '1h',
    });

    res.json({
      token,
      user: {
        id: user.rows[0].user_id,
        email: user.rows[0].email,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
export const getMe = async (req: AuthRequest, res: Response) => {
  try {
    // The user object is attached to the request by the 'protect' middleware
    const userId = req.user?.id;
    if (!userId) {
      return res.status(400).json({ message: 'User not found in request' });
    }

    const user = await pool.query(
      'SELECT user_id, first_name, last_name, email FROM users WHERE user_id = $1',
      [userId]
    );

    if (user.rows.length > 0) {
      res.json(user.rows[0]);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};