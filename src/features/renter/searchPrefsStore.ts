import { create } from 'zustand';

type SearchPrefsState = {
  startDate: string | null;
  endDate: string | null;
  setDates: (startDate: string | null, endDate: string | null) => void;
  clearDates: () => void;
};

export const useSearchPrefsStore = create<SearchPrefsState>((set) => ({
  startDate: null,
  endDate: null,
  setDates: (startDate, endDate) => set({ startDate, endDate }),
  clearDates: () => set({ startDate: null, endDate: null }),
}));
