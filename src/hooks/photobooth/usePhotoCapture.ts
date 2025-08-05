// 사진 캡처 관련 커스텀 훅

import { useRef, useCallback } from 'react';
import { useMediaManager } from '@/stores/mediaStore';
import { useSessionSlice } from '@/stores/photoBoothStore';
import { Photo } from '@/types/photobooth';

interface UsePhotoCaptureProps {
  roomCode: string;
  userId: string;
}

export const usePhotoCapture = ({ roomCode, userId }: UsePhotoCaptureProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  
  const { capturePhoto, error: mediaError } = useMediaManager();
  const {
    session,
    addPhoto,
    incrementCapturedCount,
    setIsCapturing
  } = useSessionSlice();

  // 사진 캡처 실행
  const handlePhotoCapture = useCallback(async (): Promise<boolean> => {
    if (session.isCapturing) {
      console.log('이미 캡처 중입니다.');
      return false;
    }

    setIsCapturing(true);

    try {
      const imageData = await capturePhoto(canvasRef, videoRef);
      
      if (!imageData) {
        console.error('사진 캡처 실패');
        return false;
      }

      // 사진 데이터 생성
      const photo: Photo = {
        id: `${roomCode}-${userId}-${Date.now()}`,
        roomCode,
        userId,
        imageData,
        timestamp: Date.now(),
        order: session.capturedCount + 1
      };

      // Store에 사진 추가
      addPhoto(roomCode, photo);
      incrementCapturedCount();

      console.log(`사진 ${session.capturedCount + 1}/${session.photoCount} 캡처 완료`);
      return true;

    } catch (error) {
      console.error('사진 캡처 중 오류:', error);
      return false;
    } finally {
      setIsCapturing(false);
    }
  }, [
    session.isCapturing,
    session.capturedCount,
    session.photoCount,
    roomCode,
    userId,
    capturePhoto,
    addPhoto,
    incrementCapturedCount,
    setIsCapturing
  ]);

  // 캡처 완료 여부 확인
  const isSessionComplete = session.capturedCount >= session.photoCount;
  
  // 다음 사진 가능 여부
  const canCaptureNext = session.capturedCount < session.photoCount && !session.isCapturing;

  return {
    // Refs
    canvasRef,
    videoRef,
    
    // 상태
    capturedCount: session.capturedCount,
    photoCount: session.photoCount,
    isCapturing: session.isCapturing,
    isSessionComplete,
    canCaptureNext,
    error: mediaError,
    
    // 액션
    handlePhotoCapture
  };
};