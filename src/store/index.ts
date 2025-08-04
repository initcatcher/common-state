import { WebsocketProvider } from "y-websocket";
import * as Y from "yjs";

// 공유 Yjs 문서 생성
export const ydoc = new Y.Doc();

// 공유 WebSocket 연결
export const wsProvider = new WebsocketProvider(
  "ws://localhost:1234",
  "shared-room",
  ydoc
);

// 공유 Awareness 객체
export const awareness = wsProvider.awareness;

// 네임스페이스별 Yjs 객체들
export const positionMap = ydoc.getMap('position');
export const photoboothMap = ydoc.getMap('photobooth');
export const sharedText = ydoc.getText('sharedText');

// WebSocket 연결 상태 모니터링
export const monitorConnection = () => {
  wsProvider.on('status', (event: { status: string }) => {
    console.log('WebSocket 연결 상태:', event.status);
  });

  wsProvider.on('sync', (isSynced: boolean) => {
    console.log('동기화 상태:', isSynced);
  });
};