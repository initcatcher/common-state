"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export const RoomSelector: React.FC = () => {
  const [roomName, setRoomName] = useState("");
  const [selectedPreset, setSelectedPreset] = useState("");
  const router = useRouter();

  const presetRooms = [
    "개발팀",
    "디자인팀", 
    "기획팀",
    "마케팅팀",
    "회의실A",
    "회의실B"
  ];

  const handleCreateOrJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const finalRoomName = selectedPreset || roomName.trim();
    
    if (finalRoomName) {
      // URL 인코딩을 통해 한글 룸명도 지원
      const encodedRoomName = encodeURIComponent(finalRoomName);
      router.push(`/room/${encodedRoomName}`);
    }
  };

  const handlePresetSelect = (preset: string) => {
    setSelectedPreset(preset);
    setRoomName(""); // 프리셋 선택 시 직접 입력 초기화
  };

  const handleDirectInput = (value: string) => {
    setRoomName(value);
    setSelectedPreset(""); // 직접 입력 시 프리셋 선택 초기화
  };

  return (
    <div style={{
      padding: "30px",
      backgroundColor: "white",
      borderRadius: "12px",
      boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)",
      margin: "20px",
      maxWidth: "600px",
      marginLeft: "auto",
      marginRight: "auto"
    }}>
      <h2 style={{ 
        margin: "0 0 20px 0", 
        color: "#2d3748", 
        textAlign: "center",
        fontSize: "24px"
      }}>
        🚪 룸 선택하기
      </h2>
      
      <p style={{
        textAlign: "center",
        color: "#666",
        marginBottom: "30px",
        fontSize: "16px"
      }}>
        협업할 룸을 선택하거나 새로운 룸을 만들어보세요
      </p>

      <form onSubmit={handleCreateOrJoinRoom}>
        {/* 프리셋 룸 버튼들 */}
        <div style={{ marginBottom: "25px" }}>
          <h3 style={{ 
            margin: "0 0 15px 0", 
            color: "#4a5568", 
            fontSize: "18px" 
          }}>
            📋 기본 룸
          </h3>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
            gap: "10px"
          }}>
            {presetRooms.map((room) => (
              <button
                key={room}
                type="button"
                onClick={() => handlePresetSelect(room)}
                style={{
                  padding: "12px 16px",
                  backgroundColor: selectedPreset === room ? "#4ecdc4" : "#f7fafc",
                  color: selectedPreset === room ? "white" : "#2d3748",
                  border: selectedPreset === room ? "2px solid #4ecdc4" : "2px solid #e2e8f0",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontSize: "14px",
                  fontWeight: "500",
                  transition: "all 0.2s ease"
                }}
              >
                {room}
              </button>
            ))}
          </div>
        </div>

        {/* 직접 입력 */}
        <div style={{ marginBottom: "25px" }}>
          <h3 style={{ 
            margin: "0 0 15px 0", 
            color: "#4a5568", 
            fontSize: "18px" 
          }}>
            ✏️ 직접 입력
          </h3>
          <input
            type="text"
            value={roomName}
            onChange={(e) => handleDirectInput(e.target.value)}
            placeholder="룸 이름을 입력하세요 (예: 프로젝트-알파)"
            style={{
              width: "100%",
              padding: "12px 16px",
              border: "2px solid #e2e8f0",
              borderRadius: "8px",
              fontSize: "16px",
              boxSizing: "border-box",
              outline: "none",
              transition: "border-color 0.2s ease"
            }}
            onFocus={(e) => {
              e.target.style.borderColor = "#4ecdc4";
            }}
            onBlur={(e) => {
              e.target.style.borderColor = "#e2e8f0";
            }}
          />
        </div>

        {/* 입장 버튼 */}
        <button
          type="submit"
          disabled={!selectedPreset && !roomName.trim()}
          style={{
            width: "100%",
            padding: "16px",
            backgroundColor: (selectedPreset || roomName.trim()) ? "#4ecdc4" : "#cbd5e0",
            color: "white",
            border: "none",
            borderRadius: "8px",
            fontSize: "18px",
            fontWeight: "600",
            cursor: (selectedPreset || roomName.trim()) ? "pointer" : "not-allowed",
            transition: "all 0.2s ease"
          }}
        >
          {selectedPreset || roomName.trim() ? 
            `🚀 "${selectedPreset || roomName}" 룸으로 이동` : 
            "룸을 선택하거나 입력해주세요"
          }
        </button>
      </form>

      <div style={{
        marginTop: "20px",
        padding: "15px",
        backgroundColor: "#f0f8ff",
        borderRadius: "8px",
        fontSize: "14px",
        color: "#666"
      }}>
        💡 <strong>팁:</strong> 같은 룸 이름을 사용하는 모든 사용자가 함께 협업할 수 있습니다. 
        룸 이름은 대소문자를 구분하며, 한글도 사용 가능합니다.
      </div>
    </div>
  );
};