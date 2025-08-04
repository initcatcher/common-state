"use client";

import { useState, useRef } from "react";
import { usePhotoboothStore } from "@/provider/photoboothProvider";
import { PhotoCard } from "./PhotoCard";
import { User } from "@/hooks/useUserManager";

interface PhotoboothSectionProps {
  currentUser: User;
}

export const PhotoboothSection: React.FC<PhotoboothSectionProps> = ({ currentUser }) => {
  const {
    photoCards,
    captureScreen,
    uploadImage,
    isCapturing
  } = usePhotoboothStore((state) => state);
  
  const [newPhotoTitle, setNewPhotoTitle] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 스크린 캡처
  const handleScreenCapture = async () => {
    if (!currentUser || !newPhotoTitle.trim()) {
      alert('사진 제목을 입력해주세요.');
      return;
    }
    
    await captureScreen(newPhotoTitle.trim(), currentUser.name);
    setNewPhotoTitle("");
  };

  // 파일 업로드
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser || !newPhotoTitle.trim()) {
      if (!newPhotoTitle.trim()) alert('사진 제목을 입력해주세요.');
      return;
    }

    await uploadImage(file, newPhotoTitle.trim(), currentUser.name);
    setNewPhotoTitle("");
    
    // 파일 입력 초기화
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      {/* 포토부스 컨트롤 */}
      <div style={{ marginBottom: "20px" }}>
        <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
          <input
            type="text"
            value={newPhotoTitle}
            onChange={(e) => setNewPhotoTitle(e.target.value)}
            placeholder="사진 제목을 입력하세요"
            style={{
              padding: "8px 12px",
              border: "2px solid #e2e8f0",
              borderRadius: "6px",
              fontSize: "14px",
              minWidth: "180px",
            }}
          />
          <button
            onClick={handleScreenCapture}
            disabled={!newPhotoTitle.trim() || isCapturing}
            style={{
              padding: "8px 16px",
              backgroundColor: (!newPhotoTitle.trim() || isCapturing) ? "#ccc" : "#ff6b6b",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: (!newPhotoTitle.trim() || isCapturing) ? "not-allowed" : "pointer",
              fontSize: "14px",
            }}
          >
            🖥️ 화면 캡처
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={!newPhotoTitle.trim()}
            style={{
              padding: "8px 16px",
              backgroundColor: !newPhotoTitle.trim() ? "#ccc" : "#45b7d1",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: !newPhotoTitle.trim() ? "not-allowed" : "pointer",
              fontSize: "14px",
            }}
          >
            📁 파일 업로드
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            style={{ display: "none" }}
          />
        </div>
      </div>

      {/* 포토 카드 목록 */}
      <div style={{ 
        display: "flex", 
        flexWrap: "wrap", 
        gap: "20px",
        justifyContent: "flex-start"
      }}>
        {Object.values(photoCards).map((photo) => (
          <PhotoCard 
            key={photo.id} 
            photoId={photo.id} 
            currentUser={currentUser}
          />
        ))}
        
        {Object.keys(photoCards).length === 0 && (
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
            아직 사진이 없습니다. 화면을 캡처하거나 파일을 업로드해보세요!
          </div>
        )}
      </div>
    </div>
  );
};