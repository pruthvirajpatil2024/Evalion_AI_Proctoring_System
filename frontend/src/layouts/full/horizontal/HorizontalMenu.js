import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Tabs, TabsList, TabsTrigger } from 'src/components/ui/Tabs';
import Menuitems from '../sidebar/MenuItems';

const HorizontalMenu = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const items = Menuitems.filter((item) => {
    if (item.navlabel) return false;
    if (userInfo?.role === 'student' && ['Create Exam', 'Exam Logs'].includes(item.title)) {
      return false;
    }
    return true;
  });

  const activeItem = items.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  // Always pass a defined string (never undefined) so Radix Tabs stays in
  // controlled mode; '' is a sentinel that won't match any real tab value.
  const currentValue = activeItem ? activeItem.href : '';

  return (
    <Tabs value={currentValue} onValueChange={(value) => navigate(value)} className="min-w-0 flex-shrink">
      <TabsList>
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <TabsTrigger
              key={item.id}
              value={item.href}
              // Navbar is a fixed dark bar (see Header.js) regardless of the app's
              // light/dark mode, so these override Tabs.jsx's theme-aware defaults.
              className="text-gray-300 hover:text-white hover:bg-white/10 data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-none"
            >
              <Icon size={17} stroke={1.75} />
              {item.title}
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );
};

export default HorizontalMenu;
