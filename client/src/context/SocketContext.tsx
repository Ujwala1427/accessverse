import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { Barrier } from '../types';

interface RealtimeAlert {
  id: string;
  type: 'new' | 'updated' | 'resolved' | 'route_affected';
  barrier: Barrier;
  message: string;
  timestamp: number;
}

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  alerts: RealtimeAlert[];
  dismissAlert: (id: string) => void;
  latestBarrierEvent: { type: 'new' | 'updated' | 'deleted'; barrier?: Barrier; id?: string } | null;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [alerts, setAlerts] = useState<RealtimeAlert[]>([]);
  const [latestBarrierEvent, setLatestBarrierEvent] = useState<{
    type: 'new' | 'updated' | 'deleted';
    barrier?: Barrier;
    id?: string;
  } | null>(null);

  useEffect(() => {
    // Connect to server (using current origin proxy or port 5000)
    const newSocket = io({
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
    });

    newSocket.on('connect', () => {
      console.log('[Socket.IO] Connected to real-time server');
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('[Socket.IO] Disconnected from real-time server');
      setIsConnected(false);
    });

    // Listen to new barrier reports broadcasted across all users
    newSocket.on('barrier:new', (barrier: Barrier) => {
      setLatestBarrierEvent({ type: 'new', barrier });
      addAlert({
        id: `alert-${Date.now()}-${barrier.id}`,
        type: 'new',
        barrier,
        message: `New Barrier Reported: ${barrier.category} at ${barrier.address || 'near route'} by ${barrier.userName}.`,
        timestamp: Date.now(),
      });
    });

    // Listen to barrier updates (verification votes, status resolved, etc.)
    newSocket.on('barrier:updated', (barrier: Barrier) => {
      setLatestBarrierEvent({ type: 'updated', barrier });
      if (barrier.status === 'resolved') {
        addAlert({
          id: `alert-res-${Date.now()}-${barrier.id}`,
          type: 'resolved',
          barrier,
          message: `Obstacle Resolved: ${barrier.category} has been cleared and marked safe!`,
          timestamp: Date.now(),
        });
      }
    });

    newSocket.on('barrier:deleted', (data: { id: string }) => {
      setLatestBarrierEvent({ type: 'deleted', id: data.id });
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, []);

  const addAlert = (alert: RealtimeAlert) => {
    setAlerts((prev) => [alert, ...prev.slice(0, 4)]);
    // Auto dismiss after 7 seconds
    setTimeout(() => {
      dismissAlert(alert.id);
    }, 7000);
  };

  const dismissAlert = (id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        alerts,
        dismissAlert,
        latestBarrierEvent,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

