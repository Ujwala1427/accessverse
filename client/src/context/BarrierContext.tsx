import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Barrier, BarrierCategory } from '../types';
import { barrierApi } from '../services/api';
import { useSocket } from './SocketContext';

interface BarrierContextType {
  barriers: Barrier[];
  isLoading: boolean;
  selectedCategory: string;
  selectedStatus: string;
  searchQuery: string;
  focusedBarrier: Barrier | null;
  setFocusedBarrier: (barrier: Barrier | null) => void;
  setSelectedCategory: (cat: string) => void;
  setSelectedStatus: (status: string) => void;
  setSearchQuery: (query: string) => void;
  refreshBarriers: () => Promise<void>;
  verifyBarrier: (id: string, vote: 'confirm' | 'resolved' | 'duplicate', comment?: string) => Promise<void>;
  updateBarrierStatus: (id: string, status: 'active' | 'resolved') => Promise<void>;
}

const BarrierContext = createContext<BarrierContextType | undefined>(undefined);

export const BarrierProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [barriers, setBarriers] = useState<Barrier[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [focusedBarrier, setFocusedBarrier] = useState<Barrier | null>(null);

  const { latestBarrierEvent } = useSocket();

  const fetchBarriers = useCallback(async () => {
    try {
      const data = await barrierApi.getAll({
        status: selectedStatus !== 'all' ? selectedStatus : undefined,
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        search: searchQuery.trim() || undefined,
      });
      setBarriers(data);
    } catch (err) {
      console.error('Error fetching barriers:', err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedStatus, selectedCategory, searchQuery]);

  useEffect(() => {
    fetchBarriers();
  }, [fetchBarriers]);

  // Synchronize real-time events from Socket.IO into barrier state
  useEffect(() => {
    if (!latestBarrierEvent) return;

    if (latestBarrierEvent.type === 'new' && latestBarrierEvent.barrier) {
      setBarriers((prev) => [latestBarrierEvent.barrier!, ...prev.filter((b) => b.id !== latestBarrierEvent.barrier!.id)]);
    } else if (latestBarrierEvent.type === 'updated' && latestBarrierEvent.barrier) {
      setBarriers((prev) =>
        prev.map((b) => (b.id === latestBarrierEvent.barrier!.id ? latestBarrierEvent.barrier! : b))
      );
      if (focusedBarrier?.id === latestBarrierEvent.barrier.id) {
        setFocusedBarrier(latestBarrierEvent.barrier);
      }
    } else if (latestBarrierEvent.type === 'deleted' && latestBarrierEvent.id) {
      setBarriers((prev) => prev.filter((b) => b.id !== latestBarrierEvent.id));
      if (focusedBarrier?.id === latestBarrierEvent.id) {
        setFocusedBarrier(null);
      }
    }
  }, [latestBarrierEvent]);

  const verifyBarrier = async (id: string, vote: 'confirm' | 'resolved' | 'duplicate', comment?: string) => {
    const res = await barrierApi.verify(id, vote, comment);
    if (res.success) {
      setBarriers((prev) => prev.map((b) => (b.id === id ? res.barrier : b)));
    }
  };

  const updateBarrierStatus = async (id: string, status: 'active' | 'resolved') => {
    const updated = await barrierApi.updateStatus(id, status);
    setBarriers((prev) => prev.map((b) => (b.id === id ? updated : b)));
  };

  return (
    <BarrierContext.Provider
      value={{
        barriers,
        isLoading,
        selectedCategory,
        selectedStatus,
        searchQuery,
        focusedBarrier,
        setFocusedBarrier,
        setSelectedCategory,
        setSelectedStatus,
        setSearchQuery,
        refreshBarriers: fetchBarriers,
        verifyBarrier,
        updateBarrierStatus,
      }}
    >
      {children}
    </BarrierContext.Provider>
  );
};

export const useBarriers = () => {
  const context = useContext(BarrierContext);
  if (!context) {
    throw new Error('useBarriers must be used within a BarrierProvider');
  }
  return context;
};

