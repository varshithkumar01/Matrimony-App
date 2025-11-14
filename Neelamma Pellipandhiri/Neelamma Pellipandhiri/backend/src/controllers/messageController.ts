import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/authMiddleware';

// Get all messages for a given conversation
export const getMessagesForConversation = async (req: AuthRequest, res: Response) => {
  const { conversationId } = req.params;
  try {
    const result = await pool.query(
      'SELECT sender_id, message_text as message FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC',
      [conversationId]
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Failed to get messages", error);
    res.status(500).json({ message: 'Server error' });
  }
};