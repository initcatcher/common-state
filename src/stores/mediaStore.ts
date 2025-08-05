// 미디어(카메라) 전용 Store

import { create } from 'zustand';
import { MediaState } from '@/types/common';

interface MediaActions {
  // 카메라 스트림 초기화
  initializeCamera: () => Promise<void>;
  
  // 카메라 스트림 정리
  cleanup: () => void;
  
  // 캔버스에서 사진 캡처
  captureFromCanvas: (canvas: HTMLCanvasElement, video: HTMLVideoElement) => Promise<string | null>;
  
  // 에러 설정
  setError: (error: string | null) => void;
  
  // 권한 상태 설정
  setPermissionGranted: (granted: boolean) => void;
}

export const useMediaStore = create<MediaState & MediaActions>((set, get) => ({
  // 초기 상태
  stream: null,
  isPermissionGranted: false,
  error: null,

  // 카메라 스트림 초기화
  initializeCamera: async () => {
    try {
      set({ error: null });
      
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          width: { ideal: 640 },
          height: { ideal: 480 }
        },
        audio: false
      });
      
      set({ 
        stream, 
        isPermissionGranted: true,
        error: null 
      });
      
      console.log('카메라 스트림 초기화 성공');
      
    } catch (error) {
      console.error('카메라 접근 실패:', error);
      
      let errorMessage = '카메라에 접근할 수 없습니다.';
      
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          errorMessage = '카메라 권한이 거부되었습니다. 브라우저 설정에서 카메라 권한을 허용해주세요.';
        } else if (error.name === 'NotFoundError') {
          errorMessage = '카메라를 찾을 수 없습니다.';
        } else if (error.name === 'NotReadableError') {
          errorMessage = '카메라가 다른 애플리케이션에서 사용 중입니다.';
        }
      }
      
      set({ 
        stream: null,
        isPermissionGranted: false,
        error: errorMessage 
      });
    }
  },

  // 카메라 스트림 정리
  cleanup: () => {
    const { stream } = get();
    
    if (stream) {
      stream.getTracks().forEach(track => {
        track.stop();
        console.log('카메라 트랙 정리:', track.kind);
      });
    }
    
    set({ 
      stream: null,
      isPermissionGranted: false,
      error: null 
    });
  },

  // 캔버스에서 사진 캡처
  captureFromCanvas: async (canvas: HTMLCanvasElement, video: HTMLVideoElement): Promise<string | null> => {
    try {
      if (!video.videoWidth || !video.videoHeight) {
        throw new Error('비디오가 준비되지 않았습니다.');
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('캔버스 컨텍스트를 가져올 수 없습니다.');
      }

      // 캔버스 크기를 비디오 크기에 맞춤
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // 비디오 프레임을 캔버스에 그리기
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // 이미지 데이터 추출 (JPEG, 80% 품질)
      const imageData = canvas.toDataURL('image/jpeg', 0.8);
      
      console.log(`사진 캡처 성공: ${canvas.width}x${canvas.height}`);
      return imageData;
      
    } catch (error) {
      console.error('사진 캡처 실패:', error);
      
      const errorMessage = error instanceof Error 
        ? error.message 
        : '사진 캡처 중 오류가 발생했습니다.';
        
      set({ error: errorMessage });
      return null;
    }
  },

  // 에러 설정
  setError: (error: string | null) => {
    set({ error });
  },

  // 권한 상태 설정
  setPermissionGranted: (granted: boolean) => {
    set({ isPermissionGranted: granted });
  }
}));

// 미디어 관리를 위한 커스텀 훅
export const useMediaManager = () => {
  const {
    stream,
    isPermissionGranted,
    error,
    initializeCamera,
    cleanup,
    captureFromCanvas,
    setError
  } = useMediaStore();

  // 비디오 엘리먼트에 스트림 연결
  const connectStreamToVideo = (videoElement: HTMLVideoElement) => {
    if (stream && videoElement) {
      videoElement.srcObject = stream;
      console.log('비디오 엘리먼트에 스트림 연결됨');
    }
  };

  // 사진 캡처 헬퍼
  const capturePhoto = async (
    canvasRef: React.RefObject<HTMLCanvasElement>,
    videoRef: React.RefObject<HTMLVideoElement>
  ): Promise<string | null> => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    
    if (!canvas || !video) {
      setError('캔버스 또는 비디오 엘리먼트를 찾을 수 없습니다.');
      return null;
    }
    
    return captureFromCanvas(canvas, video);
  };

  return {
    stream,
    isPermissionGranted,
    error,
    initializeCamera,
    cleanup,
    connectStreamToVideo,
    capturePhoto,
    setError
  };
};