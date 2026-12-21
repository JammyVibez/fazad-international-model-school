import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PageLoader } from './components/Spinner';
import { PublicLayout } from './components/PublicLayout';
import { ScrollToTop } from './components/ScrollToTop';
import { AuthProvider } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { AdminLayout } from './admin/AdminLayout';
import { RequireAuth } from './admin/RequireAuth';

const HomePage = lazy(() => import('./pages/HomePage').then((module) => ({ default: module.HomePage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((module) => ({ default: module.AboutPage })));
const AcademicsPage = lazy(() => import('./pages/AcademicsPage').then((module) => ({ default: module.AcademicsPage })));
const AdmissionsPage = lazy(() =>
  import('./pages/AdmissionsPage').then((module) => ({ default: module.AdmissionsPage })),
);
const GalleryPage = lazy(() => import('./pages/GalleryPage').then((module) => ({ default: module.GalleryPage })));
const NewsPage = lazy(() => import('./pages/NewsPage').then((module) => ({ default: module.NewsPage })));
const NewsArticlePage = lazy(() =>
  import('./pages/NewsArticlePage').then((module) => ({ default: module.NewsArticlePage })),
);
const ContactPage = lazy(() => import('./pages/ContactPage').then((module) => ({ default: module.ContactPage })));
const NoticeboardPage = lazy(() =>
  import('./pages/NoticeboardPage').then((module) => ({ default: module.NoticeboardPage })),
);
const ElearningPage = lazy(() => import('./pages/ElearningPage').then((module) => ({ default: module.ElearningPage })));
const ResultsPage = lazy(() => import('./pages/ResultsPage').then((module) => ({ default: module.ResultsPage })));
const PinShopPage = lazy(() => import('./pages/PinShopPage').then((module) => ({ default: module.PinShopPage })));
const MarketplacePage = lazy(() =>
  import('./pages/MarketplacePage').then((module) => ({ default: module.MarketplacePage })),
);
const FeesPage = lazy(() => import('./pages/FeesPage').then((module) => ({ default: module.FeesPage })));
const ComplaintsPage = lazy(() =>
  import('./pages/ComplaintsPage').then((module) => ({ default: module.ComplaintsPage })),
);
const OnlineExamPage = lazy(() =>
  import('./pages/OnlineExamPage').then((module) => ({ default: module.OnlineExamPage })),
);
const ExamRegistrationPage = lazy(() =>
  import('./pages/ExamRegistrationPage').then((module) => ({ default: module.ExamRegistrationPage })),
);
const StudentDocumentsPage = lazy(() =>
  import('./pages/StudentDocumentsPage').then((module) => ({ default: module.StudentDocumentsPage })),
);
const StaffApplicationPage = lazy(() =>
  import('./pages/StaffApplicationPage').then((module) => ({ default: module.StaffApplicationPage })),
);
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })));

const AdminLoginPage = lazy(() =>
  import('./admin/AdminLoginPage').then((module) => ({ default: module.AdminLoginPage })),
);
const AdminOverviewPage = lazy(() =>
  import('./admin/AdminOverviewPage').then((module) => ({ default: module.AdminOverviewPage })),
);
const AdminContentPage = lazy(() =>
  import('./admin/AdminContentPage').then((module) => ({ default: module.AdminContentPage })),
);
const AdminGalleryPage = lazy(() =>
  import('./admin/AdminGalleryPage').then((module) => ({ default: module.AdminGalleryPage })),
);
const AdminNewsPage = lazy(() => import('./admin/AdminNewsPage').then((module) => ({ default: module.AdminNewsPage })));
const AdminStatisticsPage = lazy(() =>
  import('./admin/AdminStatisticsPage').then((module) => ({ default: module.AdminStatisticsPage })),
);
const AdminAdmissionsPage = lazy(() =>
  import('./admin/AdminAdmissionsPage').then((module) => ({ default: module.AdminAdmissionsPage })),
);
const AdminStudentsPage = lazy(() =>
  import('./admin/AdminStudentsPage').then((module) => ({ default: module.AdminStudentsPage })),
);
const AdminTeachersPage = lazy(() =>
  import('./admin/AdminTeachersPage').then((module) => ({ default: module.AdminTeachersPage })),
);
const AdminMessagesPage = lazy(() =>
  import('./admin/AdminMessagesPage').then((module) => ({ default: module.AdminMessagesPage })),
);
const AdminTeamPage = lazy(() => import('./admin/AdminTeamPage').then((module) => ({ default: module.AdminTeamPage })));
const AdminNoticesPage = lazy(() =>
  import('./admin/AdminNoticesPage').then((module) => ({ default: module.AdminNoticesPage })),
);
const AdminElearningPage = lazy(() =>
  import('./admin/AdminElearningPage').then((module) => ({ default: module.AdminElearningPage })),
);
const AdminResultsPage = lazy(() =>
  import('./admin/AdminResultsPage').then((module) => ({ default: module.AdminResultsPage })),
);
const AdminFeesPage = lazy(() =>
  import('./admin/AdminFeesPage').then((module) => ({ default: module.AdminFeesPage })),
);
const AdminExamsPage = lazy(() =>
  import('./admin/AdminExamsPage').then((module) => ({ default: module.AdminExamsPage })),
);
const AdminPinsPage = lazy(() => import('./admin/AdminPinsPage').then((module) => ({ default: module.AdminPinsPage })));
const AdminMarketplacePage = lazy(() =>
  import('./admin/AdminMarketplacePage').then((module) => ({ default: module.AdminMarketplacePage })),
);
const AdminAttendancePage = lazy(() =>
  import('./admin/AdminAttendancePage').then((module) => ({ default: module.AdminAttendancePage })),
);
const AdminIdCardsPage = lazy(() =>
  import('./admin/AdminIdCardsPage').then((module) => ({ default: module.AdminIdCardsPage })),
);
const AdminInboxPage = lazy(() =>
  import('./admin/AdminInboxPage').then((module) => ({ default: module.AdminInboxPage })),
);
const PortalLayout = lazy(() => import('./portal/PortalLayout').then((module) => ({ default: module.PortalLayout })));
const PortalDashboardPage = lazy(() =>
  import('./portal/PortalDashboardPage').then((module) => ({ default: module.PortalDashboardPage })),
);
const PortalAttendancePage = lazy(() =>
  import('./portal/PortalAttendancePage').then((module) => ({ default: module.PortalAttendancePage })),
);
const PortalResultsPage = lazy(() =>
  import('./portal/PortalResultsPage').then((module) => ({ default: module.PortalResultsPage })),
);
const PortalAssignmentsPage = lazy(() =>
  import('./portal/PortalAssignmentsPage').then((module) => ({ default: module.PortalAssignmentsPage })),
);
const PortalIdCardsPage = lazy(() =>
  import('./portal/PortalIdCardsPage').then((module) => ({ default: module.PortalIdCardsPage })),
);
const PortalMessagesPage = lazy(() =>
  import('./portal/PortalMessagesPage').then((module) => ({ default: module.PortalMessagesPage })),
);
const PortalCareerPage = lazy(() =>
  import('./portal/PortalCareerPage').then((module) => ({ default: module.PortalCareerPage })),
);
const PortalWorkshopPage = lazy(() =>
  import('./portal/PortalWorkshopPage').then((module) => ({ default: module.PortalWorkshopPage })),
);
const AdminWaecPage = lazy(() =>
  import('./admin/AdminWaecPage').then((module) => ({ default: module.AdminWaecPage })),
);

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <DataProvider>
          <Suspense fallback={<PageLoader label="Loading the school website…" />}>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/academics" element={<AcademicsPage />} />
                <Route path="/admissions" element={<AdmissionsPage />} />
                <Route path="/gallery" element={<GalleryPage />} />
                <Route path="/news" element={<NewsPage />} />
                <Route path="/news/:slug" element={<NewsArticlePage />} />
                <Route path="/noticeboard" element={<NoticeboardPage />} />
                <Route path="/elearning" element={<ElearningPage />} />
                <Route path="/results" element={<ResultsPage />} />
                <Route path="/exam" element={<OnlineExamPage />} />
                <Route path="/exam-registration" element={<ExamRegistrationPage />} />
                <Route path="/student-documents" element={<StudentDocumentsPage />} />
                <Route path="/staff-hub" element={<StaffApplicationPage />} />
                <Route path="/fees" element={<FeesPage />} />
                <Route path="/complaints" element={<ComplaintsPage />} />
                <Route path="/pin-shop" element={<PinShopPage />} />
                <Route path="/marketplace" element={<MarketplacePage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>

              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/portal/login" element={<AdminLoginPage />} />

              <Route
                path="/portal"
                element={
                  <RequireAuth roles={['teacher', 'student']}>
                    <PortalLayout />
                  </RequireAuth>
                }
              >
                <Route index element={<PortalDashboardPage />} />
                <Route path="attendance" element={<PortalAttendancePage />} />
                <Route path="results" element={<PortalResultsPage />} />
                <Route path="assignments" element={<PortalAssignmentsPage />} />
                <Route path="id-cards" element={<PortalIdCardsPage />} />
                <Route path="messages" element={<PortalMessagesPage />} />
                <Route path="documents" element={<StudentDocumentsPage embedded />} />
                <Route path="career" element={<PortalCareerPage />} />
                <Route path="workshop" element={<PortalWorkshopPage />} />
                <Route path="*" element={<Navigate to="/portal" replace />} />
              </Route>

              <Route
                path="/admin"
                element={
                  <RequireAuth roles={['admin', 'editor']}>
                    <AdminLayout />
                  </RequireAuth>
                }
              >
                <Route index element={<AdminOverviewPage />} />
                <Route path="content" element={<AdminContentPage />} />
                <Route path="gallery" element={<AdminGalleryPage />} />
                <Route path="news" element={<AdminNewsPage />} />
                <Route path="statistics" element={<AdminStatisticsPage />} />
                <Route path="notices" element={<AdminNoticesPage />} />
                <Route path="elearning" element={<AdminElearningPage />} />
                <Route
                  path="attendance"
                  element={
                    <RequireAuth adminOnly>
                      <AdminAttendancePage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="id-cards"
                  element={
                    <RequireAuth adminOnly>
                      <AdminIdCardsPage />
                    </RequireAuth>
                  }
                />
                <Route path="inbox" element={<AdminInboxPage />} />
                <Route
                  path="results"
                  element={
                    <RequireAuth adminOnly>
                      <AdminResultsPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="fees"
                  element={
                    <RequireAuth adminOnly>
                      <AdminFeesPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="exams"
                  element={
                    <RequireAuth>
                      <AdminExamsPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="waec"
                  element={
                    <RequireAuth adminOnly>
                      <AdminWaecPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="pins"
                  element={
                    <RequireAuth adminOnly>
                      <AdminPinsPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="marketplace"
                  element={
                    <RequireAuth adminOnly>
                      <AdminMarketplacePage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="admissions"
                  element={
                    <RequireAuth adminOnly>
                      <AdminAdmissionsPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="students"
                  element={
                    <RequireAuth adminOnly>
                      <AdminStudentsPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="teachers"
                  element={
                    <RequireAuth adminOnly>
                      <AdminTeachersPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="messages"
                  element={
                    <RequireAuth adminOnly>
                      <AdminMessagesPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="team"
                  element={
                    <RequireAuth adminOnly>
                      <AdminTeamPage />
                    </RequireAuth>
                  }
                />
                <Route path="*" element={<Navigate to="/admin" replace />} />
              </Route>
            </Routes>
          </Suspense>
        </DataProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
