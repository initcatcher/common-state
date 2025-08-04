"use client";

import { useState } from "react";
import { usePositionStore } from "@/provider/positionProvider";
import { TextCard } from "./TextCard";
import { User } from "@/hooks/useUserManager";

interface TextCardSectionProps {
  currentUser: User;
}

export const TextCardSection: React.FC<TextCardSectionProps> = ({ currentUser }) => {
  const { textCards, createTextCard } = usePositionStore((state) => state);
  const [newCardTitle, setNewCardTitle] = useState("");

  const handleCreateCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCardTitle.trim() && currentUser) {
      createTextCard(newCardTitle.trim(), currentUser.name);
      setNewCardTitle("");
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      {/* 텍스트 카드 생성 폼 */}
      <div style={{ marginBottom: "20px" }}>
        <form onSubmit={handleCreateCard} style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <input
            type="text"
            value={newCardTitle}
            onChange={(e) => setNewCardTitle(e.target.value)}
            placeholder="텍스트 카드 제목을 입력하세요"
            style={{
              padding: "8px 12px",
              border: "2px solid #e2e8f0",
              borderRadius: "6px",
              fontSize: "14px",
              minWidth: "200px",
            }}
          />
          <button
            type="submit"
            disabled={!newCardTitle.trim()}
            style={{
              padding: "8px 16px",
              backgroundColor: newCardTitle.trim() ? "#4ecdc4" : "#ccc",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: newCardTitle.trim() ? "pointer" : "not-allowed",
              fontSize: "14px",
            }}
          >
            + 텍스트 카드 추가
          </button>
        </form>
      </div>

      {/* 텍스트 카드 목록 */}
      <div style={{ 
        display: "flex", 
        flexWrap: "wrap", 
        gap: "20px",
        justifyContent: "flex-start"
      }}>
        {Object.values(textCards).map((card) => (
          <TextCard 
            key={card.id} 
            cardId={card.id} 
            currentUser={currentUser}
          />
        ))}
        
        {Object.keys(textCards).length === 0 && (
          <div style={{
            padding: "40px",
            textAlign: "center",
            color: "#666",
            fontSize: "16px",
            width: "100%",
            border: "2px dashed #e2e8f0",
            borderRadius: "12px",
            backgroundColor: "white"
          }}>
            아직 텍스트 카드가 없습니다. 위에서 새 카드를 추가해보세요!
          </div>
        )}
      </div>
    </div>
  );
};