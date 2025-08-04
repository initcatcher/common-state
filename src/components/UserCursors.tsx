"use client";

import { usePositionStore } from "@/provider/positionProvider";

export const UserCursors: React.FC = () => {
  const { userPositions } = usePositionStore((state) => state);

  return (
    <>
      {/* 다른 사용자들의 커서 표시 */}
      {Object.entries(userPositions).map(([clientId, position]) => (
        <div
          key={clientId}
          style={{
            position: "fixed",
            left: position.x,
            top: position.y,
            pointerEvents: "none",
            zIndex: 1000,
            transform: "translate(-50%, -50%)",
          }}
        >
          <div
            style={{
              width: "20px",
              height: "20px",
              borderRadius: "50%",
              backgroundColor: position.color,
              border: "2px solid white",
              boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: "25px",
              left: "50%",
              transform: "translateX(-50%)",
              backgroundColor: position.color,
              color: "white",
              padding: "4px 8px",
              borderRadius: "4px",
              fontSize: "12px",
              whiteSpace: "nowrap",
              boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
            }}
          >
            {position.name}
          </div>
        </div>
      ))}
    </>
  );
};