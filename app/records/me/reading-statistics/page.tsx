import { SessionGuard } from '@/features/auth';
import { resolveRouteId } from '@/shared/lib/route-id';

import { ReadingStatisticsContent } from './_components/reading-statistics-content';

export default async function ReadingStatisticsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { year } = await searchParams;

  return (
    <SessionGuard>
      <ReadingStatisticsContent requestedYear={resolveRouteId(String(year))} />
    </SessionGuard>
  );
}
