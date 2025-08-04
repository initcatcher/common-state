"use client";

import { useState, useEffect } from "react";

export interface User {
  name: string;
  color: string;
  id: string;
}

// 이름 기반 색상 생성
const generateColorFromName = (name: string) => {
  const colors = ["#ff6b6b", "#4ecdc4", "#45b7d1", "#96ceb4", "#feca57", "#ff9ff3", "#a8e6cf", "#ffaaa5", "#ff8b94", "#b4a7d6"];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

// 고유 사용자 ID 생성
const generateUserId = () => {
  return Date.now() + Math.random().toString(36).substr(2, 9);
};

export const useUserManager = () => {
  const [userName, setUserName] = useState<string>("");
  const [userId] = useState(generateUserId);
  const [showNameModal, setShowNameModal] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // 페이지 로드 시 저장된 사용자 이름 확인
  useEffect(() => {
    const savedName = localStorage.getItem("userName");
    if (savedName) {
      const user: User = {
        name: savedName,
        color: generateColorFromName(savedName),
        id: userId,
      };
      setUserName(savedName);
      setCurrentUser(user);
      setShowNameModal(false);
    }
  }, [userId]);

  // 사용자 이름 설정 함수
  const handleNameSubmit = (name: string) => {
    const user: User = {
      name,
      color: generateColorFromName(name),
      id: userId,
    };
    setUserName(name);
    setCurrentUser(user);
    localStorage.setItem("userName", name);
    setShowNameModal(false);
  };

  // 이름 변경 함수
  const handleNameChange = () => {
    localStorage.removeItem("userName");
    setShowNameModal(true);
    setCurrentUser(null);
  };

  return {
    userName,
    currentUser,
    showNameModal,
    handleNameSubmit,
    handleNameChange,
  };
};