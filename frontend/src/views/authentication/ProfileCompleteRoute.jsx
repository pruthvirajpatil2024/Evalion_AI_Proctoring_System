import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { toast } from 'react-toastify';

const ProfileCompleteRoute = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const mustCompleteProfile = userInfo?.role === 'student' && !userInfo?.profileCompleted;

  if (mustCompleteProfile) {
    toast.warning('Please complete your profile before taking an exam.', {
      toastId: 'profile-incomplete-gate',
    });
    return <Navigate to="/user/profile" replace />;
  }

  return <Outlet />;
};

export default ProfileCompleteRoute;
