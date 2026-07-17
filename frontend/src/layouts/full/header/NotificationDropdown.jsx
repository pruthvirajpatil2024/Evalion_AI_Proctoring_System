import React, { useMemo, useState } from 'react';
import { Bell, BellOff, BookOpen, Award, Inbox, UserCog } from 'lucide-react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useGetExamsQuery, useGetAllResultsQuery, useGetUserResultsQuery } from 'src/slices/examApiSlice';
import { Popover, PopoverTrigger, PopoverContent } from 'src/components/ui/Popover';
import { cn } from 'src/lib/utils';

const POLL_MS = 30000;
const SEEN_KEY_PREFIX = 'evalion_notifications_seen_';

function timeAgo(dateStr) {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

const readSeenIds = (userId) => {
  try {
    const raw = localStorage.getItem(SEEN_KEY_PREFIX + userId);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
};

const ICON_STYLES = {
  warning: 'bg-warning/15 text-warning',
  primary: 'bg-primary/15 text-primary',
  success: 'bg-success/15 text-success',
  info: 'bg-secondary/15 text-secondary',
};

const NotificationDropdown = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const isTeacher = userInfo?.role === 'teacher';
  const isStudent = userInfo?.role === 'student';

  const [open, setOpen] = useState(false);
  const [seenIds, setSeenIds] = useState(() => readSeenIds(userInfo?._id));

  const { data: exams = [] } = useGetExamsQuery(undefined, {
    pollingInterval: POLL_MS,
    refetchOnMountOrArgChange: true,
    skip: !userInfo,
  });
  const { data: userResultsData } = useGetUserResultsQuery(undefined, {
    pollingInterval: POLL_MS,
    refetchOnMountOrArgChange: true,
    skip: !isStudent,
  });
  const { data: allResultsData } = useGetAllResultsQuery(undefined, {
    pollingInterval: POLL_MS,
    refetchOnMountOrArgChange: true,
    skip: !isTeacher,
  });

  const notifications = useMemo(() => {
    const items = [];
    const now = Date.now();

    if (isStudent && !userInfo?.profileCompleted) {
      items.push({
        id: 'profile-incomplete',
        icon: UserCog,
        tone: 'warning',
        title: 'Complete your profile',
        subtitle: 'Required before you can take any exam',
        date: new Date().toISOString(),
        onClick: () => navigate('/user/profile'),
      });
    }

    if (isStudent) {
      exams.forEach((exam) => {
        const attempted = (exam.attemptsCount || 0) > 0;
        const isLive = !exam.liveDate || new Date(exam.liveDate).getTime() <= now;
        const notExpired = !exam.deadDate || new Date(exam.deadDate).getTime() >= now;
        if (!attempted && isLive && notExpired) {
          items.push({
            id: `exam-${exam.examId}`,
            icon: BookOpen,
            tone: 'primary',
            title: `New exam available: ${exam.examName}`,
            subtitle: `${exam.totalQuestions} questions · ${exam.duration} min`,
            date: exam.createdAt || exam.liveDate,
            onClick: () => navigate('/exam'),
          });
        }
      });

      (userResultsData?.data || [])
        .filter((result) => result.showToStudent)
        .forEach((result) => {
          items.push({
            id: `result-${result._id}`,
            icon: Award,
            tone: 'success',
            title: `Result published: ${result.examId?.examName || 'Exam'}`,
            subtitle: `Score: ${result.percentage?.toFixed(1) || 0}%`,
            date: result.gradedAt || result.createdAt,
            onClick: () => navigate('/result'),
          });
        });
    }

    if (isTeacher) {
      (allResultsData?.data || []).forEach((result) => {
        const examName =
          typeof result.examId === 'object' ? result.examId?.examName : undefined;
        items.push({
          id: `submission-${result._id}`,
          icon: Inbox,
          tone: 'info',
          title: `${result.userId?.name || 'A student'} submitted ${examName || 'an exam'}`,
          subtitle: `Score: ${result.percentage?.toFixed(1) || 0}%`,
          date: result.createdAt,
          onClick: () => navigate('/exam-log'),
        });
      });
    }

    return items
      .filter((n) => n.date)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 20);
  }, [exams, userResultsData, allResultsData, isStudent, isTeacher, navigate, userInfo?.profileCompleted]);

  const unreadCount = notifications.filter((n) => !seenIds.has(n.id)).length;

  const persistSeen = (nextSet) => {
    setSeenIds(nextSet);
    try {
      localStorage.setItem(SEEN_KEY_PREFIX + userInfo?._id, JSON.stringify([...nextSet]));
    } catch {
      // localStorage unavailable (e.g. private browsing) - ignore, badge just won't persist
    }
  };

  const handleOpenChange = (nextOpen) => {
    setOpen(nextOpen);
    if (nextOpen) {
      const next = new Set(seenIds);
      notifications.forEach((n) => next.add(n.id));
      persistSeen(next);
    }
  };

  const handleItemClick = (notification) => {
    setOpen(false);
    notification.onClick();
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`show notifications${unreadCount ? ` (${unreadCount} unread)` : ''}`}
          className="relative flex h-10 w-10 items-center justify-center rounded-full border-0 bg-transparent appearance-none text-current transition-all duration-200 hover:-translate-y-0.5 hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
          <Bell size={21} strokeWidth={1.5} />
          {unreadCount > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[380px] max-h-[440px] overflow-hidden p-0">
        <div className="px-5 py-4">
          <h3 className="text-base font-bold">Notifications</h3>
        </div>
        <div className="h-px bg-black/5 dark:bg-white/10" />
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center py-10 px-4 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-black/5 text-slate-400 dark:bg-white/10">
              <BellOff size={26} />
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              You&apos;re all caught up. No new notifications.
            </p>
          </div>
        ) : (
          <div className="max-h-[360px] overflow-y-auto py-1">
            {notifications.map((notification) => {
              const Icon = notification.icon;
              return (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => handleItemClick(notification)}
                  className="flex w-full items-start gap-3 border-0 bg-transparent appearance-none px-5 py-3 text-left transition-colors duration-150 hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', ICON_STYLES[notification.tone])}>
                    <Icon size={17} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {notification.title}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {notification.subtitle} · {timeAgo(notification.date)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};

export default NotificationDropdown;
