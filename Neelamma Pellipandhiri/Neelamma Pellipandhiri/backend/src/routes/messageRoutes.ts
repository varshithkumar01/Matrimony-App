import { Router } from 'express';
import { protect } from '../middleware/authMiddleware';
import { getMessagesForConversation } from '../controllers/messageController';

const router = Router();

router.use(protect);

router.get('/:conversationId', getMessagesForConversation);

export default router;