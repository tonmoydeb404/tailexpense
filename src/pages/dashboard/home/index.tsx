import Header from "../common/header";
import AgeComparison from "./sections/age-comparison";
import BudgetUsage from "./sections/budget-usage";
import ExpenseStats from "./sections/expense-stats";
import MonthlyUsage from "./sections/monthly-usage";
import RecentSection from "./sections/recent";
import StatsSection from "./sections/stats";
import { CpiComparisonChart } from "./sections/cpi-comparison-chart";

type Props = {};

// ----------------------------------------------------------------------

const DashboardHomePage = (props: Props) => {
  return (
    <>
      <title>Dashboard - TailExpenese</title>
      <Header title="Dashboard" links={[{ title: "Home" }]} />
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 w-full">
        <div className="xl:col-span-8 2xl:col-span-9">
          <StatsSection />
          <div className="grid grid-cols-12 gap-5 mb-10">
            <div className="col-span-12 lg:col-span-4">
              <MonthlyUsage />
            </div>
            <div className="col-span-12 lg:col-span-8">
              <BudgetUsage />
              <CpiComparisonChart />
            </div>
          </div>
          <ExpenseStats />
          <AgeComparison />
        </div>
        <div className="xl:col-span-4 2xl:col-span-3">
          <RecentSection />
        </div>
      </div>
    </>
  );
};

export default DashboardHomePage;
