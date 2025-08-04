"use client";

import { useState } from "react";
import { usePhotoboothStore } from "@/provider/photoboothProvider";
import { PhotoCard as PhotoCardType } from "@/store/photoboothStore";

interface PhotoCardProps {
  photoId: string;
  currentUser: { name: string; color: string; id: string };
}

export const PhotoCard: React.FC<PhotoCardProps> = ({ photoId, currentUser }) => {
  const { photoCards, deletePhoto, uploadProgress } = usePhotoboothStore((state) => state);
  const [showModal, setShowModal] = useState(false);
  
  const photo = photoCards[photoId];
  const progress = uploadProgress[photoId] || 100;

  if (!photo) return null;

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = photo.imageData;
    link.download = `${photo.title}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getMethodIcon = (method: string) => {
    switch (method) {
      case 'screen': return '🖥️';
      case 'canvas': return '🎨';
      case 'upload': return '📁';
      default: return '📷';
    }
  };

  const getMethodText = (method: string) => {
    switch (method) {
      case 'screen': return '화면 캡처';
      case 'canvas': return 'Canvas 캡처';
      case 'upload': return '파일 업로드';
      default: return '사진';
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <>
      <div
        style={{
          border: "2px solid #e1e5e9",
          borderRadius: "12px",
          padding: "15px",
          margin: "10px",
          backgroundColor: "white",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
          minWidth: "280px",
          maxWidth: "350px",
          position: "relative",
        }}
      >
        {/* 진행률 표시 */}
        {progress < 100 && (
          <div style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "4px",
            backgroundColor: "#f0f0f0",
            borderRadius: "12px 12px 0 0",
          }}>
            <div style={{
              height: "100%",
              backgroundColor: "#4ecdc4",
              borderRadius: "inherit",
              width: `${progress}%`,
              transition: "width 0.3s ease",
            }} />
          </div>
        )}

        {/* 헤더 */}
        <div style={{ 
          display: "flex", 
          justifyContent: "space-between", 
          alignItems: "center", 
          marginBottom: "12px" 
        }}>
          <h3 style={{ 
            margin: 0, 
            color: "#2d3748",
            fontSize: "16px",
            fontWeight: "600",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}>
            <span>{getMethodIcon(photo.captureMethod)}</span>
            {photo.title}
          </h3>
          <button
            onClick={() => deletePhoto(photoId)}
            style={{
              background: "#ff6b6b",
              color: "white",
              border: "none",
              borderRadius: "6px",
              padding: "4px 8px",
              cursor: "pointer",
              fontSize: "12px",
            }}
            title="삭제"
          >
            ✕
          </button>
        </div>

        {/* 이미지 */}
        <div 
          style={{
            position: "relative",
            borderRadius: "8px",
            overflow: "hidden",
            cursor: "pointer",
            backgroundColor: "#f8f9fa",
          }}
          onClick={() => setShowModal(true)}
        >
          <img
            src={photo.imageData}
            alt={photo.title}
            style={{
              width: "100%",
              height: "200px",
              objectFit: "cover",
              display: "block",
            }}
          />
          <div style={{
            position: "absolute",
            bottom: "8px",
            right: "8px",
            backgroundColor: "rgba(0, 0, 0, 0.7)",
            color: "white",
            padding: "4px 8px",
            borderRadius: "4px",
            fontSize: "12px",
          }}>
            {photo.width} × {photo.height}
          </div>
        </div>

        {/* 메타데이터 */}
        <div style={{ marginTop: "12px", fontSize: "12px", color: "#718096" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
            <span>{getMethodText(photo.captureMethod)}</span>
            <span>{formatFileSize(photo.fileSize)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
            <span>작성자: {photo.createdBy}</span>
            <span>{new Date(photo.createdAt).toLocaleDateString()}</span>
          </div>
          
          {/* 액션 버튼 */}
          <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
            <button
              onClick={() => setShowModal(true)}
              style={{
                flex: 1,
                padding: "6px 12px",
                backgroundColor: "#4ecdc4",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "12px",
              }}
            >
              🔍 확대
            </button>
            <button
              onClick={handleDownload}
              style={{
                flex: 1,
                padding: "6px 12px",
                backgroundColor: "#45b7d1",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "12px",
              }}
            >
              💾 다운로드
            </button>
          </div>
        </div>
      </div>

      {/* 확대 모달 */}
      {showModal && (
        <div 
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(0, 0, 0, 0.8)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 10000,
          }}
          onClick={() => setShowModal(false)}
        >
          <div 
            style={{
              position: "relative",
              maxWidth: "90%",
              maxHeight: "90%",
              backgroundColor: "white",
              borderRadius: "8px",
              padding: "20px",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowModal(false)}
              style={{
                position: "absolute",
                top: "10px",
                right: "10px",
                background: "#ff6b6b",
                color: "white",
                border: "none",
                borderRadius: "50%",
                width: "30px",
                height: "30px",
                cursor: "pointer",
                fontSize: "16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              ✕
            </button>
            <img
              src={photo.imageData}
              alt={photo.title}
              style={{
                maxWidth: "100%",
                maxHeight: "calc(90vh - 40px)",
                objectFit: "contain",
              }}
            />
            <div style={{
              marginTop: "15px",
              textAlign: "center",
              color: "#666",
              fontSize: "14px",
            }}>
              <strong>{photo.title}</strong> - {photo.width} × {photo.height} - {formatFileSize(photo.fileSize)}
            </div>
          </div>
        </div>
      )}
    </>
  );
};