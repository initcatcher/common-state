"use client";

import { useState } from "react";

interface UserNameModalProps {
  onSubmit: (name: string) => void;
}

export const UserNameModal: React.FC<UserNameModalProps> = ({ onSubmit }) => {
  const [inputName, setInputName] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputName.trim()) {
      onSubmit(inputName.trim());
    }
  };

  return (
    <div style={{
      position: "fixed",
      top: 0,
      left: 0,
      width: "100%",
      height: "100%",
      backgroundColor: "rgba(0, 0, 0, 0.5)",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      zIndex: 10000,
    }}>
      <div style={{
        backgroundColor: "white",
        padding: "30px",
        borderRadius: "10px",
        boxShadow: "0 4px 20px rgba(0, 0, 0, 0.15)",
        maxWidth: "400px",
        width: "90%",
      }}>
        <h2 style={{ marginBottom: "20px", textAlign: "center" }}>사용자 이름 입력</h2>
        <p style={{ marginBottom: "20px", color: "#666", textAlign: "center" }}>
          실시간 협업을 위해 사용자 이름을 입력해주세요.
        </p>
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            value={inputName}
            onChange={(e) => setInputName(e.target.value)}
            placeholder="이름을 입력하세요"
            style={{
              width: "100%",
              padding: "12px",
              border: "2px solid #ddd",
              borderRadius: "6px",
              fontSize: "16px",
              marginBottom: "20px",
              boxSizing: "border-box",
            }}
            autoFocus
          />
          <button
            type="submit"
            disabled={!inputName.trim()}
            style={{
              width: "100%",
              padding: "12px",
              backgroundColor: inputName.trim() ? "#4ecdc4" : "#ccc",
              color: "white",
              border: "none",
              borderRadius: "6px",
              fontSize: "16px",
              cursor: inputName.trim() ? "pointer" : "not-allowed",
            }}
          >
            시작하기
          </button>
        </form>
      </div>
    </div>
  );
};