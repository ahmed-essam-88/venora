'use client';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
export function RevenueChart({ data }: { data: { day: string; revenue: number }[] }) {
  if (!data.length) return <p className="text-sm text-ink/50">No paid orders yet. Revenue appears only after a payment is verified.</p>;
  return (<div className="h-64"><ResponsiveContainer><BarChart data={data.map((d) => ({ ...d, revenue: d.revenue / 100 }))}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="day" fontSize={11} /><YAxis fontSize={11} /><Tooltip /><Bar dataKey="revenue" fill="#b4573a" /></BarChart></ResponsiveContainer></div>);
}
