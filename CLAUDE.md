# 🎯 Collaborative Photobooth System Implementation Plan

## 📋 Overall Architecture Overview

### 1. **Main Page - Room Creation System**

```
/ (Home)
├── Create Room Button (Host only)
├── Room Code Generation (6-digit random)
├── Reset existing room state
└── Redirect to /room/[roomcode]
```

### 2. **Photobooth Room - 3-Step Process**

```
/room/[roomcode]
├── Step 1: Waiting Room (Participant confirmation)
├── Step 2: Photo Session (N photo captures)
└── Step 3: Editing & Selection
```

### 3. **My Page**

```
/mypage
└── View captured photo results
```

## 🔧 Detailed Implementation Plan

### **Phase 1: Room Creation & Management System**

#### 1.1 Store Structure Changes

- **roomStore.ts Extension**
  ```typescript
  interface PhotoboothRoom {
    roomCode: string;
    hostId: string;
    participants: Participant[];
    currentStep: 1 | 2 | 3;
    photoCount: number; // N photo session setting
    capturedPhotos: Photo[];
    selectedFrameType: 1 | 2 | 4;
    selectedPhotos: string[]; // Selected photo IDs
    photoOptions: PhotoOption[];
  }
  ```

#### 1.2 Room Creation Components

- `CreateRoomButton.tsx`: Host-only room creation
- 6-digit random code generation (e.g., ABC123)
- Reset existing room data logic

### **Phase 2: 3-Step System**

#### 2.1 Step Manager Components

- `StepManager.tsx`: Overall step management
- `usePhotoboothStep.ts`: Step state management hook

#### 2.2 Step-specific Components

**Step 1: Waiting Room**

- `WaitingRoom.tsx`
  - Real-time participant list display
  - Host's "Start Photo Session" button
  - Participant ready status display

**Step 2: Photo Session**

- `PhotoboothCamera.tsx`
  - 10-second countdown timer
  - Automatic canvas capture
  - Photo count display (top right)
  - Auto transition to Step 3 after N photos

**Step 3: Editing Options**

- `PhotoEditor.tsx`
  - Frame selection (1, 2, 4 slots)
  - Photo selection UI
  - Per-photo editing options:
    - AI prompt input
    - Background color change
    - Filter application

### **Phase 3: Data Synchronization Strategy**

#### 3.1 Document Data (Persistent, Undoable State)

**Data managed by Yjs Documents:**

```typescript
// Overall room state (persistent)
interface PhotoboothRoomDocument {
  currentStep: 1 | 2 | 3; // Overall step state (host changes)
  timerState: {
    // Timer state (host/server reference)
    isRunning: boolean;
    remainingTime: number;
    startTime: number;
  };
  capturedPhotos: Photo[]; // Captured photos (permanent storage)
  finalSubmissions: {
    // Final submitted editing results
    [userId: string]: {
      selectedPhotos: string[];
      frameType: 1 | 2 | 4;
      photoOptions: PhotoOption[];
    };
  };
}
```

#### 3.2 Awareness Data (Real-time, Temporary State)

**Per-user real-time states:**

```typescript
awareness.setLocalStateField("user", {
  id: string,
  name: string,
  color: string,
  role: "host" | "participant"
});

awareness.setLocalStateField("cursor", {
  x: number,
  y: number,
  timestamp: number
});

awareness.setLocalStateField("photoSelection", {
  currentlySelecting: string[],     // Currently selecting photos
  hovering: string | null           // Hovering photo
});

awareness.setLocalStateField("promptInput", {
  photoId: string,                  // Which photo's prompt is being edited
  currentValue: string,             // Current input value (real-time)
  isEditing: boolean                // Whether editing
});

awareness.setLocalStateField("readyState", {
  isReady: boolean,                 // Ready state for each step
  step: number                      // Which step is ready
});
```

#### 3.3 Synchronization Event Classification

**Document Data Changes (Undoable)**:

- ✅ Step transitions (host only)
- ✅ Timer start/stop/reset
- ✅ Photo capture completion
- ✅ Final editing result submission

**Awareness Changes (Real-time Collaboration)**:

- 🔄 User position/cursor
- 🔄 Prompt input text while typing
- 🔄 Photo selection in progress
- 🔄 Ready state changes

### **Phase 4: Data Structures**

#### 4.1 Photo Data

```typescript
interface Photo {
  id: string;
  roomCode: string;
  userId: string;
  imageData: string; // base64
  timestamp: number;
  order: number; // capture order
}

interface PhotoOption {
  photoId: string;
  prompt?: string;
  backgroundColor?: string;
  filter?: string;
}
```

#### 4.2 Result Storage

- Store per-user results in localStorage
- Group by room code

### **Phase 5: UI/UX Design**

#### 5.1 Layout

```
┌─────────────────────────────┐
│      Header (Room Code)      │
├─────────────────────────────┤
│                             │
│      Main Content Area      │
│   (Different components     │
│    per step)                │
│                             │
├─────────────────────────────┤
│    Progress Bar (1-2-3)     │
└─────────────────────────────┘
```

#### 5.2 Responsive Design

- Mobile: Portrait layout
- Desktop: Grid layout

### **Phase 6: Routing Structure**

```
src/app/
├── page.tsx (Home - Room creation)
├── room/
│   └── [roomcode]/
│       ├── page.tsx (RSC)
│       └── PhotoboothClient.tsx
└── mypage/
    └── page.tsx (Result gallery)
```

## 📅 Implementation Order

1. **Basic Structure Setup** (Day 1)

   - Room code generation logic
   - 3-step step manager
   - Basic routing

2. **Real-time Synchronization** (Day 2)

   - Participant state management
   - Step transition synchronization
   - Ready system

3. **Photo Capture Features** (Day 3)

   - Camera/Canvas integration
   - Timer system
   - Auto capture

4. **Editing Features** (Day 4)

   - Frame selection UI
   - Photo selection UI
   - Editing options

5. **My Page** (Day 5)
   - Result storage
   - Gallery view

## 🔑 Key Considerations

1. **State Synchronization**: All participants must be on the same step
2. **Permission Management**: Only host can transition steps
3. **Data Optimization**: Image size limits and compression
4. **Error Handling**: Connection drops, reconnection handling
5. **Mobile Support**: Camera permissions, touch interface

---

# 🔄 Existing System Migration Plan

## Current Structure Analysis

### Currently Implemented Features:

- ✅ Real-time text collaboration (TextCard)
- ✅ Photobooth (simple screen capture/file upload)
- ✅ User cursor sharing
- ✅ Room-based isolation system
- ✅ Component-based structure

## 🔧 Parts That Need Changes

### 1. **Main Page (/page.tsx) Major Overhaul**

**Current**: Room selector + basic collaboration space

```typescript
// Current structure
<RoomSelector />
<BasicCollaborationSpace>
  <AppHeader />
  <TextCardSection />
  <PhotoboothSection />
</BasicCollaborationSpace>
```

**After Change**: Room creation focused

```typescript
// New structure
<CreateRoomSection />
<JoinRoomSection />
<RecentRooms />
```

### 2. **Room Page (/room/[roomname]/) Complete Restructuring**

**Current**: General collaboration space

```typescript
// RoomClient.tsx current
<RoomBanner />
<AppHeader />
<TextCardSection | PhotoboothSection />
<UserCursors />
```

**After Change**: Photobooth-dedicated 3-step system

```typescript
// PhotoboothClient.tsx new structure
<RoomHeader roomCode={roomcode} />
<StepIndicator currentStep={step} />
<StepContent>
  {step === 1 && <WaitingRoom />}
  {step === 2 && <PhotoboothCamera />}
  {step === 3 && <PhotoEditor />}
</StepContent>
<ParticipantsList />
```

### 3. **Store System Extension**

**Existing Structure**:

```
src/store/
├── index.ts (Common WebSocket)
├── positionStore.ts (Text + Position)
├── photoboothStore.ts (Simple image)
└── roomStore.ts (Room connection management)
```

**Additional Structure**:

```
src/store/
├── index.ts (Common WebSocket)
├── photoboothRoomStore.ts (Photobooth dedicated)
├── stepStore.ts (3-step state management)
└── participantStore.ts (Participant management)
```

### 4. **Component Reuse vs New Creation**

#### Reusable Components:

- ✅ `UserNameModal.tsx` (use as-is)
- ✅ `UserCursors.tsx` (modify for participant display)
- ✅ `useUserManager.ts` (user management is same)

#### New Components to Create:

- 🆕 `CreateRoomButton.tsx`
- 🆕 `WaitingRoom.tsx`
- 🆕 `PhotoboothCamera.tsx`
- 🆕 `PhotoEditor.tsx`
- 🆕 `StepManager.tsx`
- 🆕 `ParticipantsList.tsx`

#### Components to Heavily Modify/Replace:

- 🔄 `RoomSelector.tsx` → `CreateRoomSection.tsx`
- 🔄 `PhotoboothSection.tsx` → `PhotoEditor.tsx`
- 🔄 `AppHeader.tsx` → `RoomHeader.tsx`

### 5. **Data Flow Changes**

**Current**: Independent text/photo data

```
positionStore: {textCards, userPositions}
photoboothStore: {photoCards}
```

**After Change**: Integrated photobooth session data

```
photoboothRoomStore: {
  roomInfo: {code, host, participants}
  stepState: {currentStep, readyUsers}
  photoSession: {capturedPhotos, selectedPhotos}
  editOptions: {frameType, photoOptions}
}
```

### 6. **Routing Strategy**

**Current Issues**:

- `/room/[roomname]` is generic name-based
- No photobooth-specific functionality

**Solutions**:

- Keep existing `/room/[roomname]` but completely change internal logic
- Or consider creating new `/photobooth/[roomcode]` route

### 7. **Data Synchronization System Design**

**Current**: Simple cursor position + user info

```typescript
awareness.setLocalStateField("user", currentUser);
awareness.setLocalStateField("cursor", { x, y });
```

**After Change**: Clear distinction between Document data vs Awareness

**📄 Yjs Document Data (Persistent, Undoable)**:

```typescript
// roomDocument.getMap('photoboothState')
{
  currentStep: 1 | 2 | 3,           // Overall step changed by host
  timerState: {                     // Host/server reference timer
    isRunning: boolean,
    remainingTime: number,
    startTime: number
  },
  capturedPhotos: Photo[],          // Captured photos
  finalSubmissions: {               // Submitted editing results (not undoable)
    [userId]: { selectedPhotos, frameType, photoOptions }
  }
}
```

**⚡ Awareness Data (Real-time Collaboration)**:

```typescript
awareness.setLocalStateField("user", {role: "host" | "participant"});
awareness.setLocalStateField("cursor", {x, y});
awareness.setLocalStateField("photoSelection", {
  currentlySelecting: string[],     // Real-time photo selection
  hovering: string | null
});
awareness.setLocalStateField("promptInput", {
  photoId: string,                  // Which photo's prompt is being edited
  currentValue: string,             // Real-time input value
  isEditing: boolean
});
awareness.setLocalStateField("readyState", {
  isReady: boolean,                 // Ready state per step
  step: number
});
```

**Core Distinction Principles**:

- 🔒 **Document Data**: Must be undoable and all users must have identical state
- ⚡ **Awareness**: Needs real-time collaboration and can disappear when user leaves (temporary state)

## 🚀 Migration Strategy

### Phase 1: Preserve Existing System While Parallel Development

1. Keep existing code as-is
2. Develop new photobooth components separately
3. Test with `/photobooth/[roomcode]` route

### Phase 2: Gradual Replacement

1. Change main page UI
2. Apply new system to room page with conditional rendering
3. Make existing and new features toggleable

### Phase 3: Complete Transition

1. Remove existing text collaboration features or move to separate page
2. Complete transition to photobooth system

---

# 🔄 리팩토링 계획 (2025-08-04)

## 📊 현재 구조 분석

### 문제점:
1. **비대한 컴포넌트들**
   - `PhotoboothSession.tsx`: 520줄 (참가자 관리 + 카메라 + UI 혼재)
   - `PhotoEditor.tsx`: 292줄
   - 단일 책임 원칙 위반

2. **상태 관리 혼재**
   - 마우스 커서 (고빈도) + 포토부스 로직이 같은 store에
   - Yjs awareness와 document 사용이 명확하지 않음
   - 불필요한 리렌더링 발생

3. **재사용성 부족**
   - 복잡한 로직이 컴포넌트에 직접 구현
   - 커스텀 훅 부족

## 🎯 하이브리드 Store 구조 설계

### 1. **3개의 독립 Store + 1개의 통합 Store**

#### 독립 Store들:
```typescript
// stores/cursorStore.ts
- 마우스 커서 추적 (초당 수십 번 업데이트)
- Yjs awareness만 사용
- 다른 상태와 완전 독립

// stores/userStore.ts  
- 사용자 정보 (이름, 색상, ID)
- 권한 관리 (호스트/참가자)
- 이름 변경 등 사용자 액션

// stores/mediaStore.ts
- 카메라 스트림 관리
- 캔버스 캡처 로직
- trackProcessor 관련
```

#### 통합 Store (Slice 패턴):
```typescript
// stores/photoBoothStore/
interface PhotoBoothStore {
  // Room Slice
  room: {
    code: string;
    participants: Participant[];
    currentStep: 1 | 2;
  };
  
  // Session Slice  
  session: {
    photoCount: number;
    capturedPhotos: Photo[];
    timerState: TimerState;
  };
  
  // Editor Slice
  editor: {
    selectedPhotos: string[];
    frameType: 1 | 2 | 4;
    photoOptions: PhotoOption[];
  };
}
```

### 2. **Store 간 통신**
```
UserStore ──┐
            ├─→ PhotoBoothStore (구독)
MediaStore ──┘        │
                     ↓
              CursorStore (독립적)
```

### 3. **Yjs 동기화 전략**
- **CursorStore**: awareness만 사용 (실시간, 휘발성)
- **PhotoBoothStore**: Yjs document 사용 (영속성, undo 가능)
- **UserStore/MediaStore**: 로컬 상태 (필요시 PhotoBoothStore 통해 동기화)

## 📁 새로운 폴더 구조

```
src/
├── types/
│   ├── photobooth.ts     # 포토부스 관련 타입
│   ├── user.ts           # 사용자 관련 타입
│   └── common.ts         # 공통 타입
├── stores/
│   ├── cursorStore.ts    # 마우스 커서 (독립)
│   ├── userStore.ts      # 사용자 정보 (독립)
│   ├── mediaStore.ts     # 미디어 처리 (독립)
│   └── photoBoothStore/
│       ├── index.ts      # 메인 store
│       ├── roomSlice.ts  # 룸 관련 slice
│       ├── sessionSlice.ts # 세션 slice
│       └── editorSlice.ts  # 편집기 slice
├── hooks/
│   ├── photobooth/
│   │   ├── usePhotoCapture.ts  # 사진 캡처 로직
│   │   ├── useTimer.ts         # 타이머 로직
│   │   └── useParticipants.ts  # 참가자 관리
│   └── common/
│       └── useStoreSubscription.ts # Store 구독 헬퍼
└── components/
    ├── photobooth/
    │   ├── PhotoboothSession/
    │   │   ├── index.tsx
    │   │   ├── CameraView.tsx
    │   │   ├── ParticipantsPanel.tsx
    │   │   └── PhotoControls.tsx
    │   └── PhotoEditor/
    │       ├── index.tsx
    │       ├── PhotoGrid.tsx
    │       └── FrameSelector.tsx
    └── common/
        ├── UserCursors.tsx
        └── LoadingSpinner.tsx
```

## 🔧 구현 우선순위

### Phase 1: 기반 작업
1. 타입 정의 중앙화
2. 독립 Store 3개 생성
3. 커스텀 훅 추출

### Phase 2: 통합 Store 구현
1. PhotoBoothStore slice 구조 구현
2. Yjs 동기화 로직 통합
3. Store 간 통신 설정

### Phase 3: 컴포넌트 리팩토링
1. PhotoboothSession 분해
2. PhotoEditor 분해
3. 새 Store 구조로 마이그레이션

## 🎯 예상 효과

1. **성능 최적화**
   - 마우스 커서 업데이트가 다른 컴포넌트에 영향 없음
   - 선택적 구독으로 불필요한 리렌더링 방지

2. **유지보수성 향상**
   - 각 Store의 책임이 명확
   - 컴포넌트가 작고 테스트 가능

3. **확장성**
   - 새 기능 추가 시 적절한 Store/Slice 선택 가능
   - 플러그인 방식으로 기능 확장 가능

# important-instruction-reminders
Do what has been asked; nothing more, nothing less.
NEVER create files unless they're absolutely necessary for achieving your goal.
ALWAYS prefer editing an existing file to creating a new one.
NEVER proactively create documentation files (*.md) or README files. Only create documentation files if explicitly requested by the User.
