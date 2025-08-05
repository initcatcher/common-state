// 타이머 관련 커스텀 훅

import { useEffect, useCallback } from 'react';
import { useSessionSlice } from '@/stores/photoBoothStore';

interface UseTimerProps {
  roomCode: string;
  onTimerComplete?: () => void;
}

export const useTimer = ({ roomCode, onTimerComplete }: UseTimerProps) => {
  const {
    session,
    startPhotoTimer,
    stopPhotoTimer,
    setTimerState
  } = useSessionSlice();

  const { timerState } = session;

  // 타이머 카운트다운 효과
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (timerState.isRunning && timerState.remainingTime > 0) {
      interval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - timerState.startTime) / 1000);
        const remaining = Math.max(0, 10 - elapsed);
        
        setTimerState({
          ...timerState,
          remainingTime: remaining
        });

        // 타이머 완료 시 콜백 실행
        if (remaining === 0) {
          onTimerComplete?.();
        }
      }, 100);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [timerState.isRunning, timerState.startTime, onTimerComplete, setTimerState]);

  // 타이머 시작
  const startTimer = useCallback((duration: number = 10) => {
    startPhotoTimer(roomCode, duration);
    console.log(`타이머 시작: ${duration}초`);
  }, [roomCode, startPhotoTimer]);

  // 타이머 정지
  const stopTimer = useCallback(() => {
    stopPhotoTimer(roomCode);
    console.log('타이머 정지');
  }, [roomCode, stopPhotoTimer]);

  // 타이머 리셋
  const resetTimer = useCallback(() => {
    setTimerState({
      isRunning: false,
      remainingTime: 10,
      startTime: 0
    });
    console.log('타이머 리셋');
  }, [setTimerState]);

  return {
    // 상태
    isRunning: timerState.isRunning,
    remainingTime: timerState.remainingTime,
    startTime: timerState.startTime,
    
    // 파생 상태
    isLowTime: timerState.remainingTime <= 3,
    isComplete: timerState.remainingTime === 0,
    
    // 액션
    startTimer,
    stopTimer,
    resetTimer
  };
};