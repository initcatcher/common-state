"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface RecentRoom {
  roomCode: string;
  joinedAt: number;
  role: "host" | "participant";
}

export const RecentRooms: React.FC = () => {
  const [recentRooms, setRecentRooms] = useState<RecentRoom[]>([]);
  const router = useRouter();

  useEffect(() => {
    // localStorage에서 최근 룸 목록 불러오기
    const saved = localStorage.getItem("recentPhotoboothRooms");
    if (saved) {
      try {
        const rooms = JSON.parse(saved) as RecentRoom[];
        // 최근 7일 이내의 룸만 표시
        const weekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
        const filteredRooms = rooms
          .filter(room => room.joinedAt > weekAgo)
          .sort((a, b) => b.joinedAt - a.joinedAt)
          .slice(0, 5); // 최대 5개만 표시
        
        setRecentRooms(filteredRooms);
      } catch (error) {
        console.error("최근 룸 목록 로드 실패:", error);
      }
    }
  }, []);

  const handleRoomClick = (roomCode: string) => {
    router.push(`/room/${roomCode}`);
  };

  const clearRecentRooms = () => {
    localStorage.removeItem("recentPhotoboothRooms");
    setRecentRooms([]);
  };

  const formatTimeAgo = (timestamp: number): string => {
    const now = Date.now();
    const diffInHours = Math.floor((now - timestamp) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      return "방금 전";
    } else if (diffInHours < 24) {
      return `${diffInHours}시간 전`;
    } else {
      const diffInDays = Math.floor(diffInHours / 24);
      return `${diffInDays}일 전`;
    }
  };

  if (recentRooms.length === 0) {
    return (
      <div className="p-8 bg-white rounded-2xl shadow-lg max-w-sm mx-auto text-center">
        <div className="text-5xl mb-4 opacity-50">
          📝
        </div>
        <h3 className="text-lg font-semibold text-gray-700 mb-2">
          최근 참가한 룸
        </h3>
        <p className="text-sm text-gray-400 m-0">
          아직 참가한 룸이 없습니다
        </p>
      </div>
    );
  }

  return (
    <div className="p-8 bg-white rounded-2xl shadow-lg max-w-sm mx-auto">
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-xl font-semibold text-gray-800 m-0">
          📝 최근 참가한 룸
        </h3>
        <button
          onClick={clearRecentRooms}
          className="px-2 py-1 text-xs text-gray-400 border border-gray-200 rounded-md cursor-pointer transition-all duration-200 hover:bg-gray-50 hover:border-gray-300"
        >
          전체 삭제
        </button>
      </div>

      <div className="flex flex-col gap-3">
        {recentRooms.map((room) => (
          <div
            key={room.roomCode}
            onClick={() => handleRoomClick(room.roomCode)}
            className="p-4 bg-gray-50 rounded-xl cursor-pointer transition-all duration-200 border border-gray-200 hover:bg-green-50 hover:border-teal-400 hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="text-xl">
                  {room.role === "host" ? "👑" : "👤"}
                </div>
                <div>
                  <div className="font-semibold text-gray-800 font-mono tracking-wide">
                    {room.roomCode}
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    {room.role === "host" ? "호스트로 참가" : "참가자로 참가"}
                  </div>
                </div>
              </div>
              <div className="text-xs text-gray-400">
                {formatTimeAgo(room.joinedAt)}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 p-3 bg-blue-50 rounded-lg text-xs text-gray-600 text-center">
        💡 룸을 클릭하면 다시 참가할 수 있습니다
      </div>
    </div>
  );
};

// 최근 룸 목록에 추가하는 유틸리티 함수
export const addToRecentRooms = (roomCode: string, role: "host" | "participant") => {
  try {
    const saved = localStorage.getItem("recentPhotoboothRooms");
    const existing: RecentRoom[] = saved ? JSON.parse(saved) : [];
    
    // 이미 존재하는 룸이면 제거 (중복 방지)
    const filtered = existing.filter(room => room.roomCode !== roomCode);
    
    // 새 룸을 맨 앞에 추가
    const updated: RecentRoom[] = [
      { roomCode, joinedAt: Date.now(), role },
      ...filtered
    ].slice(0, 10); // 최대 10개만 저장
    
    localStorage.setItem("recentPhotoboothRooms", JSON.stringify(updated));
  } catch (error) {
    console.error("최근 룸 목록 저장 실패:", error);
  }
};