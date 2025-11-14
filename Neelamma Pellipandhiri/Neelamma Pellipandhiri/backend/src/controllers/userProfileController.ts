import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/authMiddleware';

// --- NEW FUNCTION TO GET LOGGED-IN USER'S PROFILE ---
export const getMyProfile = async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id;
    try {
        const result = await pool.query(
            'SELECT * FROM profiles WHERE user_id = $1',
            [userId]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Profile not found for this user.' });
        }
        res.status(200).json(result.rows[0]);
    } catch (error) {
        console.error("Failed to get user profile", error);
        res.status(500).json({ message: 'Server Error' });
    }
};


// Existing uploadProfilePicture function remains the same
export const uploadProfilePicture = async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;

  if (!req.file) {
    return res.status(400).json({ message: 'Please upload a file' });
  }

  const imagePath = req.file.path.replace(/\\/g, "/");

  try {
    const result = await pool.query(
      'UPDATE profiles SET image = $1 WHERE user_id = $2 RETURNING *',
      [imagePath, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    res.status(200).json({
      message: 'Image uploaded successfully',
      profile: result.rows[0],
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while updating profile' });
  }
};

// Existing updateProfileInterests function remains the same
export const updateProfileInterests = async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { interests } = req.body;

  if (!Array.isArray(interests)) {
    return res.status(400).json({ message: 'Interests must be an array of strings.' });
  }

  try {
    const result = await pool.query(
      'UPDATE profiles SET interests = $1 WHERE user_id = $2 RETURNING *',
      [interests, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    res.status(200).json({
      message: 'Interests updated successfully',
      profile: result.rows[0],
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while updating interests' });
  }
};