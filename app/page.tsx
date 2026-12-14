
import DashboardLayout from "./components/layout/dashboard-layout";
import Overview from "./components/dashboard/overview";

export default function Home() {
  return (
    <DashboardLayout>
      <Overview />
    </DashboardLayout>
  );
}
