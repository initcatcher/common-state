// Session Slice - 포토 세션 관련 상태

import { StateCreator } from 'zustand';
import { Photo, TimerState } from '@/types/photobooth';
import { startTimer, stopTimer, addCapturedPhoto } from '@/store/roomStore';

export interface SessionSlice {
  // 상태
  session: {
    photoCount: number;
    capturedPhotos: Photo[];
    timerState: TimerState;
    capturedCount: number;
    isCapturing: boolean;
  };
  
  // 액션
  setPhotoCount: (count: number) => void;
  setCapturedPhotos: (photos: Photo[]) => void;
  setTimerState: (timerState: TimerState) => void;
  setCapturedCount: (count: number) => void;
  setIsCapturing: (capturing: boolean) => void;
  
  // 복합 액션
  startPhotoTimer: (roomCode: string, duration?: number) => void;
  stopPhotoTimer: (roomCode: string) => void;
  addPhoto: (roomCode: string, photo: Photo) => void;
  incrementCapturedCount: () => void;
  resetSession: () => void;
}

export const createSessionSlice: StateCreator<
  SessionSlice,
  [],
  [],
  SessionSlice
> = (set, get) => ({
  // 초기 상태
  session: {
    photoCount: 5,
    capturedPhotos: [],
    timerState: {
      isRunning: false,
      remainingTime: 10,
      startTime: 0
    },
    capturedCount: 0,
    isCapturing: false
  },

  // 사진 개수 설정
  setPhotoCount: (count: number) => {
    set((state) => ({
      session: { ...state.session, photoCount: count }
    }));
  },

  // 캡처된 사진들 설정
  setCapturedPhotos: (photos: Photo[]) => {
    set((state) => ({
      session: { ...state.session, capturedPhotos: photos }
    }));
  },

  // 타이머 상태 설정
  setTimerState: (timerState: TimerState) => {
    set((state) => ({
      session: { ...state.session, timerState }
    }));
  },

  // 캡처된 개수 설정
  setCapturedCount: (count: number) => {
    set((state) => ({
      session: { ...state.session, capturedCount: count }
    }));
  },

  // 캡처 중 상태 설정
  setIsCapturing: (capturing: boolean) => {
    set((state) => ({
      session: { ...state.session, isCapturing: capturing }
    }));
  },

  // 사진 타이머 시작
  startPhotoTimer: (roomCode: string, duration = 10) => {
    startTimer(roomCode, duration);
    
    set((state) => ({
      session: {
        ...state.session,
        timerState: {
          isRunning: true,
          remainingTime: duration,
          startTime: Date.now()
        }
      }
    }));
    
    console.log(`타이머 시작: ${duration}초`);
  },

  // 사진 타이머 정지
  stopPhotoTimer: (roomCode: string) => {
    stopTimer(roomCode);
    
    set((state) => ({
      session: {
        ...state.session,
        timerState: {
          ...state.session.timerState,
          isRunning: false
        }
      }
    }));
    
    console.log('타이머 정지');
  },

  // 사진 추가
  addPhoto: (roomCode: string, photo: Photo) => {
    addCapturedPhoto(roomCode, photo);
    
    set((state) => ({
      session: {
        ...state.session,
        capturedPhotos: [...state.session.capturedPhotos, photo]
      }
    }));
    
    console.log(`사진 추가됨: ${photo.id}`);
  },

  // 캡처된 개수 증가
  incrementCapturedCount: () => {
    set((state) => ({
      session: {
        ...state.session,
        capturedCount: state.session.capturedCount + 1
      }
    }));
  },

  // 세션 리셋
  resetSession: () => {
    set((state) => ({
      session: {
        ...state.session,
        capturedPhotos: [],
        capturedCount: 0,
        isCapturing: false,
        timerState: {
          isRunning: false,
          remainingTime: 10,
          startTime: 0
        }
      }
    }));
    
    console.log('포토 세션 리셋됨');
  }
});