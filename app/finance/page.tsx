import DashboardLayout from "../components/layout/dashboard-layout";
import FinanceWorkspace from "../components/modules/finance-workspace";

export default function FinancePage() {
  return (
    <DashboardLayout>
      <FinanceWorkspace />
    </DashboardLayout>
  );
}
