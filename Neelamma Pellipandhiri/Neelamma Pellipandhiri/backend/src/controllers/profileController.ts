import { Request, Response } from 'express';
import pool from '../config/db';

export const getSingleProfile = async (req: Request, res: Response) => {
  const { userId } = req.params;
  try {
    const result = await pool.query('SELECT * FROM profiles WHERE user_id = $1', [userId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Profile not found.' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

export const getProfiles = async (req: Request, res: Response) => {
  const { searchTerm, age, location, education } = req.query;

  let query = 'SELECT * FROM profiles WHERE 1=1';
  const queryParams = [];

  if (searchTerm) {
    queryParams.push(`%${searchTerm}%`);
    query += ` AND (name ILIKE $${queryParams.length} OR location ILIKE $${queryParams.length})`;
  }

  if (age) {
    queryParams.push(age);
    query += ` AND age = $${queryParams.length}`;
  }

  if (location) {
    queryParams.push(location);
    query += ` AND location = $${queryParams.length}`;
  }

  if (education) {
    queryParams.push(`%${education}%`);
    query += ` AND education ILIKE $${queryParams.length}`;
  }

  try {
    const result = await pool.query(query, queryParams);
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};