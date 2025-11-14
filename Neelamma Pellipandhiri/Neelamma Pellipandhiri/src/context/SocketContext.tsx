import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import io, { Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';

interface SocketContextType {
  socket: Socket | null;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }: { children: ReactNode }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      // Establish connection when user logs in
      const newSocket = io('http://localhost:5000');
      setSocket(newSocket);

      // Join a personal room for notifications
      newSocket.emit('join_room', user.user_id);

      // Listen for notifications
      newSocket.on('new_interest_request', (data) => {
          alert(data.message); // Simple alert for now
      });

      newSocket.on('interest_response', (data) => {
          alert(data.message); // Simple alert for now
      });

      // Cleanup on logout
      return () => {
        newSocket.close();
      };
    } else {
      // If there's no user, disconnect
      if (socket) {
        socket.close();
        setSocket(null);
      }
    }
  }, [user]);

  return (
    <SocketContext.Provider value={{ socket }}>
      {children}
    </SocketContext.Provider>
  );
};