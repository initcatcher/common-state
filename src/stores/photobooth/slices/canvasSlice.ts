// Canvas Slice - 캔버스 상태 (Awareness 전용)

import { StateCreator } from 'zustand';
import { PhotoboothState, PhotoboothActions } from '../index';

// 캔버스 도구 타입
export type CanvasTool = 'select' | 'draw' | 'erase' | 'text';

// 캔버스 상호작용 상태
export interface CanvasInteraction {
  tool: CanvasTool;
  color: string;
  brushSize: number;
  isDrawing: boolean;
  lastPosition: { x: number; y: number } | null;
}

// CanvasSlice 상태 인터페이스
export interface CanvasSlice {
  canvas: {
    // 로컬 캔버스 상태
    localInteraction: CanvasInteraction;
    
    // 다른 사용자들의 캔버스 상태 (awareness에서 받음)
    remoteInteractions: Map<number, CanvasInteraction & { 
      user: { 
        id: string; 
        name: string; 
        color: string; 
      };
      timestamp: number;
    }>;
    
    // 캔버스 표시 설정
    showRemoteInteractions: boolean;
    
    // 캔버스 뷰 상태
    viewState: {
      zoom: number;
      pan: { x: number; y: number };
      isFullscreen: boolean;
    };
  };
}

// CanvasSlice 액션 인터페이스
export interface CanvasSliceActions {
  // 도구 관련
  setTool: (tool: CanvasTool) => void;
  setColor: (color: string) => void;
  setBrushSize: (size: number) => void;
  
  // 상호작용 상태
  startDrawing: (position: { x: number; y: number }) => void;
  updateDrawing: (position: { x: number; y: number }) => void;
  stopDrawing: () => void;
  
  // 뷰 상태
  setZoom: (zoom: number) => void;
  setPan: (pan: { x: number; y: number }) => void;
  toggleFullscreen: () => void;
  resetView: () => void;
  
  // 원격 상호작용 업데이트
  updateRemoteInteractions: () => void;
  
  // 표시 설정
  toggleRemoteInteractions: (show?: boolean) => void;
  
  // 캔버스 상호작용 추적
  startCanvasTracking: () => void;
  stopCanvasTracking: () => void;
  
  // 정리
  cleanupCanvas: () => void;
}

// CanvasSlice 생성 함수
export const createCanvasSlice: StateCreator<
  PhotoboothState & PhotoboothActions & CanvasSlice & CanvasSliceActions,
  [],
  [],
  CanvasSlice & CanvasSliceActions
> = (set, get) => ({
  // 초기 상태
  canvas: {
    localInteraction: {
      tool: 'select',
      color: '#000000',
      brushSize: 5,
      isDrawing: false,
      lastPosition: null
    },
    remoteInteractions: new Map(),
    showRemoteInteractions: true,
    viewState: {
      zoom: 1,
      pan: { x: 0, y: 0 },
      isFullscreen: false
    }
  },

  // 도구 관련
  setTool: (tool: CanvasTool) => {
    const connection = get().getConnection();
    
    // 로컬 상태 업데이트
    set((state) => ({
      canvas: {
        ...state.canvas,
        localInteraction: {
          ...state.canvas.localInteraction,
          tool,
          isDrawing: false,  // 도구 변경 시 그리기 상태 리셋
          lastPosition: null
        }
      }
    }));

    // Awareness에 실시간 전송
    if (connection) {
      const currentState = get().canvas.localInteraction;
      connection.awareness.setLocalStateField('canvasInteraction', {
        ...currentState,
        tool,
        isDrawing: false,
        lastPosition: null,
        timestamp: Date.now()
      });
    }

    console.log(`캔버스 도구 변경: ${tool}`);
  },

  setColor: (color: string) => {
    const connection = get().getConnection();
    
    set((state) => ({
      canvas: {
        ...state.canvas,
        localInteraction: {
          ...state.canvas.localInteraction,
          color
        }
      }
    }));

    if (connection) {
      const currentState = get().canvas.localInteraction;
      connection.awareness.setLocalStateField('canvasInteraction', {
        ...currentState,
        color,
        timestamp: Date.now()
      });
    }

    console.log(`캔버스 색상 변경: ${color}`);
  },

  setBrushSize: (brushSize: number) => {
    const connection = get().getConnection();
    
    set((state) => ({
      canvas: {
        ...state.canvas,
        localInteraction: {
          ...state.canvas.localInteraction,
          brushSize
        }
      }
    }));

    if (connection) {
      const currentState = get().canvas.localInteraction;
      connection.awareness.setLocalStateField('canvasInteraction', {
        ...currentState,
        brushSize,
        timestamp: Date.now()
      });
    }

    console.log(`브러시 크기 변경: ${brushSize}`);
  },

  // 상호작용 상태
  startDrawing: (position: { x: number; y: number }) => {
    const connection = get().getConnection();
    
    set((state) => ({
      canvas: {
        ...state.canvas,
        localInteraction: {
          ...state.canvas.localInteraction,
          isDrawing: true,
          lastPosition: position
        }
      }
    }));

    if (connection) {
      const currentState = get().canvas.localInteraction;
      connection.awareness.setLocalStateField('canvasInteraction', {
        ...currentState,
        isDrawing: true,
        lastPosition: position,
        timestamp: Date.now()
      });
    }
  },

  updateDrawing: (position: { x: number; y: number }) => {
    const connection = get().getConnection();
    const { localInteraction } = get().canvas;
    
    if (!localInteraction.isDrawing) return;

    set((state) => ({
      canvas: {
        ...state.canvas,
        localInteraction: {
          ...state.canvas.localInteraction,
          lastPosition: position
        }
      }
    }));

    if (connection) {
      connection.awareness.setLocalStateField('canvasInteraction', {
        ...localInteraction,
        lastPosition: position,
        timestamp: Date.now()
      });
    }
  },

  stopDrawing: () => {
    const connection = get().getConnection();
    
    set((state) => ({
      canvas: {
        ...state.canvas,
        localInteraction: {
          ...state.canvas.localInteraction,
          isDrawing: false,
          lastPosition: null
        }
      }
    }));

    if (connection) {
      const currentState = get().canvas.localInteraction;
      connection.awareness.setLocalStateField('canvasInteraction', {
        ...currentState,
        isDrawing: false,
        lastPosition: null,
        timestamp: Date.now()
      });
    }
  },

  // 뷰 상태
  setZoom: (zoom: number) => {
    const connection = get().getConnection();
    
    set((state) => ({
      canvas: {
        ...state.canvas,
        viewState: {
          ...state.canvas.viewState,
          zoom: Math.max(0.1, Math.min(5, zoom)) // 0.1x ~ 5x 제한
        }
      }
    }));

    if (connection) {
      connection.awareness.setLocalStateField('canvasView', {
        zoom,
        timestamp: Date.now()
      });
    }
  },

  setPan: (pan: { x: number; y: number }) => {
    set((state) => ({
      canvas: {
        ...state.canvas,
        viewState: {
          ...state.canvas.viewState,
          pan
        }
      }
    }));
  },

  toggleFullscreen: () => {
    set((state) => ({
      canvas: {
        ...state.canvas,
        viewState: {
          ...state.canvas.viewState,
          isFullscreen: !state.canvas.viewState.isFullscreen
        }
      }
    }));

    console.log(`캔버스 전체화면: ${!get().canvas.viewState.isFullscreen}`);
  },

  resetView: () => {
    set((state) => ({
      canvas: {
        ...state.canvas,
        viewState: {
          zoom: 1,
          pan: { x: 0, y: 0 },
          isFullscreen: false
        }
      }
    }));

    console.log('캔버스 뷰 리셋됨');
  },

  // 원격 상호작용 업데이트
  updateRemoteInteractions: () => {
    const connection = get().getConnection();
    if (!connection) return;

    const newRemoteInteractions = new Map();
    const awarenessStates = connection.awareness.getStates();

    awarenessStates.forEach((state: any, clientId: number) => {
      const canvasInteraction = state.canvasInteraction;
      const user = state.user;
      
      // 자신은 제외하고, 캔버스 상호작용과 사용자 정보가 모두 있는 경우만
      if (canvasInteraction && user && clientId !== connection.awareness.clientID) {
        newRemoteInteractions.set(clientId, {
          ...canvasInteraction,
          user: {
            id: user.id,
            name: user.name,
            color: user.color
          }
        });
      }
    });
    
    set((state) => ({
      canvas: {
        ...state.canvas,
        remoteInteractions: newRemoteInteractions
      }
    }));
  },

  // 표시 설정
  toggleRemoteInteractions: (show?: boolean) => {
    set((state) => ({
      canvas: {
        ...state.canvas,
        showRemoteInteractions: show !== undefined ? show : !state.canvas.showRemoteInteractions
      }
    }));

    console.log(`원격 상호작용 표시: ${show !== undefined ? show : !get().canvas.showRemoteInteractions}`);
  },

  // 캔버스 상호작용 추적
  startCanvasTracking: () => {
    const connection = get().getConnection();
    if (!connection) return;

    // Awareness 변경 이벤트 핸들러
    const awarenessHandler = () => {
      get().updateRemoteInteractions();
    };

    // 이벤트 리스너 등록
    connection.awareness.on('change', awarenessHandler);

    // 초기 원격 상호작용 업데이트
    get().updateRemoteInteractions();

    console.log('캔버스 상호작용 추적 시작됨');

    // 정리 함수를 Store에 저장
    (get() as any)._canvasCleanup = () => {
      connection.awareness.off('change', awarenessHandler);
    };
  },

  stopCanvasTracking: () => {
    const cleanup = (get() as any)._canvasCleanup;
    if (cleanup) {
      cleanup();
      delete (get() as any)._canvasCleanup;
    }

    console.log('캔버스 상호작용 추적 정지됨');
  },

  // 정리
  cleanupCanvas: () => {
    get().stopCanvasTracking();
    
    set((state) => ({
      canvas: {
        ...state.canvas,
        localInteraction: {
          tool: 'select',
          color: '#000000',
          brushSize: 5,
          isDrawing: false,
          lastPosition: null
        },
        remoteInteractions: new Map(),
        viewState: {
          zoom: 1,
          pan: { x: 0, y: 0 },
          isFullscreen: false
        }
      }
    }));

    console.log('캔버스 상태 정리됨');
  }
});