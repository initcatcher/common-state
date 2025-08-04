import { createStore } from "zustand";
// @ts-ignore - zustand-middleware-yjs types issue
import yjs from "zustand-middleware-yjs";
import { ydoc, wsProvider, awareness, sharedText, positionMap } from "./index";

type TextCard = {
  id: string;
  title: string;
  content: string;
  createdBy: string;
  createdAt: number;
  lastModified: number;
};

type PositionState = {
  count: number;
  userPositions: Record<number, { x: number; y: number; name: string; color: string }>;
  textCards: Record<string, TextCard>;
  typingUsers: Record<string, { cardId: string; user: string; timestamp: number }>;
};

type PositionAction = {
  increase: () => void;
  decrease: () => void;
  updateUserPosition: (clientId: number, x: number, y: number, name: string, color: string) => void;
  removeUser: (clientId: number) => void;
  createTextCard: (title: string, createdBy: string) => string;
  updateTextCard: (cardId: string, content: string) => void;
  deleteTextCard: (cardId: string) => void;
  setTypingUser: (cardId: string, user: string) => void;
  removeTypingUser: (cardId: string) => void;
};

export type PositionStore = PositionAction & PositionState;

export const createPositionStore = () => {
  return createStore<PositionStore>()(
    yjs(ydoc, "position", (set: any) => ({
      count: 0,
      userPositions: {},
      textCards: {},
      typingUsers: {},
      increase: () => set((state: PositionStore) => ({ count: state.count + 1 })),
      decrease: () => set((state: PositionStore) => ({ count: state.count - 1 })),
      updateUserPosition: (clientId: number, x: number, y: number, name: string, color: string) =>
        set((state: PositionStore) => ({
          userPositions: {
            ...state.userPositions,
            [clientId]: { x, y, name, color },
          },
        })),
      removeUser: (clientId: number) =>
        set((state: PositionStore) => {
          const { [clientId]: removed, ...rest } = state.userPositions;
          return { userPositions: rest };
        }),
      createTextCard: (title: string, createdBy: string) => {
        const cardId = `card_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
        const newCard: TextCard = {
          id: cardId,
          title,
          content: '',
          createdBy,
          createdAt: Date.now(),
          lastModified: Date.now(),
        };
        set((state: PositionStore) => ({
          textCards: {
            ...state.textCards,
            [cardId]: newCard,
          },
        }));
        return cardId;
      },
      updateTextCard: (cardId: string, content: string) =>
        set((state: PositionStore) => ({
          textCards: {
            ...state.textCards,
            [cardId]: {
              ...state.textCards[cardId],
              content,
              lastModified: Date.now(),
            },
          },
        })),
      deleteTextCard: (cardId: string) =>
        set((state: PositionStore) => {
          const { [cardId]: removed, ...rest } = state.textCards;
          return { textCards: rest };
        }),
      setTypingUser: (cardId: string, user: string) =>
        set((state: PositionStore) => ({
          typingUsers: {
            ...state.typingUsers,
            [`${cardId}_${user}`]: { cardId, user, timestamp: Date.now() },
          },
        })),
      removeTypingUser: (cardId: string) =>
        set((state: PositionStore) => {
          const newTypingUsers = { ...state.typingUsers };
          Object.keys(newTypingUsers).forEach(key => {
            if (newTypingUsers[key].cardId === cardId) {
              delete newTypingUsers[key];
            }
          });
          return { typingUsers: newTypingUsers };
        }),
    }))
  );
};
