"use client";

import { createPhotoboothStore, type PhotoboothStore } from "@/store/photoboothStore";
import { type ReactNode, createContext, useRef, useContext } from "react";
import { useStore } from "zustand";

export type PhotoboothStoreApi = ReturnType<typeof createPhotoboothStore>;

export const PhotoboothStoreContext = createContext<PhotoboothStoreApi | undefined>(
  undefined
);

export interface PhotoboothStoreProviderProps {
  children: ReactNode;
}

export const PhotoboothStoreProvider = ({
  children,
}: PhotoboothStoreProviderProps) => {
  const storeRef = useRef<PhotoboothStoreApi | null>(null);
  if (storeRef.current === null) {
    storeRef.current = createPhotoboothStore();
  }

  return (
    <PhotoboothStoreContext.Provider value={storeRef.current}>
      {children}
    </PhotoboothStoreContext.Provider>
  );
};

export const usePhotoboothStore = <T,>(
  selector: (store: PhotoboothStore) => T
): T => {
  const photoboothStoreContext = useContext(PhotoboothStoreContext);

  if (!photoboothStoreContext) {
    throw new Error(
      `usePhotoboothStore must be used within PhotoboothStoreProvider`
    );
  }

  return useStore(photoboothStoreContext, selector);
};