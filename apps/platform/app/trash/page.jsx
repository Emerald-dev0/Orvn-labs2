import Trash from '../../src/app/views/Trash';
import { loadAppContext } from '../../lib/app-context';
import { listTrashedCards } from '../../lib/data/workspace';
import { purgeExpiredTrash } from '../../lib/actions/properties';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Trash',
  robots: { index: false, follow: false },
};

export default async function TrashPage() {
  const context = await loadAppContext();

  if (context.demo) {
    return <Trash items={[]} />;
  }

  // Lazy 30-day sweep: opening the trash is a natural, low-frequency moment to purge.
  try {
    await purgeExpiredTrash();
  } catch (error) {
    console.error('[trash] purge failed', { message: error instanceof Error ? error.message : String(error) });
  }

  const items = await listTrashedCards(context.viewer.userId, context.workspace.id);
  return <Trash items={items} live />;
}