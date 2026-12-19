import { MessagesCenter } from '../components/MessagesCenter';
import { AdminPageHeader } from './AdminUi';

export function AdminInboxPage() {
  return (
    <>
      <AdminPageHeader
        title="Internal Mail"
        description="Private messages between school accounts. Staff, teachers and students can reply from their own portal."
      />
      <MessagesCenter />
    </>
  );
}
