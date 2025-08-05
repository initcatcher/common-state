"use client";

import { useState } from "react";
import { UserNameModal } from "@/components/UserNameModal";
import { CreateRoomButton } from "@/components/CreateRoomButton";
import { JoinRoomInput } from "@/components/JoinRoomInput";
import { RecentRooms } from "@/components/RecentRooms";
import { useUserManager } from "@/hooks/useUserManager";

export default function Home() {
  const [activeSection, setActiveSection] = useState<"create" | "join">("create");
  
  // 커스텀 훅 사용
  const userManager = useUserManager();

  // 모달 및 로딩 상태 처리
  if (userManager.showNameModal) {
    return <UserNameModal onSubmit={userManager.handleNameSubmit} />;
  }

  if (!userManager.currentUser) {
    return (
      <div style={{
        width: "100vw",
        height: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#f8f9fa",
        fontSize: "18px",
        color: "#666"
      }}>
        로딩 중...
      </div>
    );
  }

  return (
    <div className="w-screen min-h-screen bg-gray-50 p-5">
      {/* 헤더 */}
      <div className="text-center mb-10">
        <h1 className="text-4xl font-bold text-gray-800 mb-4">
          📸 포토부스 협업
        </h1>
        <p className="text-lg text-gray-600 leading-relaxed mb-5">
          친구들과 함께 실시간으로 사진을 찍고 편집해보세요!
        </p>
        
        {/* 사용자 정보 */}
        <div className="inline-flex items-center gap-2.5 px-4 py-2 bg-white rounded-full shadow-lg">
          <span className="text-sm text-gray-600">
            사용자:
          </span>
          <span 
            className="font-bold text-sm"
            style={{ color: userManager.currentUser.color }}
          >
            {userManager.currentUser.name}
          </span>
          <button
            onClick={userManager.handleNameChange}
            className="px-2 py-1 text-xs bg-gray-100 border border-gray-300 rounded-xl cursor-pointer transition-all duration-200 hover:bg-gray-200"
          >
            변경
          </button>
        </div>
      </div>

      {/* 메인 콘텐츠 */}
      <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* 왼쪽: 룸 생성/참가 */}
        <div>
          {/* 탭 네비게이션 */}
          <div className="flex mb-5 bg-white rounded-xl p-1 shadow-lg">
            <button
              onClick={() => setActiveSection("create")}
              className={`flex-1 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                activeSection === "create" 
                  ? "bg-teal-400 text-white" 
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              👑 룸 만들기
            </button>
            <button
              onClick={() => setActiveSection("join")}
              className={`flex-1 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                activeSection === "join" 
                  ? "bg-teal-400 text-white" 
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              🎯 룸 참가하기
            </button>
          </div>

          {/* 활성 섹션 표시 */}
          {activeSection === "create" ? (
            <CreateRoomButton />
          ) : (
            <JoinRoomInput />
          )}
        </div>

        {/* 오른쪽: 최근 룸 목록 */}
        <div>
          <RecentRooms />
        </div>
      </div>

      {/* 하단 정보 */}
      <div className="mt-15 text-center text-gray-400 text-sm">
        <p className="m-0">
          포토부스에서 친구들과 함께 특별한 추억을 만들어보세요! 🎉
        </p>
      </div>
    </div>
  );
}
