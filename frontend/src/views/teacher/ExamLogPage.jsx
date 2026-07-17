import React from 'react';
import { ShieldAlert } from 'lucide-react';
import PageContainer from 'src/components/container/PageContainer';
import DashboardCard from '../../components/shared/DashboardCard';
import PageHeader from 'src/components/shared/PageHeader';
import CheatingTable from './components/CheatingTable';

const ExamLogPage = () => {
  return (
    <PageContainer title="Proctoring Logs" description="Review proctoring flags and evidence per exam">
      <PageHeader
        icon={ShieldAlert}
        title="Proctoring Logs"
        subtitle="Review flagged activity and evidence captured during exams."
      />
      <DashboardCard title="Exam Activity Log">
        <CheatingTable />
      </DashboardCard>
    </PageContainer>
  );
};

export default ExamLogPage;
