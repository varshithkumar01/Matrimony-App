import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import http from 'http';
import { Server } from 'socket.io';
import pool from './config/db';

import authRoutes from './routes/authRoutes';
import profileRoutes from './routes/profileRoutes';
import successStoryRoutes from './routes/successStoryRoutes';
import contactRoutes from './routes/contactRoutes';
import interestRoutes from './routes/interestRoutes';
import conversationRoutes from './routes/conversationRoutes';
import messageRoutes from './routes/messageRoutes';
import likeRoutes from './routes/likeRoutes'; // Import like routes

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "http://localhost:5173", methods: ["GET", "POST", "PUT"] } });

app.use(cors());
app.use(express.json());
app.use((req, res, next) => { req.io = io; next(); });
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/success-stories', successStoryRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/interests', interestRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/likes', likeRoutes); // Use like routes

// Socket.io connection logic
io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);
  socket.on('join_room', (userId) => { socket.join(userId.toString()); console.log(`User ${socket.id} (User ID: ${userId}) joined room ${userId}`); });
  socket.on('send_message', async (data) => {
    try {
      const { senderId, receiverId, message } = data;
      const user1 = Math.min(senderId, receiverId), user2 = Math.max(senderId, receiverId);
      const convoRes = await pool.query('SELECT conversation_id FROM conversations WHERE user1_id = $1 AND user2_id = $2', [user1, user2]);
      if (convoRes.rows.length > 0) {
        const conversationId = convoRes.rows[0].conversation_id;
        await pool.query('INSERT INTO messages (conversation_id, sender_id, receiver_id, message_text) VALUES ($1, $2, $3, $4)', [conversationId, senderId, receiverId, message]);
        io.to(receiverId.toString()).emit('receive_message', { senderId, message });
        io.to(senderId.toString()).emit('receive_message', { senderId, message });
      }
    } catch (error) { console.error("Failed to save or send message:", error); }
  });
  socket.on('send_interest_notification', (data) => { io.to(data.receiverId.toString()).emit('new_interest_request', { message: `${data.senderName} has sent you an interest request!` }); });
  socket.on('disconnect', () => { console.log('User disconnected:', socket.id); });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server with Socket.IO running on port ${PORT}`));

declare global { namespace Express { export interface Request { io: Server; } } }