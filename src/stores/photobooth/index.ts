// Photobooth Store 중앙 관리 시스템
// Yjs Document, WebSocket Provider, Awareness 중앙 관리

import React from 'react';
import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { WebsocketProvider } from 'y-websocket';
import * as Y from 'yjs';
import { useUserStore } from '@/stores/userStore';
import { useMediaStore } from '@/stores/mediaStore';

// Slice imports
import { PhotoSlice, PhotoSliceActions, createPhotoSlice } from './slices/photoSlice';
import { EditorSlice, EditorSliceActions, createEditorSlice } from './slices/editorSlice';
import { CursorSlice, CursorSliceActions, createCursorSlice } from './slices/cursorSlice';
import { CanvasSlice, CanvasSliceActions, createCanvasSlice } from './slices/canvasSlice';
import { RoomSlice, RoomSliceActions, createRoomSlice } from './slices/roomSlice';

// 중앙 관리 연결 정보
interface PhotoboothConnection {
  ydoc: Y.Doc;
  wsProvider: WebsocketProvider;
  awareness: any;
  
  // Document 객체들 (영속성)
  maps: {
    room: Y.Map<any>;           // 참가자, 호스트, 단계
    photoSettings: Y.Map<any>;  // 사진 설정
    editorResults: Y.Map<any>;  // 최종 편집 결과
  };
  arrays: {
    capturedPhotos: Y.Array<any>; // 완료된 사진들
  };
}

// 룸별 연결 관리
const roomConnections = new Map<string, PhotoboothConnection>();

// 연결 생성 함수
export const createPhotoboothConnection = (roomCode: string): PhotoboothConnection => {
  // 기존 연결이 있으면 재사용
  if (roomConnections.has(roomCode)) {
    return roomConnections.get(roomCode)!;
  }

  // 새로운 연결 생성
  const ydoc = new Y.Doc();
  
  const wsProvider = new WebsocketProvider(
    "ws://localhost:1234",
    `photobooth-${roomCode}`,
    ydoc
  );

  const awareness = wsProvider.awareness;

  // Document 객체들 생성
  const maps = {
    room: ydoc.getMap('room'),
    photoSettings: ydoc.getMap('photoSettings'), 
    editorResults: ydoc.getMap('editorResults')
  };

  const arrays = {
    capturedPhotos: ydoc.getArray('capturedPhotos')
  };

  const connection: PhotoboothConnection = {
    ydoc,
    wsProvider,
    awareness,
    maps,
    arrays
  };

  // 연결 저장
  roomConnections.set(roomCode, connection);

  // 연결 상태 모니터링
  wsProvider.on('status', (event: { status: string }) => {
    console.log(`포토부스 룸 ${roomCode} WebSocket 상태:`, event.status);
  });

  wsProvider.on('sync', (isSynced: boolean) => {
    console.log(`포토부스 룸 ${roomCode} 동기화 상태:`, isSynced);
    
    // 첫 동기화 시 기본 설정 초기화
    if (isSynced && !maps.photoSettings.has('initialized')) {
      initializePhotoboothSettings(connection);
    }
  });

  console.log(`포토부스 룸 ${roomCode} 연결 생성됨`);
  return connection;
};

// 기본 설정 초기화
const initializePhotoboothSettings = (connection: PhotoboothConnection) => {
  const { maps } = connection;
  
  // 기본 사진 설정
  if (!maps.photoSettings.has('photoCount')) {
    maps.photoSettings.set('photoCount', 5);
  }
  
  if (!maps.photoSettings.has('timerDuration')) {
    maps.photoSettings.set('timerDuration', 10);
  }

  // 기본 룸 설정
  if (!maps.room.has('currentStep')) {
    maps.room.set('currentStep', 1);
  }

  if (!maps.room.has('participants')) {
    maps.room.set('participants', new Y.Map());
  }

  // 기본 편집기 설정
  if (!maps.editorResults.has('frameType')) {
    maps.editorResults.set('frameType', 4);
  }

  maps.photoSettings.set('initialized', true);
  console.log('포토부스 기본 설정 초기화 완료');
};

// 연결 가져오기 (없으면 생성)
export const getPhotoboothConnection = (roomCode: string): PhotoboothConnection => {
  return createPhotoboothConnection(roomCode);
};

// 연결 해제
export const disconnectPhotobooth = (roomCode: string) => {
  const connection = roomConnections.get(roomCode);
  if (connection) {
    connection.wsProvider.destroy();
    roomConnections.delete(roomCode);
    console.log(`포토부스 룸 ${roomCode} 연결 해제됨`);
  }
};

// 현재 연결된 룸 목록
export const getConnectedRooms = (): string[] => {
  return Array.from(roomConnections.keys());
};

// 통합 Photobooth Store 상태 타입
export interface PhotoboothState {
  // 현재 룸 정보
  currentRoomCode: string;
  connection: PhotoboothConnection | null;
  
  // 외부 Store 구독 데이터
  user: ReturnType<typeof useUserStore.getState> | null;
  media: ReturnType<typeof useMediaStore.getState> | null;
}

// 통합 Photobooth Store 액션 타입
export interface PhotoboothActions {
  // 룸 연결 관리
  connectToRoom: (roomCode: string) => void;
  disconnectFromRoom: () => void;
  
  // 외부 Store 구독
  subscribeToExternalStores: () => void;
  
  // 전체 초기화
  initializePhotobooth: (roomCode: string) => void;
  
  // 연결 상태 확인
  isConnected: () => boolean;
  getRoomCode: () => string;
  getConnection: () => PhotoboothConnection | null;
}

// 모든 Slice를 통합한 최종 Store 타입
export type FullPhotoboothStore = PhotoboothState & 
  PhotoboothActions & 
  PhotoSlice & 
  PhotoSliceActions & 
  EditorSlice & 
  EditorSliceActions & 
  CursorSlice & 
  CursorSliceActions & 
  CanvasSlice & 
  CanvasSliceActions & 
  RoomSlice & 
  RoomSliceActions;

// 메인 Photobooth Store 생성 (모든 Slice 통합)
export const usePhotoboothStore = create<FullPhotoboothStore>()(
  subscribeWithSelector((set, get) => ({
    // 기본 상태 초기화
    currentRoomCode: '',
    connection: null,
    user: null,
    media: null,

    // 룸 연결
    connectToRoom: (roomCode: string) => {
      const connection = getPhotoboothConnection(roomCode);
      
      set({
        currentRoomCode: roomCode,
        connection
      });
      
      console.log(`포토부스 Store가 룸 ${roomCode}에 연결됨`);
    },

    // 룸 연결 해제
    disconnectFromRoom: () => {
      const { currentRoomCode } = get();
      
      if (currentRoomCode) {
        // 각 Slice 정리
        get().cleanupCursors();
        get().cleanupCanvas();
        
        disconnectPhotobooth(currentRoomCode);
      }
      
      set({
        currentRoomCode: '',
        connection: null,
        user: null,
        media: null
      });
      
      console.log('포토부스 Store 연결 해제됨');
    },

    // 외부 Store 구독
    subscribeToExternalStores: () => {
      // userStore 구독
      const unsubscribeUser = useUserStore.subscribe(
        (state) => state,
        (userState) => {
          set({ user: userState });
        }
      );

      // mediaStore 구독  
      const unsubscribeMedia = useMediaStore.subscribe(
        (state) => state,
        (mediaState) => {
          set({ media: mediaState });
        }
      );

      // 초기값 설정
      set({
        user: useUserStore.getState(),
        media: useMediaStore.getState()
      });

      console.log('외부 Store 구독 시작됨');

      // 정리 함수 반환
      return () => {
        unsubscribeUser();
        unsubscribeMedia();
        console.log('외부 Store 구독 해제됨');
      };
    },

    // 전체 초기화
    initializePhotobooth: (roomCode: string) => {
      // 룸 연결
      get().connectToRoom(roomCode);
      
      // 외부 Store 구독
      get().subscribeToExternalStores();
      
      // 각 Slice 구독 시작
      get().subscribeToPhotoChanges();
      get().subscribeToEditorChanges();
      get().subscribeToRoomChanges();
      
      // 실시간 추적 시작
      get().startCursorTracking();
      get().startCanvasTracking();
      
      console.log(`포토부스 전체 초기화 완료: ${roomCode}`);
    },

    // 연결 상태 확인
    isConnected: () => {
      const { connection } = get();
      return connection !== null;
    },

    // 룸 코드 가져오기
    getRoomCode: () => {
      return get().currentRoomCode;
    },

    // 연결 객체 가져오기
    getConnection: () => {
      return get().connection;
    },

    // 모든 Slice 통합
    ...createPhotoSlice(set, get),
    ...createEditorSlice(set, get),
    ...createCursorSlice(set, get),
    ...createCanvasSlice(set, get),
    ...createRoomSlice(set, get)
  }))
);

// 각 Slice에서 사용할 유틸리티 함수들
export const usePhotoboothConnection = () => {
  const connection = usePhotoboothStore((state) => state.connection);
  const roomCode = usePhotoboothStore((state) => state.currentRoomCode);
  
  return {
    connection,
    roomCode,
    document: connection?.ydoc,
    awareness: connection?.awareness,
    maps: connection?.maps,
    arrays: connection?.arrays
  };
};

// 특정 Map/Array 접근 헬퍼
export const usePhotoboothMap = (mapName: keyof PhotoboothConnection['maps']) => {
  const connection = usePhotoboothStore((state) => state.connection);
  return connection?.maps[mapName];
};

export const usePhotoboothArray = (arrayName: keyof PhotoboothConnection['arrays']) => {
  const connection = usePhotoboothStore((state) => state.connection);
  return connection?.arrays[arrayName];
};

// 개별 Slice 접근을 위한 선택자 함수들
export const usePhotoSlice = () => usePhotoboothStore((state) => ({
  photo: state.photo,
  addCapturedPhoto: state.addCapturedPhoto,
  setCapturedPhotos: state.setCapturedPhotos,
  setPhotoSettings: state.setPhotoSettings,
  startPhotoTimer: state.startPhotoTimer,
  stopPhotoTimer: state.stopPhotoTimer,
  setCapturing: state.setCapturing,
  setFlashing: state.setFlashing,
  setCaptureProgress: state.setCaptureProgress,
  capturePhoto: state.capturePhoto,
  resetPhotoSession: state.resetPhotoSession,
  syncPhotoData: state.syncPhotoData,
  subscribeToPhotoChanges: state.subscribeToPhotoChanges
}));

export const useEditorSlice = () => usePhotoboothStore((state) => ({
  editor: state.editor,
  setSelectedPhotos: state.setSelectedPhotos,
  setFrameType: state.setFrameType,
  updatePhotoOption: state.updatePhotoOption,
  finalizeEditing: state.finalizeEditing,
  resetEditor: state.resetEditor,
  startPromptInput: state.startPromptInput,
  updatePromptInput: state.updatePromptInput,
  finishPromptInput: state.finishPromptInput,
  setHoveredPhoto: state.setHoveredPhoto,
  addToSelectionProgress: state.addToSelectionProgress,
  removeFromSelectionProgress: state.removeFromSelectionProgress,
  togglePhotoSelection: state.togglePhotoSelection,
  commitPromptEdit: state.commitPromptEdit,
  syncEditorData: state.syncEditorData,
  subscribeToEditorChanges: state.subscribeToEditorChanges,
  canSelectMorePhotos: state.canSelectMorePhotos,
  getMaxSelectionCount: state.getMaxSelectionCount,
  isPhotoSelected: state.isPhotoSelected
}));

export const useCursorSlice = () => usePhotoboothStore((state) => ({
  cursor: state.cursor,
  updateLocalCursor: state.updateLocalCursor,
  toggleCursorVisibility: state.toggleCursorVisibility,
  updateRemoteCursors: state.updateRemoteCursors,
  startCursorTracking: state.startCursorTracking,
  stopCursorTracking: state.stopCursorTracking,
  cleanupCursors: state.cleanupCursors
}));

export const useCanvasSlice = () => usePhotoboothStore((state) => ({
  canvas: state.canvas,
  setTool: state.setTool,
  setColor: state.setColor,
  setBrushSize: state.setBrushSize,
  startDrawing: state.startDrawing,
  updateDrawing: state.updateDrawing,
  stopDrawing: state.stopDrawing,
  setZoom: state.setZoom,
  setPan: state.setPan,
  toggleFullscreen: state.toggleFullscreen,
  resetView: state.resetView,
  updateRemoteInteractions: state.updateRemoteInteractions,
  toggleRemoteInteractions: state.toggleRemoteInteractions,
  startCanvasTracking: state.startCanvasTracking,
  stopCanvasTracking: state.stopCanvasTracking,
  cleanupCanvas: state.cleanupCanvas
}));

export const useRoomSlice = () => usePhotoboothStore((state) => ({
  room: state.room,
  setRoomInfo: state.setRoomInfo,
  setCurrentStep: state.setCurrentStep,
  setHostId: state.setHostId,
  addParticipant: state.addParticipant,
  removeParticipant: state.removeParticipant,
  updateParticipant: state.updateParticipant,
  setParticipants: state.setParticipants,
  transferHost: state.transferHost,
  isHost: state.isHost,
  getCurrentHost: state.getCurrentHost,
  updateRoomSettings: state.updateRoomSettings,
  updateStats: state.updateStats,
  incrementSessionsCompleted: state.incrementSessionsCompleted,
  syncRoomData: state.syncRoomData,
  subscribeToRoomChanges: state.subscribeToRoomChanges,
  isRoomActive: state.isRoomActive,
  canJoinRoom: state.canJoinRoom,
  getParticipantCount: state.getParticipantCount
}));

// 통합 초기화 함수 (컴포넌트에서 사용)
export const usePhotoboothInit = (roomCode: string) => {
  const initializePhotobooth = usePhotoboothStore((state) => state.initializePhotobooth);
  const disconnectFromRoom = usePhotoboothStore((state) => state.disconnectFromRoom);
  const isConnected = usePhotoboothStore((state) => state.isConnected());
  const currentRoomCode = usePhotoboothStore((state) => state.currentRoomCode);

  React.useEffect(() => {
    if (roomCode && (!isConnected || currentRoomCode !== roomCode)) {
      initializePhotobooth(roomCode);
    }

    return () => {
      disconnectFromRoom();
    };
  }, [roomCode, initializePhotobooth, disconnectFromRoom, isConnected, currentRoomCode]);

  return {
    isConnected,
    currentRoomCode
  };
};