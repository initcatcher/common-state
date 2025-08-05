"use client";

import { useCursorStore } from "@/stores/cursorStore";

export const UserCursors: React.FC = () => {
  const { remoteCursors } = useCursorStore();

  return (
    <>
      {/* 다른 사용자들의 커서 표시 */}
      {Array.from(remoteCursors.entries()).map(([clientId, cursor]) => (
        <div
          key={clientId}
          className="fixed pointer-events-none z-50 transform -translate-x-1/2 -translate-y-1/2"
          style={{
            left: cursor.x,
            top: cursor.y,
          }}
        >
          {/* 커서 원형 표시 */}
          <div
            className={`w-5 h-5 rounded-full border-2 border-white shadow-lg ${
              cursor.user.name.includes('👑') ? 'ring-2 ring-yellow-400' : ''
            }`}
            style={{
              backgroundColor: cursor.user.color,
            }}
          />
          
          {/* 사용자 이름 라벨 */}
          <div
            className={`absolute top-6 left-1/2 transform -translate-x-1/2 px-2 py-1 rounded text-xs text-white whitespace-nowrap shadow-lg ${
              cursor.user.name.includes('👑') ? 'font-bold' : ''
            }`}
            style={{
              backgroundColor: cursor.user.color,
            }}
          >
            {cursor.user.name}
          </div>
        </div>
      ))}
    </>
  );
};