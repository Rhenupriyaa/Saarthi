// Fictional mock students — Saarthi (Constitution Principle VIII: zero real PII)
// 25 students across classes 6–10 with realistic but entirely fictional data.

import type { Student } from '@/types/student'

export const mockStudents: Student[] = [
  {
    id: 's1', studentId: 'STU-2024-001', name: 'Aarav Sharma', class: '8', section: 'A',
    gender: 'M', dob: '2011-04-12', guardianName: 'Ramesh Sharma', contactNumber: '9876500001',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's2', studentId: 'STU-2024-002', name: 'Priya Verma', class: '8', section: 'A',
    gender: 'F', dob: '2011-07-19', guardianName: 'Sunita Verma', contactNumber: '9876500002',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's3', studentId: 'STU-2024-003', name: 'Ravi Kumar', class: '7', section: 'B',
    gender: 'M', dob: '2012-01-05', guardianName: 'Mahesh Kumar', contactNumber: '9876500003',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's4', studentId: 'STU-2024-004', name: 'Anjali Singh', class: '9', section: 'A',
    gender: 'F', dob: '2010-09-23', guardianName: 'Deepak Singh', contactNumber: '9876500004',
    enrolmentStatus: 'dropped-out',
    dropouts: [{
      id: 'do1', studentId: 's4', dropoutDate: '2024-10-15',
      reasonCategory: 'financial-difficulties', verificationStatus: 'verified',
      recordedBy: 'Headmaster Meena Joshi',
      notes: 'Father lost employment. Home visit conducted 2024-10-20.',
      auditHistory: [{
        id: 'a1', previousReason: 'unknown', updatedReason: 'financial-difficulties',
        previousVerification: 'reported', updatedVerification: 'verified',
        changedBy: 'Headmaster Meena Joshi', changedAt: '2024-10-20T10:30:00',
        notes: 'Confirmed after home visit.',
      }],
    }],
    followUps: [{
      id: 'fu1', studentId: 's4', promptedBy: 'dropout', dropoutRecordId: 'do1', date: '2024-10-22',
      responsibleStaff: 'Ms. Kavitha Nair', actionTaken: 'Home visit and counselling with family',
      outcome: 'contacted-rejoining', notes: 'Family willing if school provides support materials.',
    }],
    reEnrolments: [],
  },
  {
    id: 's5', studentId: 'STU-2024-005', name: 'Suresh Patel', class: '6', section: 'A',
    gender: 'M', dob: '2013-03-30', guardianName: 'Bhanu Patel', contactNumber: '9876500005',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's6', studentId: 'STU-2024-006', name: 'Meena Yadav', class: '10', section: 'A',
    gender: 'F', dob: '2009-11-14', guardianName: 'Girish Yadav', contactNumber: '9876500006',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's7', studentId: 'STU-2024-007', name: 'Kiran Das', class: '8', section: 'A',
    gender: 'F', dob: '2011-06-08', guardianName: 'Laxmi Das', contactNumber: '9876500007',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's8', studentId: 'STU-2024-008', name: 'Rohit Mishra', class: '8', section: 'B',
    gender: 'M', dob: '2011-02-27', guardianName: 'Ashok Mishra', contactNumber: '9876500008',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's9', studentId: 'STU-2024-009', name: 'Nisha Reddy', class: '7', section: 'A',
    gender: 'F', dob: '2012-08-15', guardianName: 'Venkat Reddy', contactNumber: '9876500009',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's10', studentId: 'STU-2024-010', name: 'Arjun Tiwari', class: '9', section: 'B',
    gender: 'M', dob: '2010-05-21', guardianName: 'Dinesh Tiwari', contactNumber: '9876500010',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's11', studentId: 'STU-2024-011', name: 'Pooja Nair', class: '6', section: 'B',
    gender: 'F', dob: '2013-12-02', guardianName: 'Sajan Nair', contactNumber: '9876500011',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's12', studentId: 'STU-2024-012', name: 'Vikram Chauhan', class: '10', section: 'A',
    gender: 'M', dob: '2009-07-07', guardianName: 'Naresh Chauhan', contactNumber: '9876500012',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's13', studentId: 'STU-2024-013', name: 'Deepa Joshi', class: '7', section: 'A',
    gender: 'F', dob: '2012-04-18', guardianName: 'Ramakant Joshi', contactNumber: '9876500013',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's14', studentId: 'STU-2024-014', name: 'Sachin Gupta', class: '9', section: 'A',
    gender: 'M', dob: '2010-10-30', guardianName: 'Vinod Gupta', contactNumber: '9876500014',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's15', studentId: 'STU-2024-015', name: 'Lakshmi Pillai', class: '8', section: 'B',
    gender: 'F', dob: '2011-09-09', guardianName: 'Krishnan Pillai', contactNumber: '9876500015',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's16', studentId: 'STU-2024-016', name: 'Manish Rawat', class: '6', section: 'A',
    gender: 'M', dob: '2013-01-25', guardianName: 'Bharat Rawat', contactNumber: '9876500016',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's17', studentId: 'STU-2024-017', name: 'Swati Pandey', class: '10', section: 'B',
    gender: 'F', dob: '2009-03-11', guardianName: 'Raj Pandey', contactNumber: '9876500017',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's18', studentId: 'STU-2024-018', name: 'Nitin Saxena', class: '7', section: 'B',
    gender: 'M', dob: '2012-06-29', guardianName: 'Alok Saxena', contactNumber: '9876500018',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's19', studentId: 'STU-2024-019', name: 'Rashmi Desai', class: '8', section: 'A',
    gender: 'F', dob: '2011-11-04', guardianName: 'Nilesh Desai', contactNumber: '9876500019',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's20', studentId: 'STU-2024-020', name: 'Amit Bose', class: '9', section: 'B',
    gender: 'M', dob: '2010-08-16', guardianName: 'Subhash Bose', contactNumber: '9876500020',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's21', studentId: 'STU-2024-021', name: 'Geeta Iyer', class: '6', section: 'B',
    gender: 'F', dob: '2013-05-20', guardianName: 'Murali Iyer', contactNumber: '9876500021',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's22', studentId: 'STU-2024-022', name: 'Sunil Rathore', class: '10', section: 'A',
    gender: 'M', dob: '2009-02-14', guardianName: 'Bhupesh Rathore', contactNumber: '9876500022',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's23', studentId: 'STU-2024-023', name: 'Kavya Menon', class: '7', section: 'A',
    gender: 'F', dob: '2012-10-07', guardianName: 'Pradeep Menon', contactNumber: '9876500023',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's24', studentId: 'STU-2024-024', name: 'Dinesh Thakur', class: '8', section: 'B',
    gender: 'M', dob: '2011-03-17', guardianName: 'Hira Thakur', contactNumber: '9876500024',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
  {
    id: 's25', studentId: 'STU-2024-025', name: 'Indira Kapoor', class: '9', section: 'A',
    gender: 'F', dob: '2010-12-28', guardianName: 'Suresh Kapoor', contactNumber: '9876500025',
    enrolmentStatus: 'enrolled', dropouts: [], followUps: [], reEnrolments: [],
  },
]
