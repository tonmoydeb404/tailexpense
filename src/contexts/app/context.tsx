import { createContext, useContext } from "react";

export interface IAppContext {
  name: string | null;
  currency: string | null;
  ageGroup: string | null; // KOSIS 가구주 연령 코드 (G0~G9)
  isOnboarded: boolean;
  isLoading: boolean;
  saveData: (props: {
    name: string;
    currency: string;
    ageGroup?: string | null;
  }) => void;
  updateDate: (value: string) => void;
  date: string;
}

export const defaultValue: IAppContext = {
  name: null,
  currency: null,
  ageGroup: null,
  isOnboarded: false,
  isLoading: true,
  saveData: () => {},
  updateDate: () => {},
  date: new Date().toISOString(),
};
export const AppContext = createContext(defaultValue);

// ----------------------------------------------------------------------

export const useAppContext = () => {
  const data = useContext(AppContext);
  if (!data) {
    throw new Error("Invalid context access");
  }

  return data;
};
