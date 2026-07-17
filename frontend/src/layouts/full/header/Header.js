import React from 'react';
import { Link } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import _ from 'lodash';

// components
import Profile from './Profile';
import NotificationDropdown from './NotificationDropdown';
import HorizontalMenu from '../horizontal/HorizontalMenu';
import { ReactComponent as LogoDark } from 'src/assets/images/logos/dark-logo.svg';
import { useSelector } from 'react-redux';
import { useThemeMode } from 'src/context/ThemeModeContext';

const Header = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const { mode, toggleMode } = useThemeMode();

  return (
    // The navbar is a fixed dark bar by design (independent of the app's light/dark
    // toggle). data-theme="dark" forces every descendant's Tailwind `dark:` classes
    // to activate here regardless of the outer <html> theme, so NotificationDropdown
    // and Profile render their existing dark-mode styling without needing changes.
    // Their dropdown panels are Radix portals mounted on document.body though, so
    // they fall outside this subtree and correctly keep following the app-wide
    // theme instead - a light panel dropping from a dark bar, same as the reference.
    <header
      data-theme="dark"
      className="sticky top-0 z-40 border-b border-white/10 bg-surface-dark text-slate-100"
    >
      <div className="flex h-16 w-full items-center gap-4 px-4 md:px-6">
        <Link to="/" className="mr-2 flex shrink-0 items-center gap-2 no-underline">
          <span className="flex h-[34px] w-[34px] overflow-hidden">
            <LogoDark height={34} />
          </span>
          <span className="hidden text-xl font-extrabold text-primary sm:block">Evalion</span>
        </Link>

        <div className="min-w-0 flex-shrink overflow-hidden">
          <HorizontalMenu />
        </div>

        <div className="flex-1" />

        <div className="flex shrink-0 items-center gap-1">
          <NotificationDropdown />
          <button
            type="button"
            aria-label={mode === 'dark' ? 'switch to light mode' : 'switch to dark mode'}
            onClick={toggleMode}
            className="flex h-10 w-10 items-center justify-center rounded-full border-0 bg-transparent appearance-none text-current transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            {mode === 'dark' ? <Sun size={20} strokeWidth={1.75} /> : <Moon size={20} strokeWidth={1.75} />}
          </button>
          {userInfo?.name && (
            <span className="ml-1 hidden text-sm font-semibold text-primary md:block">
              Hello, {_.startCase(userInfo.name)}
            </span>
          )}
          <Profile />
        </div>
      </div>
    </header>
  );
};

export default Header;
