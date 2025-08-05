// PhotoBooth Store 메인 파일 - Slice 통합

import { create } from 'zustand';
import { RoomSlice, createRoomSlice } from './roomSlice';
import { SessionSlice, createSessionSlice } from './sessionSlice';
import { EditorSlice, createEditorSlice } from './editorSlice';

// 전체 PhotoBooth Store 타입
export type PhotoBoothStore = RoomSlice & SessionSlice & EditorSlice;

// 통합 Store 생성
export const usePhotoBoothStore = create<PhotoBoothStore>()((...a) => ({
  ...createRoomSlice(...a),
  ...createSessionSlice(...a),
  ...createEditorSlice(...a)
}));

// 개별 slice 접근을 위한 선택자 함수들
export const useRoomSlice = () => usePhotoBoothStore((state) => ({
  room: state.room,
  setRoomCode: state.setRoomCode,
  setCurrentStep: state.setCurrentStep,
  setParticipants: state.setParticipants,
  setHostId: state.setHostId,
  initializeRoom: state.initializeRoom,
  transferHost: state.transferHost,
  updateStepAsHost: state.updateStepAsHost
}));

export const useSessionSlice = () => usePhotoBoothStore((state) => ({
  session: state.session,
  setPhotoCount: state.setPhotoCount,
  setCapturedPhotos: state.setCapturedPhotos,
  setTimerState: state.setTimerState,
  setCapturedCount: state.setCapturedCount,
  setIsCapturing: state.setIsCapturing,
  startPhotoTimer: state.startPhotoTimer,
  stopPhotoTimer: state.stopPhotoTimer,
  addPhoto: state.addPhoto,
  incrementCapturedCount: state.incrementCapturedCount,
  resetSession: state.resetSession
}));

export const useEditorSlice = () => usePhotoBoothStore((state) => ({
  editor: state.editor,
  setSelectedPhotos: state.setSelectedPhotos,
  setFrameType: state.setFrameType,
  setPhotoOptions: state.setPhotoOptions,
  togglePhotoSelection: state.togglePhotoSelection,
  updatePhotoOption: state.updatePhotoOption,
  removePhotoOption: state.removePhotoOption,
  resetEditor: state.resetEditor,
  canSelectMorePhotos: state.canSelectMorePhotos,
  getSelectedCount: state.getSelectedCount,
  getMaxSelectionCount: state.getMaxSelectionCount
}));

// 전체 상태 리셋
export const usePhotoBoothReset = () => usePhotoBoothStore((state) => ({
  resetAll: () => {
    state.initializeRoom('');
    state.resetSession();
    state.resetEditor();
  }
}));