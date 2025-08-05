// 참가자 관리 관련 커스텀 훅

import { useState, useEffect, useCallback } from 'react';
import { getRoomConnection, transferHostRole } from '@/store/roomStore';
import { ParticipantInfo } from '@/types/photobooth';
import { User } from '@/types/user';

interface UseParticipantsProps {
  roomCode: string;
  currentUser: User;
  isHost: boolean;
}

export const useParticipants = ({ roomCode, currentUser, isHost }: UseParticipantsProps) => {
  const [participants, setParticipants] = useState<ParticipantInfo[]>([]);
  const [isReady, setIsReady] = useState(false);
  const [allReady, setAllReady] = useState(false);

  // 참가자 목록 업데이트
  useEffect(() => {
    if (!roomCode || !currentUser) return;

    const connection = getRoomConnection(roomCode);
    const { awareness } = connection;

    // 현재 사용자를 awareness에 등록
    awareness.setLocalStateField("user", {
      ...currentUser,
      role: isHost ? "host" : "participant"
    });

    awareness.setLocalStateField("readyState", {
      isReady,
      step: 1
    });

    // 참가자 목록 업데이트 함수
    const updateParticipants = () => {
      const awarenessStates = awareness.getStates();
      const participantList: ParticipantInfo[] = [];

      awarenessStates.forEach((state: any, clientId: number) => {
        const user = state.user;
        const readyState = state.readyState;
        
        if (user) {
          participantList.push({
            id: user.id,
            name: user.name,
            color: user.color,
            role: user.role || "participant",
            isReady: readyState?.isReady || false,
            joinedAt: Date.now()
          });
        }
      });

      setParticipants(participantList);
      
      // 모든 사용자가 준비되었는지 확인 (호스트 제외)
      const nonHostParticipants = participantList.filter(p => p.role !== "host");
      const readyCount = nonHostParticipants.filter(p => p.isReady).length;
      setAllReady(nonHostParticipants.length > 0 && readyCount === nonHostParticipants.length);
    };

    awareness.on("change", updateParticipants);
    updateParticipants();

    return () => {
      awareness.off("change", updateParticipants);
    };
  }, [roomCode, currentUser, isHost, isReady]);

  // 준비 상태 토글
  const toggleReady = useCallback(() => {
    if (isHost) return; // 호스트는 준비 상태를 변경할 수 없음
    
    const newReadyState = !isReady;
    setIsReady(newReadyState);
    
    const connection = getRoomConnection(roomCode);
    const { awareness } = connection;
    awareness.setLocalStateField("readyState", {
      isReady: newReadyState,
      step: 1
    });
  }, [isHost, isReady, roomCode]);

  // 호스트 권한 넘기기
  const transferHost = useCallback(async (targetParticipant: ParticipantInfo): Promise<boolean> => {
    if (!isHost || targetParticipant.role === "host") {
      return false;
    }
    
    try {
      const success = transferHostRole(roomCode, targetParticipant.id, currentUser.id);
      
      if (success) {
        console.log(`호스트 권한이 ${targetParticipant.name}에게 넘어갔습니다.`);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('호스트 권한 넘기기 실패:', error);
      return false;
    }
  }, [isHost, roomCode, currentUser.id]);

  // 참가자 통계
  const participantStats = {
    total: participants.length,
    ready: participants.filter(p => p.isReady).length,
    hosts: participants.filter(p => p.role === "host").length,
    nonHostParticipants: participants.filter(p => p.role !== "host")
  };

  return {
    // 상태
    participants,
    isReady,
    allReady,
    participantStats,
    
    // 파생 상태
    canStartSession: isHost && (allReady || participantStats.nonHostParticipants.length === 0),
    currentUserParticipant: participants.find(p => p.id === currentUser.id),
    
    // 액션
    toggleReady,
    transferHost
  };
};