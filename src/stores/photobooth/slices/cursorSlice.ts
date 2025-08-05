// Cursor Slice - 마우스 커서 (Awareness 전용)

import { StateCreator } from 'zustand';
import { PhotoboothState, PhotoboothActions } from '../index';
import { CursorPosition } from '@/types/user';

// CursorSlice 상태 인터페이스
export interface CursorSlice {
  cursor: {
    // 로컬 커서 위치
    localCursor: CursorPosition | null;
    
    // 다른 사용자들의 커서 위치 (awareness에서 받음)
    remoteCursors: Map<number, CursorPosition & { 
      user: { 
        id: string; 
        name: string; 
        color: string;
        role?: string;
      } 
    }>;
    
    // 커서 표시 설정
    showCursors: boolean;
  };
}

// CursorSlice 액션 인터페이스
export interface CursorSliceActions {
  // 로컬 커서 업데이트 (고빈도)
  updateLocalCursor: (position: CursorPosition) => void;
  
  // 커서 표시 토글
  toggleCursorVisibility: (show?: boolean) => void;
  
  // 원격 커서 업데이트 (awareness 변경 시)
  updateRemoteCursors: () => void;
  
  // 커서 추적 시작/정지
  startCursorTracking: () => void;
  stopCursorTracking: () => void;
  
  // 정리
  cleanupCursors: () => void;
}

// CursorSlice 생성 함수
export const createCursorSlice: StateCreator<
  PhotoboothState & PhotoboothActions & CursorSlice & CursorSliceActions,
  [],
  [],
  CursorSlice & CursorSliceActions
> = (set, get) => {
  // 마우스 이벤트 핸들러 참조 저장
  let mouseHandler: ((event: MouseEvent) => void) | null = null;

  return {
    // 초기 상태
    cursor: {
      localCursor: null,
      remoteCursors: new Map(),
      showCursors: true
    },

    // 로컬 커서 위치 업데이트 (초당 수십 번 호출)
    updateLocalCursor: (position: CursorPosition) => {
      const connection = get().getConnection();
      if (!connection) return;

      // 로컬 상태 업데이트
      set((state) => ({
        cursor: {
          ...state.cursor,
          localCursor: position
        }
      }));

      // Awareness에 즉시 반영 (실시간)
      connection.awareness.setLocalStateField('cursor', position);
    },

    // 커서 표시 토글
    toggleCursorVisibility: (show?: boolean) => {
      set((state) => ({
        cursor: {
          ...state.cursor,
          showCursors: show !== undefined ? show : !state.cursor.showCursors
        }
      }));

      console.log(`커서 표시: ${show !== undefined ? show : !get().cursor.showCursors}`);
    },

    // 원격 커서들 업데이트
    updateRemoteCursors: () => {
      const connection = get().getConnection();
      if (!connection) return;

      const newRemoteCursors = new Map();
      const awarenessStates = connection.awareness.getStates();

      awarenessStates.forEach((state: any, clientId: number) => {
        const cursor = state.cursor;
        const user = state.user;
        
        // 자신은 제외하고, 커서와 사용자 정보가 모두 있는 경우만
        if (cursor && user && clientId !== connection.awareness.clientID) {
          newRemoteCursors.set(clientId, {
            ...cursor,
            user: {
              id: user.id,
              name: user.name,
              color: user.color,
              role: user.role
            }
          });
        }
      });
      
      set((state) => ({
        cursor: {
          ...state.cursor,
          remoteCursors: newRemoteCursors
        }
      }));
    },

    // 커서 추적 시작
    startCursorTracking: () => {
      const connection = get().getConnection();
      if (!connection || mouseHandler) return;

      // 마우스 이동 이벤트 핸들러
      mouseHandler = (event: MouseEvent) => {
        const position: CursorPosition = {
          x: event.clientX,
          y: event.clientY,
          timestamp: Date.now()
        };
        
        get().updateLocalCursor(position);
      };

      // Awareness 변경 이벤트 핸들러
      const awarenessHandler = () => {
        get().updateRemoteCursors();
      };

      // 이벤트 리스너 등록
      document.addEventListener('mousemove', mouseHandler);
      connection.awareness.on('change', awarenessHandler);

      // 초기 원격 커서 업데이트
      get().updateRemoteCursors();

      console.log('커서 추적 시작됨');

      // 정리 함수를 Store에 저장 (나중에 사용)
      (get() as any)._cursorCleanup = () => {
        if (mouseHandler) {
          document.removeEventListener('mousemove', mouseHandler);
          mouseHandler = null;
        }
        connection.awareness.off('change', awarenessHandler);
      };
    },

    // 커서 추적 정지
    stopCursorTracking: () => {
      const cleanup = (get() as any)._cursorCleanup;
      if (cleanup) {
        cleanup();
        delete (get() as any)._cursorCleanup;
      }

      console.log('커서 추적 정지됨');
    },

    // 정리
    cleanupCursors: () => {
      get().stopCursorTracking();
      
      set((state) => ({
        cursor: {
          ...state.cursor,
          localCursor: null,
          remoteCursors: new Map()
        }
      }));

      console.log('커서 상태 정리됨');
    }
  };
};