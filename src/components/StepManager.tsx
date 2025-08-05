"use client";

import { useState, useEffect } from "react";
import { getRoomConnection, getCurrentStep, updateCurrentStep } from "@/store/roomStore";
import { User } from "@/hooks/useUserManager";

export interface StepManagerProps {
  roomCode: string;
  currentUser: User;
  isHost: boolean;
}

export const StepManager: React.FC<StepManagerProps> = ({ 
  roomCode, 
  currentUser, 
  isHost 
}) => {
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);

  useEffect(() => {
    const connection = getRoomConnection(roomCode);
    const { photoboothStateMap } = connection;

    // 초기 단계 설정
    const initialStep = getCurrentStep(roomCode) || 1;
    setCurrentStep(initialStep as 1 | 2);

    // 단계 변경 리스너
    const handleStepChange = () => {
      const newStep = photoboothStateMap.get('currentStep') || 1;
      setCurrentStep(newStep);
      console.log(`단계가 ${newStep}으로 변경되었습니다.`);
    };

    photoboothStateMap.observe(handleStepChange);

    return () => {
      photoboothStateMap.unobserve(handleStepChange);
    };
  }, [roomCode]);

  const handleStepTransition = (nextStep: 1 | 2) => {
    if (!isHost) {
      console.log("호스트만 단계를 변경할 수 있습니다.");
      return;
    }

    updateCurrentStep(roomCode, nextStep);
  };

  return (
    <div className="p-5 bg-white rounded-xl shadow-lg mb-5">
      {/* 단계 표시기 */}
      <div className="flex items-center justify-center mb-5">
        {[1, 2].map((step) => (
          <div key={step} className="flex items-center">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-base font-semibold transition-all duration-300 ${
              currentStep >= step 
                ? "bg-teal-400 text-white" 
                : "bg-gray-200 text-gray-400"
            }`}>
              {step}
            </div>
            {step < 2 && (
              <div className={`w-15 h-0.5 mx-2.5 transition-all duration-300 ${
                currentStep > step ? "bg-teal-400" : "bg-gray-200"
              }`} />
            )}
          </div>
        ))}
      </div>

      {/* 단계 제목 */}
      <div className="text-center mb-4">
        <h2 className="text-2xl font-semibold text-gray-800 mb-2">
          {currentStep === 1 && "1단계: 대기실 & 포토 촬영"}
          {currentStep === 2 && "2단계: 편집 & 선택"}
        </h2>
        <p className="text-sm text-gray-600 m-0">
          {currentStep === 1 && "참가자들과 함께 준비하고 포토 촬영을 진행하세요"}
          {currentStep === 2 && "마음에 드는 사진을 선택하고 편집해주세요"}
        </p>
      </div>

      {/* 호스트 전용 단계 제어 버튼 */}
      {isHost && (
        <div className="flex gap-2.5 justify-center flex-wrap">
          <button
            onClick={() => handleStepTransition(1)}
            disabled={currentStep === 1}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-all duration-200 ${
              currentStep === 1 
                ? "bg-gray-300 text-gray-400 cursor-not-allowed" 
                : "bg-gray-200 text-gray-600 cursor-pointer hover:bg-gray-300"
            }`}
          >
            대기실로
          </button>
          <button
            onClick={() => handleStepTransition(2)}
            disabled={currentStep === 2}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-all duration-200 ${
              currentStep === 2 
                ? "bg-gray-300 text-gray-400 cursor-not-allowed" 
                : "bg-teal-400 text-white cursor-pointer hover:bg-teal-500"
            }`}
          >
            편집으로
          </button>
        </div>
      )}

      {/* 참가자 표시 */}
      {!isHost && (
        <div className="text-center p-3 bg-blue-50 rounded-lg text-sm text-gray-600">
          👑 호스트가 단계를 진행합니다
        </div>
      )}
    </div>
  );
};

export { StepManager };