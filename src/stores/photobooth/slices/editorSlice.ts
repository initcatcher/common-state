// Editor Slice - 사진 편집 (Awareness + Document 혼합)

import { StateCreator } from 'zustand';
import { PhotoboothState, PhotoboothActions } from '../index';
import { PhotoOption } from '@/types/photobooth';

// EditorSlice 상태 인터페이스
export interface EditorSlice {
  editor: {
    // Document 데이터 (영속성)  
    finalResults: {
      selectedPhotos: string[];         // 최종 선택된 사진 ID들
      frameType: 1 | 2 | 4;            // 선택된 프레임 타입
      photoOptions: PhotoOption[];      // 최종 편집 옵션들
      isCompleted: boolean;             // 편집 완료 여부
    };
    
    // 로컬 상태 (Document에서 동기화)
    availablePhotos: string[];          // 선택 가능한 사진들
    
    // Awareness 데이터 (실시간)
    liveEditing: {
      currentPromptInputs: Map<string, {  // 실시간 프롬프트 입력
        photoId: string;
        value: string;
        isEditing: boolean;
        userId: string;
      }>;
      hoveredPhoto: string | null;       // 현재 호버중인 사진
      selectedInProgress: string[];      // 선택 진행 중인 사진들
    };
  };
}

// EditorSlice 액션 인터페이스
export interface EditorSliceActions {
  // Document 관련 액션 (영속성)
  setSelectedPhotos: (photoIds: string[]) => void;
  setFrameType: (frameType: 1 | 2 | 4) => void;
  updatePhotoOption: (photoId: string, option: Partial<PhotoOption>) => void;
  finalizeEditing: () => void;
  resetEditor: () => void;
  
  // Awareness 관련 액션 (실시간)
  startPromptInput: (photoId: string, userId: string) => void;
  updatePromptInput: (photoId: string, value: string, userId: string) => void;
  finishPromptInput: (photoId: string, userId: string) => void;
  setHoveredPhoto: (photoId: string | null) => void;
  addToSelectionProgress: (photoId: string) => void;
  removeFromSelectionProgress: (photoId: string) => void;
  
  // 복합 액션
  togglePhotoSelection: (photoId: string) => void;
  commitPromptEdit: (photoId: string, prompt: string) => void;
  
  // 동기화 액션
  syncEditorData: () => void;
  subscribeToEditorChanges: () => void;
  
  // 검증 액션
  canSelectMorePhotos: () => boolean;
  getMaxSelectionCount: () => number;
  isPhotoSelected: (photoId: string) => boolean;
}

// EditorSlice 생성 함수
export const createEditorSlice: StateCreator<
  PhotoboothState & PhotoboothActions & EditorSlice & EditorSliceActions,
  [],
  [],
  EditorSlice & EditorSliceActions
> = (set, get) => ({
  // 초기 상태
  editor: {
    finalResults: {
      selectedPhotos: [],
      frameType: 4,
      photoOptions: [],
      isCompleted: false
    },
    availablePhotos: [],
    liveEditing: {
      currentPromptInputs: new Map(),
      hoveredPhoto: null,
      selectedInProgress: []
    }
  },

  // Document 관련 액션 (영속성)
  setSelectedPhotos: (photoIds: string[]) => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document에 저장
    connection.maps.editorResults.set('selectedPhotos', photoIds);
    
    // 로컬 상태 업데이트
    set((state) => ({
      editor: {
        ...state.editor,
        finalResults: {
          ...state.editor.finalResults,
          selectedPhotos: photoIds
        }
      }
    }));

    console.log(`선택된 사진 업데이트: ${photoIds.length}개`);
  },

  setFrameType: (frameType: 1 | 2 | 4) => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document에 저장
    connection.maps.editorResults.set('frameType', frameType);
    
    // 프레임 변경 시 선택된 사진 수 조정
    const currentSelected = get().editor.finalResults.selectedPhotos;
    const adjustedSelected = currentSelected.slice(0, frameType);
    
    if (adjustedSelected.length !== currentSelected.length) {
      get().setSelectedPhotos(adjustedSelected);
    }

    // 로컬 상태 업데이트
    set((state) => ({
      editor: {
        ...state.editor,
        finalResults: {
          ...state.editor.finalResults,
          frameType
        }
      }
    }));

    console.log(`프레임 타입 변경: ${frameType}칸`);
  },

  updatePhotoOption: (photoId: string, option: Partial<PhotoOption>) => {
    const connection = get().getConnection();
    if (!connection) return;

    const currentOptions = get().editor.finalResults.photoOptions;
    const existingIndex = currentOptions.findIndex(opt => opt.photoId === photoId);
    
    let newOptions: PhotoOption[];
    
    if (existingIndex >= 0) {
      // 기존 옵션 업데이트
      newOptions = currentOptions.map((opt, index) => 
        index === existingIndex 
          ? { ...opt, ...option }
          : opt
      );
    } else {
      // 새 옵션 추가
      newOptions = [
        ...currentOptions,
        { photoId, ...option }
      ];
    }

    // Document에 저장
    connection.maps.editorResults.set('photoOptions', newOptions);
    
    // 로컬 상태 업데이트
    set((state) => ({
      editor: {
        ...state.editor,
        finalResults: {
          ...state.editor.finalResults,
          photoOptions: newOptions
        }
      }
    }));

    console.log(`사진 ${photoId} 옵션 업데이트:`, option);
  },

  finalizeEditing: () => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document에 완료 상태 저장
    connection.maps.editorResults.set('isCompleted', true);
    connection.maps.editorResults.set('completedAt', Date.now());
    
    // 로컬 상태 업데이트
    set((state) => ({
      editor: {
        ...state.editor,
        finalResults: {
          ...state.editor.finalResults,
          isCompleted: true
        }
      }
    }));

    console.log('편집 완료 처리됨');
  },

  resetEditor: () => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document 초기화
    connection.maps.editorResults.set('selectedPhotos', []);
    connection.maps.editorResults.set('photoOptions', []);
    connection.maps.editorResults.set('isCompleted', false);
    connection.maps.editorResults.delete('completedAt');

    // Awareness 초기화
    connection.awareness.setLocalStateField('editorState', {
      promptInputs: {},
      hoveredPhoto: null,
      selectedInProgress: []
    });

    // 로컬 상태 초기화
    set((state) => ({
      editor: {
        ...state.editor,
        finalResults: {
          selectedPhotos: [],
          frameType: 4,
          photoOptions: [],
          isCompleted: false
        },
        liveEditing: {
          currentPromptInputs: new Map(),
          hoveredPhoto: null,
          selectedInProgress: []
        }
      }
    }));

    console.log('편집기 리셋됨');
  },

  // Awareness 관련 액션 (실시간)
  startPromptInput: (photoId: string, userId: string) => {
    const connection = get().getConnection();
    if (!connection) return;

    // Awareness 업데이트
    const currentState = connection.awareness.getLocalState()?.editorState || {};
    connection.awareness.setLocalStateField('editorState', {
      ...currentState,
      promptInputs: {
        ...currentState.promptInputs,
        [photoId]: {
          photoId,
          value: '',
          isEditing: true,
          userId
        }
      }
    });

    // 로컬 상태 업데이트
    set((state) => {
      const newInputs = new Map(state.editor.liveEditing.currentPromptInputs);
      newInputs.set(photoId, {
        photoId,
        value: '',
        isEditing: true,
        userId
      });
      
      return {
        editor: {
          ...state.editor,
          liveEditing: {
            ...state.editor.liveEditing,
            currentPromptInputs: newInputs
          }
        }
      };
    });

    console.log(`프롬프트 입력 시작: ${photoId}`);
  },

  updatePromptInput: (photoId: string, value: string, userId: string) => {
    const connection = get().getConnection();
    if (!connection) return;

    // Awareness 업데이트 (실시간)
    const currentState = connection.awareness.getLocalState()?.editorState || {};
    connection.awareness.setLocalStateField('editorState', {
      ...currentState,
      promptInputs: {
        ...currentState.promptInputs,
        [photoId]: {
          photoId,
          value,
          isEditing: true,
          userId
        }
      }
    });

    // 로컬 상태 업데이트
    set((state) => {
      const newInputs = new Map(state.editor.liveEditing.currentPromptInputs);
      newInputs.set(photoId, {
        photoId,
        value,
        isEditing: true,
        userId
      });
      
      return {
        editor: {
          ...state.editor,
          liveEditing: {
            ...state.editor.liveEditing,
            currentPromptInputs: newInputs
          }
        }
      };
    });
  },

  finishPromptInput: (photoId: string, userId: string) => {
    const connection = get().getConnection();
    if (!connection) return;

    // Awareness에서 제거
    const currentState = connection.awareness.getLocalState()?.editorState || {};
    const { [photoId]: removed, ...remainingInputs } = currentState.promptInputs || {};
    
    connection.awareness.setLocalStateField('editorState', {
      ...currentState,
      promptInputs: remainingInputs
    });

    // 로컬 상태 업데이트
    set((state) => {
      const newInputs = new Map(state.editor.liveEditing.currentPromptInputs);
      newInputs.delete(photoId);
      
      return {
        editor: {
          ...state.editor,
          liveEditing: {
            ...state.editor.liveEditing,
            currentPromptInputs: newInputs
          }
        }
      };
    });

    console.log(`프롬프트 입력 완료: ${photoId}`);
  },

  setHoveredPhoto: (photoId: string | null) => {
    const connection = get().getConnection();
    if (!connection) return;

    // Awareness 업데이트
    const currentState = connection.awareness.getLocalState()?.editorState || {};
    connection.awareness.setLocalStateField('editorState', {
      ...currentState,
      hoveredPhoto: photoId
    });

    // 로컬 상태 업데이트
    set((state) => ({
      editor: {
        ...state.editor,
        liveEditing: {
          ...state.editor.liveEditing,
          hoveredPhoto: photoId
        }
      }
    }));
  },

  addToSelectionProgress: (photoId: string) => {
    const connection = get().getConnection();
    if (!connection) return;

    const currentState = connection.awareness.getLocalState()?.editorState || {};
    const currentProgress = currentState.selectedInProgress || [];
    
    if (!currentProgress.includes(photoId)) {
      const newProgress = [...currentProgress, photoId];
      
      connection.awareness.setLocalStateField('editorState', {
        ...currentState,
        selectedInProgress: newProgress
      });

      set((state) => ({
        editor: {
          ...state.editor,
          liveEditing: {
            ...state.editor.liveEditing,
            selectedInProgress: newProgress
          }
        }
      }));
    }
  },

  removeFromSelectionProgress: (photoId: string) => {
    const connection = get().getConnection();
    if (!connection) return;

    const currentState = connection.awareness.getLocalState()?.editorState || {};
    const currentProgress = currentState.selectedInProgress || [];
    const newProgress = currentProgress.filter((id: string) => id !== photoId);
    
    connection.awareness.setLocalStateField('editorState', {
      ...currentState,
      selectedInProgress: newProgress
    });

    set((state) => ({
      editor: {
        ...state.editor,
        liveEditing: {
          ...state.editor.liveEditing,
          selectedInProgress: newProgress
        }
      }
    }));
  },

  // 복합 액션
  togglePhotoSelection: (photoId: string) => {
    const { editor, setSelectedPhotos, addToSelectionProgress, removeFromSelectionProgress } = get();
    const { selectedPhotos, frameType } = editor.finalResults;
    const isSelected = selectedPhotos.includes(photoId);
    
    if (isSelected) {
      // 선택 해제
      const newSelected = selectedPhotos.filter(id => id !== photoId);
      setSelectedPhotos(newSelected);
      removeFromSelectionProgress(photoId);
    } else {
      // 선택 추가
      addToSelectionProgress(photoId);
      
      let newSelected: string[];
      if (selectedPhotos.length < frameType) {
        newSelected = [...selectedPhotos, photoId];
      } else {
        // 최대 개수에 도달했으면 첫 번째를 제거하고 새 사진 추가
        newSelected = [...selectedPhotos.slice(1), photoId];
      }
      
      setSelectedPhotos(newSelected);
      removeFromSelectionProgress(photoId);
    }

    console.log(`사진 선택 토글: ${photoId}, 선택됨: ${!isSelected}`);
  },

  commitPromptEdit: (photoId: string, prompt: string) => {
    const { updatePhotoOption, finishPromptInput, user } = get();
    
    if (!user?.currentUser) return;

    // Document에 최종 프롬프트 저장
    updatePhotoOption(photoId, { prompt });
    
    // Awareness에서 실시간 입력 상태 제거
    finishPromptInput(photoId, user.currentUser.id);

    console.log(`프롬프트 편집 완료: ${photoId} = "${prompt}"`);
  },

  // 동기화 액션
  syncEditorData: () => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document에서 데이터 동기화
    const selectedPhotos = connection.maps.editorResults.get('selectedPhotos') || [];
    const frameType = connection.maps.editorResults.get('frameType') || 4;
    const photoOptions = connection.maps.editorResults.get('photoOptions') || [];
    const isCompleted = connection.maps.editorResults.get('isCompleted') || false;

    set((state) => ({
      editor: {
        ...state.editor,
        finalResults: {
          selectedPhotos,
          frameType,
          photoOptions,
          isCompleted
        }
      }
    }));

    console.log(`편집기 데이터 동기화됨: ${selectedPhotos.length}개 선택됨`);
  },

  subscribeToEditorChanges: () => {
    const connection = get().getConnection();
    if (!connection) return;

    // Document 변경 감지
    const handleEditorResultsChange = () => {
      get().syncEditorData();
    };

    // Awareness 변경 감지
    const handleAwarenessChange = () => {
      const awarenessStates = connection.awareness.getStates();
      const allPromptInputs = new Map();
      let anyHovered: string | null = null;
      const allSelectionProgress: string[] = [];
      
      awarenessStates.forEach((state: any, clientId: number) => {
        const editorState = state.editorState;
        if (editorState) {
          // 다른 사용자들의 프롬프트 입력 상태 수집
          Object.entries(editorState.promptInputs || {}).forEach(([photoId, input]: [string, any]) => {
            if (clientId !== connection.awareness.clientID) {
              allPromptInputs.set(`${clientId}-${photoId}`, input);
            }
          });

          // 호버 상태 수집 (다른 사용자)
          if (editorState.hoveredPhoto && clientId !== connection.awareness.clientID) {
            anyHovered = editorState.hoveredPhoto;
          }

          // 선택 진행 상태 수집
          if (editorState.selectedInProgress) {
            allSelectionProgress.push(...editorState.selectedInProgress);
          }
        }
      });

      // 로컬 상태에 다른 사용자들의 실시간 상태 반영
      set((state) => ({
        editor: {
          ...state.editor,
          liveEditing: {
            ...state.editor.liveEditing,
            currentPromptInputs: allPromptInputs,
            // hoveredPhoto는 다른 사용자 것은 직접 반영하지 않음 (UI 혼란 방지)
            selectedInProgress: Array.from(new Set(allSelectionProgress))
          }
        }
      }));
    };

    // 리스너 등록
    connection.maps.editorResults.observe(handleEditorResultsChange);
    connection.awareness.on('change', handleAwarenessChange);

    // 초기 동기화
    get().syncEditorData();

    console.log('편집기 변경 감지 구독 시작됨');

    // 정리 함수 반환
    return () => {
      connection.maps.editorResults.unobserve(handleEditorResultsChange);
      connection.awareness.off('change', handleAwarenessChange);
    };
  },

  // 검증 액션
  canSelectMorePhotos: () => {
    const { editor } = get();
    return editor.finalResults.selectedPhotos.length < editor.finalResults.frameType;
  },

  getMaxSelectionCount: () => {
    const { editor } = get();
    return editor.finalResults.frameType;
  },

  isPhotoSelected: (photoId: string) => {
    const { editor } = get();
    return editor.finalResults.selectedPhotos.includes(photoId);
  }
});