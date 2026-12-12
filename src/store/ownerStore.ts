import { create } from "zustand";

interface OwnerState {
  selectedSalonId: number | null;
  setSelectedSalonId: (id: number | null) => void;
}

export const useOwnerStore = create<OwnerState>((set) => ({
  selectedSalonId: null,
  setSelectedSalonId: (selectedSalonId) => set({ selectedSalonId }),
}));
