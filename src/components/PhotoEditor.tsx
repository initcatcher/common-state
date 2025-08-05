"use client";

import { useState, useEffect } from "react";
import { getRoomConnection, getCapturedPhotos } from "@/store/roomStore";
import { User } from "@/hooks/useUserManager";
import type { Photo, PhotoOption } from "@/store/roomStore";
import { UserCursors } from "@/components/UserCursors";

export interface PhotoEditorProps {
  roomCode: string;
  currentUser: User;
  isHost: boolean;
}

type FrameType = 1 | 2 | 4;

export const PhotoEditor: React.FC<PhotoEditorProps> = ({
  roomCode,
  currentUser,
  isHost
}) => {
  const [capturedPhotos, setCapturedPhotos] = useState<Photo[]>([]);
  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([]);
  const [selectedFrameType, setSelectedFrameType] = useState<FrameType>(4);
  const [photoOptions, setPhotoOptions] = useState<Record<string, PhotoOption>>({});
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);

  useEffect(() => {
    const connection = getRoomConnection(roomCode);
    const { capturedPhotosArray, photoboothStateMap } = connection;

    // 캡처된 사진 불러오기
    const loadCapturedPhotos = () => {
      const photos = getCapturedPhotos(roomCode);
      setCapturedPhotos(photos);
      console.log(`${photos.length}장의 사진을 불러왔습니다.`);
    };

    // 초기 프레임 타입 설정
    const initialFrameType = photoboothStateMap.get('selectedFrameType') || 4;
    setSelectedFrameType(initialFrameType);

    // 실시간 사진 추가 감시
    capturedPhotosArray.observe(loadCapturedPhotos);
    loadCapturedPhotos();

    return () => {
      capturedPhotosArray.unobserve(loadCapturedPhotos);
    };
  }, [roomCode]);

  const handlePhotoSelect = (photoId: string) => {
    const maxSelection = selectedFrameType;
    
    if (selectedPhotos.includes(photoId)) {
      // 선택 해제
      setSelectedPhotos(prev => prev.filter(id => id !== photoId));
    } else if (selectedPhotos.length < maxSelection) {
      // 선택 추가
      setSelectedPhotos(prev => [...prev, photoId]);
    } else {
      // 최대 선택 개수 초과 시 첫 번째 선택을 제거하고 새로운 것 추가
      setSelectedPhotos(prev => [...prev.slice(1), photoId]);
    }
  };

  const handleFrameTypeChange = (frameType: FrameType) => {
    setSelectedFrameType(frameType);
    
    // 선택된 사진이 새 프레임 타입의 최대치를 초과하면 조정
    if (selectedPhotos.length > frameType) {
      setSelectedPhotos(prev => prev.slice(0, frameType));
    }
  };

  const handlePhotoOptionChange = (photoId: string, option: Partial<PhotoOption>) => {
    setPhotoOptions(prev => ({
      ...prev,
      [photoId]: {
        photoId,
        ...prev[photoId],
        ...option
      }
    }));
  };

  const handlePromptEdit = (photoId: string, prompt: string) => {
    handlePhotoOptionChange(photoId, { prompt });
  };

  const getFrameLayout = (frameType: FrameType) => {
    switch (frameType) {
      case 1:
        return { cols: 1, rows: 1 };
      case 2:
        return { cols: 2, rows: 1 };
      case 4:
        return { cols: 2, rows: 2 };
      default:
        return { cols: 2, rows: 2 };
    }
  };

  const renderFramePreview = () => {
    const { cols, rows } = getFrameLayout(selectedFrameType);
    const slots = Array.from({ length: selectedFrameType }, (_, i) => i);

    return (
      <div 
        className="grid gap-2 bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl p-4"
        style={{
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gridTemplateRows: `repeat(${rows}, 1fr)`,
          aspectRatio: cols > rows ? "16/9" : "9/16"
        }}
      >
        {slots.map((slot) => {
          const photoId = selectedPhotos[slot];
          const photo = capturedPhotos.find(p => p.id === photoId);

          return (
            <div
              key={slot}
              className="bg-white rounded-lg overflow-hidden flex items-center justify-center min-h-24 border border-gray-200"
            >
              {photo ? (
                <img
                  src={photo.imageData}
                  alt={`Selected photo ${slot + 1}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-gray-400 text-sm text-center">
                  슬롯 {slot + 1}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="p-5 bg-white rounded-2xl shadow-xl max-w-5xl mx-auto">
      {/* 헤더 */}
      <div className="text-center mb-8">
        <h2 className="text-3xl font-semibold text-gray-800 mb-2">
          ✨ 편집 & 선택
        </h2>
        <p className="text-gray-600">
          마음에 드는 사진을 선택하고 편집해주세요
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* 왼쪽: 사진 선택 영역 */}
        <div className="lg:col-span-3">
          <h3 className="text-lg font-semibold text-gray-700 mb-4">
            촬영된 사진 ({capturedPhotos.length}장)
          </h3>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mb-8">
            {capturedPhotos.map((photo, index) => (
              <div
                key={photo.id}
                onClick={() => handlePhotoSelect(photo.id)}
                className={`relative aspect-square rounded-xl overflow-hidden cursor-pointer transition-all duration-200 ${
                  selectedPhotos.includes(photo.id) 
                    ? "border-3 border-teal-400" 
                    : "border-2 border-gray-200 hover:border-gray-300"
                }`}
              >
                <img
                  src={photo.imageData}
                  alt={`Photo ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                
                {/* 선택 표시 */}
                {selectedPhotos.includes(photo.id) && (
                  <div className="absolute top-2 right-2 w-6 h-6 bg-teal-400 rounded-full flex items-center justify-center text-white text-xs font-semibold">
                    {selectedPhotos.indexOf(photo.id) + 1}
                  </div>
                )}

                {/* 편집 버튼 */}
                {selectedPhotos.includes(photo.id) && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingPhotoId(photo.id);
                    }}
                    className="absolute bottom-2 right-2 px-2 py-1 bg-black/70 text-white text-xs rounded cursor-pointer hover:bg-black/80"
                  >
                    편집
                  </button>
                )}
              </div>
            ))}
          </div>

          {capturedPhotos.length === 0 && (
            <div className="text-center py-15 text-gray-400">
              촬영된 사진이 없습니다.<br />
              2단계에서 사진을 촬영해주세요.
            </div>
          )}
        </div>

        {/* 오른쪽: 프레임 선택 및 미리보기 */}
        <div>
          {/* 프레임 타입 선택 */}
          <div className="mb-5">
            <h3 className="text-lg font-semibold text-gray-700 mb-4">
              프레임 선택
            </h3>
            
            <div className="flex gap-2 mb-4">
              {[1, 2, 4].map((frameType) => (
                <button
                  key={frameType}
                  onClick={() => handleFrameTypeChange(frameType as FrameType)}
                  className={`flex-1 p-3 text-sm font-medium rounded-lg cursor-pointer transition-all duration-200 ${
                    selectedFrameType === frameType 
                      ? "bg-teal-400 text-white" 
                      : "bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100"
                  }`}
                >
                  {frameType}칸
                </button>
              ))}
            </div>
          </div>

          {/* 프레임 미리보기 */}
          <div className="mb-5">
            <h4 className="font-semibold text-gray-700 mb-2">
              미리보기
            </h4>
            {renderFramePreview()}
          </div>

          {/* 선택 정보 */}
          <div className="p-4 bg-blue-50 rounded-lg text-sm text-gray-600">
            <strong>선택됨:</strong> {selectedPhotos.length}/{selectedFrameType}장<br />
            {selectedPhotos.length < selectedFrameType && (
              <span>🔄 사진을 클릭해서 선택하세요</span>
            )}
            {selectedPhotos.length === selectedFrameType && (
              <span>✅ 모든 슬롯이 채워졌습니다</span>
            )}
          </div>
        </div>
      </div>

      {/* 편집 모달 (간단한 버전) */}
      {editingPhotoId && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-8 max-w-lg w-11/12">
            <h3 className="text-xl font-semibold text-gray-800 mb-5">
              사진 편집
            </h3>
            
            <div className="mb-5">
              <label className="block mb-2 text-gray-700 text-sm font-medium">
                AI 프롬프트 (선택사항)
              </label>
              <textarea
                value={photoOptions[editingPhotoId]?.prompt || ""}
                onChange={(e) => handlePromptEdit(editingPhotoId, e.target.value)}
                placeholder="사진에 적용할 AI 효과를 설명해주세요..."
                className="w-full h-20 p-3 border border-gray-200 rounded-lg text-sm resize-y focus:outline-none focus:border-teal-400"
              />
            </div>

            <div className="flex gap-2.5 justify-end">
              <button
                onClick={() => setEditingPhotoId(null)}
                className="px-5 py-2.5 bg-gray-200 text-gray-600 rounded-lg text-sm cursor-pointer hover:bg-gray-300 transition-colors duration-200"
              >
                완료
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 실시간 마우스 커서 표시 */}
      <UserCursors />
    </div>
  );
};