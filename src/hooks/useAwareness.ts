"use client";

import { useEffect } from "react";
import { usePositionStore } from "@/provider/positionProvider";
import { wsProvider, awareness } from "@/store/index";
import { User } from "./useUserManager";

export const useAwareness = (currentUser: User | null) => {
  const { updateUserPosition, removeUser, userPositions } = usePositionStore((state) => state);

  useEffect(() => {
    if (!currentUser) return;

    // 사용자 정보 설정
    awareness.setLocalStateField("user", currentUser);

    // 마우스 위치 추적
    const handleMouseMove = (e: MouseEvent) => {
      awareness.setLocalStateField("cursor", {
        x: e.clientX,
        y: e.clientY,
        timestamp: Date.now(),
      });
    };

    // Awareness 변경 이벤트 처리
    const handleAwarenessChange = () => {
      const states = awareness.getStates();
      
      states.forEach((state, clientId) => {
        if (clientId === awareness.clientID) return; // 자신은 제외
        
        const cursor = state.cursor;
        const user = state.user;
        
        if (cursor && user) {
          const displayName = user.name + (user.id ? ` (${user.id.slice(-4)})` : '');
          updateUserPosition(clientId, cursor.x, cursor.y, displayName, user.color);
        }
      });

      // 제거된 사용자 처리
      const currentClientIds = new Set(states.keys());
      Object.keys(userPositions).forEach((clientId) => {
        if (!currentClientIds.has(Number(clientId))) {
          removeUser(Number(clientId));
        }
      });
    };

    // 연결 상태 모니터링
    const handleSync = (isSynced: boolean) => {
      console.log("동기화 상태:", isSynced);
    };

    document.addEventListener("mousemove", handleMouseMove);
    awareness.on("change", handleAwarenessChange);
    wsProvider.on("sync", handleSync);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      awareness.off("change", handleAwarenessChange);
      wsProvider.off("sync", handleSync);
    };
  }, [updateUserPosition, removeUser, userPositions, currentUser]);
};