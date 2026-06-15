import { Route, Routes } from 'react-router-dom'
import { ROUTES } from '../constants/routes.js'
import AdminPage from '../pages/AdminPage.jsx'
import Dashboard from '../pages/Dashboard.jsx'
import GapAnalysisPage from '../pages/GapAnalysisPage.jsx'
import Login from '../pages/Login.jsx'
import MentorReviewPage from '../pages/MentorReviewPage.jsx'
import NotFoundPage from '../pages/NotFoundPage.jsx'
import NotificationsPage from '../pages/NotificationsPage.jsx'
import Profile from '../pages/Profile.jsx'
import Register from '../pages/Register.jsx'
import VerifyRegisterOtp from '../pages/VerifyRegisterOtp.jsx'
import RolesPage from '../pages/RolesPage.jsx'
import RoadmapPage from '../pages/RoadmapPage.jsx'
import VerifyLoginOtp from '../pages/VerifyLoginOtp.jsx'
import SkillsPage from '../pages/SkillsPage.jsx'
import ProtectedRoute from './ProtectedRoute.jsx'
import Home from '../pages/Home.jsx'
import AIResumeExtractor from '../components/AIResumeExtractor.jsx'

export default function AppRoutes() {
  return (
    <Routes>
      <Route path={ROUTES.HOME} element={<Home />} />
      <Route path={ROUTES.LOGIN} element={<Login />} />
      <Route path={ROUTES.VERIFY_LOGIN_OTP} element={<VerifyLoginOtp />} />
      <Route path={ROUTES.VERIFY_REGISTER_OTP} element={<VerifyRegisterOtp />} />
      <Route path={ROUTES.REGISTER} element={<Register />} />
      <Route element={<ProtectedRoute />}>
        <Route path={ROUTES.DASHBOARD} element={<Dashboard />} />
        <Route path={ROUTES.PROFILE} element={<Profile />} />
        <Route path={ROUTES.SKILLS} element={<SkillsPage />} />
        <Route path={ROUTES.AI_RESUME} element={<AIResumeExtractor />} />
        <Route path={ROUTES.ROLES} element={<RolesPage />} />
        <Route path={ROUTES.GAP_ANALYSIS} element={<GapAnalysisPage />} />
        <Route path={ROUTES.ROADMAP} element={<RoadmapPage />} />
        <Route path={ROUTES.NOTIFICATIONS} element={<NotificationsPage />} />
        <Route element={<ProtectedRoute roles={['Admin']} />}>
          <Route path={ROUTES.ADMIN} element={<AdminPage />} />
        </Route>
        <Route element={<ProtectedRoute roles={['Mentor', 'Admin']} />}>
          <Route path={ROUTES.MENTOR} element={<MentorReviewPage />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
