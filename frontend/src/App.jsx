import { useState } from 'react';
import Sidebar from './components/Sidebar';
import OverviewPage from './pages/OverviewPage';
import SkillsPage from './pages/SkillsPage';
import SalaryPage from './pages/SalaryPage';
import LocationsPage from './pages/LocationsPage';
import SkillGapPage from './pages/SkillGapPage';
import PredictorPage from './pages/PredictorPage';
import LiveJobsPage from './pages/LiveJobsPage';
import ResumePage from './pages/ResumePage';
import CareerPage from './pages/CareerPage';

const PAGES = {
  overview: OverviewPage,
  skills: SkillsPage,
  salary: SalaryPage,
  locations: LocationsPage,
  gap: SkillGapPage,
  predictor: PredictorPage,
  liveJobs: LiveJobsPage,
  resume: ResumePage,
  career: CareerPage,
};

export default function App() {
  const [page, setPage] = useState('overview');
  const [reviewedSkills, setReviewedSkills] = useState([]);

  const PageComponent = PAGES[page] || OverviewPage;

  return (
    <div className="app-layout">
      <Sidebar active={page} onNavigate={setPage} />
      <main className="main-content">
        {page === 'resume' ? <ResumePage key={page} reviewedSkills={reviewedSkills} onConfirmSkills={setReviewedSkills} /> :
          page === 'liveJobs' ? <LiveJobsPage key={page} reviewedSkills={reviewedSkills} onClearSkills={() => setReviewedSkills([])} onReviewResume={() => setPage('resume')} /> :
          page === 'career' ? <CareerPage key={page} reviewedSkills={reviewedSkills} /> :
          <PageComponent key={page} />}
      </main>
    </div>
  );
}
