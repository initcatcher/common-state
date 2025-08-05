// Editor Slice - 사진 편집 관련 상태

import { StateCreator } from 'zustand';
import { PhotoOption } from '@/types/photobooth';

export interface EditorSlice {
  // 상태
  editor: {
    selectedPhotos: string[];
    frameType: 1 | 2 | 4;
    photoOptions: PhotoOption[];
  };
  
  // 액션
  setSelectedPhotos: (photoIds: string[]) => void;
  setFrameType: (frameType: 1 | 2 | 4) => void;
  setPhotoOptions: (options: PhotoOption[]) => void;
  
  // 복합 액션
  togglePhotoSelection: (photoId: string) => void;
  updatePhotoOption: (photoId: string, option: Partial<PhotoOption>) => void;
  removePhotoOption: (photoId: string) => void;
  resetEditor: () => void;
  
  // 선택 검증
  canSelectMorePhotos: () => boolean;
  getSelectedCount: () => number;
  getMaxSelectionCount: () => number;
}

export const createEditorSlice: StateCreator<
  EditorSlice,
  [],
  [],
  EditorSlice
> = (set, get) => ({
  // 초기 상태
  editor: {
    selectedPhotos: [],
    frameType: 4,
    photoOptions: []
  },

  // 선택된 사진들 설정
  setSelectedPhotos: (photoIds: string[]) => {
    set((state) => ({
      editor: { ...state.editor, selectedPhotos: photoIds }
    }));
  },

  // 프레임 타입 설정
  setFrameType: (frameType: 1 | 2 | 4) => {
    set((state) => {
      // 프레임 타입 변경 시 선택된 사진 수 조정
      const maxPhotos = frameType;
      const selectedPhotos = state.editor.selectedPhotos.slice(0, maxPhotos);
      
      return {
        editor: {
          ...state.editor,
          frameType,
          selectedPhotos
        }
      };
    });
    
    console.log(`프레임 타입이 ${frameType}칸으로 변경됨`);
  },

  // 사진 옵션들 설정
  setPhotoOptions: (options: PhotoOption[]) => {
    set((state) => ({
      editor: { ...state.editor, photoOptions: options }
    }));
  },

  // 사진 선택 토글
  togglePhotoSelection: (photoId: string) => {
    set((state) => {
      const { selectedPhotos, frameType } = state.editor;
      const isSelected = selectedPhotos.includes(photoId);
      
      let newSelected: string[];
      
      if (isSelected) {
        // 선택 해제
        newSelected = selectedPhotos.filter(id => id !== photoId);
      } else {
        // 선택 추가 (최대 개수 제한)
        if (selectedPhotos.length < frameType) {
          newSelected = [...selectedPhotos, photoId];
        } else {
          // 최대 개수에 도달했으면 첫 번째를 제거하고 새 사진 추가
          newSelected = [...selectedPhotos.slice(1), photoId];
        }
      }
      
      return {
        editor: { ...state.editor, selectedPhotos: newSelected }
      };
    });
  },

  // 사진 옵션 업데이트
  updatePhotoOption: (photoId: string, option: Partial<PhotoOption>) => {
    set((state) => {
      const existingOptions = state.editor.photoOptions;
      const existingIndex = existingOptions.findIndex(opt => opt.photoId === photoId);
      
      let newOptions: PhotoOption[];
      
      if (existingIndex >= 0) {
        // 기존 옵션 업데이트
        newOptions = existingOptions.map((opt, index) => 
          index === existingIndex 
            ? { ...opt, ...option }
            : opt
        );
      } else {
        // 새 옵션 추가
        newOptions = [
          ...existingOptions,
          { photoId, ...option }
        ];
      }
      
      return {
        editor: { ...state.editor, photoOptions: newOptions }
      };
    });
    
    console.log(`사진 ${photoId} 옵션 업데이트:`, option);
  },

  // 사진 옵션 제거
  removePhotoOption: (photoId: string) => {
    set((state) => ({
      editor: {
        ...state.editor,
        photoOptions: state.editor.photoOptions.filter(opt => opt.photoId !== photoId)
      }
    }));
  },

  // 편집기 리셋
  resetEditor: () => {
    set((state) => ({
      editor: {
        ...state.editor,
        selectedPhotos: [],
        photoOptions: []
      }
    }));
    
    console.log('편집기 리셋됨');
  },

  // 더 많은 사진을 선택할 수 있는지 확인
  canSelectMorePhotos: () => {
    const { editor } = get();
    return editor.selectedPhotos.length < editor.frameType;
  },

  // 선택된 사진 개수
  getSelectedCount: () => {
    const { editor } = get();
    return editor.selectedPhotos.length;
  },

  // 최대 선택 가능한 사진 개수
  getMaxSelectionCount: () => {
    const { editor } = get();
    return editor.frameType;
  }
});