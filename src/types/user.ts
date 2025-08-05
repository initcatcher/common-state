// 사용자 관련 타입 정의

export interface User {
  id: string;
  name: string;
  color: string;
}

export interface UserState {
  currentUser: User | null;
  showNameModal: boolean;
}

// Awareness 관련 사용자 데이터
export interface AwarenessUser extends User {
  role?: "host" | "participant";
}

// 사용자 커서 위치
export interface CursorPosition {
  x: number;
  y: number;
  timestamp: number;
}

// Ready 상태
export interface ReadyState {
  isReady: boolean;
  step: number;
}

// 사진 선택 상태
export interface PhotoSelectionState {
  currentlySelecting: string[];
  hovering: string | null;
}

// 프롬프트 입력 상태
export interface PromptInputState {
  photoId: string;
  currentValue: string;
  isEditing: boolean;
}