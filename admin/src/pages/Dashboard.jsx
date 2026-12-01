import React, { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'
import { toast } from '../utils/notifications'
import { backendUrl, currency } from '../config'

const formatCurrency = (value) => `${currency}${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

const Dashboard = ({ token }) => {
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const loadAnalytics = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const response = await axios.get(`${backendUrl}/api/order/analytics`, { headers: { token } })
      if (!response.data.success || !response.data.analytics ||
        !Array.isArray(response.data.analytics.monthlyRevenue) ||
        !Array.isArray(response.data.analytics.recentOrders)) {
        throw new Error(response.data.message || 'The analytics service returned an invalid response')
      }
      setAnalytics(response.data.analytics)
    } catch (error) {
      const message = error.response?.data?.message || error.message
      setAnalytics(null)
      setLoadError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    loadAnalytics()
  }, [loadAnalytics])

  const metrics = [
    { label: 'Gross revenue', value: formatCurrency(analytics?.paidRevenue ?? 0), note: 'Paid orders only', tone: 'plum' },
    { label: 'Total orders', value: analytics?.totalOrders ?? 0, note: `${analytics?.paidOrders ?? 0} paid`, tone: 'blue' },
    { label: 'Products', value: analytics?.totalProducts ?? 0, note: 'In your catalogue', tone: 'gold' },
    { label: 'Customers', value: analytics?.totalCustomers ?? 0, note: 'Registered accounts', tone: 'green' },
  ]
  const monthlyRevenue = analytics?.monthlyRevenue ?? []
  const peakRevenue = Math.max(...monthlyRevenue.map((month) => Number(month.revenue) || 0), 0)

  return (
    <main className='admin-dashboard'>
      <div className='admin-page-heading'>
        <div>
          <p className='admin-eyebrow'>AVERON · STORE OVERVIEW</p>
          <h1>Good business starts with a clear view.</h1>
          <p className='admin-heading-note'>Your store performance, at a glance.</p>
        </div>
        <button type='button' onClick={loadAnalytics} disabled={loading} className='admin-refresh-button'>
          {loading ? 'Updating…' : 'Refresh data'}
        </button>
      </div>

      {loadError && (
        <div className='admin-data-error' role='alert'>
          <p>Store analytics could not be loaded: {loadError}</p>
          <button type='button' onClick={loadAnalytics} disabled={loading}>Try again</button>
        </div>
      )}

      <nav className='admin-dashboard-actions' aria-label='Store management shortcuts'>
        <Link to='/add'><span aria-hidden='true'>＋</span><strong>Add a product</strong><span>Grow the collection</span></Link>
        <Link to='/list'><span aria-hidden='true'>▦</span><strong>View products</strong><span>Manage the catalogue</span></Link>
        <Link to='/orders'><span aria-hidden='true'>↗</span><strong>Manage orders</strong><span>Keep deliveries moving</span></Link>
        <Link to='/customers'><span aria-hidden='true'>◉</span><strong>View customers</strong><span>Know your community</span></Link>
      </nav>

      {loading && !analytics ? (
        <p role='status' className='admin-loading'>Loading store analytics…</p>
      ) : analytics && (
        <>
          <div className='admin-metric-grid'>
            {metrics.map((metric) => (
              <section key={metric.label} className={`admin-metric-card tone-${metric.tone}`}>
                <p>{metric.label}</p>
                <strong>{metric.value}</strong>
                <span>{metric.note}</span>
              </section>
            ))}
          </div>

          <div className='admin-dashboard-grid'>
            <section className='admin-panel admin-revenue-panel'>
              <div className='admin-panel-heading'>
                <div>
                  <p className='admin-eyebrow'>PERFORMANCE</p>
                  <h2>Revenue over time</h2>
                </div>
                <span className='admin-panel-caption'>Last 6 months · paid orders</span>
              </div>
              {peakRevenue > 0 ? (
                <div className='admin-revenue-chart' role='img' aria-label='Monthly paid revenue for the last six months'>
                  {monthlyRevenue.map((month) => {
                    const revenue = Number(month.revenue) || 0
                    return (
                      <div className='admin-chart-column' key={month.label}>
                        <span className='admin-chart-value'>{revenue > 0 ? formatCurrency(revenue) : ''}</span>
                        <div className='admin-chart-track'>
                          <div className='admin-chart-bar' style={{ height: `${(revenue / peakRevenue) * 100}%` }} />
                        </div>
                        <span className='admin-chart-label'>{month.label}</span>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className='admin-chart-empty'>No paid order revenue recorded in this period.</div>
              )}
            </section>

            <section className='admin-panel admin-quick-stats'>
              <div className='admin-panel-heading'>
                <div>
                  <p className='admin-eyebrow'>AT A GLANCE</p>
                  <h2>Order health</h2>
                </div>
              </div>
              <div className='admin-stat-row'>
                <span>Average paid order</span>
                <strong>{formatCurrency(analytics.averagePaidOrder ?? 0)}</strong>
              </div>
              <div className='admin-stat-row'>
                <span>Paid orders</span>
                <strong>{analytics.paidOrders ?? 0}</strong>
              </div>
              <div className='admin-stat-row'>
                <span>Unpaid orders</span>
                <strong>{Math.max(0, (analytics.totalOrders ?? 0) - (analytics.paidOrders ?? 0))}</strong>
              </div>
              <p className='admin-data-footnote'>Revenue includes only orders confirmed as paid. Cash-on-delivery orders are excluded until payment is confirmed.</p>
            </section>
          </div>

          <section className='admin-panel admin-recent-orders'>
            <div className='admin-panel-heading'>
              <div>
                <p className='admin-eyebrow'>LATEST ACTIVITY</p>
                <h2>Recent orders</h2>
              </div>
              <Link to='/orders' className='admin-text-link'>Manage orders <span aria-hidden='true'>↗</span></Link>
            </div>
            {analytics.recentOrders.length ? (
              <div className='admin-table-scroll'>
                <table className='admin-orders-table'>
                  <thead>
                    <tr><th>Customer</th><th>Date</th><th>Amount</th><th>Payment</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {analytics.recentOrders.map((order) => (
                      <tr key={order._id}>
                        <td>{[order.address?.firstName, order.address?.lastName].filter(Boolean).join(' ') || 'Customer'}</td>
                        <td>{new Date(order.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                        <td>{formatCurrency(order.amount)}</td>
                        <td>{order.payment ? 'Paid' : 'Pending'}</td>
                        <td><span className='admin-order-status'>{order.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className='admin-chart-empty'>No orders have been placed yet.</p>
            )}
          </section>
        </>
      )}
    </main>
  )
}

export default Dashboard
