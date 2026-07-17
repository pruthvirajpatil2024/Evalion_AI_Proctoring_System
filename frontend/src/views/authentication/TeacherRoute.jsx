import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

const TeacherRoute = () => {
  const { userInfo } = useSelector((state) => state.auth);

  if (!userInfo) {
    return <Navigate to="/auth/login" replace />;
  }

  return userInfo.role === 'teacher' ? <Outlet /> : <Navigate to="/dashboard" replace />;
};
export default TeacherRoute;
