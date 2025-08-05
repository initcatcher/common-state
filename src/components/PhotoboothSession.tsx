"use client";

import { useState, useEffect, useRef } from "react";
import { getRoomConnection, startTimer, addCapturedPhoto, transferHostRole } from "@/store/roomStore";
import { User } from "@/hooks/useUserManager";
import { UserCursors } from "@/components/UserCursors";
import { HostTransferModal } from "@/components/HostTransferModal";

export interface PhotoboothSessionProps {
  roomCode: string;
  currentUser: User;
  isHost: boolean;
  onPhotoSessionComplete: () => void;
}

interface ParticipantInfo {
  id: string;
  name: string;
  color: string;
  role: "host" | "participant";
  isReady: boolean;
  joinedAt: number;
}

interface TimerState {
  isRunning: boolean;
  remainingTime: number;
  startTime: number;
}

export const PhotoboothSession: React.FC<PhotoboothSessionProps> = ({
  roomCode,
  currentUser,
  isHost,
  onPhotoSessionComplete
}) => {
  // 참가자 관리 상태 (기존 WaitingRoom에서)
  const [participants, setParticipants] = useState<ParticipantInfo[]>([]);
  const [isReady, setIsReady] = useState(false);
  const [allReady, setAllReady] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferTarget, setTransferTarget] = useState<{id: string, name: string} | null>(null);
  const [isTransferring, setIsTransferring] = useState(false);

  // 포토 촬영 상태 (기존 PhotoboothCamera에서)
  const [timerState, setTimerState] = useState<TimerState>({
    isRunning: false,
    remainingTime: 10,
    startTime: 0
  });
  const [photoCount, setPhotoCount] = useState(5);
  const [capturedCount, setCapturedCount] = useState(0);
  const [isCapturing, setIsCapturing] = useState(false);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // 참가자 관리 로직 (기존 WaitingRoom useEffect)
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

  // 포토 촬영 로직 (기존 PhotoboothCamera useEffect들)
  useEffect(() => {
    const connection = getRoomConnection(roomCode);
    const { photoboothStateMap } = connection;

    // 초기 설정 불러오기
    const initialPhotoCount = photoboothStateMap.get('photoCount') || 5;
    setPhotoCount(initialPhotoCount);

    // 타이머 상태 동기화
    const handleTimerUpdate = () => {
      const newTimerState = photoboothStateMap.get('timerState');
      if (newTimerState) {
        setTimerState(newTimerState);
      }
    };

    photoboothStateMap.observe(handleTimerUpdate);
    handleTimerUpdate();

    return () => {
      photoboothStateMap.unobserve(handleTimerUpdate);
    };
  }, [roomCode]);

  // 타이머 카운트다운 효과
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (timerState.isRunning && timerState.remainingTime > 0) {
      interval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - timerState.startTime) / 1000);
        const remaining = Math.max(0, 10 - elapsed);
        
        setTimerState(prev => ({
          ...prev,
          remainingTime: remaining
        }));

        // 타이머 종료 시 사진 캡처
        if (remaining === 0) {
          handlePhotoCapture();
        }
      }, 100);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [timerState.isRunning, timerState.startTime]);

  // 카메라 스트림 초기화
  useEffect(() => {
    const initCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480 },
          audio: false
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error("카메라 접근 실패:", error);
      }
    };

    initCamera();

    return () => {
      // 컴포넌트 언마운트 시 스트림 정리
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // 참가자 관리 핸들러들 (기존 WaitingRoom에서)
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

  // 포토 촬영 핸들러들 (기존 PhotoboothCamera에서)
  const handleStartTimer = () => {
    if (!isHost) return;
    startTimer(roomCode, 10);
  };

  const handlePhotoCapture = async () => {
    if (isCapturing) return;
    setIsCapturing(true);

    try {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      
      if (canvas && video) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // 캔버스에 비디오 프레임 그리기
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0);
          
          // 이미지 데이터 추출
          const imageData = canvas.toDataURL('image/jpeg', 0.8);
          
          // 사진 데이터 생성
          const photo = {
            id: `${roomCode}-${currentUser.id}-${Date.now()}`,
            roomCode,
            userId: currentUser.id,
            imageData,
            timestamp: Date.now(),
            order: capturedCount + 1
          };
          
          // 룸에 사진 추가
          addCapturedPhoto(roomCode, photo);
          setCapturedCount(prev => prev + 1);
          
          console.log(`사진 ${capturedCount + 1}/${photoCount} 캡처 완료`);
        }
      }
    } catch (error) {
      console.error("사진 캡처 실패:", error);
    } finally {
      setIsCapturing(false);
      
      // 다음 사진 또는 세션 완료
      if (capturedCount + 1 >= photoCount) {
        // 모든 사진 촬영 완료
        setTimeout(() => {
          onPhotoSessionComplete();
        }, 1000);
      } else if (isHost) {
        // 다음 사진을 위한 타이머 시작 (호스트만)
        setTimeout(() => {
          startTimer(roomCode, 10);
        }, 2000);
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* 통합 메인 컨텐츠 */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6">
        {/* 좌측: 공동작업 영역 (카메라 & 촬영) */}
        <div className="bg-white rounded-2xl shadow-xl p-6">
          {/* 포토 촬영 헤더 */}
          <div className="text-center mb-6">
            <h2 className="text-2xl font-semibold text-gray-800 mb-2">
              📸 포토부스 촬영
            </h2>
            <p className="text-gray-600">
              타이머에 맞춰 포즈를 취해주세요!
            </p>
          </div>

          {/* 진행 상태 */}
          <div className="flex justify-between items-center mb-5 p-4 bg-blue-50 rounded-xl">
            <div className="font-semibold text-gray-700">
              진행상황: {capturedCount}/{photoCount}
            </div>
            
            <div className="flex gap-2">
              {Array.from({ length: photoCount }, (_, i) => (
                <div
                  key={i}
                  className={`w-3 h-3 rounded-full transition-all duration-300 ${
                    i < capturedCount ? "bg-teal-400" : "bg-gray-200"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* 카메라 뷰 */}
          <div className="relative mb-6 rounded-xl overflow-hidden bg-black">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-80 object-cover"
            />
            
            {/* 타이머 오버레이 */}
            {timerState.isRunning && (
              <div className={`absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-6xl font-bold text-white drop-shadow-2xl ${
                timerState.remainingTime <= 3 ? "animate-pulse" : ""
              }`}>
                {timerState.remainingTime}
              </div>
            )}
            
            {/* 캡처 중 오버레이 */}
            {isCapturing && (
              <div className="absolute inset-0 bg-white/80 flex items-center justify-center text-xl font-semibold text-teal-400">
                📸 촬영 중...
              </div>
            )}
          </div>

          {/* 컨트롤 버튼 */}
          <div className="flex gap-3 justify-center">
            {isHost && !timerState.isRunning && capturedCount < photoCount && (
              <button
                onClick={handleStartTimer}
                disabled={!allReady && participants.filter(p => p.role !== "host").length > 0}
                className={`px-6 py-3 rounded-xl text-lg font-semibold transition-all duration-200 ${
                  (allReady || participants.filter(p => p.role !== "host").length === 0)
                    ? "bg-teal-400 text-white cursor-pointer hover:bg-teal-500"
                    : "bg-gray-300 text-white cursor-not-allowed"
                }`}
              >
                {capturedCount === 0 ? "🚀 촬영 시작!" : "📸 다음 사진"}
              </button>
            )}
            
            {capturedCount >= photoCount && (
              <button
                onClick={onPhotoSessionComplete}
                className="px-6 py-3 bg-green-400 text-white rounded-xl text-lg font-semibold cursor-pointer hover:bg-green-500 transition-all duration-200"
              >
                ✅ 편집 단계로
              </button>
            )}
            
            {!isHost && (
              <div className="p-3 bg-blue-50 rounded-xl text-gray-600 text-center">
                👑 호스트가 촬영을 진행합니다
              </div>
            )}
          </div>

          {/* 숨겨진 캔버스 (사진 캡처용) */}
          <canvas
            ref={canvasRef}
            className="hidden"
          />
        </div>

        {/* 우측: 참가자 관리 패널 */}
        <div className="bg-white rounded-2xl shadow-xl p-6">
          {/* 참가자 관리 헤더 */}
          <div className="text-center mb-6">
            <div className="text-3xl mb-2">👥</div>
            <h3 className="text-xl font-semibold text-gray-800 mb-1">
              참가자 관리
            </h3>
            <p className="text-sm text-gray-600">
              {participants.length}명 참가 중
            </p>
          </div>

          {/* 참가자 목록 */}
          <div className="mb-6">
            <div className="flex flex-col gap-3 max-h-60 overflow-y-auto">
              {participants.map((participant) => (
                <div
                  key={participant.id}
                  className={`flex items-center justify-between p-3 bg-gray-50 rounded-lg ${
                    participant.id === currentUser.id 
                      ? "border-2 border-teal-400" 
                      : "border border-gray-200"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: participant.color }}
                    />
                    <span className="font-medium text-gray-800 text-sm">
                      {participant.name}
                    </span>
                    {participant.role === "host" && (
                      <span className="px-2 py-0.5 bg-yellow-400 text-black rounded-lg text-xs font-medium">
                        👑
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-1">
                    {participant.role !== "host" && (
                      <div className={`px-2 py-0.5 rounded-lg text-xs font-medium ${
                        participant.isReady 
                          ? "bg-green-100 text-green-800" 
                          : "bg-red-100 text-red-800"
                      }`}>
                        {participant.isReady ? "✅" : "⏳"}
                      </div>
                    )}
                    
                    {/* 호스트 권한 넘기기 버튼 */}
                    {isHost && participant.role !== "host" && participant.id !== currentUser.id && (
                      <button
                        onClick={() => handleTransferHost(participant)}
                        className="px-2 py-0.5 bg-yellow-100 text-yellow-800 rounded-lg text-xs font-medium cursor-pointer hover:bg-yellow-200 transition-colors duration-200"
                      >
                        👑
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {participants.length === 0 && (
              <div className="text-center py-8 text-gray-400 text-sm">
                아직 참가자가 없습니다.
              </div>
            )}
          </div>

          {/* 액션 버튼 */}
          <div className="space-y-3">
            {!isHost && (
              <button
                onClick={handleReadyToggle}
                className={`w-full p-3 text-sm font-semibold rounded-lg cursor-pointer transition-all duration-200 ${
                  isReady 
                    ? "bg-green-100 text-green-800 border-2 border-green-800" 
                    : "bg-teal-400 text-white hover:bg-teal-500"
                }`}
              >
                {isReady ? "✅ 준비완료!" : "🚀 준비하기"}
              </button>
            )}

            {/* 안내 메시지 */}
            <div className="p-3 bg-blue-50 rounded-lg text-xs text-gray-600 text-center">
              💡 <strong>팁:</strong> {isHost 
                ? "모든 참가자가 준비되면 촬영을 시작할 수 있습니다" 
                : "준비가 되면 '준비하기' 버튼을 눌러주세요"}
            </div>
          </div>
        </div>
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