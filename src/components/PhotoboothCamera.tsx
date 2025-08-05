"use client";

import { useState, useEffect, useRef } from "react";
import { getRoomConnection, startTimer, addCapturedPhoto } from "@/store/roomStore";
import { User } from "@/hooks/useUserManager";
import { UserCursors } from "@/components/UserCursors";

export interface PhotoboothCameraProps {
  roomCode: string;
  currentUser: User;
  isHost: boolean;
  onPhotoSessionComplete: () => void;
}

interface TimerState {
  isRunning: boolean;
  remainingTime: number;
  startTime: number;
}

export const PhotoboothCamera: React.FC<PhotoboothCameraProps> = ({
  roomCode,
  currentUser,
  isHost,
  onPhotoSessionComplete
}) => {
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
    <div className="p-5 bg-white rounded-2xl shadow-xl max-w-3xl mx-auto">
      {/* 헤더 */}
      <div className="text-center mb-8">
        <h2 className="text-3xl font-semibold text-gray-800 mb-2">
          📸 포토 촬영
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
      <div className="relative mb-8 rounded-xl overflow-hidden bg-black">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-96 object-cover"
        />
        
        {/* 타이머 오버레이 */}
        {timerState.isRunning && (
          <div className={`absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-8xl font-bold text-white drop-shadow-2xl ${
            timerState.remainingTime <= 3 ? "animate-pulse" : ""
          }`}>
            {timerState.remainingTime}
          </div>
        )}
        
        {/* 캡처 중 오버레이 */}
        {isCapturing && (
          <div className="absolute inset-0 bg-white/80 flex items-center justify-center text-2xl font-semibold text-teal-400">
            📸 촬영 중...
          </div>
        )}
      </div>

      {/* 컨트롤 버튼 */}
      <div className="text-center">
        {isHost && !timerState.isRunning && capturedCount < photoCount && (
          <button
            onClick={handleStartTimer}
            className="px-8 py-4 bg-teal-400 text-white rounded-xl text-lg font-semibold cursor-pointer transition-all duration-200 hover:bg-teal-500"
          >
            {capturedCount === 0 ? "🚀 촬영 시작!" : "📸 다음 사진"}
          </button>
        )}
        
        {!isHost && (
          <div className="p-4 bg-blue-50 rounded-xl text-gray-600">
            👑 호스트가 촬영을 진행합니다
          </div>
        )}
      </div>

      {/* 숨겨진 캔버스 (사진 캡처용) */}
      <canvas
        ref={canvasRef}
        className="hidden"
      />

      {/* 실시간 마우스 커서 표시 */}
      <UserCursors />
    </div>
  );
};