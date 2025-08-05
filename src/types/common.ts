// 공통 타입 정의

// 룸 연결 정보
export interface RoomConnection {
  ydoc: any;
  wsProvider: any;
  awareness: any;
  photoboothStateMap: any;
  capturedPhotosArray: any;
  participantsMap: any;
}

// 미디어 스트림 상태
export interface MediaState {
  stream: MediaStream | null;
  isPermissionGranted: boolean;
  error: string | null;
}

// 컴포넌트 Props 공통 인터페이스
export interface BaseComponentProps {
  roomCode: string;
  currentUser: {
    id: string;
    name: string;
    color: string;
  };
  isHost: boolean;
}

// 이벤트 핸들러 타입
export type EventHandler<T = void> = () => T;
export type EventHandlerWithParam<P, T = void> = (param: P) => T;

// Store Action 타입
export interface StoreActions {
  [key: string]: (...args: any[]) => any;
}

// Store State 타입
export interface StoreState {
  [key: string]: any;
}