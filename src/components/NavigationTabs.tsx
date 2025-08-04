"use client";

export type TabType = 'text' | 'photo';

interface NavigationTabsProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  isCapturing?: boolean;
}

export const NavigationTabs: React.FC<NavigationTabsProps> = ({ 
  activeTab, 
  onTabChange, 
  isCapturing = false 
}) => {
  return (
    <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
      <button
        onClick={() => onTabChange('text')}
        style={{
          padding: "10px 20px",
          backgroundColor: activeTab === 'text' ? "#4ecdc4" : "#f0f0f0",
          color: activeTab === 'text' ? "white" : "#666",
          border: "none",
          borderRadius: "8px",
          cursor: "pointer",
          fontSize: "14px",
          fontWeight: "600",
          transition: "all 0.2s ease",
        }}
      >
        📝 텍스트 에디터
      </button>
      <button
        onClick={() => onTabChange('photo')}
        style={{
          padding: "10px 20px",
          backgroundColor: activeTab === 'photo' ? "#4ecdc4" : "#f0f0f0",
          color: activeTab === 'photo' ? "white" : "#666",
          border: "none",
          borderRadius: "8px",
          cursor: "pointer",
          fontSize: "14px",
          fontWeight: "600",
          transition: "all 0.2s ease",
        }}
      >
        📷 포토부스 {isCapturing && '(캡처 중...)'}
      </button>
    </div>
  );
};