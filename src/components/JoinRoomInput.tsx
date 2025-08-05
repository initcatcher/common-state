"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { isValidRoomCode, formatRoomCode } from "@/utils/roomCodeGenerator";
import { addToRecentRooms } from "@/components/RecentRooms";

export const JoinRoomInput: React.FC = () => {
  const [roomCode, setRoomCode] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleInputChange = (value: string) => {
    // 입력값 포맷팅 (대문자 변환, 특수문자 제거)
    const formatted = formatRoomCode(value);
    setRoomCode(formatted);
    setError("");
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!roomCode.trim()) {
      setError("룸 코드를 입력해주세요");
      return;
    }

    if (!isValidRoomCode(roomCode)) {
      setError("올바른 룸 코드 형식이 아닙니다 (예: ABC123)");
      return;
    }

    setIsJoining(true);
    setError("");

    try {
      // 최근 룸 목록에 참가자로 추가
      addToRecentRooms(roomCode, "participant");
      
      // 룸 참가 처리
      router.push(`/room/${roomCode}`);
    } catch (error) {
      console.error("룸 참가 실패:", error);
      setError("룸 참가에 실패했습니다. 다시 시도해주세요.");
      setIsJoining(false);
    }
  };

  return (
    <div className="p-8 bg-white rounded-2xl shadow-2xl max-w-sm mx-auto">
      <div className="text-center mb-8">
        <div className="text-6xl mb-5">
          🎯
        </div>
        <h2 className="text-3xl font-semibold text-gray-800 mb-4">
          룸 참가하기
        </h2>
        <p className="text-gray-600 leading-relaxed">
          친구가 공유한 6자리 룸 코드를<br />
          입력해서 포토부스에 참가하세요!
        </p>
      </div>

      <form onSubmit={handleJoinRoom}>
        <div className="mb-5">
          <label className="block mb-2 text-gray-700 font-medium">
            룸 코드
          </label>
          <input
            type="text"
            value={roomCode}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="ABC123"
            maxLength={6}
            className={`w-full p-4 text-xl font-mono text-center tracking-widest uppercase rounded-xl outline-none transition-colors duration-200 ${
              error 
                ? "border-2 border-red-500" 
                : "border-2 border-gray-200 focus:border-teal-400"
            }`}
          />
          {error && (
            <p className="mt-2 text-sm text-red-500">
              {error}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isJoining || !roomCode.trim()}
          className={`w-full px-6 py-4 text-lg font-semibold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 ${
            (isJoining || !roomCode.trim())
              ? "bg-gray-300 text-gray-500 cursor-not-allowed"
              : "bg-teal-400 text-white cursor-pointer hover:bg-teal-500"
          }`}
        >
          {isJoining ? (
            <>
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              참가 중...
            </>
          ) : (
            <>
              🚀 룸 참가하기
            </>
          )}
        </button>
      </form>

      <div className="mt-6 p-4 bg-blue-50 rounded-lg text-sm text-gray-600">
        💡 <strong>룸 코드 형식:</strong> 3자리 알파벳 + 3자리 숫자<br />
        예시: ABC123, XYZ789
      </div>
    </div>
  );
};