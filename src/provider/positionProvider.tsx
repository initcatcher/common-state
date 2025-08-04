// src/provider/positionProvider.tsx
"use client";

import { createPositionStore, PositionStore } from "@/store/positionStore";
import { type ReactNode, createContext, useRef, useContext } from "react";
import { useStore } from "zustand";

export type PositionStoreApi = ReturnType<typeof createPositionStore>;

export const PositionStoreContext = createContext<PositionStoreApi | undefined>(
  undefined
);

export interface PositionStoreProviderProps {
  children: ReactNode;
}

export const PositionStoreProvider = ({
  children,
}: PositionStoreProviderProps) => {
  const storeRef = useRef<PositionStoreApi | null>(null);
  if (storeRef.current === null) {
    storeRef.current = createPositionStore();
  }

  return (
    <PositionStoreContext.Provider value={storeRef.current}>
      {children}
    </PositionStoreContext.Provider>
  );
};

export const usePositionStore = <T,>(
  selector: (store: PositionStore) => T
): T => {
  const positionStoreContext = useContext(PositionStoreContext);

  if (!positionStoreContext) {
    throw new Error(
      `usePositionStore must be used within PositionStoreProvider`
    );
  }

  return useStore(positionStoreContext, selector);
};
