// 마우스 커서 전용 Store (고빈도 업데이트, Yjs awareness만 사용)

import { create } from 'zustand';
import { CursorPosition } from '@/types/user';

interface CursorState {
  // 로컬 커서 위치
  localCursor: CursorPosition | null;
  
  // 다른 사용자들의 커서 위치 (awareness에서 받음)
  remoteCursors: Map<number, CursorPosition & { user: { id: string; name: string; color: string } }>;
  
  // 현재 룸의 awareness 연결
  awareness: any;
}

interface CursorActions {
  // awareness 연결 설정
  setAwareness: (awareness: any) => void;
  
  // 로컬 커서 위치 업데이트 (고빈도)
  updateLocalCursor: (position: CursorPosition) => void;
  
  // 원격 커서들 업데이트 (awareness 변경 시)
  updateRemoteCursors: () => void;
  
  // 정리
  cleanup: () => void;
}

export const useCursorStore = create<CursorState & CursorActions>((set, get) => ({
  // 초기 상태
  localCursor: null,
  remoteCursors: new Map(),
  awareness: null,

  // awareness 설정
  setAwareness: (awareness) => {
    const state = get();
    
    // 기존 리스너 정리
    if (state.awareness) {
      state.awareness.off('change', state.updateRemoteCursors);
    }
    
    set({ awareness });
    
    // 새 리스너 등록
    if (awareness) {
      awareness.on('change', get().updateRemoteCursors);
    }
  },

  // 로컬 커서 위치 업데이트 (초당 수십 번 호출)
  updateLocalCursor: (position) => {
    const { awareness } = get();
    
    set({ localCursor: position });
    
    // awareness에 즉시 반영 (실시간)
    if (awareness) {
      awareness.setLocalStateField('cursor', position);
    }
  },

  // 원격 커서들 업데이트
  updateRemoteCursors: () => {
    const { awareness } = get();
    if (!awareness) return;

    const newRemoteCursors = new Map();
    const awarenessStates = awareness.getStates();

    awarenessStates.forEach((state: any, clientId: number) => {
      const cursor = state.cursor;
      const user = state.user;
      
      if (cursor && user && clientId !== awareness.clientID) {
        newRemoteCursors.set(clientId, {
          ...cursor,
          user: {
            id: user.id,
            name: user.name,
            color: user.color
          }
        });
      }
    });
    
    set({ remoteCursors: newRemoteCursors });
  },

  // 정리
  cleanup: () => {
    const { awareness } = get();
    
    if (awareness) {
      awareness.off('change', get().updateRemoteCursors);
    }
    
    set({
      localCursor: null,
      remoteCursors: new Map(),
      awareness: null
    });
  }
}));