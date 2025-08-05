// Room Slice - 룸 관리 (Document 전용)

import { StateCreator } from 'zustand';
import { PhotoboothState, PhotoboothActions } from '../index';
import { Participant } from '@/types/photobooth';

// RoomSlice 상태 인터페이스
export interface RoomSlice {
  room: {
    // Document 데이터 (영속성)
    info: {
      code: string;
      hostId: string;
      currentStep: 1 | 2;
      createdAt: number;
      isActive: boolean;
    };
    
    participants: Participant[];
    
    // 룸 설정
    settings: {
      maxParticipants: number;
      allowGuestJoin: boolean;
      isPrivate: boolean;
    };
    
    // 룸 통계
    stats: {
      totalJoined: number;
      currentOnline: number;
      sessionsCompleted: number;
    };
  };
}

// RoomSlice 액션 인터페이스
export interface RoomSliceActions {
  // 룸 정보 관리
  setRoomInfo: (info: Partial<RoomSlice['room']['info']>) => void;
  setCurrentStep: (step: 1 | 2) => void;
  setHostId: (hostId: string) => void;
  
  // 참가자 관리  
  addParticipant: (participant: Participant) => void;
  removeParticipant: (participantId: string) => void;
  updateParticipant: (participantId: string, updates: Partial<Participant>) => void;
  setParticipants: (participants: Participant[]) => void;
  
  // 호스트 권한 관리
  transferHost: (newHostId: string, currentHostId: string) => Promise<boolean>;
  isHost: (userId: string) => boolean;
  getCurrentHost: () => Participant | null;
  
  // 룸 설정
  updateRoomSettings: (settings: Partial<RoomSlice['room']['settings']>) => void;
  
  // 룸 통계
  updateStats: (stats: Partial<RoomSlice['room']['stats']>) => void;
  incrementSessionsCompleted: () => void;
  
  // 동기화
  syncRoomData: () => void;
  subscribeToRoomChanges: () => void;
  
  // 룸 상태 확인
  isRoomActive: () => boolean;
  canJoinRoom: () => boolean;
  getParticipantCount: () => number;
}

// RoomSlice 생성 함수
export const createRoomSlice: StateCreator<
  PhotoboothState & PhotoboothActions & RoomSlice & RoomSliceActions,
  [],
  [],
  RoomSlice & RoomSliceActions
> = (set, get) => ({
  // 초기 상태
  room: {
    info: {
      code: '',
      hostId: '',
      currentStep: 1,
      createdAt: 0,
      isActive: true
    },
    participants: [],
    settings: {
      maxParticipants: 10,
      allowGuestJoin: true,
      isPrivate: false
    },
    stats: {
      totalJoined: 0,
      currentOnline: 0,
      sessionsCompleted: 0
    }
  },

  // 룸 정보 관리
  setRoomInfo: (info) => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document에 저장
    Object.entries(info).forEach(([key, value]) => {
      connection.maps.room.set(key, value);
    });

    // 로컬 상태 업데이트
    set((state) => ({
      room: {
        ...state.room,
        info: {
          ...state.room.info,
          ...info
        }
      }
    }));

    console.log('룸 정보 업데이트:', info);
  },

  setCurrentStep: (step: 1 | 2) => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document에 저장
    connection.maps.room.set('currentStep', step);

    // 로컬 상태 업데이트
    set((state) => ({
      room: {
        ...state.room,
        info: {
          ...state.room.info,
          currentStep: step
        }
      }
    }));

    console.log(`룸 단계 변경: ${step}`);
  },

  setHostId: (hostId: string) => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document에 저장
    connection.maps.room.set('hostId', hostId);

    // 로컬 상태 업데이트
    set((state) => ({
      room: {
        ...state.room,
        info: {
          ...state.room.info,
          hostId
        }
      }
    }));

    console.log(`룸 호스트 변경: ${hostId}`);
  },

  // 참가자 관리
  addParticipant: (participant: Participant) => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document에 저장
    const participantsMap = connection.maps.room.get('participants') || new Map();
    participantsMap.set(participant.id, participant);
    connection.maps.room.set('participants', participantsMap);

    // 로컬 상태 업데이트
    set((state) => ({
      room: {
        ...state.room,
        participants: [...state.room.participants.filter(p => p.id !== participant.id), participant],
        stats: {
          ...state.room.stats,
          totalJoined: state.room.stats.totalJoined + 1,
          currentOnline: state.room.participants.length + 1
        }
      }
    }));

    console.log(`참가자 추가: ${participant.name} (${participant.id})`);
  },

  removeParticipant: (participantId: string) => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document에서 제거
    const participantsMap = connection.maps.room.get('participants') || new Map();
    participantsMap.delete(participantId);
    connection.maps.room.set('participants', participantsMap);

    // 로컬 상태 업데이트
    set((state) => {
      const newParticipants = state.room.participants.filter(p => p.id !== participantId);
      return {
        room: {
          ...state.room,
          participants: newParticipants,
          stats: {
            ...state.room.stats,
            currentOnline: newParticipants.length
          }
        }
      };
    });

    console.log(`참가자 제거: ${participantId}`);
  },

  updateParticipant: (participantId: string, updates: Partial<Participant>) => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document에서 업데이트
    const participantsMap = connection.maps.room.get('participants') || new Map();
    const existingParticipant = participantsMap.get(participantId);
    
    if (existingParticipant) {
      const updatedParticipant = { ...existingParticipant, ...updates };
      participantsMap.set(participantId, updatedParticipant);
      connection.maps.room.set('participants', participantsMap);

      // 로컬 상태 업데이트
      set((state) => ({
        room: {
          ...state.room,
          participants: state.room.participants.map(p => 
            p.id === participantId 
              ? { ...p, ...updates }
              : p
          )
        }
      }));

      console.log(`참가자 업데이트: ${participantId}`, updates);
    }
  },

  setParticipants: (participants: Participant[]) => {
    set((state) => ({
      room: {
        ...state.room,
        participants,
        stats: {
          ...state.room.stats,
          currentOnline: participants.length
        }
      }
    }));
  },

  // 호스트 권한 관리
  transferHost: async (newHostId: string, currentHostId: string): Promise<boolean> => {
    const { room, updateParticipant, setHostId } = get();
    
    // 유효성 검사
    const currentHost = room.participants.find(p => p.id === currentHostId && p.role === 'host');
    const newHost = room.participants.find(p => p.id === newHostId);
    
    if (!currentHost || !newHost) {
      console.error('호스트 권한 넘기기 실패: 사용자를 찾을 수 없음');
      return false;
    }

    if (currentHostId === newHostId) {
      console.error('자기 자신에게는 호스트 권한을 넘길 수 없음');
      return false;
    }

    try {
      // 기존 호스트를 참가자로 변경
      updateParticipant(currentHostId, { role: 'participant' });
      
      // 새 호스트로 설정
      updateParticipant(newHostId, { role: 'host' });
      
      // 룸 호스트 ID 업데이트
      setHostId(newHostId);

      console.log(`호스트 권한 넘김: ${currentHost.name} → ${newHost.name}`);
      return true;

    } catch (error) {
      console.error('호스트 권한 넘기기 오류:', error);
      return false;
    }
  },

  isHost: (userId: string): boolean => {
    const { room } = get();
    return room.info.hostId === userId;
  },

  getCurrentHost: (): Participant | null => {
    const { room } = get();
    return room.participants.find(p => p.role === 'host') || null;
  },

  // 룸 설정
  updateRoomSettings: (settings) => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document에 저장
    Object.entries(settings).forEach(([key, value]) => {
      connection.maps.room.set(`setting_${key}`, value);
    });

    // 로컬 상태 업데이트
    set((state) => ({
      room: {
        ...state.room,
        settings: {
          ...state.room.settings,
          ...settings
        }
      }
    }));

    console.log('룸 설정 업데이트:', settings);
  },

  // 룸 통계
  updateStats: (stats) => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document에 저장
    Object.entries(stats).forEach(([key, value]) => {
      connection.maps.room.set(`stat_${key}`, value);
    });

    // 로컬 상태 업데이트
    set((state) => ({
      room: {
        ...state.room,
        stats: {
          ...state.room.stats,
          ...stats
        }
      }
    }));
  },

  incrementSessionsCompleted: () => {
    const { room, updateStats } = get();
    updateStats({
      sessionsCompleted: room.stats.sessionsCompleted + 1
    });

    console.log(`세션 완료 카운트 증가: ${room.stats.sessionsCompleted + 1}`);
  },

  // 동기화
  syncRoomData: () => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document에서 룸 정보 동기화
    const code = connection.maps.room.get('code') || '';
    const hostId = connection.maps.room.get('hostId') || '';
    const currentStep = connection.maps.room.get('currentStep') || 1;
    const createdAt = connection.maps.room.get('createdAt') || Date.now();
    const isActive = connection.maps.room.get('isActive') !== false;

    // 참가자 동기화
    const participantsMap = connection.maps.room.get('participants') || new Map();
    const participants = Array.from(participantsMap.values()) as Participant[];

    // 설정 동기화
    const maxParticipants = connection.maps.room.get('setting_maxParticipants') || 10;
    const allowGuestJoin = connection.maps.room.get('setting_allowGuestJoin') !== false;
    const isPrivate = connection.maps.room.get('setting_isPrivate') === true;

    // 통계 동기화
    const totalJoined = connection.maps.room.get('stat_totalJoined') || 0;
    const sessionsCompleted = connection.maps.room.get('stat_sessionsCompleted') || 0;

    set((state) => ({
      room: {
        info: {
          code,
          hostId,
          currentStep,
          createdAt,
          isActive
        },
        participants,
        settings: {
          maxParticipants,
          allowGuestJoin,
          isPrivate
        },
        stats: {
          totalJoined,
          currentOnline: participants.length,
          sessionsCompleted
        }
      }
    }));

    console.log(`룸 데이터 동기화됨: ${participants.length}명 참가 중`);
  },

  subscribeToRoomChanges: () => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document 변경 감지
    const handleRoomChange = () => {
      get().syncRoomData();
    };

    // 리스너 등록
    connection.maps.room.observe(handleRoomChange);

    // 초기 동기화
    get().syncRoomData();

    console.log('룸 변경 감지 구독 시작됨');

    // 정리 함수 반환
    return () => {
      connection.maps.room.unobserve(handleRoomChange);
    };
  },

  // 룸 상태 확인
  isRoomActive: (): boolean => {
    const { room } = get();
    return room.info.isActive;
  },

  canJoinRoom: (): boolean => {
    const { room } = get();
    return (
      room.info.isActive &&
      room.participants.length < room.settings.maxParticipants &&
      (room.settings.allowGuestJoin || !room.settings.isPrivate)
    );
  },

  getParticipantCount: (): number => {
    const { room } = get();
    return room.participants.length;
  }
});