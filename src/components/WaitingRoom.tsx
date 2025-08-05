"use client";

import { useState, useEffect } from "react";
import { getRoomConnection, transferHostRole } from "@/store/roomStore";
import { User } from "@/hooks/useUserManager";
import { UserCursors } from "@/components/UserCursors";
import { HostTransferModal } from "@/components/HostTransferModal";

export interface WaitingRoomProps {
  roomCode: string;
  currentUser: User;
  isHost: boolean;
  onStartPhotoSession: () => void;
}

interface ParticipantInfo {
  id: string;
  name: string;
  color: string;
  role: "host" | "participant";
  isReady: boolean;
  joinedAt: number;
}

export const WaitingRoom: React.FC<WaitingRoomProps> = ({
  roomCode,
  currentUser,
  isHost,
  onStartPhotoSession
}) => {
  const [participants, setParticipants] = useState<ParticipantInfo[]>([]);
  const [isReady, setIsReady] = useState(false);
  const [allReady, setAllReady] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferTarget, setTransferTarget] = useState<{id: string, name: string} | null>(null);
  const [isTransferring, setIsTransferring] = useState(false);

  useEffect(() => {
    const connection = getRoomConnection(roomCode);
    const { awareness, participantsMap } = connection;

    // 현재 사용자를 awareness에 등록
    awareness.setLocalStateField("user", {
      ...currentUser,
      role: isHost ? "host" : "participant"
    });

    awareness.setLocalStateField("readyState", {
      isReady,
      step: 1
    });

    // 참가자 목록 업데이트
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

  const handleReadyToggle = () => {
    if (isHost) return; // 호스트는 준비 상태를 변경할 수 없음
    
    const newReadyState = !isReady;
    setIsReady(newReadyState);
    
    const connection = getRoomConnection(roomCode);
    const { awareness } = connection;
    awareness.setLocalStateField("readyState", {
      isReady: newReadyState,
      step: 1
    });
  };

  const handleStartSession = () => {
    if (!isHost) return;
    onStartPhotoSession();
  };

  const handleTransferHost = (targetParticipant: ParticipantInfo) => {
    if (!isHost) return;
    if (targetParticipant.role === "host") return;
    
    setTransferTarget({
      id: targetParticipant.id,
      name: targetParticipant.name
    });
    setShowTransferModal(true);
  };

  const handleConfirmTransfer = async (targetUserId: string) => {
    if (!isHost || !transferTarget) return;
    
    setIsTransferring(true);
    
    try {
      const success = transferHostRole(roomCode, targetUserId, currentUser.id);
      if (success) {
        console.log("호스트 권한이 성공적으로 넘어갔습니다.");
        setShowTransferModal(false);
        setTransferTarget(null);
      } else {
        alert("호스트 권한 넘기기에 실패했습니다. 다시 시도해주세요.");
      }
    } catch (error) {
      console.error("호스트 권한 넘기기 오류:", error);
      alert("오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setIsTransferring(false);
    }
  };

  const handleCancelTransfer = () => {
    setShowTransferModal(false);
    setTransferTarget(null);
    setIsTransferring(false);
  };

  return (
    <div className="p-8 bg-white rounded-2xl shadow-xl max-w-2xl mx-auto">
      {/* 대기실 헤더 */}
      <div className="text-center mb-8">
        <div className="text-6xl mb-4">
          🚪
        </div>
        <h2 className="text-3xl font-semibold text-gray-800 mb-2">
          대기실
        </h2>
        <p className="text-gray-600">
          모든 참가자가 준비될 때까지 기다려주세요
        </p>
      </div>

      {/* 룸 코드 표시 */}
      <div className="p-5 bg-blue-50 rounded-xl mb-8 text-center">
        <p className="text-sm text-gray-600 mb-2">
          룸 코드를 친구들에게 공유하세요
        </p>
        <div className="text-2xl font-bold text-teal-400 tracking-widest font-mono">
          {roomCode}
        </div>
      </div>

      {/* 참가자 목록 */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-gray-700 mb-4">
          참가자 ({participants.length}명)
        </h3>
        
        <div className="flex flex-col gap-3">
          {participants.map((participant) => (
            <div
              key={participant.id}
              className={`flex items-center justify-between p-4 bg-gray-50 rounded-xl ${
                participant.id === currentUser.id 
                  ? "border-2 border-teal-400" 
                  : "border border-gray-200"
              }`}
            >
              <div className="flex items-center gap-3">
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: participant.color }}
                />
                <span className="font-medium text-gray-800">
                  {participant.name}
                </span>
                {participant.role === "host" && (
                  <span className="px-2 py-0.5 bg-yellow-400 text-black rounded-xl text-xs font-medium">
                    👑 호스트
                  </span>
                )}
              </div>
              
              <div className="flex items-center gap-2">
                {participant.role !== "host" && (
                  <div className={`px-3 py-1 rounded-2xl text-sm font-medium ${
                    participant.isReady 
                      ? "bg-green-100 text-green-800" 
                      : "bg-red-100 text-red-800"
                  }`}>
                    {participant.isReady ? "✅ 준비완료" : "⏳ 대기중"}
                  </div>
                )}
                
                {/* 호스트 권한 넘기기 버튼 */}
                {isHost && participant.role !== "host" && participant.id !== currentUser.id && (
                  <button
                    onClick={() => handleTransferHost(participant)}
                    className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-lg text-xs font-medium cursor-pointer hover:bg-yellow-200 transition-colors duration-200"
                  >
                    👑 권한넘기기
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {participants.length === 0 && (
          <div className="text-center py-10 text-gray-400">
            아직 참가자가 없습니다.<br />
            룸 코드를 친구들에게 공유해보세요!
          </div>
        )}
      </div>

      {/* 액션 버튼 */}
      <div className="flex flex-col gap-3">
        {!isHost && (
          <button
            onClick={handleReadyToggle}
            className={`p-4 text-lg font-semibold rounded-xl cursor-pointer transition-all duration-200 ${
              isReady 
                ? "bg-green-100 text-green-800 border-2 border-green-800" 
                : "bg-teal-400 text-white hover:bg-teal-500"
            }`}
          >
            {isReady ? "✅ 준비완료!" : "🚀 준비하기"}
          </button>
        )}

        {isHost && (
          <button
            onClick={handleStartSession}
            disabled={!allReady && participants.filter(p => p.role !== "host").length > 0}
            className={`p-4 text-lg font-semibold rounded-xl transition-all duration-200 ${
              (allReady || participants.filter(p => p.role !== "host").length === 0)
                ? "bg-teal-400 text-white cursor-pointer hover:bg-teal-500"
                : "bg-gray-300 text-white cursor-not-allowed"
            }`}
          >
            {participants.filter(p => p.role !== "host").length === 0 
              ? "📸 포토 세션 시작하기" 
              : allReady 
                ? "📸 포토 세션 시작하기" 
                : "⏳ 모든 참가자가 준비될 때까지 대기"}
          </button>
        )}
      </div>

      {/* 안내 메시지 */}
      <div className="mt-5 p-4 bg-blue-50 rounded-lg text-sm text-gray-600 text-center">
        💡 <strong>팁:</strong> {isHost 
          ? "모든 참가자가 준비되면 포토 세션을 시작할 수 있습니다" 
          : "준비가 되면 '준비하기' 버튼을 눌러주세요"}
      </div>

      {/* 실시간 마우스 커서 표시 */}
      <UserCursors />

      {/* 호스트 권한 넘기기 모달 */}
      {transferTarget && (
        <HostTransferModal
          isOpen={showTransferModal}
          targetUserName={transferTarget.name}
          targetUserId={transferTarget.id}
          onConfirm={handleConfirmTransfer}
          onCancel={handleCancelTransfer}
          isLoading={isTransferring}
        />
      )}
    </div>
  );
};