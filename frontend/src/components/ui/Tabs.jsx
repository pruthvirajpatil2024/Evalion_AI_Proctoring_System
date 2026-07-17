import React from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { cn } from 'src/lib/utils';

const Tabs = TabsPrimitive.Root;

const TabsList = React.forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn('inline-flex items-center gap-1 overflow-x-auto', className)}
    {...props}
  />
));
TabsList.displayName = 'TabsList';

const TabsTrigger = React.forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      // Preflight is off app-wide, so native <button> chrome (gray background,
      // border, platform bezel) has to be neutralized explicitly here -
      // otherwise every inactive tab renders as a default bordered button.
      'inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border-0 bg-transparent px-4 py-2 text-sm font-semibold appearance-none',
      'text-slate-500 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:text-primary hover:bg-black/5',
      'dark:text-slate-400 dark:hover:bg-white/10',
      'data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-primary/30 data-[state=active]:hover:translate-y-0',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
      className,
    )}
    {...props}
  />
));
TabsTrigger.displayName = 'TabsTrigger';

const TabsContent = React.forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.Content ref={ref} className={cn('mt-4 animate-fade-in', className)} {...props} />
));
TabsContent.displayName = 'TabsContent';

export { Tabs, TabsList, TabsTrigger, TabsContent };
