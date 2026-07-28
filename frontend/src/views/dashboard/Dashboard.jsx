import React, { useState, useEffect } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Loader2, FileText, Award, ClipboardList, ArrowRight, Sparkles } from 'lucide-react';
import { useSelector } from 'react-redux';
import PageContainer from 'src/components/container/PageContainer';
import { Card, CardContent } from 'src/components/ui/Card';
import { Button } from 'src/components/ui/Button';
import { cn } from 'src/lib/utils';
import { useGetExamsQuery } from 'src/slices/examApiSlice';
import axiosInstance from '../../axios';
import TeacherDashboard from '../teacher/TeacherDashboard';

const KpiCard = ({ label, value, icon: Icon, tone }) => (
  <Card className={cn('border-0', tone.bg)}>
    <CardContent className="flex items-center justify-between p-5">
      <div>
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{label}</p>
        <p className={cn('mt-1 text-3xl font-extrabold', tone.text)}>{value}</p>
      </div>
      <div className={cn('flex h-11 w-11 items-center justify-center rounded-xl text-white', tone.iconBg)}>
        <Icon size={22} />
      </div>
    </CardContent>
  </Card>
);

const StudentDashboard = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const { data: exams = [], isLoading: examsLoading } = useGetExamsQuery();
  const [results, setResults] = useState([]);
  const [resultsLoading, setResultsLoading] = useState(true);

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const { data } = await axiosInstance.get('/api/users/results/user', {
          withCredentials: true,
        });
        setResults(data.data || []);
      } catch (err) {
        setResults([]);
      } finally {
        setResultsLoading(false);
      }
    };

    fetchResults();
  }, []);

  if (examsLoading || resultsLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  // "Available" means attempts remain, not "never attempted" - a student with
  // e.g. 2/11 attempts used should still see the exam as available.
  const availableExams = exams.filter(
    (exam) => (exam.attemptsCount || 0) < (exam.attemptsAllowed || 1),
  );
  // Only results the teacher has published carry score data - exclude pending ones
  // from the average so they don't drag it down as fake zeros.
  const publishedResults = results.filter((r) => r.showToStudent);
  const averageScore =
    publishedResults.length > 0
      ? publishedResults.reduce((acc, curr) => acc + (curr.percentage || 0), 0) / publishedResults.length
      : 0;

  return (
    <PageContainer title="Dashboard" description="Your exam overview">
      <div className="grid grid-cols-1 gap-5">
        {/* Hero */}
        <div className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[#12172a] to-[#0a0d17] p-6 md:p-10">
          <div
            className="pointer-events-none absolute inset-0 opacity-50"
            style={{
              backgroundImage: 'radial-gradient(rgba(255,255,255,0.09) 1.5px, transparent 1.5px)',
              backgroundSize: '20px 20px',
              maskImage: 'linear-gradient(180deg, rgba(0,0,0,0.9), transparent)',
            }}
          />
          <div className="relative">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white">
                <Sparkles size={16} />
              </span>
              <span className="text-sm font-semibold text-white/70">Student Dashboard</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl md:text-[2.6rem]">
              Welcome back, {userInfo?.name || 'Student'}
            </h1>
            <p className="mt-3 max-w-[480px] text-white/65">
              Here&apos;s a quick look at your exams and results.
            </p>
            <Button asChild variant="default" className="mt-6 bg-white text-[#0a0d17] hover:bg-slate-100">
              <RouterLink to="/exam">
                See My Exams
                <ArrowRight size={16} />
              </RouterLink>
            </Button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <KpiCard
            label="Exams Available"
            value={availableExams.length}
            icon={ClipboardList}
            tone={{ bg: 'bg-primary/10', text: 'text-primary', iconBg: 'bg-primary' }}
          />
          <KpiCard
            label="Exams Completed"
            value={results.length}
            icon={FileText}
            tone={{ bg: 'bg-success/10', text: 'text-success', iconBg: 'bg-success' }}
          />
          <KpiCard
            label="Average Score"
            value={`${averageScore.toFixed(1)}%`}
            icon={Award}
            tone={{ bg: 'bg-warning/10', text: 'text-warning', iconBg: 'bg-warning' }}
          />
        </div>
      </div>
    </PageContainer>
  );
};

const Dashboard = () => {
  const { userInfo } = useSelector((state) => state.auth);

  if (userInfo?.role === 'teacher') {
    return <TeacherDashboard />;
  }

  return <StudentDashboard />;
};

export default Dashboard;
