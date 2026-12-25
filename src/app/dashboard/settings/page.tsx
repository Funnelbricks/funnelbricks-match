'use client'

import Link from 'next/link'
import { useState } from 'react'
import DashboardShell from '@/components/DashboardShell'
import { useCompany, type Company } from '@/lib/company'

function CompanyForm({ company, onSave }: { company: Company; onSave: (patch: Partial<Company>) => Promise<boolean> }) {
  const [form, setForm] = useState({ name: company.name, website: company.website ?? '', description: company.description ?? '' })
  const [saved, setSaved] = useState(false)
  const set = (patch: Partial<typeof form>) => {
    setForm({ ...form, ...patch })
    setSaved(false)
  }
  const field = 'mt-1 w-full border rounded-lg px-3 py-2 text-gray-900'

  return (
    <form
      onSubmit={async e => {
        e.preventDefault()
        setSaved(await onSave(form))
      }}
      className="bg-white border rounded-xl p-6 space-y-4"
    >
      <h2 className="font-semibold">Bedrijfsprofiel <span className="font-normal text-sm text-gray-500">(zichtbaar voor kandidaten)</span></h2>
      <label className="block text-sm text-gray-500">Bedrijfsnaam<input required value={form.name} onChange={e => set({ name: e.target.value })} className={field} /></label>
      <label className="block text-sm text-gray-500">Website<input type="url" value={form.website} onChange={e => set({ website: e.target.value })} placeholder="https://" className={field} /></label>
      <label className="block text-sm text-gray-500">Over ons<textarea value={form.description} onChange={e => set({ description: e.target.value })} className={`${field} h-28`} /></label>
      <button className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium">{saved ? 'Opgeslagen ✓' : 'Opslaan'}</button>
    </form>
  )
}

export default function CompanySettingsPage() {
  const { data, error, update } = useCompany()

  return (
    <DashboardShell title="Instellingen" subtitle="Je bedrijf en account" company={data?.company.name} error={error}>
      <div className="max-w-2xl space-y-4">
        {data ? <CompanyForm company={data.company} onSave={p => update('companies', data.company.id, p)} /> : <p className="text-gray-500">Laden...</p>}
        <Link href="/dashboard/ideal-candidates" className="block bg-white border rounded-xl p-4">✨ Ideale kandidaten →</Link>
        <Link href="/settings" className="block bg-white border rounded-xl p-4">🔒 Wachtwoord en uitloggen →</Link>
      </div>
    </DashboardShell>
  )
}
