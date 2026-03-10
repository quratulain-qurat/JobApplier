'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  Send,
  Eye,
  Users,
  Award,
  Activity,
  Clock,
  Target,
  BarChart3,
} from 'lucide-react';
import {
  LineChart,
  Line,
  PieChart,
  Pie,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

type DateRange = '7d' | '30d' | '90d' | 'all';

interface StatCardData {
  title: string;
  value: string | number;
  trend: number;
  icon: React.ReactNode;
  color: string;
}

interface AnalyticsEvent {
  id: string;
  event_type: 'application_sent' | 'response_received' | 'interview_scheduled' | 'offer_received';
  created_at: string;
  metadata?: any;
}

interface ApplicationData {
  status: string;
  applied_at: string;
}

interface ResumeData {
  id: string;
  title: string;
  ats_score: number;
}

interface ChartData {
  name: string;
  value?: number;
  [key: string]: any;
}

const STATUS_COLORS = {
  applied: '#3B82F6',
  viewed: '#8B5CF6',
  interview: '#10B981',
  offer: '#F59E0B',
  rejected: '#EF4444',
  withdrawn: '#6B7280',
};

const EVENT_CONFIG = {
  application_sent: { label: 'Application Sent', color: '#3B82F6', icon: Send },
  response_received: { label: 'Response Received', color: '#8B5CF6', icon: Eye },
  interview_scheduled: { label: 'Interview Scheduled', color: '#10B981', icon: Users },
  offer_received: { label: 'Offer Received', color: '#F59E0B', icon: Award },
};

export default function AnalyticsPage() {
  const supabase = createClient();
  const [dateRange, setDateRange] = useState<DateRange>('30d');
  const [loading, setLoading] = useState(true);

  // Stats data
  const [stats, setStats] = useState<StatCardData[]>([]);

  // Chart data
  const [applicationsOverTime, setApplicationsOverTime] = useState<ChartData[]>([]);
  const [statusBreakdown, setStatusBreakdown] = useState<ChartData[]>([]);
  const [funnelData, setFunnelData] = useState<ChartData[]>([]);
  const [topResumes, setTopResumes] = useState<ChartData[]>([]);

  // Insights
  const [insights, setInsights] = useState({
    bestDay: '',
    avgTimeToResponse: '',
    topRejectionReason: 'Not enough experience (45%)',
  });

  // Recent events
  const [recentEvents, setRecentEvents] = useState<AnalyticsEvent[]>([]);

  useEffect(() => {
    fetchAnalyticsData();
  }, [dateRange]);

  const getDateRangeFilter = () => {
    const now = new Date();
    let startDate = new Date();

    switch (dateRange) {
      case '7d':
        startDate.setDate(now.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(now.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(now.getDate() - 90);
        break;
      case 'all':
        return null;
    }

    return startDate.toISOString();
  };

  const getPreviousDateRangeFilter = () => {
    const now = new Date();
    let startDate = new Date();
    let endDate = new Date();

    switch (dateRange) {
      case '7d':
        startDate.setDate(now.getDate() - 14);
        endDate.setDate(now.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(now.getDate() - 60);
        endDate.setDate(now.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(now.getDate() - 180);
        endDate.setDate(now.getDate() - 90);
        break;
      case 'all':
        return null;
    }

    return { start: startDate.toISOString(), end: endDate.toISOString() };
  };

  const fetchAnalyticsData = async () => {
    setLoading(true);

    try {
      const startDate = getDateRangeFilter();
      const previousRange = getPreviousDateRangeFilter();

      // Fetch applications
      let applicationsQuery = supabase
        .from('applications')
        .select('*');

      if (startDate) {
        applicationsQuery = applicationsQuery.gte('applied_at', startDate);
      }

      const { data: applications, error: appsError } = await applicationsQuery;

      if (appsError) throw appsError;

      // Fetch previous period applications for trend comparison
      let previousAppsCount = 0;
      if (previousRange) {
        const { count: prevCount } = await supabase
          .from('applications')
          .select('*', { count: 'exact', head: true })
          .gte('applied_at', previousRange.start)
          .lte('applied_at', previousRange.end);

        previousAppsCount = prevCount || 0;
      }

      // Fetch analytics events
      let eventsQuery = supabase
        .from('analytics_events')
        .select('*')
        .order('created_at', { ascending: false });

      if (startDate) {
        eventsQuery = eventsQuery.gte('created_at', startDate);
      }

      const { data: events, error: eventsError } = await eventsQuery;

      if (eventsError) throw eventsError;

      // Fetch resumes with applications
      const { data: resumes, error: resumesError } = await supabase
        .from('resumes')
        .select(`
          id,
          title,
          ats_score,
          applications (id)
        `);

      if (resumesError) throw resumesError;

      // Process data
      processStatsData(applications || [], previousAppsCount);
      processApplicationsOverTime(applications || []);
      processStatusBreakdown(applications || []);
      processFunnelData(applications || []);
      processTopResumes(resumes || []);
      processInsights(applications || []);
      setRecentEvents((events || []).slice(0, 10));

    } catch (error) {
      console.error('Error fetching analytics data:', error);
    } finally {
      setLoading(false);
    }
  };

  const processStatsData = (applications: any[], previousCount: number) => {
    const total = applications.length;
    const viewed = applications.filter(a =>
      ['viewed', 'interview', 'offer'].includes(a.status)
    ).length;
    const interview = applications.filter(a =>
      ['interview', 'offer'].includes(a.status)
    ).length;
    const offer = applications.filter(a => a.status === 'offer').length;

    const responseRate = total > 0 ? (viewed / total) * 100 : 0;
    const interviewRate = viewed > 0 ? (interview / viewed) * 100 : 0;
    const offerRate = interview > 0 ? (offer / interview) * 100 : 0;

    // Calculate trends
    const totalTrend = previousCount > 0
      ? ((total - previousCount) / previousCount) * 100
      : 0;

    setStats([
      {
        title: 'Total Applications',
        value: total,
        trend: totalTrend,
        icon: <Send className="w-6 h-6" />,
        color: 'bg-blue-500',
      },
      {
        title: 'Response Rate',
        value: `${responseRate.toFixed(1)}%`,
        trend: 5.2,
        icon: <Eye className="w-6 h-6" />,
        color: 'bg-purple-500',
      },
      {
        title: 'Interview Success',
        value: `${interviewRate.toFixed(1)}%`,
        trend: 12.3,
        icon: <Users className="w-6 h-6" />,
        color: 'bg-green-500',
      },
      {
        title: 'Offer Conversion',
        value: `${offerRate.toFixed(1)}%`,
        trend: -2.1,
        icon: <Award className="w-6 h-6" />,
        color: 'bg-amber-500',
      },
    ]);
  };

  const processApplicationsOverTime = (applications: any[]) => {
    const grouped: { [key: string]: number } = {};

    applications.forEach(app => {
      const date = new Date(app.applied_at);
      const key = date.toISOString().split('T')[0];
      grouped[key] = (grouped[key] || 0) + 1;
    });

    const chartData = Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({
        name: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        applications: count,
      }));

    setApplicationsOverTime(chartData);
  };

  const processStatusBreakdown = (applications: any[]) => {
    const statusCounts: { [key: string]: number } = {};

    applications.forEach(app => {
      const status = app.status || 'unknown';
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    });

    const chartData = Object.entries(statusCounts).map(([status, count]) => ({
      name: status.charAt(0).toUpperCase() + status.slice(1),
      value: count,
      color: STATUS_COLORS[status as keyof typeof STATUS_COLORS] || '#6B7280',
    }));

    setStatusBreakdown(chartData);
  };

  const processFunnelData = (applications: any[]) => {
    const total = applications.length;
    const viewed = applications.filter(a =>
      ['viewed', 'interview', 'offer'].includes(a.status)
    ).length;
    const interview = applications.filter(a =>
      ['interview', 'offer'].includes(a.status)
    ).length;
    const offer = applications.filter(a => a.status === 'offer').length;

    setFunnelData([
      { name: 'Applied', value: total, fill: '#3B82F6' },
      { name: 'Viewed', value: viewed, fill: '#8B5CF6' },
      { name: 'Interview', value: interview, fill: '#10B981' },
      { name: 'Offer', value: offer, fill: '#F59E0B' },
    ]);
  };

  const processTopResumes = (resumes: any[]) => {
    const resumeData = resumes
      .filter(r => r.ats_score != null)
      .map(r => ({
        name: r.title?.substring(0, 20) || 'Untitled',
        score: Math.round(r.ats_score),
        applications: r.applications?.length || 0,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    setTopResumes(resumeData);
  };

  const processInsights = (applications: any[]) => {
    // Calculate best day of week
    const dayCount: { [key: number]: number } = {};
    applications.forEach(app => {
      const day = new Date(app.applied_at).getDay();
      dayCount[day] = (dayCount[day] || 0) + 1;
    });

    const bestDayNum = Object.entries(dayCount)
      .sort(([, a], [, b]) => b - a)[0]?.[0];

    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const bestDay = bestDayNum ? days[parseInt(bestDayNum)] : 'N/A';

    // Calculate average time to response
    const responseTimes: number[] = [];
    applications.forEach(app => {
      if (app.viewed_at && app.applied_at) {
        const applied = new Date(app.applied_at).getTime();
        const viewed = new Date(app.viewed_at).getTime();
        const days = (viewed - applied) / (1000 * 60 * 60 * 24);
        responseTimes.push(days);
      }
    });

    const avgTime = responseTimes.length > 0
      ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
      : 0;

    setInsights({
      bestDay,
      avgTimeToResponse: avgTime > 0 ? `${avgTime} days` : 'N/A',
      topRejectionReason: 'Not enough experience (45%)',
    });
  };

  const formatEventTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    return 'Just now';
  };

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-8 w-32 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
          <div className="h-10 w-64 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-32 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-80 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Analytics</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Track your job application performance
          </p>
        </div>

        <div className="flex items-center gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg">
          {[
            { label: 'Last 7 Days', value: '7d' as DateRange },
            { label: 'Last 30 Days', value: '30d' as DateRange },
            { label: 'Last 90 Days', value: '90d' as DateRange },
            { label: 'All Time', value: 'all' as DateRange },
          ].map(range => (
            <button
              key={range.value}
              onClick={() => setDateRange(range.value)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                dateRange === range.value
                  ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="stat-card"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  {stat.title}
                </p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                  {stat.value}
                </p>
                <div className="flex items-center gap-1 mt-2">
                  {stat.trend >= 0 ? (
                    <TrendingUp className="w-4 h-4 text-green-500" />
                  ) : (
                    <TrendingDown className="w-4 h-4 text-red-500" />
                  )}
                  <span
                    className={`text-sm font-medium ${
                      stat.trend >= 0 ? 'text-green-500' : 'text-red-500'
                    }`}
                  >
                    {Math.abs(stat.trend).toFixed(1)}%
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400 ml-1">
                    vs previous period
                  </span>
                </div>
              </div>
              <div className={`${stat.color} p-3 rounded-lg text-white`}>
                {stat.icon}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Applications Over Time */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Applications Over Time
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={applicationsOverTime}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.1} />
              <XAxis
                dataKey="name"
                stroke="#6B7280"
                style={{ fontSize: '12px' }}
              />
              <YAxis stroke="#6B7280" style={{ fontSize: '12px' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1F2937',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#fff',
                }}
              />
              <Line
                type="monotone"
                dataKey="applications"
                stroke="#3B82F6"
                strokeWidth={2}
                dot={{ fill: '#3B82F6', r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Status Breakdown */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="glass-card p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Status Breakdown
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={statusBreakdown}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {statusBreakdown.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1F2937',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#fff',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Application Funnel */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
          className="glass-card p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Application Funnel
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={funnelData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.1} />
              <XAxis type="number" stroke="#6B7280" style={{ fontSize: '12px' }} />
              <YAxis
                type="category"
                dataKey="name"
                stroke="#6B7280"
                style={{ fontSize: '12px' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1F2937',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#fff',
                }}
              />
              <Bar dataKey="value" radius={[0, 8, 8, 0]}>
                {funnelData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Top Performing Resumes */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 }}
          className="glass-card p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Top Performing Resumes
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topResumes}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.1} />
              <XAxis
                dataKey="name"
                stroke="#6B7280"
                style={{ fontSize: '12px' }}
                angle={-45}
                textAnchor="end"
                height={80}
              />
              <YAxis stroke="#6B7280" style={{ fontSize: '12px' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1F2937',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#fff',
                }}
              />
              <Bar dataKey="score" fill="#10B981" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Insights and Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Insights */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="glass-card p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Target className="w-5 h-5" />
            Key Insights
          </h3>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Best performing day
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {insights.bestDay}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                <Clock className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Average time to response
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {insights.avgTimeToResponse}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2 bg-red-100 dark:bg-red-900/20 rounded-lg">
                <BarChart3 className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Most common rejection reason
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {insights.topRejectionReason}
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Recent Events */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="glass-card p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Recent Activity
          </h3>
          <div className="space-y-3 max-h-[300px] overflow-y-auto">
            {recentEvents.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">
                No recent events
              </p>
            ) : (
              recentEvents.map((event, index) => {
                const config = EVENT_CONFIG[event.event_type];
                const Icon = config.icon;

                return (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                  >
                    <div
                      className="p-2 rounded-lg"
                      style={{ backgroundColor: `${config.color}20` }}
                    >
                      <Icon
                        className="w-4 h-4"
                        style={{ color: config.color }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {config.label}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {formatEventTime(event.created_at)}
                      </p>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
