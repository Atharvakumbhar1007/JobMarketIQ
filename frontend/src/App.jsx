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
import TrackerPage from './pages/TrackerPage';
import {addJob,editJob,loadTracker,saveTracker} from './applicationTracker.mjs';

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
  tracker: TrackerPage,
};

export default function App() {
  const [page, setPage] = useState('overview');
  const [reviewedSkills, setReviewedSkills] = useState([]);
  const [initialTracker] = useState(() => {try{return {rows:loadTracker(window.localStorage),error:''};}catch{return {rows:[],error:'Unable to read browser tracker storage.'};}});
  const [tracked,setTracked] = useState(initialTracker.rows);
  const [trackerError,setTrackerError] = useState(initialTracker.error);
  function updateTracker(next) {
    try {saveTracker(window.localStorage,next);setTracked(next);setTrackerError('');return true;}
    catch {setTrackerError('Could not save tracker data. Check browser storage or the tracker limit.');return false;}
  }
  function saveJob(job) {try {if(updateTracker(addJob(tracked,job)))setPage('tracker');else setPage('tracker');}catch(e){setTrackerError(e.message);setPage('tracker');}}

  const PageComponent = PAGES[page] || OverviewPage;

  return (
    <div className="app-layout">
      <Sidebar active={page} onNavigate={setPage} />
      <main className="main-content">
        {page === 'resume' ? <ResumePage key={page} reviewedSkills={reviewedSkills} onConfirmSkills={setReviewedSkills} /> :
          page === 'liveJobs' ? <LiveJobsPage key={page} reviewedSkills={reviewedSkills} onClearSkills={() => setReviewedSkills([])} onReviewResume={() => setPage('resume')} /> :
          page === 'career' ? <CareerPage key={page} reviewedSkills={reviewedSkills} onSave={saveJob} /> :
          page === 'tracker' ? <TrackerPage key={page} rows={tracked} error={trackerError} onUpdate={(id,change)=>updateTracker(editJob(tracked,id,change))} onRemove={id=>updateTracker(tracked.filter(row=>row.id!==id))} onClear={()=>updateTracker([])} /> :
          <PageComponent key={page} />}
      </main>
    </div>
  );
}
