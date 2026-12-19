import { MessagesCenter } from '../components/MessagesCenter';
import { AdminPageHeader } from '../admin/AdminUi';

export function PortalMessagesPage() {
  return (
    <>
      <AdminPageHeader
        title="Messages"
        description="Private school messages. Talk to your teachers, school staff and classmates from your portal."
      />
      <MessagesCenter />
    </>
  );
}
