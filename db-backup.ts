
import { db } from '../firebase';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  query,
  where
} from 'firebase/firestore';

import {
  Student,
  PaymentRecord,
  ExamResult,
  AttendanceRecord,
  ClassRoutine,
  ExamRoutine,
  NMM,
  Notice,
  WhatsAppSettings,
  WebsiteSettings
} from '../types';

// -----------------------------------------------------------------------------
// Local storage keys
// -----------------------------------------------------------------------------

const STORAGE_KEYS = {
  STUDENTS: 'tazuls_care_students',
  PAYMENTS: 'tazuls_care_payments',
  RESULTS: 'tazuls_care_results',
  ATTENDANCE: 'tazuls_care_attendance',
  CLASS_ROUTINES: 'tazuls_care_class_routines',
  EXAM_ROUTINES: 'tazuls_care_exam_routines',
  NOTICES: 'tazuls_care_notices',
  WHATSAPP: 'tazuls_care_whatsapp',
  WEBSITE_SETTINGS: 'tazuls_care_website_settings',
  ADMIN_AUTH: 'tazuls_care_admin_auth'
};

const defaultWebsiteSettings: WebsiteSettings = {
  coachingName: '',
  logoUrl: '',
  address: '',
  contactNumber: '',
  altContactNumber: '',
  whatsappNumber: '',
  whatsappGroupLink: '',
  paymentInstructions: '',
  currency: 'BDT (৳)',
  defaultLanguage: 'bn'
};

const defaultWhatsAppSettings: WhatsAppSettings = {
  groupName: '',
  inviteLink: '',
  announcement: '',
  updatedAt: new Date().toISOString()
};

// -----------------------------------------------------------------------------
// Local storage helpers
// -----------------------------------------------------------------------------

export const getStoredData = <T>(
  key: string,
  defaultValue: T
): T => {
  try {
    const item = localStorage.getItem(key);
    return item ? (JSON.parse(item) as T) : defaultValue;
  } catch (error) {
    console.error(`Error reading localStorage key "${key}":`, error);
    return defaultValue;
  }
};

export const setStoredData = <T>(
  key: string,
  value: T
): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));

    window.dispatchEvent(
      new CustomEvent('tazuls_care_data_changed', {
        detail: { key }
      })
    );
  } catch (error) {
    console.error(`Error saving localStorage key "${key}":`, error);
  }
};

// -----------------------------------------------------------------------------
// Firestore helpers
// -----------------------------------------------------------------------------

type Identifiable = {
  id: string;
};

const addMissingRecordsToCloud = async <T extends Identifiable>(
  collectionName: string,
  records: T[]
): Promise<void> => {
  const validRecords = records.filter(record => Boolean(record.id));

  for (let index = 0; index < validRecords.length; index += 450) {
    const batch = writeBatch(db);
    const chunk = validRecords.slice(index, index + 450);

    chunk.forEach(record => {
      batch.set(
        doc(db, collectionName, record.id),
        record as any
      );
    });

    await batch.commit();
  }
};

const replaceCloudCollection = async <T extends Identifiable>(
  collectionName: string,
  records: T[]
): Promise<void> => {
  const validRecords = records.filter(
    record =>
      record &&
      typeof record.id === 'string' &&
      record.id.trim().length > 0
  );

  for (let i = 0; i < validRecords.length; i += 450) {
    const batch = writeBatch(db);
    const chunk = validRecords.slice(i, i + 450);

    chunk.forEach(record => {
      const ref = doc(db, collectionName, record.id);
      batch.set(ref, record, { merge: true });
    });

    await batch.commit();
  }
};

const loadCollectionFromCloud = async <T extends Identifiable>(
  collectionName: string,
  storageKey: string,
  uniqueField?: keyof T
): Promise<T[]> => {
  const migrationMarker =
    `tazuls_care_${collectionName}_migration_v1`;

  if (localStorage.getItem(migrationMarker) !== 'complete') {
    const localRecords = getStoredData<T[]>(storageKey, []);
    const remoteSnapshot = await getDocs(
      collection(db, collectionName)
    );

    const existingIds = new Set(
      remoteSnapshot.docs.map(item => item.id)
    );

    const existingUniqueValues = new Set<string>();

    if (uniqueField) {
      remoteSnapshot.docs.forEach(item => {
        const value = item.data()[String(uniqueField)];

        if (
          value !== undefined &&
          value !== null &&
          String(value).trim()
        ) {
          existingUniqueValues.add(
            String(value).trim().toLowerCase()
          );
        }
      });
    }

    const missingRecords: T[] = [];

    localRecords.forEach(record => {
      const recordId = String(record.id || '');

      const uniqueValue = uniqueField
        ? String(record[uniqueField] ?? '').trim().toLowerCase()
        : '';

      if (!recordId || existingIds.has(recordId)) return;

      if (
        uniqueValue &&
        existingUniqueValues.has(uniqueValue)
      ) {
        return;
      }

      missingRecords.push(record);
      existingIds.add(recordId);

      if (uniqueValue) {
        existingUniqueValues.add(uniqueValue);
      }
    });

    if (missingRecords.length > 0) {
      await addMissingRecordsToCloud(
        collectionName,
        missingRecords
      );
    }

    localStorage.setItem(migrationMarker, 'complete');
  }

  const snapshot = await getDocs(
    collection(db, collectionName)
  );

  const cloudRecords = snapshot.docs.map(item => ({
    ...item.data(),
    id: item.id
  } as T));

  setStoredData(storageKey, cloudRecords);

  return cloudRecords;
};

const queueCloudCollectionSave = <T extends Identifiable>(
  collectionName: string,
  records: T[]
): void => {
  void replaceCloudCollection(collectionName, records).catch(error => {
    console.error(
      `Firestore save failed for ${collectionName}:`,
      error
    );
  });
};

// -----------------------------------------------------------------------------
// Database services
// -----------------------------------------------------------------------------

export const dbService = {

  // Website Settings
  getWebsiteSettings: (): WebsiteSettings => {
    return getStoredData<WebsiteSettings>(
      STORAGE_KEYS.WEBSITE_SETTINGS,
      defaultWebsiteSettings
    );
  },

  loadWebsiteSettings: async (): Promise<WebsiteSettings> => {
    try {
      const settingsRef = doc(db, 'app_settings', 'website');
      const snapshot = await getDoc(settingsRef);

      if (snapshot.exists()) {
        const remoteSettings: WebsiteSettings = {
          ...defaultWebsiteSettings,
          ...(snapshot.data() as Partial<WebsiteSettings>)
        };

        setStoredData(
          STORAGE_KEYS.WEBSITE_SETTINGS,
          remoteSettings
        );

        return remoteSettings;
      }

      return dbService.getWebsiteSettings();
    } catch (error) {
      console.error(
        'Firestore website settings load failed:',
        error
      );

      return dbService.getWebsiteSettings();
    }
  },

  saveWebsiteSettings: async (
    settings: WebsiteSettings
  ): Promise<void> => {
    const settingsToSave: WebsiteSettings = {
      ...defaultWebsiteSettings,
      ...settings
    };

    await setDoc(
      doc(db, 'app_settings', 'website'),
      settingsToSave,
      { merge: true }
    );

    setStoredData(
      STORAGE_KEYS.WEBSITE_SETTINGS,
      settingsToSave
    );
  },

  // WhatsApp Settings
  getWhatsAppSettings: (): WhatsAppSettings => {
    return getStoredData<WhatsAppSettings>(
      STORAGE_KEYS.WHATSAPP,
      defaultWhatsAppSettings
    );
  },

  saveWhatsAppSettings: (settings: WhatsAppSettings): void => {
    const settingsToSave = {
      ...settings,
      updatedAt: new Date().toISOString()
    };

    setStoredData(
      STORAGE_KEYS.WHATSAPP,
      settingsToSave
    );

    void setDoc(
      doc(db, 'app_settings', 'whatsapp'),
      settingsToSave,
      { merge: true }
    ).catch(error => {
      console.error(
        'Firestore WhatsApp settings save failed:',
        error
      );
    });
  },

  // Load all admin-managed data from Firestore
  loadAllAdminDataFromCloud: async (): Promise<void> => {
    const tasks = [
      loadCollectionFromCloud<Student>(
        'students',
        STORAGE_KEYS.STUDENTS,
        'studentId'
      ),
      loadCollectionFromCloud<PaymentRecord>(
        'payments',
        STORAGE_KEYS.PAYMENTS
      ),
      loadCollectionFromCloud<ExamResult>(
        'results',
        STORAGE_KEYS.RESULTS
      ),
      loadCollectionFromCloud<AttendanceRecord>(
        'attendance',
        STORAGE_KEYS.ATTENDANCE
      ),
      loadCollectionFromCloud<ClassRoutine>(
        'class_routines',
        STORAGE_KEYS.CLASS_ROUTINES
      ),
      loadCollectionFromCloud<ExamRoutine>(
        'exam_routines',
        STORAGE_KEYS.EXAM_ROUTINES
      ),
      loadCollectionFromCloud<Notice>(
        'notices',
        STORAGE_KEYS.NOTICES
      )
    ];

    const results = await Promise.allSettled(tasks);

    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        console.error(
          `Could not load admin data collection ${index}:`,
          result.reason
        );
      }
    });

    try {
      const whatsappSnapshot = await getDoc(
        doc(db, 'app_settings', 'whatsapp')
      );

      if (whatsappSnapshot.exists()) {
        setStoredData(
          STORAGE_KEYS.WHATSAPP,
          {
            ...defaultWhatsAppSettings,
            ...(whatsappSnapshot.data() as Partial<WhatsAppSettings>)
          }
        );
      } else {
        const localWhatsApp = dbService.getWhatsAppSettings();

        if (
          localWhatsApp.groupName ||
          localWhatsApp.inviteLink ||
          localWhatsApp.announcement
        ) {
          await setDoc(
            doc(db, 'app_settings', 'whatsapp'),
            localWhatsApp,
            { merge: true }
          );
        }
      }
    } catch (error) {
      console.error(
        'Could not load WhatsApp settings from Firestore:',
        error
      );
    }
  },

  // Students
  getStudents: (): Student[] => {
    return getStoredData<Student[]>(
      STORAGE_KEYS.STUDENTS,
      []
    );
  },

  loadStudentDataFromCloud: async (
    studentId: string,
    classGrade: string
  ): Promise<void> => {

    const loadByStudentId = async <T>(
      collectionName: string,
      storageKey: string
    ): Promise<void> => {
      const recordsQuery = query(
        collection(db, collectionName),
        where('studentId', '==', studentId)
      );

      const snapshot = await getDocs(recordsQuery);

      const records = snapshot.docs.map(item => ({
        ...item.data(),
        id: item.id
      })) as T[];

      setStoredData(storageKey, records);
    };

    const resultsQuery = query(
      collection(db, 'results'),
      where('studentId', '==', studentId),
      where('isPublished', '==', true)
    );

    const routineQuery = query(
      collection(db, 'class_routines'),
      where('classGrade', '==', classGrade)
    );

    const examRoutineQuery = query(
      collection(db, 'exam_routines'),
      where('classGrade', '==', classGrade)
    );

    const noticeQuery = query(
      collection(db, 'notices'),
      where('isPublished', '==', true)
    );

    const [
      resultsSnapshot,
      routineSnapshot,
      examRoutineSnapshot,
      noticeSnapshot
    ] = await Promise.all([
      getDocs(resultsQuery),
      getDocs(routineQuery),
      getDocs(examRoutineQuery),
      getDocs(noticeQuery),
      loadByStudentId<PaymentRecord>(
        'payments',
        STORAGE_KEYS.PAYMENTS
      ),
      loadByStudentId<AttendanceRecord>(
        'attendance',
        STORAGE_KEYS.ATTENDANCE
      )
    ]);

    const results = resultsSnapshot.docs.map(item => ({
      ...item.data(),
      id: item.id
    })) as ExamResult[];

    setStoredData(STORAGE_KEYS.RESULTS, results);

    const routines = routineSnapshot.docs.map(item => ({
      ...item.data(),
      id: item.id
    })) as ClassRoutine[];

    setStoredData(STORAGE_KEYS.CLASS_ROUTINES, routines);

    const examRoutines = examRoutineSnapshot.docs.map(item => ({
      ...item.data(),
      id: item.id
    })) as ExamRoutine[];

    setStoredData(STORAGE_KEYS.EXAM_ROUTINES, examRoutines);

    const notices = noticeSnapshot.docs.map(item => ({
      ...item.data(),
      id: item.id
    })) as Notice[];

    const studentNotices = notices.filter(
      notice =>
        notice.targetClass === 'All Classes' ||
        notice.targetClass === classGrade
    );

    setStoredData(
      STORAGE_KEYS.NOTICES,
      studentNotices
    );
  },

  saveStudents: (students: Student[]): void => {
    setStoredData(STORAGE_KEYS.STUDENTS, students);
    queueCloudCollectionSave('students', students);
  },

  addStudent: (
    studentData: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>
  ): Student => {
    const students = dbService.getStudents();

    const newStudent: Student = {
      ...studentData,
      id: 'stu_' + Math.random().toString(36).substring(2, 9),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    dbService.saveStudents([...students, newStudent]);

    return newStudent;
  },

  updateStudent: async (
    id: string,
    updates: Partial<Student>
  ): Promise<Student | null> => {
    try {
      const students = dbService.getStudents();

      const index = students.findIndex(
        student => student.id === id
      );

      if (index === -1) {
        throw new Error('Student not found.');
      }

      const safeUpdates: Partial<Student> = { ...updates };

      delete safeUpdates.id;
      delete safeUpdates.password;

      const updatedStudent: Student = {
        ...students[index],
        ...safeUpdates,
        updatedAt: new Date().toISOString()
      };

      delete updatedStudent.password;

      await updateDoc(
        doc(db, 'students', id),
        {
          ...safeUpdates,
          updatedAt: updatedStudent.updatedAt
        }
      );

      const updatedStudents = [...students];
      updatedStudents[index] = updatedStudent;

      setStoredData(
        STORAGE_KEYS.STUDENTS,
        updatedStudents
      );

      return updatedStudent;

    } catch (error) {
      console.error('Student update failed:', error);
      throw error;
    }
  },

  deleteStudent: (id: string): void => {
    const students = dbService.getStudents();

    const studentToDelete = students.find(
      student => student.id === id
    );

    dbService.saveStudents(
      students.filter(student => student.id !== id)
    );

    if (!studentToDelete) return;

    const payments = dbService.getPayments().filter(
      payment =>
        payment.studentUid !== id &&
        payment.studentId !== studentToDelete.studentId
    );

    dbService.savePayments(payments);

    const results = dbService.getResults().filter(
      result =>
        result.studentUid !== id &&
        result.studentId !== studentToDelete.studentId
    );

    dbService.saveResults(results);

    const attendance = dbService.getAttendance().filter(
      record =>
        record.studentId !== studentToDelete.studentId &&
        record.studentName !== studentToDelete.name
    );

    dbService.saveAttendance(attendance);
  },

  // Payments
  getPayments: (): PaymentRecord[] => {
    return getStoredData<PaymentRecord[]>(
      STORAGE_KEYS.PAYMENTS,
      []
    );
  },

  savePayments: (payments: PaymentRecord[]): void => {
    setStoredData(STORAGE_KEYS.PAYMENTS, payments);
    queueCloudCollectionSave('payments', payments);
  },

  addPayment: (
    payment: Omit<PaymentRecord, 'id' | 'createdAt'>
  ): PaymentRecord => {
    const payments = dbService.getPayments();

    const newPayment: PaymentRecord = {
      ...payment,
      id: 'pay_' + Math.random().toString(36).substring(2, 9),
      createdAt: new Date().toISOString()
    };

    dbService.savePayments([newPayment, ...payments]);

    return newPayment;
  },

  deletePayment: async (id: string): Promise<void> => {
    try {
      await deleteDoc(doc(db, 'payments', id));

      const remainingPayments = dbService.getPayments().filter(
        payment => payment.id !== id
      );

      setStoredData(STORAGE_KEYS.PAYMENTS, remainingPayments);
    } catch (error) {
      console.error('Payment deletion failed:', error);
      throw error;
    }
  },

  // Results
  getResults: (): ExamResult[] => {
    return getStoredData<ExamResult[]>(
      STORAGE_KEYS.RESULTS,
      []
    );
  },

  saveResults: (results: ExamResult[]): void => {
    setStoredData(STORAGE_KEYS.RESULTS, results);
    queueCloudCollectionSave('results', results);
  },

  addResult: (
    result: Omit<ExamResult, 'id' | 'createdAt'>
  ): ExamResult => {
    const results = dbService.getResults();

    const newResult: ExamResult = {
      ...result,
      id: 'res_' + Math.random().toString(36).substring(2, 9),
      createdAt: new Date().toISOString()
    };

    dbService.saveResults([newResult, ...results]);

    return newResult;
  },

  deleteResult: async (id: string): Promise<void> => {
    try {
      await deleteDoc(doc(db, 'results', id));

      const remainingResults = dbService.getResults().filter(
        result => result.id !== id
      );

      setStoredData(STORAGE_KEYS.RESULTS, remainingResults);
    } catch (error) {
      console.error('Result deletion failed:', error);
      throw error;
    }
  },

  // Attendance
  getAttendance: (): AttendanceRecord[] => {
    return getStoredData<AttendanceRecord[]>(
      STORAGE_KEYS.ATTENDANCE,
      []
    );
  },

  saveAttendance: (records: AttendanceRecord[]): void => {
    setStoredData(STORAGE_KEYS.ATTENDANCE, records);
    queueCloudCollectionSave('attendance', records);
  },

  markAttendanceBatch: (
    records: Omit<AttendanceRecord, 'id' | 'createdAt'>[]
  ): void => {
    const existing = dbService.getAttendance();

    const date = records[0]?.date;
    const classGrade = records[0]?.classGrade;

    const filtered = existing.filter(
      record =>
        !(record.date === date && record.classGrade === classGrade)
    );

    const newRecords: AttendanceRecord[] = records.map(record => ({
      ...record,
      id:
        'att_' +
        Math.random().toString(36).substring(2, 9) +
        '_' +
        Math.floor(Math.random() * 1000),
      createdAt: new Date().toISOString()
    }));

    dbService.saveAttendance([
      ...filtered,
      ...newRecords
    ]);
  },

  // Class Routines
  getClassRoutines: (): ClassRoutine[] => {
    return getStoredData<ClassRoutine[]>(
      STORAGE_KEYS.CLASS_ROUTINES,
      []
    );
  },

  saveClassRoutines: (routines: ClassRoutine[]): void => {
    setStoredData(STORAGE_KEYS.CLASS_ROUTINES, routines);
    queueCloudCollectionSave('class_routines', routines);
  },

  addClassRoutine: (
    routine: Omit<ClassRoutine, 'id'>
  ): ClassRoutine => {
    const routines = dbService.getClassRoutines();

    const newRoutine: ClassRoutine = {
      ...routine,
      id: 'crt_' + Math.random().toString(36).substring(2, 9)
    };

    dbService.saveClassRoutines([
      ...routines,
      newRoutine
    ]);

    return newRoutine;
  },

  deleteClassRoutine: (id: string): void => {
    dbService.saveClassRoutines(
      dbService.getClassRoutines().filter(
        routine => routine.id !== id
      )
    );
  },

  // Exam Routines
  getExamRoutines: (): ExamRoutine[] => {
    return getStoredData<ExamRoutine[]>(
      STORAGE_KEYS.EXAM_ROUTINES,
      []
    );
  },

  saveExamRoutines: (routines: ExamRoutine[]): void => {
    setStoredData(STORAGE_KEYS.EXAM_ROUTINES, routines);
    queueCloudCollectionSave('exam_routines', routines);
  },

  addExamRoutine: (
    routine: Omit<ExamRoutine, 'id'>
  ): ExamRoutine => {
    const routines = dbService.getExamRoutines();

    const newRoutine: ExamRoutine = {
      ...routine,
      id: 'ext_' + Math.random().toString(36).substring(2, 9)
    };

    dbService.saveExamRoutines([
      ...routines,
      newRoutine
    ]);

    return newRoutine;
  },

  deleteExamRoutine: (id: string): void => {
    dbService.saveExamRoutines(
      dbService.getExamRoutines().filter(
        routine => routine.id !== id
      )
    );
  },

  // Notices
  getNotices: (): Notice[] => {
    return getStoredData<Notice[]>(
      STORAGE_KEYS.NOTICES,
      []
    );
  },

  saveNotices: (notices: Notice[]): void => {
    setStoredData(STORAGE_KEYS.NOTICES, notices);
    queueCloudCollectionSave('notices', notices);
  },

  addNotice: (
    notice: Omit<Notice, 'id' | 'createdAt'>
  ): Notice => {
    const notices = dbService.getNotices();

    const newNotice: Notice = {
      ...notice,
      id: 'not_' + Math.random().toString(36).substring(2, 9),
      createdAt: new Date().toISOString()
    };

    dbService.saveNotices([
      newNotice,
      ...notices
    ]);

    return newNotice;
  },

  // IMPORTANT: Permanently delete notice from Firestore first.
  deleteNotice: async (id: string): Promise<void> => {
    try {
      await deleteDoc(doc(db, 'notices', id));

      const remainingNotices = dbService.getNotices().filter(
        notice => notice.id !== id
      );

      setStoredData(
        STORAGE_KEYS.NOTICES,
        remainingNotices
      );

    } catch (error) {
      console.error('Notice deletion failed:', error);
      throw error;
    }
  },

  // Admin Account Credentials
  getAdminAuth: () => {
    return getStoredData(STORAGE_KEYS.ADMIN_AUTH, {
      username: 'admin',
      password: 'tazuladmin123'
    });
  },

  saveAdminAuth: (
    authData: { username: string; password?: string }
  ) => {
    setStoredData(STORAGE_KEYS.ADMIN_AUTH, authData);
  }
};
