import { IdCardManager } from '../components/IdCardManager';
import { AdminPageHeader } from './AdminUi';

export function AdminIdCardsPage() {
  return (
    <>
      <AdminPageHeader
        title="Student ID Cards"
        description="Select students and print CR80 student ID cards. Each card shows the school crest, student name, admission number, class and session."
      />
      <IdCardManager intro="Student names, admission numbers and classes come from the results register. Select a class, choose students and print." />
    </>
  );
}
