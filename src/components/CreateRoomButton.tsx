"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { generateRoomCode } from "@/utils/roomCodeGenerator";
import { addToRecentRooms } from "@/components/RecentRooms";

export const CreateRoomButton: React.FC = () => {
  const [isCreating, setIsCreating] = useState(false);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const router = useRouter();

  const handleCreateRoom = async () => {
    setIsCreating(true);
    
    try {
      // 6자리 랜덤 코드 생성
      const roomCode = generateRoomCode();
      setGeneratedCode(roomCode);
      
      // 최근 룸 목록에 호스트로 추가
      addToRecentRooms(roomCode, "host");
      
      // 잠시 코드를 보여준 후 룸으로 이동
      setTimeout(() => {
        router.push(`/room/${roomCode}`);
      }, 1500);
      
    } catch (error) {
      console.error("룸 생성 실패:", error);
      setIsCreating(false);
    }
  };

  if (generatedCode) {
    return (
      <div className="p-10 bg-white rounded-2xl shadow-2xl text-center max-w-sm mx-auto border-2 border-teal-400">
        <div className="text-5xl mb-5">
          🎉
        </div>
        <h2 className="text-2xl font-semibold text-gray-800 mb-4">
          룸이 생성되었습니다!
        </h2>
        <div className="p-5 bg-blue-50 rounded-xl mb-5">
          <p className="text-sm text-gray-600 mb-2.5">
            룸 코드
          </p>
          <div className="text-3xl font-bold text-teal-400 tracking-widest font-mono">
            {generatedCode}
          </div>
        </div>
        <p className="text-sm text-gray-600 m-0">
          잠시 후 룸으로 이동합니다...
        </p>
      </div>
    );
  }

  return (
    <div className="p-8 bg-white rounded-2xl shadow-2xl text-center max-w-sm mx-auto">
      <div className="text-6xl mb-5">
        📸
      </div>
      <h2 className="text-3xl font-semibold text-gray-800 mb-4">
        포토부스 룸 생성
      </h2>
      <p className="text-gray-600 leading-relaxed mb-8">
        새로운 포토부스 룸을 만들고<br />
        친구들과 함께 사진을 찍어보세요!
      </p>
      
      <button
        onClick={handleCreateRoom}
        disabled={isCreating}
        className={`w-full px-6 py-4 text-lg font-semibold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 ${
          isCreating 
            ? "bg-gray-300 text-gray-500 cursor-not-allowed" 
            : "bg-teal-400 text-white cursor-pointer hover:bg-teal-500"
        }`}
      >
        {isCreating ? (
          <>
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            룸 생성 중...
          </>
        ) : (
          <>
            🚀 새 룸 만들기
          </>
        )}
      </button>

      <div className="mt-5 p-4 bg-blue-50 rounded-lg text-sm text-gray-600">
        💡 <strong>팁:</strong> 룸을 만들면 6자리 코드가 생성됩니다. 
        이 코드를 친구들에게 공유해서 함께 포토부스를 즐겨보세요!
      </div>
    </div>
  );
};