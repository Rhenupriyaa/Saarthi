// Fictional mock teachers — Saarthi (Constitution Principle VIII: zero real PII)

import type { Teacher } from '@/types/teacher'

export const mockTeachers: Teacher[] = [
  {
    id: 't1', teacherId: 'TCH-001', name: 'Meena Joshi',
    subjects: ['Mathematics'], isSchoolLead: true,
    assignedClasses: ['6-A', '6-B', '7-A', '7-B', '8-A', '8-B', '9-A', '9-B', '10-A', '10-B'],
    contactNumber: '9876600001', email: 'meena.joshi@saarthischool.example',
  },
  {
    id: 't2', teacherId: 'TCH-002', name: 'Kavitha Nair',
    subjects: ['Science'], isSchoolLead: false,
    assignedClasses: ['8-A', '8-B', '9-A'],
    contactNumber: '9876600002', email: 'kavitha.nair@saarthischool.example',
  },
  {
    id: 't3', teacherId: 'TCH-003', name: 'Ramesh Pillai',
    subjects: ['Social Studies', 'Hindi'], isSchoolLead: false,
    assignedClasses: ['6-A', '6-B', '7-A'],
    contactNumber: '9876600003', email: 'ramesh.pillai@saarthischool.example',
  },
  {
    id: 't4', teacherId: 'TCH-004', name: 'Sunita Agarwal',
    subjects: ['English'], isSchoolLead: false,
    assignedClasses: ['7-A', '7-B', '8-A', '8-B'],
    contactNumber: '9876600004', email: 'sunita.agarwal@saarthischool.example',
  },
  {
    id: 't5', teacherId: 'TCH-005', name: 'Prakash Chandra',
    subjects: ['Mathematics', 'Science'], isSchoolLead: false,
    assignedClasses: ['9-A', '9-B', '10-A'],
    contactNumber: '9876600005', email: 'prakash.chandra@saarthischool.example',
  },
  {
    id: 't6', teacherId: 'TCH-006', name: 'Lalitha Krishnan',
    subjects: ['Hindi', 'Social Studies'], isSchoolLead: false,
    assignedClasses: ['10-A', '10-B'],
    contactNumber: '9876600006', email: 'lalitha.krishnan@saarthischool.example',
  },
  {
    id: 't7', teacherId: 'TCH-007', name: 'Ajay Bhatt',
    subjects: ['Physical Education'], isSchoolLead: false,
    assignedClasses: ['6-A', '6-B', '7-A', '7-B', '8-A', '8-B', '9-A', '9-B', '10-A', '10-B'],
    contactNumber: '9876600007', email: 'ajay.bhatt@saarthischool.example',
  },
  {
    id: 't8', teacherId: 'TCH-008', name: 'Vandana Mehta',
    subjects: ['Art & Craft'], isSchoolLead: false,
    assignedClasses: ['6-A', '6-B', '7-A'],
    contactNumber: '9876600008', email: 'vandana.mehta@saarthischool.example',
  },
  {
    id: 't9', teacherId: 'TCH-009', name: 'Suresh Babu',
    subjects: ['Computer Science'], isSchoolLead: false,
    assignedClasses: ['8-A', '8-B', '9-A', '9-B', '10-A', '10-B'],
    contactNumber: '9876600009', email: 'suresh.babu@saarthischool.example',
  },
  {
    id: 't10', teacherId: 'TCH-010', name: 'Parvati Rao',
    subjects: ['English', 'Social Studies'], isSchoolLead: false,
    assignedClasses: ['6-A', '6-B', '9-B', '10-B'],
    contactNumber: '9876600010', email: 'parvati.rao@saarthischool.example',
  },
]
