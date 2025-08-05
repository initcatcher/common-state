import { WebsocketProvider } from "y-websocket";
import * as Y from "yjs";

// 포토부스 룸 데이터 인터페이스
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

// 룸별 연결 관리를 위한 Map
const roomConnections = new Map<string, {
  ydoc: Y.Doc;
  wsProvider: WebsocketProvider;
  awareness: any;
  photoboothStateMap: Y.Map<any>;
  capturedPhotosArray: Y.Array<any>;
  participantsMap: Y.Map<any>;
}>();

export const getRoomConnection = (roomCode: string) => {
  // 이미 연결이 있으면 재사용
  if (roomConnections.has(roomCode)) {
    return roomConnections.get(roomCode)!;
  }

  // 새로운 룸 연결 생성
  const ydoc = new Y.Doc();
  
  const wsProvider = new WebsocketProvider(
    "ws://localhost:1234",
    `photobooth-${roomCode}`, // 포토부스 전용 룸 식별자
    ydoc
  );

  const awareness = wsProvider.awareness;
  const photoboothStateMap = ydoc.getMap('photoboothState');
  const capturedPhotosArray = ydoc.getArray('capturedPhotos');
  const participantsMap = ydoc.getMap('participants');

  const connection = {
    ydoc,
    wsProvider,
    awareness,
    photoboothStateMap,
    capturedPhotosArray,
    participantsMap,
  };

  // 연결 저장
  roomConnections.set(roomCode, connection);

  // 연결 상태 모니터링
  wsProvider.on('status', (event: { status: string }) => {
    console.log(`포토부스 룸 ${roomCode} WebSocket 연결 상태:`, event.status);
  });

  wsProvider.on('sync', (isSynced: boolean) => {
    console.log(`포토부스 룸 ${roomCode} 동기화 상태:`, isSynced);
    
    // 첫 동기화 시 기본 룸 상태 초기화
    if (isSynced && !photoboothStateMap.has('initialized')) {
      initializeRoomState(connection, roomCode);
    }
  });

  return connection;
};

// 룸 상태 초기화
const initializeRoomState = (
  connection: any,
  roomCode: string
) => {
  const { photoboothStateMap, participantsMap } = connection;
  
  // 기본 룸 상태 설정
  if (!photoboothStateMap.has('currentStep')) {
    photoboothStateMap.set('currentStep', 1);
  }
  
  if (!photoboothStateMap.has('photoCount')) {
    photoboothStateMap.set('photoCount', 5); // 기본 5장
  }
  
  if (!photoboothStateMap.has('selectedFrameType')) {
    photoboothStateMap.set('selectedFrameType', 4); // 기본 4칸 프레임
  }
  
  if (!photoboothStateMap.has('timerState')) {
    photoboothStateMap.set('timerState', {
      isRunning: false,
      remainingTime: 10,
      startTime: null
    });
  }
  
  photoboothStateMap.set('initialized', true);
  console.log(`룸 ${roomCode} 상태 초기화 완료`);
};

// 참가자 관리 함수들
export const addParticipant = (
  roomCode: string, 
  participant: Participant
) => {
  const connection = roomConnections.get(roomCode);
  if (connection) {
    const { participantsMap } = connection;
    participantsMap.set(participant.id, participant);
    console.log(`참가자 ${participant.name}이 룸 ${roomCode}에 참가했습니다.`);
  }
};

export const removeParticipant = (roomCode: string, participantId: string) => {
  const connection = roomConnections.get(roomCode);
  if (connection) {
    const { participantsMap } = connection;
    participantsMap.delete(participantId);
    console.log(`참가자 ${participantId}가 룸 ${roomCode}에서 나갔습니다.`);
  }
};

export const updateParticipantReady = (
  roomCode: string, 
  participantId: string, 
  isReady: boolean
) => {
  const connection = roomConnections.get(roomCode);
  if (connection) {
    const { participantsMap } = connection;
    const participant = participantsMap.get(participantId);
    if (participant) {
      participantsMap.set(participantId, { ...participant, isReady });
    }
  }
};

export const updateParticipantRole = (
  roomCode: string, 
  participantId: string, 
  role: "host" | "participant"
) => {
  const connection = roomConnections.get(roomCode);
  if (connection) {
    const { participantsMap } = connection;
    const participant = participantsMap.get(participantId);
    if (participant) {
      participantsMap.set(participantId, { ...participant, role });
    }
  }
};

export const transferHostRole = (
  roomCode: string, 
  newHostId: string, 
  currentHostId: string
) => {
  const connection = roomConnections.get(roomCode);
  if (!connection) {
    console.error(`룸 ${roomCode}을 찾을 수 없습니다.`);
    return false;
  }

  const { participantsMap, photoboothStateMap } = connection;
  
  // 현재 호스트와 새 호스트가 존재하는지 확인
  const currentHost = participantsMap.get(currentHostId);
  const newHost = participantsMap.get(newHostId);
  
  if (!currentHost || !newHost) {
    console.error("호스트 또는 새 호스트를 찾을 수 없습니다.");
    return false;
  }

  // 현재 호스트가 실제로 호스트인지 확인
  if (currentHost.role !== "host") {
    console.error("현재 사용자는 호스트가 아닙니다.");
    return false;
  }

  // 자기 자신에게 권한을 넘기려고 하는지 확인
  if (currentHostId === newHostId) {
    console.error("자기 자신에게는 호스트 권한을 넘길 수 없습니다.");
    return false;
  }

  try {
    // 역할 변경
    updateParticipantRole(roomCode, currentHostId, "participant");
    updateParticipantRole(roomCode, newHostId, "host");
    
    // 룸 상태에 새 호스트 ID 업데이트
    photoboothStateMap.set('hostId', newHostId);
    
    console.log(`룸 ${roomCode}의 호스트 권한이 ${currentHost.name}에서 ${newHost.name}으로 넘어갔습니다.`);
    return true;
  } catch (error) {
    console.error("호스트 권한 넘기기 실패:", error);
    return false;
  }
};

export const getCurrentHost = (roomCode: string): Participant | null => {
  const connection = roomConnections.get(roomCode);
  if (connection) {
    const { participantsMap } = connection;
    const participants = Array.from(participantsMap.values());
    return participants.find(p => p.role === "host") || null;
  }
  return null;
};

// 단계 관리 함수들
export const updateCurrentStep = (roomCode: string, step: 1 | 2) => {
  const connection = roomConnections.get(roomCode);
  if (connection) {
    const { photoboothStateMap } = connection;
    photoboothStateMap.set('currentStep', step);
    console.log(`룸 ${roomCode}의 단계가 ${step}으로 변경되었습니다.`);
  }
};

export const getCurrentStep = (roomCode: string): number | null => {
  const connection = roomConnections.get(roomCode);
  if (connection) {
    const { photoboothStateMap } = connection;
    return photoboothStateMap.get('currentStep') || 1;
  }
  return null;
};

// 타이머 관리 함수들
export const startTimer = (roomCode: string, duration: number = 10) => {
  const connection = roomConnections.get(roomCode);
  if (connection) {
    const { photoboothStateMap } = connection;
    photoboothStateMap.set('timerState', {
      isRunning: true,
      remainingTime: duration,
      startTime: Date.now()
    });
  }
};

export const stopTimer = (roomCode: string) => {
  const connection = roomConnections.get(roomCode);
  if (connection) {
    const { photoboothStateMap } = connection;
    const timerState = photoboothStateMap.get('timerState');
    photoboothStateMap.set('timerState', {
      ...timerState,
      isRunning: false
    });
  }
};

// 사진 관리 함수들
export const addCapturedPhoto = (roomCode: string, photo: Photo) => {
  const connection = roomConnections.get(roomCode);
  if (connection) {
    const { capturedPhotosArray } = connection;
    capturedPhotosArray.push([photo]);
    console.log(`룸 ${roomCode}에 사진이 추가되었습니다.`);
  }
};

export const getCapturedPhotos = (roomCode: string): Photo[] => {
  const connection = roomConnections.get(roomCode);
  if (connection) {
    const { capturedPhotosArray } = connection;
    return capturedPhotosArray.toArray();
  }
  return [];
};

// 룸 연결 해제 (필요시)
export const disconnectRoom = (roomCode: string) => {
  const connection = roomConnections.get(roomCode);
  if (connection) {
    connection.wsProvider.destroy();
    roomConnections.delete(roomCode);
    console.log(`포토부스 룸 ${roomCode} 연결이 해제되었습니다.`);
  }
};

// 현재 연결된 룸 목록
export const getConnectedRooms = () => {
  return Array.from(roomConnections.keys());
};

// 룸 존재 여부 확인
export const isRoomExists = (roomCode: string): boolean => {
  return roomConnections.has(roomCode);
};