// 룸 awareness 관리 커스텀 훅 (새로운 Store 기반)

import { useEffect } from 'react';
import { getRoomConnection } from '@/store/roomStore';
import { useCursorStore } from '@/stores/cursorStore';
import { User, CursorPosition } from '@/types/user';

export const useRoomAwareness = (
  currentUser: User | null,
  roomCode: string,
  currentStep: number,
  isHost: boolean
) => {
  const { setAwareness, updateLocalCursor, cleanup } = useCursorStore();

  useEffect(() => {
    if (!currentUser || !roomCode) return;

    const connection = getRoomConnection(roomCode);
    const { awareness, wsProvider } = connection;

    // CursorStore에 awareness 설정
    setAwareness(awareness);

    // 사용자 정보를 awareness에 등록
    let displayName = currentUser.name;
    if (isHost) {
      displayName = `👑 ${displayName}`;
    }

    awareness.setLocalStateField("user", {
      ...currentUser,
      name: displayName,
      role: isHost ? "host" : "participant",
      currentStep: currentStep
    });

    // 마우스 이동 이벤트 리스너
    const handleMouseMove = (event: MouseEvent) => {
      const position: CursorPosition = {
        x: event.clientX,
        y: event.clientY,
        timestamp: Date.now()
      };
      
      // CursorStore를 통해 고빈도 커서 업데이트
      updateLocalCursor(position);
    };

    // 연결 상태 모니터링
    const handleSync = (isSynced: boolean) => {
      console.log(`룸 ${roomCode} 동기화 상태:`, isSynced);
    };

    // 이벤트 리스너 등록
    document.addEventListener('mousemove', handleMouseMove);
    wsProvider.on('sync', handleSync);

    console.log(`룸 ${roomCode}에 awareness 연결됨 (사용자: ${currentUser.name})`);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      wsProvider.off('sync', handleSync);
      cleanup();
    };
  }, [currentUser, roomCode, currentStep, isHost, setAwareness, updateLocalCursor, cleanup]);
};