"use client";

import { usePositionStore } from "@/provider/positionProvider";
import { usePhotoboothStore } from "@/provider/photoboothProvider";
import { NavigationTabs, TabType } from "./NavigationTabs";
import { User } from "@/hooks/useUserManager";

interface AppHeaderProps {
  currentUser: User;
  onNameChange: () => void;
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({ 
  currentUser, 
  onNameChange, 
  activeTab, 
  onTabChange 
}) => {
  const { count, increase, decrease } = usePositionStore((state) => state);
  const { isCapturing } = usePhotoboothStore((state) => state);

  return (
    <div style={{ 
      padding: "20px", 
      background: "white", 
      position: "sticky", 
      top: 0, 
      zIndex: 10, 
      boxShadow: "0 2px 4px rgba(0,0,0,0.1)" 
    }}>
      <h1 style={{ margin: "0 0 15px 0", color: "#2d3748" }}>실시간 협업 플랫폼</h1>
      
      {/* 탭 네비게이션 */}
      <NavigationTabs 
        activeTab={activeTab} 
        onTabChange={onTabChange} 
        isCapturing={isCapturing}
      />

      <div style={{ display: "flex", gap: "20px", alignItems: "center", marginBottom: "15px" }}>
        {/* 카운터 */}
        <div>
          <p style={{ margin: "0 0 5px 0" }}>Count: {count}</p>
          <button 
            onClick={increase} 
            style={{ 
              marginRight: "10px", 
              padding: "6px 12px", 
              borderRadius: "4px", 
              border: "1px solid #ccc",
              cursor: "pointer"
            }}
          >
            +
          </button>
          <button 
            onClick={decrease} 
            style={{ 
              padding: "6px 12px", 
              borderRadius: "4px", 
              border: "1px solid #ccc",
              cursor: "pointer"
            }}
          >
            -
          </button>
        </div>
      </div>

      {/* 사용자 정보 및 힌트 */}
      <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12px", color: "#666" }}>
        <span>
          현재 사용자: <span style={{ color: currentUser.color, fontWeight: "bold" }}>
            {currentUser.name}
          </span>
        </span>
        <button
          onClick={onNameChange}
          style={{
            padding: "4px 8px",
            fontSize: "10px",
            backgroundColor: "#f0f0f0",
            border: "1px solid #ccc",
            borderRadius: "4px",
            cursor: "pointer",
          }}
        >
          이름 변경
        </button>
        <span>|</span>
        <span>💡 마우스를 움직여 다른 사용자들의 위치를 확인해보세요!</span>
      </div>
    </div>
  );
};