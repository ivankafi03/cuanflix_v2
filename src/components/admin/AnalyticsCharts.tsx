"use client"

import { useState } from "react"
import { Users, TrendingUp, DollarSign } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

interface DailyStat {
  dayLabel: string
  newUsers: number
  topups: number
  withdrawals: number
  revenue: number
}

interface AnalyticsChartsProps {
  chartData: DailyStat[]
}

export default function AnalyticsCharts({ chartData }: AnalyticsChartsProps) {
  const [hoveredIdx1, setHoveredIdx1] = useState<number | null>(null)
  const [hoveredIdx2, setHoveredIdx2] = useState<number | null>(null)

  // Chart Dimensions
  const width = 500
  const height = 220
  const pad = { top: 20, right: 20, bottom: 35, left: 50 }
  const plotW = width - pad.left - pad.right
  const plotH = height - pad.top - pad.bottom

  // --- CHART 1 Math (User Registrations Line Chart) ---
  const maxUsers = Math.max(...chartData.map((d) => d.newUsers), 5)
  const points1 = chartData.map((d, i) => {
    const x = pad.left + (i / (chartData.length - 1)) * plotW
    const y = pad.top + plotH - (d.newUsers / maxUsers) * plotH
    return { x, y, val: d.newUsers, label: d.dayLabel }
  })

  const pathD = points1.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(" ")
  const areaD = points1.length > 0 ? `${pathD} L ${points1[points1.length - 1].x} ${pad.top + plotH} L ${points1[0].x} ${pad.top + plotH} Z` : ""

  // --- CHART 2 Math (Grouped Bar Chart for Financials) ---
  const maxFin = Math.max(
    ...chartData.flatMap((d) => [d.topups, d.withdrawals, d.revenue]),
    5000
  )
  
  const groupW = plotW / chartData.length
  const groupGap = 12
  const barSpace = groupW - groupGap
  const barW = barSpace / 3

  const getBarHeight = (val: number) => (val / maxFin) * plotH

  // Grid lines
  const gridLines = [0, 0.25, 0.5, 0.75, 1]

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8 select-none">
      {/* CARD 1: User Growth Line Chart */}
      <div className="relative bg-slate-900 border border-emerald-500/15 rounded-lg p-4 md:p-4 shadow-sm hover:shadow-md transition-all duration-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/100/100/100/100/100/100/10 flex items-center justify-center text-emerald-400">
              <Users size={16} />
            </div>
            <div>
              <h3 className="text-[12px] font-extrabold text-white uppercase tracking-wider">Tren Registrasi User</h3>
              <p className="text-[10px] text-slate-500 font-semibold">Pertumbuhan member dalam 7 hari terakhir</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[11px] font-extrabold text-emerald-400 bg-emerald-500/100/100/100/100/100/10 px-2 py-0.5 rounded-md flex items-center gap-1">
              <TrendingUp size={12} />
              Grafik Garis
            </span>
          </div>
        </div>

        {/* SVG Wrapper */}
        <div className="relative w-full h-[220px]">
          <svg className="w-full h-full" viewBox={`0 0 ${width} ${height}`}>
            <defs>
              <linearGradient id="userGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.00" />
              </linearGradient>
            </defs>

            {/* Horizontal Gridlines */}
            {gridLines.map((ratio, index) => {
              const y = pad.top + plotH * ratio
              const labelVal = Math.round(maxUsers * (1 - ratio))
              return (
                <g key={index}>
                  <line
                    x1={pad.left}
                    y1={y}
                    x2={width - pad.right}
                    y2={y}
                    stroke="#f1f5f9"
                    strokeWidth={1}
                  />
                  <text
                    x={pad.left - 8}
                    y={y + 3}
                    textAnchor="end"
                    fill="#94a3b8"
                    fontSize="9"
                    fontWeight="600"
                  >
                    {labelVal}
                  </text>
                </g>
              )
            })}

            {/* Area Path */}
            <path d={areaD} fill="url(#userGrad)" />

            {/* Line Path */}
            <path d={pathD} fill="none" stroke="#10b981" strokeWidth={2} strokeLinecap="round" />

            {/* Data Points */}
            {points1.map((p, i) => (
              <circle
                key={i}
                cx={p.x}
                cy={p.y}
                r={hoveredIdx1 === i ? 5 : 3.5}
                fill={hoveredIdx1 === i ? "#059669" : "#10b981"}
                stroke="#ffffff"
                strokeWidth={1.5}
                className="transition-all duration-150"
              />
            ))}

            {/* Vertical Guide Line on Hover */}
            {hoveredIdx1 !== null && points1[hoveredIdx1] && (
              <line
                x1={points1[hoveredIdx1].x}
                y1={pad.top}
                x2={points1[hoveredIdx1].x}
                y2={pad.top + plotH}
                stroke="#10b981"
                strokeWidth={1}
                strokeDasharray="3,3"
              />
            )}

            {/* X Axis Labels */}
            {chartData.map((d, i) => {
              const x = pad.left + (i / (chartData.length - 1)) * plotW
              return (
                <text
                  key={i}
                  x={x}
                  y={height - pad.bottom + 18}
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize="9"
                  fontWeight="bold"
                >
                  {d.dayLabel}
                </text>
              )
            })}

            {/* Invisible Hover Rectangles */}
            {chartData.map((_, i) => {
              const rectW = plotW / (chartData.length - 1)
              const x = pad.left + i * rectW - rectW / 2
              return (
                <rect
                  key={i}
                  x={i === 0 ? pad.left : x}
                  y={0}
                  width={i === 0 || i === chartData.length - 1 ? rectW / 2 : rectW}
                  height={height}
                  fill="transparent"
                  onMouseEnter={() => setHoveredIdx1(i)}
                  onMouseLeave={() => setHoveredIdx1(null)}
                  className="cursor-pointer"
                />
              )
            })}
          </svg>

          {/* HTML Overlay Tooltip */}
          {hoveredIdx1 !== null && points1[hoveredIdx1] && (
            <div
              className="absolute bg-emerald-950/90 text-white px-3 py-1.5 rounded-lg text-[10px] font-extrabold shadow-md pointer-events-none transition-all duration-150"
              style={{
                left: `${(points1[hoveredIdx1].x / width) * 100}%`,
                top: `${(points1[hoveredIdx1].y / height) * 100 - 18}%`,
                transform: "translate(-50%, -100%)",
              }}
            >
              <div>{points1[hoveredIdx1].label}</div>
              <div className="text-emerald-300 font-bold mt-0.5">
                +{points1[hoveredIdx1].val} User Baru
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CARD 2: Financial Flow Bar Chart */}
      <div className="relative bg-slate-900 border border-emerald-500/15 rounded-lg p-4 md:p-4 shadow-sm hover:shadow-md transition-all duration-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-500/100/100/100/100/100/100/10 flex items-center justify-center text-blue-400">
              <DollarSign size={16} />
            </div>
            <div>
              <h3 className="text-[12px] font-extrabold text-white uppercase tracking-wider">Arus Finansial</h3>
              <p className="text-[10px] text-slate-500 font-semibold">Perbandingan Top Up, WD, dan Revenue (7 Hari)</p>
            </div>
          </div>
          {/* Legend indicator */}
          <div className="flex gap-2 text-[8px] font-extrabold uppercase tracking-wider">
            <span className="flex items-center gap-1 text-blue-400 bg-blue-500/100/100/100/100/100/10 px-1.5 py-0.5 rounded">Top Up</span>
            <span className="flex items-center gap-1 text-amber-400 bg-amber-500/100/100/100/100/100/10 px-1.5 py-0.5 rounded">WD</span>
            <span className="flex items-center gap-1 text-emerald-400 bg-emerald-500/100/100/100/100/100/10 px-1.5 py-0.5 rounded">Revenue</span>
          </div>
        </div>

        {/* SVG Wrapper */}
        <div className="relative w-full h-[220px]">
          <svg className="w-full h-full" viewBox={`0 0 ${width} ${height}`}>
            {/* Horizontal Gridlines */}
            {gridLines.map((ratio, index) => {
              const y = pad.top + plotH * ratio
              const labelVal = Math.round(maxFin * (1 - ratio))
              return (
                <g key={index}>
                  <line
                    x1={pad.left}
                    y1={y}
                    x2={width - pad.right}
                    y2={y}
                    stroke="#f1f5f9"
                    strokeWidth={1}
                  />
                  <text
                    x={pad.left - 8}
                    y={y + 3}
                    textAnchor="end"
                    fill="#94a3b8"
                    fontSize="8"
                    fontWeight="bold"
                  >
                    ${labelVal >= 1000 ? `${(labelVal / 1000000).toFixed(0)}k` : (labelVal / 1000).toFixed(2)}
                  </text>
                </g>
              )
            })}

            {/* Drawing Bars */}
            {chartData.map((d, i) => {
              const groupX = pad.left + i * groupW + groupGap / 2
              
              const hTopup = getBarHeight(d.topups)
              const yTopup = pad.top + plotH - hTopup

              const hWithdraw = getBarHeight(d.withdrawals)
              const yWithdraw = pad.top + plotH - hWithdraw

              const hRevenue = getBarHeight(d.revenue)
              const yRevenue = pad.top + plotH - hRevenue

              const isHovered = hoveredIdx2 === i

              return (
                <g key={i} className="transition-all duration-200">
                  {/* Top Up Bar (Blue) */}
                  <rect
                    x={groupX + 0 * barW}
                    y={yTopup}
                    width={barW - 1.5}
                    height={hTopup}
                    fill={isHovered ? "#2563eb" : "#3b82f6"}
                    rx={2}
                    className="transition-all"
                  />
                  {/* Withdraw Bar (Amber) */}
                  <rect
                    x={groupX + 1 * barW}
                    y={yWithdraw}
                    width={barW - 1.5}
                    height={hWithdraw}
                    fill={isHovered ? "#d97706" : "#f59e0b"}
                    rx={2}
                    className="transition-all"
                  />
                  {/* Revenue Bar (Emerald) */}
                  <rect
                    x={groupX + 2 * barW}
                    y={yRevenue}
                    width={barW - 1.5}
                    height={hRevenue}
                    fill={isHovered ? "#059669" : "#10b981"}
                    rx={2}
                    className="transition-all"
                  />
                </g>
              )
            })}

            {/* X Axis Labels */}
            {chartData.map((d, i) => {
              const groupX = pad.left + i * groupW + groupW / 2
              return (
                <text
                  key={i}
                  x={groupX}
                  y={height - pad.bottom + 18}
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize="9"
                  fontWeight="bold"
                >
                  {d.dayLabel}
                </text>
              )
            })}

            {/* Invisible Hover Rectangles */}
            {chartData.map((_, i) => {
              const groupX = pad.left + i * groupW
              return (
                <rect
                  key={i}
                  x={groupX}
                  y={0}
                  width={groupW}
                  height={height}
                  fill="transparent"
                  onMouseEnter={() => setHoveredIdx2(i)}
                  onMouseLeave={() => setHoveredIdx2(null)}
                  className="cursor-pointer"
                />
              )
            })}
          </svg>

          {/* HTML Overlay Tooltip */}
          {hoveredIdx2 !== null && chartData[hoveredIdx2] && (
            <div
              className="absolute bg-slate-900/95 text-white px-3.5 py-2 rounded-lg text-[10px] font-extrabold shadow-md pointer-events-none transition-all duration-150 border border-slate-800"
              style={{
                left: `${((pad.left + hoveredIdx2 * groupW + groupW / 2) / width) * 100}%`,
                top: `${pad.top}%`,
                transform: "translate(-50%, -110%)",
              }}
            >
              <div className="text-slate-500 mb-1">{chartData[hoveredIdx2].dayLabel}</div>
              <div className="space-y-0.5">
                <div className="flex justify-between gap-4">
                  <span className="text-blue-400 font-semibold">Top Up:</span>
                  <span>{formatCurrency(chartData[hoveredIdx2].topups)}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-amber-400 font-semibold">WD:</span>
                  <span>{formatCurrency(chartData[hoveredIdx2].withdrawals)}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-emerald-400 font-semibold">Revenue:</span>
                  <span>{formatCurrency(chartData[hoveredIdx2].revenue)}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
