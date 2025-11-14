import React, { useState, useEffect, useRef } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { Send, ArrowLeft } from 'lucide-react';
import axios from 'axios';

interface Message {
  senderId?: number; // sender_id from db is renamed to senderId
  sender_id?: number;
  message: string;
}

interface ChatBoxProps {
  conversationId: number;
  targetUser: {
    id: number;
    name: string;
  };
  onBack: () => void;
}

const ChatBox = ({ conversationId, targetUser, onBack }: ChatBoxProps) => {
  const { socket } = useSocket();
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<null | HTMLDivElement>(null);

  // --- EFFECT TO LOAD CHAT HISTORY ---
  useEffect(() => {
    const fetchMessages = async () => {
      const token = localStorage.getItem('token');
      try {
        const res = await axios.get(`http://localhost:5000/api/messages/${conversationId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        // Map sender_id to senderId for consistency
        const historicalMessages = res.data.map((msg: any) => ({
          senderId: msg.sender_id,
          message: msg.message,
        }));
        setMessages(historicalMessages);
      } catch (error) {
        console.error("Failed to fetch chat history", error);
      }
    };
    fetchMessages();
  }, [conversationId]);

  // Effect to listen for new incoming messages
  useEffect(() => {
    if (socket) {
      const messageListener = (data: Message) => {
        // Here senderId comes directly from the socket event
        setMessages(prev => [...prev, data]);
      };
      socket.on('receive_message', messageListener);
      return () => {
        socket.off('receive_message', messageListener);
      };
    }
  }, [socket]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim() && socket && user) {
      const messageData = {
        senderId: user.user_id,
        receiverId: targetUser.id,
        message: newMessage,
      };
      socket.emit('send_message', messageData);
      setNewMessage('');
    }
  };

  return (
    <div className="flex flex-col h-[70vh] md:h-[65vh]">
      <div className="flex items-center p-3 border-b bg-gray-50">
        <button onClick={onBack} className="p-2 hover:bg-gray-200 rounded-full mr-2"><ArrowLeft size={20}/></button>
        <h3 className="text-lg font-bold text-gray-800">{targetUser.name}</h3>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-100">
        {messages.map((msg, index) => (
          <div key={index} className={`flex ${msg.senderId === user?.user_id ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-xs lg:max-w-md p-3 rounded-2xl shadow ${msg.senderId === user?.user_id ? 'bg-rose-500 text-white rounded-br-none' : 'bg-white text-gray-800 rounded-bl-none'}`}>
              <p>{msg.message}</p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <form onSubmit={handleSendMessage} className="p-3 border-t flex items-center bg-white">
        <input type="text" value={newMessage} onChange={e => setNewMessage(e.target.value)} placeholder="Type a message..." className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:ring-2 focus:ring-rose-500 focus:border-transparent"/>
        <button type="submit" className="ml-3 p-3 bg-rose-500 text-white rounded-full hover:bg-rose-600 transition-colors">
          <Send size={20}/>
        </button>
      </form>
    </div>
  );
};

export default ChatBox;