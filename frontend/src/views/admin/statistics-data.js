const DAY = 86400000
const trendKeys = ['mailCount', 'addressCount', 'userCount', 'sendMailCount']
const legacyKeys = [...trendKeys, 'activeAddressCount7days', 'activeAddressCount30days']
export const totalMetrics = [...legacyKeys, 'activeUserCount7days', 'activeUserCount30days']

// v1.12 returns flat counters even when a date range is supplied.
export function dashboardData(data, params, previousTotals, loadError) {
    const hasCounts = (obj, keys) => keys.every(key => Number.isFinite(obj?.[key]))
    if (data?.trends === undefined && hasCounts(data, legacyKeys)) {
        return { totals: data, daily: [], supportsTrends: false }
    }
    const totals = data?.totals ?? previousTotals
    if (!hasCounts(totals, totalMetrics)) throw new Error(loadError)
    const counts = trendKeys.map(key => {
        const rows = data?.trends?.[key]
        if (!Array.isArray(rows) || !rows.every(row => typeof row?.day === 'string' && Number.isFinite(row.count))) {
            throw new Error(loadError)
        }
        return [key, new Map(rows.map(row => [row.day, row.count]))]
    })
    const start = Date.parse(params.from.slice(0, 10))
    const length = (Date.parse(params.to.slice(0, 10)) - start) / DAY
    const daily = Array.from({ length }, (_, i) => {
        const day = new Date(start + i * DAY).toISOString().slice(0, 10)
        return { day, ...Object.fromEntries(counts.map(([key, values]) => [key, values.get(day) ?? 0])) }
    })
    return { totals, daily, supportsTrends: true }
}
