import { keptCv, uploadCv } from '@/lib/cv'
import { createClient, DEMO } from '@/lib/supabase/client'
import { enterDemo } from '@/lib/supabase/demo'

export const EMPTY = {
  role: '' as '' | 'candidate' | 'company',
  step: 0,
  // candidate
  name: '',
  cvName: '',
  jobTitle: '',
  location: '',
  level: 'medior',
  skills: [] as string[],
  remote: 'hybrid',
  salary: 3500,
  // company
  company: '',
  kvk: '',
  website: '',
  city: '',
  sector: '',
  size: '',
  contact: '',
  about: '',
}
export type Draft = typeof EMPTY

const KEY = 'workstr-draft'
export const loadDraft = (): Draft => ({ ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') })
export const storeDraft = (draft: Draft) => localStorage.setItem(KEY, JSON.stringify(draft))
export const clearDraft = () => localStorage.removeItem(KEY)

/** Test phase: whatever was left empty gets an example value, so every screen still has content. */
export function withExamples(d: Draft): Draft {
  return {
    ...d,
    name: d.name || 'Test Kandidaat',
    jobTitle: d.jobTitle || 'Frontend developer',
    location: d.location || 'Amsterdam',
    skills: d.skills.length ? d.skills : ['React', 'TypeScript', 'SQL'],
    company: d.company || 'Testbedrijf BV',
    city: d.city || 'Rotterdam',
    sector: d.sector || 'Tech & IT',
    size: d.size || '11-50',
    contact: d.contact || 'Test Recruiter',
    about: d.about || 'Voorbeeldtekst over het bedrijf.',
  }
}

/** Turns the answers into a profile for a signed-in user (or the demo user). Returns the start page. */
export async function saveProfile(userId: string, d: Draft) {
  if (DEMO) enterDemo(d.role as 'candidate' | 'company')
  const id = DEMO ? `demo-${d.role}` : userId
  const supabase = createClient()
  const check = ({ error }: { error: { message: string } | null }) => {
    if (error) throw new Error(error.message)
  }

  if (d.role === 'candidate') {
    const file = d.cvName ? await keptCv() : undefined
    check(
      await supabase.from('candidates').upsert(
        {
          user_id: id,
          name: d.name,
          location: d.location,
          experience_level: d.level,
          skills: d.skills,
          remote_preference: d.remote,
          salary_min: d.salary,
          salary_max: d.salary + 1000,
          summary: d.jobTitle ? `Op zoek naar werk als ${d.jobTitle}.` : null,
          ...(file ? { cv_url: await uploadCv(id, file) } : {}),
        },
        { onConflict: 'user_id' },
      ),
    )
  } else {
    const fields = {
      name: d.company,
      kvk: d.kvk || null,
      website: d.website || null,
      city: d.city,
      sector: d.sector,
      size: d.size,
      contact_name: d.contact,
      description: d.about || null,
    }
    const { data: member } = await supabase.from('company_members').select('company_id').eq('user_id', id).limit(1).maybeSingle()
    if (member) check(await supabase.from('companies').update(fields).eq('id', member.company_id))
    else {
      const { data: company, error } = await supabase.from('companies').insert({ ...fields, created_by: id }).select().single()
      check({ error })
      check(await supabase.from('company_members').insert({ company_id: company!.id, user_id: id, role: 'company_admin' }))
    }
  }
  if (!DEMO) check(await supabase.from('users').update({ role: d.role === 'candidate' ? 'candidate' : 'company_admin', onboarding_completed: true }).eq('id', id))
  clearDraft()
  return d.role === 'candidate' ? '/home' : '/dashboard'
}
