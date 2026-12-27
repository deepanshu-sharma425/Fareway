import { createContext, use } from 'react';
import type { ReactNode } from 'react';

import { looks } from '@/theme';
import type { Look } from '@/theme';

const LookContext = createContext<Look>(looks.paper);

/** The colours for a component, which depend on what it lies on. */
export const useLook = () => use(LookContext);

export const OnSign = ({ children }: { children: ReactNode }) => (
  <LookContext value={looks.sign}>{children}</LookContext>
);

export const OnPaper = ({ children }: { children: ReactNode }) => (
  <LookContext value={looks.paper}>{children}</LookContext>
);
