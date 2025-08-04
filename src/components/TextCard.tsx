"use client";

import { useEffect, useRef, useState } from "react";
import { usePositionStore } from "@/provider/positionProvider";
import { awareness, sharedText } from "@/store";
import * as Y from "yjs";

interface TextCardProps {
  cardId: string;
  currentUser: { name: string; color: string; id: string };
}

export const TextCard: React.FC<TextCardProps> = ({ cardId, currentUser }) => {
  const {
    textCards,
    updateTextCard,
    deleteTextCard,
    setTypingUser,
    removeTypingUser,
    typingUsers,
  } = usePositionStore((state) => state);

  const card = textCards[cardId];
  const [localContent, setLocalContent] = useState(card?.content || "");
  const [isEditing, setIsEditing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  // Yjs 텍스트 객체 생성 (카드별로 고유)
  const cardText = useRef<Y.Text>();

  useEffect(() => {
    // 카드별 고유한 Yjs 텍스트 객체 생성
    cardText.current = sharedText.doc!.getText(`card_${cardId}`);

    // 초기 텍스트 설정
    if (cardText.current.length === 0 && card?.content) {
      cardText.current.insert(0, card.content);
    }

    setLocalContent(cardText.current.toString());

    // Yjs 텍스트 변경 이벤트 리스너
    const handleTextChange = () => {
      const newContent = cardText.current!.toString();
      setLocalContent(newContent);
      updateTextCard(cardId, newContent);
    };

    cardText.current.observe(handleTextChange);

    return () => {
      cardText.current?.unobserve(handleTextChange);
    };
  }, [cardId, card?.content, updateTextCard]);

  const handleTextChange = (value: string) => {
    setLocalContent(value);

    // Yjs 텍스트 업데이트
    if (cardText.current) {
      const currentText = cardText.current.toString();
      if (currentText !== value) {
        cardText.current.delete(0, currentText.length);
        cardText.current.insert(0, value);
      }
    }

    // 타이핑 상태 설정
    setTypingUser(cardId, currentUser.name);

    // 타이핑 상태 자동 제거 (2초 후)
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      removeTypingUser(cardId);
    }, 2000);
  };

  const handleFocus = () => {
    setIsEditing(true);
    awareness.setLocalStateField("editing", {
      cardId,
      user: currentUser.name,
      timestamp: Date.now(),
    });
  };

  const handleBlur = () => {
    setIsEditing(false);
    removeTypingUser(cardId);
    awareness.setLocalStateField("editing", null);
  };

  // 현재 카드에서 타이핑 중인 다른 사용자들
  const cardTypingUsers = Object.values(typingUsers).filter(
    (typing) => typing.cardId === cardId && typing.user !== currentUser.name
  );

  if (!card) return null;

  return (
    <div
      style={{
        border: "2px solid #e1e5e9",
        borderRadius: "12px",
        padding: "20px",
        margin: "10px",
        backgroundColor: "white",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
        minWidth: "300px",
        maxWidth: "400px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "15px",
        }}
      >
        <h3
          style={{
            margin: 0,
            color: "#2d3748",
            fontSize: "18px",
            fontWeight: "600",
          }}
        >
          {card.title}
        </h3>
        <button
          onClick={() => deleteTextCard(cardId)}
          style={{
            background: "#ff6b6b",
            color: "white",
            border: "none",
            borderRadius: "6px",
            padding: "6px 12px",
            cursor: "pointer",
            fontSize: "12px",
          }}
        >
          삭제
        </button>
      </div>

      <textarea
        ref={textareaRef}
        value={localContent}
        onChange={(e) => handleTextChange(e.target.value)}
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder="여기에 텍스트를 입력하세요..."
        style={{
          width: "100%",
          minHeight: "120px",
          padding: "12px",
          border: isEditing ? "2px solid #4ecdc4" : "1px solid #cbd5e0",
          borderRadius: "8px",
          fontSize: "14px",
          lineHeight: "1.5",
          resize: "vertical",
          outline: "none",
          fontFamily: "inherit",
          boxSizing: "border-box",
        }}
      />

      <div style={{ marginTop: "10px", fontSize: "12px", color: "#718096" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>작성자: {card.createdBy}</span>
          <span>
            {new Date(card.lastModified).toLocaleDateString()}{" "}
            {new Date(card.lastModified).toLocaleTimeString()}
          </span>
        </div>

        {cardTypingUsers.length > 0 && (
          <div
            style={{
              marginTop: "8px",
              padding: "6px 10px",
              backgroundColor: "#f7fafc",
              borderRadius: "6px",
              border: "1px solid #e2e8f0",
            }}
          >
            <span style={{ color: "#4a5568", fontSize: "11px" }}>
              💭 {cardTypingUsers.map((t) => t.user).join(", ")}님이 입력 중...
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
