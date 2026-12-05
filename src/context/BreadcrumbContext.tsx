import { createContext, useState, type ReactNode } from "react";

interface BreadcrumbContextType {
  detailName: string;
  setDetailName: (name: string) => void;
}

export const BreadcrumbContext = createContext<BreadcrumbContextType>({
  detailName: "",
  setDetailName: () => {},
});

export function BreadcrumbProvider({ children }: { children: ReactNode }) {
  const [detailName, setDetailName] = useState("");

  return (
    <BreadcrumbContext.Provider value={{ detailName, setDetailName }}>
      {children}
    </BreadcrumbContext.Provider>
  );
}
