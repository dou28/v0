import { ReactNode } from 'react';
import { DataProvider } from './DataContext';
import { ActivityProvider } from './ActivityContext';

/**
 * Wrapper qui combine ActivityProvider et DataProvider
 * dans le bon ordre pour éviter les problèmes de dépendances
 */
export function DataProviderWithActivity({
  children,
  organizationId,
}: {
  children: ReactNode;
  /** Org courante (ex. dashboard) — prioritaire sur localStorage pour éviter "je n'ai plus rien" */
  organizationId?: string | null;
}) {
  return (
    <ActivityProvider>
      <DataProvider organizationIdProp={organizationId}>
        {children}
      </DataProvider>
    </ActivityProvider>
  );
}
