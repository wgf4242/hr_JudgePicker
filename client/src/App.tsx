import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import 'dayjs/locale/zh-cn';
import dayjs from 'dayjs';

import MainLayout from '@/components/Layout/MainLayout';
import JudgesPage from '@/pages/Judges';
import RulesPage from '@/pages/Rules';
import ExtractPage from '@/pages/Extract';
import ResultsPage from '@/pages/Results';
import DataPage from '@/pages/Data';

// 设置 dayjs 中文语言
dayjs.locale('zh-cn');

const App: React.FC = () => {
  return (
    <ConfigProvider locale={zhCN}>
      <Router>
        <Routes>
          <Route path="/" element={<MainLayout />}>
            <Route index element={<Navigate to="/judges" replace />} />
            <Route path="judges" element={<JudgesPage />} />
            <Route path="rules" element={<RulesPage />} />
            <Route path="extract" element={<ExtractPage />} />
            <Route path="results" element={<ResultsPage />} />
            <Route path="data" element={<DataPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/judges" replace />} />
        </Routes>
      </Router>
    </ConfigProvider>
  );
};

export default App;
