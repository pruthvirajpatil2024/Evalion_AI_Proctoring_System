import React, { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { toast } from 'react-toastify';

import Header from './header/Header';

const FullLayout = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const mustCompleteProfile = userInfo?.role === 'student' && !userInfo?.profileCompleted;
    if (mustCompleteProfile && pathname !== '/user/profile') {
      // Plain span + navigate() here, not react-router's <Link> - toast content is
      // portaled by ToastContainer, which lives outside the Router's context tree,
      // so a real <Link>/<NavLink> would crash trying to read that context.
      toast.info(
        <span>
          Your profile is incomplete &mdash; complete it to unlock exams.{' '}
          <span
            role="button"
            tabIndex={0}
            onClick={() => {
              toast.dismiss('profile-incomplete-reminder');
              navigate('/user/profile');
            }}
            style={{ fontWeight: 700, textDecoration: 'underline', cursor: 'pointer' }}
          >
            Complete now
          </span>
        </span>,
        { toastId: 'profile-incomplete-reminder' },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-canvas pb-16 dark:bg-canvas-dark">
      <Header />
      {/* Content fills the available width (with breathing-room padding) instead
          of being capped at a fixed max-width, so there's no dead space on wide screens. */}
      <div className="w-full flex-1 px-4 pt-5 sm:px-6 lg:px-10">
        <Outlet />
      </div>
    </div>
  );
};

export default FullLayout;
