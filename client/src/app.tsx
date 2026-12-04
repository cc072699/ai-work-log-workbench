import React from 'react';
import { Route, Routes } from 'react-router-dom';

import Layout from './components/Layout';
import DashboardPage from './pages/Dashboard/DashboardPage';
import WorkLogListPage from './pages/WorkLogList/WorkLogListPage';
import ReportPage from './pages/Report/ReportPage';
import AiAssistantPage from './pages/AiAssistant/AiAssistantPage';
import NotFound from './pages/NotFound/NotFound';

const RoutesComponent = () => {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<DashboardPage />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="work-logs" element={<WorkLogListPage />} />
        <Route path="reports" element={<ReportPage />} />
        <Route path="ai-assistant" element={<AiAssistantPage />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default RoutesComponent;
