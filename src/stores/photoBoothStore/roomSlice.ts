// Room Slice - 룸 관리 관련 상태

import { StateCreator } from 'zustand';
import { Participant } from '@/types/photobooth';
import { getRoomConnection, updateCurrentStep, transferHostRole } from '@/store/roomStore';

export interface RoomSlice {
  // 상태
  room: {
    code: string;
    participants: Participant[];
    currentStep: 1 | 2;
    hostId?: string;
  };
  
  // 액션
  setRoomCode: (code: string) => void;
  setCurrentStep: (step: 1 | 2) => void;
  setParticipants: (participants: Participant[]) => void;
  setHostId: (hostId: string) => void;
  
  // 복합 액션
  initializeRoom: (roomCode: string) => void;
  transferHost: (newHostId: string, currentHostId: string) => Promise<boolean>;
  updateStepAsHost: (step: 1 | 2) => void;
}

export const createRoomSlice: StateCreator<
  RoomSlice,
  [],
  [],
  RoomSlice
> = (set, get) => ({
  // 초기 상태
  room: {
    code: '',
    participants: [],
    currentStep: 1,
    hostId: undefined
  },

  // 룸 코드 설정
  setRoomCode: (code: string) => {
    set((state) => ({
      room: { ...state.room, code }
    }));
  },

  // 현재 단계 설정
  setCurrentStep: (step: 1 | 2) => {
    set((state) => ({
      room: { ...state.room, currentStep: step }
    }));
  },

  // 참가자 목록 설정
  setParticipants: (participants: Participant[]) => {
    set((state) => ({
      room: { ...state.room, participants }
    }));
  },

  // 호스트 ID 설정
  setHostId: (hostId: string) => {
    set((state) => ({
      room: { ...state.room, hostId }
    }));
  },

  // 룸 초기화
  initializeRoom: (roomCode: string) => {
    set((state) => ({
      room: {
        ...state.room,
        code: roomCode,
        participants: [],
        currentStep: 1,
        hostId: undefined
      }
    }));
    
    console.log(`룸 ${roomCode} 초기화됨`);
  },

  // 호스트 권한 넘기기
  transferHost: async (newHostId: string, currentHostId: string): Promise<boolean> => {
    const { room } = get();
    
    try {
      const success = transferHostRole(room.code, newHostId, currentHostId);
      
      if (success) {
        // 로컬 상태 업데이트
        const updatedParticipants = room.participants.map(p => ({
          ...p,
          role: p.id === newHostId ? 'host' as const : 
                p.id === currentHostId ? 'participant' as const : p.role
        }));
        
        set((state) => ({
          room: {
            ...state.room,
            participants: updatedParticipants,
            hostId: newHostId
          }
        }));
        
        console.log(`호스트 권한이 ${currentHostId}에서 ${newHostId}로 넘어갔습니다.`);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('호스트 권한 넘기기 실패:', error);
      return false;
    }
  },

  // 호스트로서 단계 업데이트
  updateStepAsHost: (step: 1 | 2) => {
    const { room } = get();
    
    if (room.code) {
      updateCurrentStep(room.code, step);
      set((state) => ({
        room: { ...state.room, currentStep: step }
      }));
      
      console.log(`호스트가 단계를 ${step}으로 변경했습니다.`);
    }
  }
});