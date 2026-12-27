import React, { ReactNode } from "react";

/** Light, airy canvas with subtle mesh glows and faint editorial grid lines. */
const PageWrapper = ({ children }: { children: ReactNode }) => {
  return (
    <div className="app-bg min-h-screen w-full text-slate-900 print:min-h-0">
      {children}
    </div>
  );
};

export default PageWrapper;
