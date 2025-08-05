import { Metadata } from "next";
import { RoomClient } from "./RoomClient";

interface RoomPageProps {
  params: Promise<{
    roomname: string;
  }>;
}

// 메타데이터 생성 (동적)
export async function generateMetadata({
  params,
}: RoomPageProps): Promise<Metadata> {
  const { roomname } = await params;

  return {
    title: `협업 룸 - ${decodeURIComponent(roomname)}`,
    description: `${decodeURIComponent(
      roomname
    )} 룸에서 실시간 협업을 시작하세요`,
  };
}

export default async function RoomPage({ params }: RoomPageProps) {
  const { roomname } = await params;

  // URL 디코딩 (한글 룸명 등을 위해)
  const decodedRoomname = decodeURIComponent(roomname);

  return (
    <div>
      {/* Server Component에서 처리할 수 있는 부분들 */}
      <div
        style={{
          padding: "10px 20px",
          backgroundColor: "#f0f8ff",
          borderBottom: "1px solid #e0e0e0",
          fontSize: "14px",
          color: "#666",
        }}
      >
        🏠 홈 → 룸 → <strong>{decodedRoomname}</strong>
      </div>

      {/* Client Component로 실제 협업 기능 처리 */}
      <RoomClient roomname={decodedRoomname} />
    </div>
  );
}
