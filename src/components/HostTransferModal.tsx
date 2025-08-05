"use client";

import { useState } from "react";

export interface HostTransferModalProps {
  isOpen: boolean;
  targetUserName: string;
  targetUserId: string;
  onConfirm: (targetUserId: string) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const HostTransferModal: React.FC<HostTransferModalProps> = ({
  isOpen,
  targetUserName,
  targetUserId,
  onConfirm,
  onCancel,
  isLoading = false
}) => {
  if (!isOpen) return null;

  const handleConfirm = () => {
    onConfirm(targetUserId);
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-8 max-w-md w-11/12 shadow-2xl">
        {/* 헤더 */}
        <div className="text-center mb-6">
          <div className="text-4xl mb-3">👑</div>
          <h2 className="text-2xl font-semibold text-gray-800 mb-2">
            호스트 권한 넘기기
          </h2>
        </div>

        {/* 확인 메시지 */}
        <div className="mb-6">
          <p className="text-gray-700 text-center mb-4">
            정말로 <span className="font-bold text-teal-600">{targetUserName}</span>에게 
            호스트 권한을 넘기시겠습니까?
          </p>
          
          <div className="bg-blue-50 p-4 rounded-xl">
            <p className="text-sm text-gray-600 font-medium mb-2">
              권한을 넘기면 다음 권한들이 이전됩니다:
            </p>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• 단계 진행 권한</li>
              <li>• 타이머 시작 권한</li>
              <li>• 포토 세션 관리 권한</li>
            </ul>
          </div>
        </div>

        {/* 경고 메시지 */}
        <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-lg mb-6">
          <p className="text-sm text-yellow-700 text-center">
            ⚠️ 권한을 넘긴 후에는 되돌릴 수 없습니다.
          </p>
        </div>

        {/* 버튼들 */}
        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="px-6 py-3 bg-gray-200 text-gray-600 rounded-lg text-sm font-medium cursor-pointer hover:bg-gray-300 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            취소
          </button>
          <button
            onClick={handleConfirm}
            disabled={isLoading}
            className="px-6 py-3 bg-teal-400 text-white rounded-lg text-sm font-medium cursor-pointer hover:bg-teal-500 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isLoading && (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            )}
            {isLoading ? "처리 중..." : "확인"}
          </button>
        </div>
      </div>
    </div>
  );
};