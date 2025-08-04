"use client";

import { useState } from "react";
import { UserNameModal } from "@/components/UserNameModal";
import { AppHeader } from "@/components/AppHeader";
import { TextCardSection } from "@/components/TextCardSection";
import { PhotoboothSection } from "@/components/PhotoboothSection";
import { UserCursors } from "@/components/UserCursors";
import { useUserManager } from "@/hooks/useUserManager";
import { useAwareness } from "@/hooks/useAwareness";
import { TabType } from "@/components/NavigationTabs";

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabType>('text');
  
  // 커스텀 훅 사용
  const userManager = useUserManager();
  useAwareness(userManager.currentUser);

  // 모달 및 로딩 상태 처리
  if (userManager.showNameModal) {
    return <UserNameModal onSubmit={userManager.handleNameSubmit} />;
  }

  if (!userManager.currentUser) {
    return <div>로딩 중...</div>;
  }

  return (
    <div style={{ width: "100vw", minHeight: "100vh", position: "relative", backgroundColor: "#f8f9fa" }}>
      <AppHeader 
        currentUser={userManager.currentUser}
        onNameChange={userManager.handleNameChange}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />
      
      {activeTab === 'text' ? (
        <TextCardSection currentUser={userManager.currentUser} />
      ) : (
        <PhotoboothSection currentUser={userManager.currentUser} />
      )}
      
      <UserCursors />
    </div>
  );
}
