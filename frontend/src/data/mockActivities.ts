// Fictional mock external activities — Saarthi (all names are fictional)

import type { ExternalActivity } from '@/types/teacher'

export const mockActivities: ExternalActivity[] = [
  {
    id: 'act1',
    title: 'Science Fair Judges Training',
    organisingInstitution: 'Vidya Bharati NGO',
    purpose: 'Train selected teachers as science fair evaluators for district competition.',
    location: 'District Education Office, Block B',
    startDate: '2024-11-28',
    endDate: '2024-11-28',
    status: 'confirmed',
    submittedBy: 'Priya Volunteer (Vidya Bharati NGO)',
    submittedAt: '2024-11-20T09:00:00',
    assignedTeacherIds: ['t5'],
  },
  {
    id: 'act2',
    title: 'Weekend Reading Circle – Primary Students',
    organisingInstitution: 'Padhao India Foundation',
    purpose: 'Conduct reading and storytelling sessions for Class 6 and 7 students.',
    location: 'Saarthi Govt. Primary School – Activity Hall',
    startDate: '2024-12-07',
    endDate: '2024-12-07',
    status: 'submitted',
    submittedBy: 'Rajan Volunteer (Padhao India Foundation)',
    submittedAt: '2024-11-22T14:00:00',
    assignedTeacherIds: [],
  },
  {
    id: 'act3',
    title: 'Teacher Capacity Building Workshop',
    organisingInstitution: 'State Education Department',
    purpose: 'Professional development training on formative assessment techniques.',
    location: 'District Resource Centre',
    startDate: '2024-12-02',
    endDate: '2024-12-04',
    status: 'submitted',
    submittedBy: 'Block Resource Officer',
    submittedAt: '2024-11-21T11:30:00',
    assignedTeacherIds: [],
  },
]
