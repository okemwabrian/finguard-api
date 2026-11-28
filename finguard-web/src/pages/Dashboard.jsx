import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import KpiSummaryCards from '../components/KpiSummaryCards';
import RiskDistributionChart from '../components/RiskDistributionChart';
import AdminPanel from '../components/AdminPanel';
import LoanOfficerPanel from '../components/LoanOfficerPanel';
import CreditAnalystPanel from '../components/CreditAnalystPanel';
import AuditorPanel from '../components/AuditorPanel';
import AnalyticsPanel from '../components/AnalyticsPanel';
import RepaymentsPanel from '../components/RepaymentsPanel';
import InterestCalculator from '../components/InterestCalculator';
import ProfilePage from './ProfilePage';
import api from '../api/axios';
import BorrowerDirectoryPanel from '../components/BorrowerDirectoryPanel';
import SiteSettingsPanel from '../components/SiteSettingsPanel';
import LiveClockBadge from '../components/LiveClockBadge';
import DashboardCalendar from '../components/DashboardCalendar';

export default function Dashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState(
    user?.role === 'ADMIN'
      ? 'staff'
      : user?.role === 'CREDIT_ANALYST'
      ? 'queue'
      : user?.role === 'AUDITOR'
      ? 'audit'
      : 'loans'
  );

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [lastSynced, setLastSynced] = useState(() => new Date());

  const fetchStats = useCallback(async (manual = false) => {
    if (manual) setSyncing(true);
    try {
      const { data } = await api.get('/api/loans/stats');
      setStats(data);
      setLastSynced(new Date());
    } catch {
      // Gracefully handle if stats fail or role restriction
    } finally {
      setStatsLoading(false);
      if (manual) setSyncing(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    const interval = setInterval(() => fetchStats(false), 15000);
    return () => clearInterval(interval);
  }, [fetchStats]);

  return (
    <div className="staff-dashboard min-h-screen bg-slate-50 dark:bg-[#090d16] text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:py-8 space-y-6">
        {/* Real-time status bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              {user?.role?.replace('_', ' ')} Workspace
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live portfolio monitoring • Auto-syncs every 15s
            </p>
          </div>
          <LiveClockBadge
            lastSynced={lastSynced}
            refreshing={syncing}
            onRefresh={() => fetchStats(true)}
          />
        </div>

        {/* Top KPI Metrics Cards */}
        {activeTab !== 'profile' && activeTab !== 'calculator' && (
          <KpiSummaryCards stats={stats} loading={statsLoading} />
        )}

        {/* Risk Distribution Meter & Insights (shown on primary workflow tabs) */}
        {(activeTab === 'loans' || activeTab === 'queue' || activeTab === 'staff') && (
          <RiskDistributionChart stats={stats} loading={statsLoading} />
        )}

        {/* Interactive Portfolio Calendar on main overview tabs */}
        {(activeTab === 'loans' || activeTab === 'queue' || activeTab === 'staff' || activeTab === 'repayments') && (
          <DashboardCalendar mode="staff" />
        )}

        {/* Dynamic Workflow Panels */}
        {activeTab === 'analytics' && <AnalyticsPanel />}
        {activeTab === 'repayments' && <RepaymentsPanel />}
        {activeTab === 'calculator' && <InterestCalculator embedded />}
        {activeTab === 'staff' && <AdminPanel onDataChanged={fetchStats} />}
        {activeTab === 'site' && user?.role === 'ADMIN' && <SiteSettingsPanel />}
        {activeTab === 'borrowers' && <BorrowerDirectoryPanel />}
        {activeTab === 'audit' && <AuditorPanel />}
        {activeTab === 'loans' && <LoanOfficerPanel onLoanSubmitted={fetchStats} />}
        {activeTab === 'queue' && <CreditAnalystPanel onDecisionMade={fetchStats} />}
        {activeTab === 'profile' && <ProfilePage embedded />}
      </main>
    </div>
  );
}
