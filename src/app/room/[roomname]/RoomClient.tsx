"use client";

import { useState, useEffect } from "react";
import { UserNameModal } from "@/components/UserNameModal";
import { StepManager } from "@/components/StepManager";
import { PhotoboothSession } from "@/components/PhotoboothSession";
import { PhotoEditor } from "@/components/PhotoEditor";
import { UserCursors } from "@/components/UserCursors";
import { useUserManager } from "@/stores/userStore";
import { useRoomAwareness } from "@/hooks/useRoomAwareness";
import { getRoomConnection, updateCurrentStep, addParticipant } from "@/store/roomStore";
import { addToRecentRooms } from "@/components/RecentRooms";
import { isValidRoomCode } from "@/utils/roomCodeGenerator";

interface RoomClientProps {
  roomname: string;
}

export const RoomClient: React.FC<RoomClientProps> = ({ roomname }) => {
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [isHost, setIsHost] = useState(false);
  const [isValidRoom, setIsValidRoom] = useState(true);

  // 커스텀 훅 사용
  const userManager = useUserManager();
  useRoomAwareness(userManager.currentUser, roomname, currentStep, isHost);

  // 룸 코드 유효성 검사 및 초기화
  useEffect(() => {
    // 룸 코드 형식 검증
    if (!isValidRoomCode(roomname)) {
      setIsValidRoom(false);
      return;
    }

    if (!userManager.currentUser) return;

    const connection = getRoomConnection(roomname);
    const { wsProvider, photoboothStateMap, participantsMap } = connection;

    // 현재 단계 동기화
    const handleStepChange = () => {
      const newStep = photoboothStateMap.get('currentStep') || 1;
      setCurrentStep(newStep);
    };

    // 참가자 목록 변경 리스너 (가장 먼저 등록!)
    const handleParticipantsChange = () => {
      const existingParticipants = Array.from(participantsMap.values());
      const existingHost = existingParticipants.find(p => p.role === "host");
      
      // 현재 사용자가 호스트인지 확인
      const isCurrentUserHost = existingHost?.id === userManager.currentUser?.id;
      
      console.log(`[참가자 변경] 참가자 수: ${existingParticipants.length}, 호스트: ${existingHost?.name || 'none'}, 내가 호스트: ${isCurrentUserHost}`);
      
      setIsHost(isCurrentUserHost || false);
    };

    // 호스트 여부 결정 로직
    const determineHostStatus = () => {
      const existingParticipants = Array.from(participantsMap.values());
      const existingHost = existingParticipants.find(p => p.role === "host");
      
      console.log(`[호스트 결정] 기존 참가자 수: ${existingParticipants.length}, 기존 호스트: ${existingHost?.name || 'none'}`);
      
      // 1. 기존 호스트가 있고, 그게 현재 사용자라면 호스트
      if (existingHost && userManager.currentUser && existingHost.id === userManager.currentUser.id) {
        console.log(`[호스트 결정] ${userManager.currentUser.name}는 기존 호스트입니다.`);
        return true;
      }
      
      // 2. 기존 호스트가 없고, 참가자도 없다면 호스트 (첫 입장)
      if (!existingHost && existingParticipants.length === 0 && userManager.currentUser) {
        console.log(`[호스트 결정] ${userManager.currentUser.name}는 첫 번째 참가자로 호스트가 됩니다.`);
        return true;
      }
      
      // 3. 그 외의 경우는 참가자
      console.log(`[호스트 결정] ${userManager.currentUser?.name || 'Unknown'}는 참가자입니다.`);
      return false;
    };

    // 참가자 초기화 함수
    const initializeParticipant = () => {
      if (!userManager.currentUser) {
        console.error(`[초기화] currentUser가 null입니다.`);
        return;
      }
      
      console.log(`[초기화] 동기화 완료, 참가자 초기화 시작`);
      
      const shouldBeHost = determineHostStatus();
      
      const participant = {
        id: userManager.currentUser.id,
        name: userManager.currentUser.name,
        color: userManager.currentUser.color,
        role: shouldBeHost ? "host" as const : "participant" as const,
        isReady: false,
        joinedAt: Date.now()
      };

      addParticipant(roomname, participant);
      
      // 최근 룸 목록에 추가
      addToRecentRooms(roomname, shouldBeHost ? "host" : "participant");
      
      // 초기 상태 확인 (중요!)
      handleParticipantsChange();
      
      console.log(`[초기화] 포토부스 룸 ${roomname}에 ${shouldBeHost ? '호스트' : '참가자'}로 연결되었습니다.`);
    };

    // 1. Observer 먼저 등록 (가장 중요!)
    photoboothStateMap.observe(handleStepChange);
    participantsMap.observe(handleParticipantsChange);
    
    // 2. 동기화 상태에 따라 초기화
    if (wsProvider.synced) {
      console.log(`[동기화] 이미 동기화 완료, 즉시 초기화`);
      initializeParticipant();
    } else {
      console.log(`[동기화] 동기화 대기 중...`);
      const syncHandler = (isSynced: boolean) => {
        if (isSynced) {
          console.log(`[동기화] 동기화 완료!`);
          initializeParticipant();
          wsProvider.off('sync', syncHandler);
        }
      };
      wsProvider.on('sync', syncHandler);
    }

    handleStepChange();

    return () => {
      photoboothStateMap.unobserve(handleStepChange);
      participantsMap.unobserve(handleParticipantsChange);
    };
  }, [roomname, userManager.currentUser]);

  const handlePhotoSessionComplete = () => {
    if (!isHost) return;
    updateCurrentStep(roomname, 2);
  };

  // 룸 코드가 유효하지 않은 경우
  if (!isValidRoom) {
    return (
      <div className="w-screen h-screen flex items-center justify-center bg-gray-50 flex-col text-center">
        <div className="text-6xl mb-5">
          ❌
        </div>
        <h2 className="text-2xl font-semibold text-red-500 mb-4">
          유효하지 않은 룸 코드입니다
        </h2>
        <p className="text-gray-600 mb-5">
          올바른 6자리 룸 코드 형식이 아닙니다 (예: ABC123)
        </p>
        <button
          onClick={() => window.location.href = '/'}
          className="px-6 py-3 bg-teal-400 text-white rounded-lg cursor-pointer hover:bg-teal-500 transition-colors duration-200"
        >
          홈으로 돌아가기
        </button>
      </div>
    );
  }

  // 모달 및 로딩 상태 처리
  if (userManager.showNameModal) {
    return (
      <div>
        {/* 룸 정보를 보여주는 배너 */}
        <div className="p-5 bg-green-50 text-center mb-5">
          <h2 className="text-xl font-semibold text-green-800 mb-2">
            📸 포토부스 룸 {roomname}
          </h2>
          <p className="text-gray-600 m-0">
            친구들과 함께 포토부스를 즐겨보세요!
          </p>
        </div>
        <UserNameModal onSubmit={userManager.handleNameSubmit} />
      </div>
    );
  }

  if (!userManager.currentUser) {
    return (
      <div className="p-10 text-center text-lg text-gray-600">
        포토부스 룸 {roomname}에 연결 중...
      </div>
    );
  }

  return (
    <div className="w-screen min-h-screen relative bg-gray-50 p-5">
      {/* 룸 헤더 */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-4 px-6 py-4 bg-white rounded-3xl shadow-xl">
          <div className="text-3xl">📸</div>
          <div>
            <h1 className="text-2xl font-semibold text-gray-800 m-0">
              포토부스 룸 {roomname}
            </h1>
            <p className="mt-1 text-sm text-gray-600 m-0">
              사용자: <span 
                className="font-bold"
                style={{ color: userManager.currentUser.color }}
              >
                {userManager.currentUser.name}
              </span>
              {isHost && <span className="text-yellow-500 ml-2">👑 호스트</span>}
              <button
                onClick={userManager.handleNameChange}
                className="ml-2.5 px-1.5 py-0.5 text-xs bg-gray-100 border border-gray-300 rounded cursor-pointer hover:bg-gray-200 transition-colors duration-200"
              >
                변경
              </button>
            </p>
          </div>
        </div>
      </div>

      {/* 단계 관리자 */}
      <StepManager 
        roomCode={roomname}
        currentUser={userManager.currentUser}
        isHost={isHost}
      />

      {/* 단계별 컨텐츠 */}
      <div>
        {currentStep === 1 && (
          <PhotoboothSession
            roomCode={roomname}
            currentUser={userManager.currentUser}
            isHost={isHost}
            onPhotoSessionComplete={handlePhotoSessionComplete}
          />
        )}

        {currentStep === 2 && (
          <PhotoEditor
            roomCode={roomname}
            currentUser={userManager.currentUser}
            isHost={isHost}
          />
        )}
      </div>

      <UserCursors />
    </div>
  );
};
