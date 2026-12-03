import {
  ArrowRightLeft,
  Landmark,
  LayoutDashboard,
  Repeat,
  Settings,
  Tag,
} from "lucide-react";
import { paths } from "~/router/config";

export const generalLinks = [
  {
    title: "Dashboard",
    url: paths.dashboard.root,
    icon: LayoutDashboard,
  },
  {
    title: "Expenses",
    url: paths.dashboard.expenses,
    icon: ArrowRightLeft,
  },
  {
    title: "Categories",
    url: paths.dashboard.categories,
    icon: Tag,
  },
  {
    title: "Recurring",
    url: paths.dashboard.recurring,
    icon: Repeat,
  },
  {
    title: "Budgets",
    url: paths.dashboard.budgets,
    icon: Landmark,
  },
];

export const systemLinks = [
  {
    title: "Settings",
    url: paths.dashboard.settings,
    icon: Settings,
  },
];
