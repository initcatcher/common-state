// 포토부스 관련 타입 정의

export interface PhotoboothRoom {
  roomCode: string;
  hostId: string;
  participants: Participant[];
  currentStep: 1 | 2;
  photoCount: number;
  capturedPhotos: Photo[];
  selectedFrameType: 1 | 2 | 4;
  selectedPhotos: string[];
  photoOptions: PhotoOption[];
  createdAt: number;
}

export interface Participant {
  id: string;
  name: string;
  color: string;
  role: "host" | "participant";
  isReady: boolean;
  joinedAt: number;
}

export interface Photo {
  id: string;
  roomCode: string;
  userId: string;
  imageData: string;
  timestamp: number;
  order: number;
}

export interface PhotoOption {
  photoId: string;
  prompt?: string;
  backgroundColor?: string;
  filter?: string;
}

export interface TimerState {
  isRunning: boolean;
  remainingTime: number;
  startTime: number;
}

// 포토부스 세션 상태
export interface PhotoBoothSessionState {
  // Room Slice
  room: {
    code: string;
    participants: Participant[];
    currentStep: 1 | 2;
    hostId?: string;
  };
  
  // Session Slice  
  session: {
    photoCount: number;
    capturedPhotos: Photo[];
    timerState: TimerState;
    capturedCount: number;
    isCapturing: boolean;
  };
  
  // Editor Slice
  editor: {
    selectedPhotos: string[];
    frameType: 1 | 2 | 4;
    photoOptions: PhotoOption[];
  };
}

// 참가자 정보 (awareness용)
export interface ParticipantInfo {
  id: string;
  name: string;
  color: string;
  role: "host" | "participant";
  isReady: boolean;
  joinedAt: number;
}