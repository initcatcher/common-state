// 사용자 정보 전용 Store (로컬 상태)

import React from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, UserState } from '@/types/user';

interface UserActions {
  // 사용자 이름 설정
  setUserName: (name: string) => void;
  
  // 사용자 색상 설정  
  setUserColor: (color: string) => void;
  
  // 모달 표시 상태 변경
  setShowNameModal: (show: boolean) => void;
  
  // 사용자 이름 변경 요청
  requestNameChange: () => void;
  
  // 초기화
  reset: () => void;
}

// 사용자 색상 팔레트
const USER_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', 
  '#FECA57', '#FF9FF3', '#54A0FF', '#5F27CD',
  '#00D2D3', '#FF9F43', '#54A0FF', '#5F27CD'
];

// 랜덤 색상 선택
const getRandomColor = () => {
  return USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)];
};

// 랜덤 ID 생성
const generateUserId = () => {
  return `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export const useUserStore = create<UserState & UserActions>()(
  persist(
    (set, get) => ({
      // 초기 상태
      currentUser: null,
      showNameModal: false,

      // 사용자 이름 설정
      setUserName: (name: string) => {
        const state = get();
        
        if (state.currentUser) {
          // 기존 사용자 업데이트
          set({
            currentUser: {
              ...state.currentUser,
              name
            },
            showNameModal: false
          });
        } else {
          // 새 사용자 생성
          set({
            currentUser: {
              id: generateUserId(),
              name,
              color: getRandomColor()
            },
            showNameModal: false
          });
        }
      },

      // 사용자 색상 설정
      setUserColor: (color: string) => {
        const state = get();
        
        if (state.currentUser) {
          set({
            currentUser: {
              ...state.currentUser,
              color
            }
          });
        }
      },

      // 모달 표시 상태 변경
      setShowNameModal: (show: boolean) => {
        set({ showNameModal: show });
      },

      // 사용자 이름 변경 요청
      requestNameChange: () => {
        set({ showNameModal: true });
      },

      // 초기화
      reset: () => {
        set({
          currentUser: null,
          showNameModal: false
        });
      }
    }),
    {
      name: 'user-storage', // localStorage 키
      partialize: (state) => ({ 
        currentUser: state.currentUser 
      }) // currentUser만 persist
    }
  )
);

// 사용자 관리를 위한 커스텀 훅
export const useUserManager = () => {
  const {
    currentUser,
    showNameModal,
    setUserName,
    setUserColor,
    setShowNameModal,
    requestNameChange,
    reset
  } = useUserStore();

  // 초기화 시 사용자가 없으면 모달 표시
  React.useEffect(() => {
    if (!currentUser && !showNameModal) {
      setShowNameModal(true);
    }
  }, [currentUser, showNameModal, setShowNameModal]);

  // 사용자가 없으면 모달 표시
  const checkUserAndShowModal = () => {
    if (!currentUser) {
      setShowNameModal(true);
    }
  };

  // 이름 제출 핸들러
  const handleNameSubmit = (name: string) => {
    if (name.trim()) {
      setUserName(name.trim());
    }
  };

  // 이름 변경 핸들러
  const handleNameChange = () => {
    requestNameChange();
  };

  return {
    currentUser,
    showNameModal,
    setUserColor,
    checkUserAndShowModal,
    handleNameSubmit,
    handleNameChange,
    reset
  };
};