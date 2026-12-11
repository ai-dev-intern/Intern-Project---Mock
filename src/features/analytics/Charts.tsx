import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useId } from 'react'
import { businessChannels } from '@/constants/businessChannels'
import { platformInfo } from '@/constants/platforms'
import { platforms, type Publication } from '@/types/content'
import { activitySeries } from './series'

export function ActivityChart({ history, days }: { history: Publication[]; days: number }) {
  const gradient = useId().replace(/:/g, '')
  return (
    <div className="chart-area" aria-label="Simulated published posts over time">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <AreaChart
          data={activitySeries(history, days)}
          margin={{ left: -25, right: 12, top: 10, bottom: 0 }}
        >
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.22} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: 'var(--muted)' }}
            tickMargin={12}
            minTickGap={22}
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: 'var(--muted)' }}
            tickMargin={8}
          />
          <Tooltip
            cursor={{ stroke: 'var(--border-strong)' }}
            contentStyle={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              color: 'var(--text)',
            }}
          />
          <Area
            type="monotone"
            dataKey="count"
            name="Posts"
            stroke="var(--accent)"
            strokeWidth={2.5}
            fill={'url(#' + gradient + ')'}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
export function Distribution({
  history,
  business = false,
}: {
  history: Publication[]
  business?: boolean
}) {
  const channels = business
    ? businessChannels
    : platforms.map((id) => ({ id, name: platformInfo[id].label, color: platformInfo[id].color }))
  const data = channels.map(({ id, name, color }) => ({
    name,
    value: history.filter((post) => post.platform === id && post.status === 'Published').length,
    color,
  }))
  const count = data.reduce((total, item) => total + item.value, 0)
  return (
    <>
      <div className="donut" aria-label={count + ' published posts'}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <PieChart>
            <Pie
              data={count ? data : [{ name: 'Empty', value: 1, color: 'var(--border)' }]}
              dataKey="value"
              innerRadius={52}
              outerRadius={69}
              paddingAngle={count ? 4 : 0}
              stroke="none"
              startAngle={90}
              endAngle={-270}
              cornerRadius={4}
              isAnimationActive={false}
            >
              {(count ? data : [{ name: 'Empty', color: 'var(--border)' }]).map((item) => (
                <Cell key={item.name} fill={item.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <strong>{count}</strong>
          <span>Total posts</span>
        </div>
      </div>
      <div className="chart-legend">
        {data.map((item) => (
          <div key={item.name}>
            <span style={{ background: item.color }} />
            {item.name}
            <strong>{item.value}</strong>
          </div>
        ))}
      </div>
    </>
  )
}
