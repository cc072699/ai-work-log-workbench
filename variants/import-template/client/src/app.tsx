import React from 'react';
import { Route, Routes } from 'react-router-dom';
import WorkbenchPage from './pages/WorkbenchPage';
import NotFound from './pages/NotFound/NotFound';

const RoutesComponent = () => {
  return (
    <Routes>
      <Route index element={<WorkbenchPage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default RoutesComponent;
