// Photo Slice - 사진 관리 (Awareness + Document 혼합)

import { StateCreator } from 'zustand';
import { PhotoboothState, PhotoboothActions, usePhotoboothConnection } from '../index';
import { Photo, TimerState } from '@/types/photobooth';

// PhotoSlice 상태 인터페이스
export interface PhotoSlice {
  photo: {
    // Document 데이터 (영속성)
    capturedPhotos: Photo[];           // 완료된 사진들
    photoSettings: {
      photoCount: number;              // 총 사진 개수
      timerDuration: number;           // 타이머 지속시간
    };
    
    // 로컬 상태 (Document에서 동기화)
    capturedCount: number;             // 현재 캡처된 개수
    
    // Awareness 데이터 (실시간) - 로컬에서 추적
    captureState: {
      isCapturing: boolean;            // 현재 캡처 중
      timerState: TimerState;          // 실시간 타이머
      isFlashing: boolean;             // 플래시 효과
      captureProgress: number;         // 캡처 진행도 (0-1)
    };
  };
}

// PhotoSlice 액션 인터페이스
export interface PhotoSliceActions {
  // Document 관련 액션 (영속성)
  addCapturedPhoto: (photo: Photo) => void;
  setCapturedPhotos: (photos: Photo[]) => void;
  setPhotoSettings: (settings: Partial<PhotoSlice['photo']['photoSettings']>) => void;
  
  // Awareness 관련 액션 (실시간)
  startPhotoTimer: (duration?: number) => void;
  stopPhotoTimer: () => void;
  setCapturing: (capturing: boolean) => void;
  setFlashing: (flashing: boolean) => void;
  setCaptureProgress: (progress: number) => void;
  
  // 복합 액션
  capturePhoto: (imageData: string, userId: string) => Promise<void>;
  resetPhotoSession: () => void;
  
  // 동기화 액션
  syncPhotoData: () => void;
  subscribeToPhotoChanges: () => void;
}

// PhotoSlice 생성 함수
export const createPhotoSlice: StateCreator<
  PhotoboothState & PhotoboothActions & PhotoSlice & PhotoSliceActions,
  [],
  [],
  PhotoSlice & PhotoSliceActions
> = (set, get) => ({
  // 초기 상태
  photo: {
    capturedPhotos: [],
    photoSettings: {
      photoCount: 5,
      timerDuration: 10
    },
    capturedCount: 0,
    captureState: {
      isCapturing: false,
      timerState: {
        isRunning: false,
        remainingTime: 10,
        startTime: 0
      },
      isFlashing: false,
      captureProgress: 0
    }
  },

  // Document 관련 액션 (영속성)
  addCapturedPhoto: (photo: Photo) => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document에 추가
    connection.arrays.capturedPhotos.push([photo]);
    
    // 로컬 상태 업데이트
    set((state) => ({
      photo: {
        ...state.photo,
        capturedPhotos: [...state.photo.capturedPhotos, photo],
        capturedCount: state.photo.capturedCount + 1
      }
    }));

    console.log(`사진 추가됨: ${photo.id}, 총 ${get().photo.capturedCount + 1}개`);
  },

  setCapturedPhotos: (photos: Photo[]) => {
    set((state) => ({
      photo: {
        ...state.photo,
        capturedPhotos: photos,
        capturedCount: photos.length
      }
    }));
  },

  setPhotoSettings: (settings) => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document에 설정 저장
    Object.entries(settings).forEach(([key, value]) => {
      connection.maps.photoSettings.set(key, value);
    });

    // 로컬 상태 업데이트
    set((state) => ({
      photo: {
        ...state.photo,
        photoSettings: {
          ...state.photo.photoSettings,
          ...settings
        }
      }
    }));

    console.log('사진 설정 업데이트:', settings);
  },

  // Awareness 관련 액션 (실시간)
  startPhotoTimer: (duration = 10) => {
    const connection = get().getConnection();
    if (!connection) return;

    const timerState: TimerState = {
      isRunning: true,
      remainingTime: duration,
      startTime: Date.now()
    };

    // Awareness에 실시간 상태 전송
    connection.awareness.setLocalStateField('photoCapture', {
      isCapturing: false,
      timerState,
      isFlashing: false,
      captureProgress: 0
    });

    // 로컬 상태 업데이트
    set((state) => ({
      photo: {
        ...state.photo,
        captureState: {
          ...state.photo.captureState,
          timerState
        }
      }
    }));

    console.log(`사진 타이머 시작: ${duration}초`);
  },

  stopPhotoTimer: () => {
    const connection = get().getConnection();
    if (!connection) return;

    const timerState: TimerState = {
      isRunning: false,
      remainingTime: 0,
      startTime: 0
    };

    // Awareness 업데이트
    connection.awareness.setLocalStateField('photoCapture', {
      ...connection.awareness.getLocalState()?.photoCapture,
      timerState
    });

    // 로컬 상태 업데이트
    set((state) => ({
      photo: {
        ...state.photo,
        captureState: {
          ...state.photo.captureState,
          timerState
        }
      }
    }));

    console.log('사진 타이머 정지');
  },

  setCapturing: (capturing: boolean) => {
    const connection = get().getConnection();
    if (!connection) return;

    // Awareness 업데이트
    connection.awareness.setLocalStateField('photoCapture', {
      ...connection.awareness.getLocalState()?.photoCapture,
      isCapturing: capturing
    });

    // 로컬 상태 업데이트
    set((state) => ({
      photo: {
        ...state.photo,
        captureState: {
          ...state.photo.captureState,
          isCapturing: capturing
        }
      }
    }));
  },

  setFlashing: (flashing: boolean) => {
    const connection = get().getConnection();
    if (!connection) return;

    // Awareness 업데이트
    connection.awareness.setLocalStateField('photoCapture', {
      ...connection.awareness.getLocalState()?.photoCapture,
      isFlashing: flashing
    });

    // 로컬 상태 업데이트
    set((state) => ({
      photo: {
        ...state.photo,
        captureState: {
          ...state.photo.captureState,
          isFlashing: flashing
        }
      }
    }));
  },

  setCaptureProgress: (progress: number) => {
    const connection = get().getConnection();
    if (!connection) return;

    // Awareness 업데이트
    connection.awareness.setLocalStateField('photoCapture', {
      ...connection.awareness.getLocalState()?.photoCapture,
      captureProgress: progress
    });

    // 로컬 상태 업데이트
    set((state) => ({
      photo: {
        ...state.photo,
        captureState: {
          ...state.photo.captureState,
          captureProgress: progress
        }
      }
    }));
  },

  // 복합 액션
  capturePhoto: async (imageData: string, userId: string) => {
    const { getRoomCode, addCapturedPhoto, setCapturing, setFlashing } = get();
    const roomCode = getRoomCode();
    
    if (!roomCode || !userId) {
      console.error('룸 코드 또는 사용자 ID가 없습니다.');
      return;
    }

    try {
      // 캡처 시작
      setCapturing(true);
      setFlashing(true);

      // 사진 데이터 생성
      const photo: Photo = {
        id: `${roomCode}-${userId}-${Date.now()}`,
        roomCode,
        userId,
        imageData,
        timestamp: Date.now(),
        order: get().photo.capturedCount + 1
      };

      // Document에 사진 추가
      addCapturedPhoto(photo);

      // 플래시 효과 (0.5초 후 제거)
      setTimeout(() => {
        setFlashing(false);
      }, 500);

      console.log(`사진 캡처 완료: ${photo.id}`);

    } catch (error) {
      console.error('사진 캡처 실패:', error);
    } finally {
      // 캡처 완료
      setCapturing(false);
    }
  },

  resetPhotoSession: () => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document 초기화
    connection.arrays.capturedPhotos.delete(0, connection.arrays.capturedPhotos.length);

    // Awareness 초기화
    connection.awareness.setLocalStateField('photoCapture', {
      isCapturing: false,
      timerState: {
        isRunning: false,
        remainingTime: 10,
        startTime: 0
      },
      isFlashing: false,
      captureProgress: 0
    });

    // 로컬 상태 초기화
    set((state) => ({
      photo: {
        ...state.photo,
        capturedPhotos: [],
        capturedCount: 0,
        captureState: {
          isCapturing: false,
          timerState: {
            isRunning: false,
            remainingTime: 10,
            startTime: 0
          },
          isFlashing: false,
          captureProgress: 0
        }
      }
    }));

    console.log('사진 세션 리셋됨');
  },

  // 동기화 액션
  syncPhotoData: () => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document에서 사진 목록 동기화
    const photos = connection.arrays.capturedPhotos.toArray() as Photo[];
    get().setCapturedPhotos(photos);

    // Document에서 설정 동기화
    const photoCount = connection.maps.photoSettings.get('photoCount') || 5;
    const timerDuration = connection.maps.photoSettings.get('timerDuration') || 10;
    
    set((state) => ({
      photo: {
        ...state.photo,
        photoSettings: {
          photoCount,
          timerDuration
        }
      }
    }));

    console.log(`사진 데이터 동기화됨: ${photos.length}개 사진`);
  },

  subscribeToPhotoChanges: () => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document 변경 감지
    const handlePhotosChange = () => {
      get().syncPhotoData();
    };

    const handleSettingsChange = () => {
      get().syncPhotoData();
    };

    // Awareness 변경 감지
    const handleAwarenessChange = () => {
      const awarenessStates = connection.awareness.getStates();
      
      // 다른 사용자들의 캡처 상태 처리 (필요시)
      awarenessStates.forEach((state: any, clientId: number) => {
        if (clientId === connection.awareness.clientID) return;
        
        const photoCapture = state.photoCapture;
        if (photoCapture) {
          // 다른 사용자의 캡처 상태를 UI에 반영할 수 있음
          console.log(`사용자 ${clientId}의 캡처 상태:`, photoCapture);
        }
      });
    };

    // 리스너 등록
    connection.arrays.capturedPhotos.observe(handlePhotosChange);  
    connection.maps.photoSettings.observe(handleSettingsChange);
    connection.awareness.on('change', handleAwarenessChange);

    // 초기 동기화
    get().syncPhotoData();

    console.log('사진 변경 감지 구독 시작됨');

    // 정리 함수 반환
    return () => {
      connection.arrays.capturedPhotos.unobserve(handlePhotosChange);
      connection.maps.photoSettings.unobserve(handleSettingsChange);
      connection.awareness.off('change', handleAwarenessChange);
    };
  }
});