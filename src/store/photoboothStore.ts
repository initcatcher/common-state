import { createStore } from "zustand";
// @ts-ignore - zustand-middleware-yjs types issue
import yjs from "zustand-middleware-yjs";
import { ydoc, wsProvider, awareness, photoboothMap } from "./index";

export type PhotoCaptureMethod = 'screen' | 'canvas' | 'upload';

export type PhotoCard = {
  id: string;
  title: string;
  imageData: string; // Base64 encoded image
  captureMethod: PhotoCaptureMethod;
  createdBy: string;
  createdAt: number;
  lastModified: number;
  width: number;
  height: number;
  fileSize: number;
};

type PhotoboothState = {
  photoCards: Record<string, PhotoCard>;
  uploadProgress: Record<string, number>;
  isCapturing: boolean;
};

type PhotoboothAction = {
  captureScreen: (title: string, createdBy: string) => Promise<string | null>;
  captureCanvas: (canvas: HTMLCanvasElement, title: string, createdBy: string) => string;
  uploadImage: (file: File, title: string, createdBy: string) => Promise<string | null>;
  deletePhoto: (photoId: string) => void;
  setUploadProgress: (photoId: string, progress: number) => void;
  setIsCapturing: (capturing: boolean) => void;
};

export type PhotoboothStore = PhotoboothAction & PhotoboothState;

// 이미지 최적화 함수
const optimizeImage = (
  canvas: HTMLCanvasElement, 
  maxWidth = 1200, 
  maxHeight = 800, 
  quality = 0.8
): { dataUrl: string; width: number; height: number; fileSize: number } => {
  const ctx = canvas.getContext('2d')!;
  let { width, height } = canvas;

  // 크기 조정
  if (width > maxWidth || height > maxHeight) {
    const ratio = Math.min(maxWidth / width, maxHeight / height);
    width *= ratio;
    height *= ratio;
  }

  const optimizedCanvas = document.createElement('canvas');
  optimizedCanvas.width = width;
  optimizedCanvas.height = height;
  const optimizedCtx = optimizedCanvas.getContext('2d')!;
  
  optimizedCtx.drawImage(canvas, 0, 0, width, height);
  
  const dataUrl = optimizedCanvas.toDataURL('image/jpeg', quality);
  const fileSize = Math.round((dataUrl.length * 3) / 4); // Base64 크기 추정
  
  return { dataUrl, width, height, fileSize };
};

export const createPhotoboothStore = () => {
  return createStore<PhotoboothStore>()(
    yjs(ydoc, "photobooth", (set: any, get: any) => ({
      photoCards: {},
      uploadProgress: {},
      isCapturing: false,

      captureScreen: async (title: string, createdBy: string) => {
        try {
          set({ isCapturing: true });
          
          const stream = await navigator.mediaDevices.getDisplayMedia({
            video: { mediaSource: 'screen' }
          });
          
          const video = document.createElement('video');
          video.srcObject = stream;
          video.play();
          
          return new Promise<string>((resolve) => {
            video.onloadedmetadata = () => {
              const canvas = document.createElement('canvas');
              canvas.width = video.videoWidth;
              canvas.height = video.videoHeight;
              
              const ctx = canvas.getContext('2d')!;
              ctx.drawImage(video, 0, 0);
              
              // 스트림 정리
              stream.getTracks().forEach(track => track.stop());
              
              const { dataUrl, width, height, fileSize } = optimizeImage(canvas);
              
              const photoId = `photo_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
              const newPhoto: PhotoCard = {
                id: photoId,
                title,
                imageData: dataUrl,
                captureMethod: 'screen',
                createdBy,
                createdAt: Date.now(),
                lastModified: Date.now(),
                width,
                height,
                fileSize,
              };
              
              set((state: PhotoboothStore) => ({
                photoCards: {
                  ...state.photoCards,
                  [photoId]: newPhoto,
                },
                isCapturing: false,
              }));
              
              resolve(photoId);
            };
          });
        } catch (error) {
          console.error('스크린 캡처 실패:', error);
          set({ isCapturing: false });
          return null;
        }
      },

      captureCanvas: (canvas: HTMLCanvasElement, title: string, createdBy: string) => {
        const { dataUrl, width, height, fileSize } = optimizeImage(canvas);
        
        const photoId = `photo_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
        const newPhoto: PhotoCard = {
          id: photoId,
          title,
          imageData: dataUrl,
          captureMethod: 'canvas',
          createdBy,
          createdAt: Date.now(),
          lastModified: Date.now(),
          width,
          height,
          fileSize,
        };
        
        set((state: PhotoboothStore) => ({
          photoCards: {
            ...state.photoCards,
            [photoId]: newPhoto,
          },
        }));
        
        return photoId;
      },

      uploadImage: async (file: File, title: string, createdBy: string) => {
        if (!file.type.startsWith('image/')) {
          alert('이미지 파일만 업로드 가능합니다.');
          return null;
        }

        const photoId = `photo_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
        
        return new Promise<string>((resolve) => {
          const reader = new FileReader();
          
          reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
              const canvas = document.createElement('canvas');
              canvas.width = img.width;
              canvas.height = img.height;
              
              const ctx = canvas.getContext('2d')!;
              ctx.drawImage(img, 0, 0);
              
              const { dataUrl, width, height, fileSize } = optimizeImage(canvas);
              
              const newPhoto: PhotoCard = {
                id: photoId,
                title,
                imageData: dataUrl,
                captureMethod: 'upload',
                createdBy,
                createdAt: Date.now(),
                lastModified: Date.now(),
                width,
                height,
                fileSize,
              };
              
              set((state: PhotoboothStore) => ({
                photoCards: {
                  ...state.photoCards,
                  [photoId]: newPhoto,
                },
                uploadProgress: {
                  ...state.uploadProgress,
                  [photoId]: 100,
                },
              }));
              
              resolve(photoId);
            };
            
            img.src = e.target?.result as string;
          };
          
          reader.onprogress = (e) => {
            if (e.lengthComputable) {
              const progress = Math.round((e.loaded / e.total) * 100);
              set((state: PhotoboothStore) => ({
                uploadProgress: {
                  ...state.uploadProgress,
                  [photoId]: progress,
                },
              }));
            }
          };
          
          reader.readAsDataURL(file);
        });
      },

      deletePhoto: (photoId: string) =>
        set((state: PhotoboothStore) => {
          const { [photoId]: removed, ...rest } = state.photoCards;
          const { [photoId]: removedProgress, ...restProgress } = state.uploadProgress;
          return { 
            photoCards: rest,
            uploadProgress: restProgress,
          };
        }),

      setUploadProgress: (photoId: string, progress: number) =>
        set((state: PhotoboothStore) => ({
          uploadProgress: {
            ...state.uploadProgress,
            [photoId]: progress,
          },
        })),

      setIsCapturing: (capturing: boolean) =>
        set({ isCapturing: capturing }),
    }))
  );
};