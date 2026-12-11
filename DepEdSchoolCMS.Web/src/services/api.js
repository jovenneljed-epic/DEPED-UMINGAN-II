import axios from 'axios';
import seededData from './seededData.json';
import { seededLeaveBalances, seededLeaveApplications } from './seededLeaveData';
import { seededDistrictEvents } from './seededEventsData';
import {
  LEAVE_SQL_MIGRATION,
  isLeaveUsingCloudBridge,
  sbGetLeaveBalances,
  sbSaveLeaveBalance,
  sbDeleteLeaveBalance,
  sbAccrueMonthlyLeaveCredits,
  sbGetLeaveApplications,
  sbSaveLeaveApplication,
  sbDeleteLeaveApplication,
  sbGetDistrictEvents,
  sbSaveDistrictEvent,
  sbAcknowledgeDistrictEvent,
  sbDeleteDistrictEvent,
  SupabaseFallbackError,
  probeSupabaseStatus,
  ensureSupabaseSeeded,
  sbLogin,
  sbGetStaffAccounts,
  sbUpdateStaffPassword,
  sbGetSchools,
  sbSaveSchool,
  sbDeleteSchool,
  sbGetPsdsProfile,
  sbSavePsdsProfile,
  sbGetPsdsAchievements,
  sbSavePsdsAchievement,
  sbDeletePsdsAchievement,
  sbGetDocuments,
  sbSaveDocument,
  sbGetDocumentById,
  sbDeleteDocument,
  sbGetPosts,
  sbSavePost,
  sbGetById,
  sbDeleteById,
  sbGetTeachers,
  sbSaveTeacher,
  sbGetMonitoring,
  sbSaveMonitoring,
  sbGetPersonnel,
  sbSavePersonnel,
  sbDeletePersonnelAndUser,
  sbGetSections,
  sbSaveSection,
  sbGetTrends,
  sbSaveTrend,
  sbGetMovements,
  sbSaveMovement,
  sbGetLearners,
  sbSaveLearner,
  sbGetInventory,
  sbSaveInventory,
  sbGetMooe,
  sbSaveMooe,
  sbGetHealth,
  sbSaveHealth,
  sbGetFiles,
  sbGetAllFiles,
  sbSaveFile,
  sbGetServiceRecords,
  sbSaveServiceRecord,
  sbSaveServiceEntry
} from './supabaseDb';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5109/api';
const SESSION_KEY = 'deped_cms_session';
let _activeDataMode = 'connecting';

const isRemoteHost = () => {
  if (typeof window === 'undefined') return false;
  const h = window.location.hostname;
  return h !== 'localhost' && h !== '127.0.0.1';
};

const preferSupabase = () => {
  if (import.meta.env.VITE_DATA_SOURCE === 'supabase') return true;
  if (isRemoteHost() && !import.meta.env.VITE_API_BASE_URL) return true;
  return false;
};

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 4000,
});

// Session Management
export const getStoredSession = () => {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setStoredSession = (session) => {
  try {
    if (session) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch (err) {
    console.warn('Session storage error:', err);
  }
};

export const apiLogout = () => {
  setStoredSession(null);
};

// Attach Bearer token to every backend API request
client.interceptors.request.use((config) => {
  const session = getStoredSession();
  if (session?.token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${session.token}`;
  }
  return config;
});

// Distinguish network/offline fallback vs explicit server 4xx/5xx rejection
const isBackendUnreachable = (err) => !err?.response;

const throwApiError = (err, fallbackMessage) => {
  const msg = err?.response?.data?.message || err?.message || fallbackMessage;
  throw new Error(msg);
};

// Resilient Offline & Vercel Standalone Storage
const getStore = (key, defaultList = []) => {
  try {
    const raw = localStorage.getItem(`deped_cms_${key}`);
    if (raw) return JSON.parse(raw);
  } catch (err) {
    console.warn(`localStorage read error for ${key}:`, err);
  }
  return defaultList;
};

const setStore = (key, list) => {
  try {
    localStorage.setItem(`deped_cms_${key}`, JSON.stringify(list));
  } catch (err) {
    console.warn(`localStorage write error for ${key}:`, err);
  }
};

const isAdminRole = (role) => role === 'Superintendent' || role === 'System Administrator';

const requireSchoolAccess = (targetSchoolId) => {
  const user = getStoredSession()?.user;
  if (!user) {
    throw new Error('Authentication required. Please log in with your school account.');
  }
  if (isAdminRole(user.role) || !user.school_id) {
    throw new Error('Only an authenticated school account can record or edit records inside a school.');
  }
  if (!targetSchoolId || String(user.school_id) !== String(targetSchoolId)) {
    throw new Error(`Access denied: School account (ID: ${user.school_id}) can only edit or record data in its own school.`);
  }
  return user;
};

const requireAdminAccess = () => {
  const user = getStoredSession()?.user;
  if (!user || !isAdminRole(user.role)) {
    throw new Error('Access denied: Superintendent / Administrator authentication required.');
  }
  return user;
};

const requireSchoolOrAdminAccess = (targetSchoolId) => {
  const user = getStoredSession()?.user;
  if (!user) {
    throw new Error('Authentication required. Please log in first.');
  }
  if (isAdminRole(user.role)) return user;
  if (!user.school_id || !targetSchoolId || String(user.school_id) !== String(targetSchoolId)) {
    throw new Error(`Access denied: School account (ID: ${user.school_id}) can only edit its own school profile.`);
  }
  return user;
};

const defaultOfflineUsers = [
  { id: 1, email: 'admin@deped.gov.ph', password: 'admin123', role: 'Superintendent', schoolId: '', name: 'Dr. Ruby Almonte Balignasay, PSDS', isVerified: true },
  { id: 2, email: 'principal.donmontano@deped.gov.ph', password: 'school123', role: 'School Head', schoolId: '502792', name: 'Dr. Armando Villa De Guzman', isVerified: true },
  { id: 3, email: 'armando.deguzman100@deped.gov.ph', password: 'school123', role: 'School Head', schoolId: '502792', name: 'Dr. Armando Villa De Guzman', isVerified: true },
  { id: 4, email: 'principal.sanvicente@deped.gov.ph', password: 'school123', role: 'School Head', schoolId: '300401', name: 'Sir Frederick Bello', isVerified: true },
  { id: 5, email: 'principal.starosa@deped.gov.ph', password: 'school123', role: 'School Head', schoolId: '101236', name: 'Mam Len P. Benter TIC', isVerified: true }
];

const resolvePersonnelEmail = (p, fallbackSchoolId = '') => {
  const sid = getRecordSchoolId(p) || fallbackSchoolId;
  const rawEmail = (p?.emailAddress || p?.EmailAddress || p?.emailDepEd || p?.EmailDepEd || '').trim().toLowerCase();
  if (rawEmail) return rawEmail;
  const slugSource = p?.employeeNumber || p?.EmployeeNumber || p?.fullName || p?.FullName || `staff${p?.id || ''}`;
  const slug = String(slugSource).replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || `staff${p?.id || ''}`;
  return `${slug}.${sid}@deped.gov.ph`;
};

const syncOfflinePersonnelUser = (p, customPassword = '') => {
  const sid = getRecordSchoolId(p);
  if (!sid) return;
  const email = resolvePersonnelEmail(p, sid);
  const users = getStore('users', defaultOfflineUsers);
  const idx = users.findIndex((u) => (u.email || '').toLowerCase() === email && (u.schoolId || u.school_id) === sid);
  const nextPwd = customPassword?.trim()
    ? customPassword.trim()
    : (idx >= 0 ? users[idx].password : `deped${sid}`);

  const record = {
    id: idx >= 0 ? users[idx].id : Date.now(),
    email,
    password: nextPwd,
    role: idx >= 0 ? users[idx].role : 'School Personnel',
    schoolId: sid,
    name: p.fullName || p.FullName || (idx >= 0 ? users[idx].name : email),
    isVerified: true
  };
  if (idx >= 0) users[idx] = record;
  else users.push(record);
  setStore('users', users);
};

const getRecordSchoolId = (rec) => rec?.schoolId || rec?.SchoolId || rec?.school_id || '';

async function withBackendFallback({ apiCall, supabaseCall, offlineCall, fallbackMessage = 'Operation failed.' }) {
  if (apiCall && !preferSupabase()) {
    try {
      const res = await apiCall();
      _activeDataMode = 'api';
      return res;
    } catch (err) {
      if (!isBackendUnreachable(err)) throwApiError(err, fallbackMessage);
    }
  }

  if (supabaseCall) {
    try {
      const res = await supabaseCall();
      _activeDataMode = 'supabase';
      return res;
    } catch (err) {
      if (!(err instanceof SupabaseFallbackError)) {
        throw err;
      }
    }
  }

  _activeDataMode = 'offline';
  return offlineCall();
}

export const getDataSourceStatus = async () => {
  const sbStatus = await probeSupabaseStatus();
  return {
    mode: _activeDataMode,
    preferSupabase: preferSupabase(),
    supabase: sbStatus
  };
};

export const syncSeedToSupabase = async () => {
  return ensureSupabaseSeeded(defaultOfflineUsers, true);
};

const SUPABASE_SCOPED_ADAPTERS = {
  personnel: {
    table: 'school_personnel',
    save: (schoolId, id, payload) => sbSavePersonnel(schoolId, { ...payload, id }),
    del: (id) => sbDeletePersonnelAndUser(id, requireSchoolAccess)
  },
  sections: {
    table: 'class_sections',
    save: (schoolId, id, payload) => sbSaveSection(schoolId, { ...payload, id })
  },
  trends: {
    table: 'enrollment_trends',
    save: (schoolId, id, payload) => sbSaveTrend(schoolId, { ...payload, id })
  },
  movements: {
    table: 'personnel_movements',
    save: (schoolId, id, payload) => sbSaveMovement(schoolId, { ...payload, id })
  },
  learners: {
    table: 'learners',
    save: (schoolId, id, payload) => sbSaveLearner(schoolId, { ...payload, id })
  },
  inventory: {
    table: 'inventory_items',
    save: (schoolId, id, payload) => sbSaveInventory(schoolId, { ...payload, id })
  },
  mooe: {
    table: 'mooe_disbursals',
    save: (schoolId, id, payload) => sbSaveMooe(schoolId, { ...payload, id })
  },
  health: {
    table: 'health_records',
    save: (schoolId, id, payload) => sbSaveHealth(schoolId, { ...payload, id })
  },
  files: {
    table: 'school_files',
    save: (schoolId, id, payload) => sbSaveFile(schoolId, { ...payload, id })
  },
  posts: {
    table: 'school_posts',
    save: (schoolId, id, payload) => sbSavePost(id, payload, schoolId)
  },
  teachers: { table: 'school_teachers' },
  serviceRecords: { table: 'service_records' }
};

async function saveScopedRecord({ storeKey, defaultData, putPath, postPath, schoolId, id, payload, normalize, prepend = false }) {
  const adapter = SUPABASE_SCOPED_ADAPTERS[storeKey];
  return withBackendFallback({
    fallbackMessage: 'Failed to save record.',
    apiCall: async () => {
      if (id) {
        const res = await client.put(putPath, payload);
        return normalize(res.data);
      }
      const res = await client.post(postPath, payload);
      return normalize(res.data);
    },
    supabaseCall: adapter?.save
      ? async () => {
          if (id) {
            const existing = await sbGetById(adapter.table, id);
            if (!existing) throw new Error('Record not found.');
            const existingSchoolId = getRecordSchoolId(existing);
            requireSchoolAccess(existingSchoolId);
            const saved = await adapter.save(existingSchoolId, id, payload);
            return normalize(saved);
          }
          requireSchoolAccess(schoolId);
          const saved = await adapter.save(schoolId, null, payload);
          return normalize(saved);
        }
      : null,
    offlineCall: () => {
      const store = getStore(storeKey, defaultData);
      if (id) {
        const idx = store.findIndex((item) => item.id === id);
        if (idx < 0) throw new Error('Record not found.');
        const existingSchoolId = getRecordSchoolId(store[idx]);
        requireSchoolAccess(existingSchoolId);
        const updated = { ...store[idx], ...payload, schoolId: existingSchoolId, id };
        store[idx] = updated;
        setStore(storeKey, store);
        return normalize(updated);
      } else {
        requireSchoolAccess(schoolId);
        const created = { ...payload, schoolId, id: Date.now(), createdAt: new Date().toISOString() };
        if (prepend) store.unshift(created);
        else store.push(created);
        setStore(storeKey, store);
        return normalize(created);
      }
    }
  });
}

async function deleteScopedRecord({ storeKey, defaultData, deletePath, id }) {
  const adapter = SUPABASE_SCOPED_ADAPTERS[storeKey];
  return withBackendFallback({
    fallbackMessage: 'Failed to delete record.',
    apiCall: () => client.delete(deletePath),
    supabaseCall: adapter?.table
      ? async () => {
          if (adapter.del) {
            await adapter.del(id);
            return;
          }
          const existing = await sbGetById(adapter.table, id);
          if (!existing) return;
          requireSchoolAccess(getRecordSchoolId(existing));
          await sbDeleteById(adapter.table, id);
        }
      : null,
    offlineCall: () => {
      const store = getStore(storeKey, defaultData);
      const existing = store.find((item) => item.id === id);
      if (!existing) return;
      requireSchoolAccess(getRecordSchoolId(existing));
      setStore(storeKey, store.filter((item) => item.id !== id));
    }
  });
}

// Fallback baseline data if API is offline
const fallbackSchools = [
  {
    school_id: '502792',
    name: 'Don Montano Central Integrated School',
    level: 'Integrated School',
    zone: 'Umingan District II',
    principal: 'Dr. Armando Villa De Guzman, School Principal III',
    contact: '09171148527',
    motto: 'Excellence in Service, Integrity in Character',
    bio: 'Leading the charge in digital transformation, curriculum innovation, learner equity, and child-friendly educational environments across Umingan District II.',
    status: 'Operational',
    address: 'Don Montano, Umingan, Pangasinan',
    grade_levels: 'Kindergarten to Grade 9, ALS',
    total_enrollment: 582,
    teaching_count: 25,
    non_teaching_count: 8,
    classrooms_count: 18,
    facilities: 'E-Classroom (DCP), Science Lab, Covered Gym, Reading Center, Gulayan sa Paaralan',
    programs: 'ALS (Elementary & JHS), Catch-up Fridays, Early Language Literacy, Reading Remediation',
    classification: 'Public Integrated School',
    special_curricular: 'Special Program in Journalism (SPJ), Science Class, Scouting'
  },
  {
    school_id: '101928',
    name: 'Umingan Central National High School',
    level: 'Secondary',
    zone: 'Cluster 1',
    principal: 'Dr. Maria Santos, Principal III',
    contact: '(075) 555-0211',
    motto: 'Nurturing 21st-Century Leaders',
    bio: 'Comprehensive secondary education with academic and TVL tracks.',
    status: 'Operational',
    address: 'Poblacion, Umingan, Pangasinan',
    grade_levels: 'Grade 7 to Grade 12',
    total_enrollment: 1420,
    teaching_count: 54,
    non_teaching_count: 10,
    classrooms_count: 38,
    facilities: 'Technical-Vocational Workshops, Chemistry Lab, Audio-Visual Center',
    programs: 'Senior High School Tracks (STEM, HUMSS, TVL-ICT)',
    classification: 'Public Secondary High School',
    special_curricular: 'Special Program in the Arts (SPA), Sports Academy'
  },
  {
    school_id: '101929',
    name: 'Flores Elementary School',
    level: 'Elementary',
    zone: 'Cluster 2',
    principal: 'Mrs. Elena Ramos, Master Teacher II / TIC',
    contact: '(075) 555-0322',
    motto: 'Every Child a Reader, Every Child a Star',
    bio: 'Serving young learners with compassionate guidance and foundational literacy programs.',
    status: 'Operational',
    address: 'Brgy. Flores, Umingan, Pangasinan',
    grade_levels: 'Kinder to Grade 6',
    total_enrollment: 340,
    teaching_count: 14,
    non_teaching_count: 2,
    classrooms_count: 12,
    facilities: 'School Garden (Gulayan sa Paaralan), Playground, Reading Corner',
    programs: 'Catch-up Fridays, Early Language Literacy',
    classification: 'Public Elementary School',
    special_curricular: 'Scouting, Math Olympiad'
  }
];

function normalizeSchool(s) {
  if (!s) return null;
  return {
    id: s.id || s.Id,
    school_id: s.schoolId || s.SchoolId || s.school_id,
    name: s.name || s.Name,
    level: s.level || s.Level || 'Elementary',
    zone: s.zone || s.Zone || 'Cluster 1',
    principal: s.principal || s.Principal || '',
    contact: s.contact || s.Contact || '',
    logo_url: s.logoUrl || s.LogoUrl || s.logo_url || '',
    cover_url: s.coverUrl || s.CoverUrl || s.cover_url || '',
    motto: s.motto || s.Motto || '',
    bio: s.bio || s.Bio || '',
    fb_page_url: s.fbPageUrl || s.FbPageUrl || s.fb_page_url || '',
    twitter_url: s.twitterUrl || s.TwitterUrl || s.twitter_url || '',
    youtube_url: s.youtubeUrl || s.YoutubeUrl || s.youtube_url || '',
    status: s.status || s.Status || 'Operational',
    address: s.address || s.Address || '',
    grade_levels: s.gradeLevels || s.GradeLevels || s.grade_levels || '',
    total_enrollment: s.totalEnrollment ?? s.TotalEnrollment ?? s.total_enrollment ?? 0,
    teaching_count: s.teachingCount ?? s.TeachingCount ?? s.teaching_count ?? 0,
    non_teaching_count: s.nonTeachingCount ?? s.NonTeachingCount ?? s.non_teaching_count ?? 0,
    classrooms_count: s.classroomsCount ?? s.ClassroomsCount ?? s.classrooms_count ?? 0,
    facilities: s.facilities || s.Facilities || '',
    programs: s.programs || s.Programs || '',
    classification: s.classification || s.Classification || 'Public Elementary',
    special_curricular: s.specialCurricular || s.SpecialCurricular || s.special_curricular || ''
  };
}

function normalizePost(p) {
  if (!p) return null;
  return {
    id: p.id || p.Id,
    school_id: p.schoolId || p.SchoolId || p.school_id,
    module_type: p.moduleType || p.ModuleType || p.module_type,
    title: p.title || p.Title,
    description: p.description || p.Description || '',
    file_url: p.fileUrl || p.FileUrl || p.file_url || '',
    created_at: p.createdAt || p.CreatedAt || p.created_at || new Date().toISOString()
  };
}

function normalizeTeacher(t) {
  if (!t) return null;
  return {
    id: t.id || t.Id,
    school_id: t.schoolId || t.SchoolId || t.school_id,
    name: t.name || t.Name,
    position: t.position || t.Position,
    major: t.major || t.Major,
    email: t.email || t.Email,
    photo_url: t.photoUrl || t.PhotoUrl || t.photo_url
  };
}

// 1. Authentication
export const apiLogin = async (email, password, expectedSchoolId = null) => {
  return withBackendFallback({
    fallbackMessage: 'Invalid administrator or school credentials.',
    apiCall: async () => {
      const res = await client.post('/auth/login', { email, password, expectedSchoolId });
      const u = res.data;
      const sid = u.schoolId || u.SchoolId || u.school_id || '';
      const normalized = {
        id: u.id,
        email: u.email,
        role: u.role,
        name: u.name,
        position: u.position || u.role,
        employeeNumber: u.employeeNumber || '',
        isVerified: u.isVerified ?? true,
        school_id: sid,
        schoolId: sid
      };
      setStoredSession({ token: u.token, user: normalized });
      return normalized;
    },
    supabaseCall: async () => {
      const normalized = await sbLogin(email, password, expectedSchoolId, defaultOfflineUsers);
      setStoredSession({ token: `sb-${normalized.id}-${normalized.schoolId || 'admin'}`, user: normalized });
      return normalized;
    },
    offlineCall: () => {
      const cleanId = email.trim().toLowerCase();
      const users = getStore('users', defaultOfflineUsers);
      const personnelList = getStore('personnel', seededData.personnel || []);

      let matchUser = null;
      let matchPerson = null;

      if (expectedSchoolId) {
        matchPerson = personnelList.find((p) => {
          const pSid = getRecordSchoolId(p);
          if (String(pSid) !== String(expectedSchoolId)) return false;
          const pEmail = resolvePersonnelEmail(p, pSid);
          const pEmp = (p.employeeNumber || p.EmployeeNumber || '').trim().toLowerCase();
          return pEmail === cleanId || (pEmp && pEmp === cleanId);
        });

        if (matchPerson) {
          const pEmail = resolvePersonnelEmail(matchPerson, expectedSchoolId);
          const u = users.find((x) => (x.email || '').toLowerCase() === pEmail && String(x.schoolId || x.school_id || '') === String(expectedSchoolId));
          const expectedPwd = u ? u.password : `deped${expectedSchoolId}`;
          if (expectedPwd === password) {
            matchUser = u || {
              id: 10000 + (matchPerson.id || 0),
              email: pEmail,
              role: 'School Personnel',
              schoolId: expectedSchoolId,
              name: matchPerson.fullName || matchPerson.FullName,
              isVerified: true
            };
          }
        }

        if (!matchUser) {
          matchUser = users.find((u) =>
            String(u.schoolId || u.school_id || '') === String(expectedSchoolId) &&
            (u.email || '').toLowerCase() === cleanId &&
            u.password === password
          );
        }

        if (!matchUser) {
          const belongsElsewhere =
            users.some((u) => (u.email || '').toLowerCase() === cleanId && String(u.schoolId || u.school_id || '') !== String(expectedSchoolId)) ||
            personnelList.some((p) => {
              const pSid = getRecordSchoolId(p);
              if (String(pSid) === String(expectedSchoolId)) return false;
              const pEmail = resolvePersonnelEmail(p, pSid);
              const pEmp = (p.employeeNumber || p.EmployeeNumber || '').trim().toLowerCase();
              return pEmail === cleanId || (pEmp && pEmp === cleanId);
            });
          if (belongsElsewhere) {
            throw new Error(`Access denied: These credentials belong to another school or administrator account and cannot sign into School ID ${expectedSchoolId}.`);
          }
          throw new Error(`Invalid credentials for School ID ${expectedSchoolId}.`);
        }
      } else {
        matchUser = users.find((u) => (u.email || '').toLowerCase() === cleanId && u.password === password);
        if (!matchUser) {
          matchPerson = personnelList.find((p) => {
            const pSid = getRecordSchoolId(p);
            const pEmail = resolvePersonnelEmail(p, pSid);
            const pEmp = (p.employeeNumber || p.EmployeeNumber || '').trim().toLowerCase();
            return pEmail === cleanId || (pEmp && pEmp === cleanId);
          });
          if (matchPerson) {
            const pSid = getRecordSchoolId(matchPerson);
            const pEmail = resolvePersonnelEmail(matchPerson, pSid);
            const u = users.find((x) => (x.email || '').toLowerCase() === pEmail && String(x.schoolId || x.school_id || '') === String(pSid));
            const expectedPwd = u ? u.password : `deped${pSid}`;
            if (expectedPwd === password) {
              matchUser = u || {
                id: 10000 + (matchPerson.id || 0),
                email: pEmail,
                role: 'School Personnel',
                schoolId: pSid,
                name: matchPerson.fullName || matchPerson.FullName,
                isVerified: true
              };
            }
          }
        } else {
          const uSid = matchUser.schoolId || matchUser.school_id || '';
          if (uSid) {
            matchPerson = personnelList.find((p) =>
              String(getRecordSchoolId(p)) === String(uSid) &&
              resolvePersonnelEmail(p, uSid) === (matchUser.email || '').toLowerCase()
            );
          }
        }

        if (!matchUser) {
          throw new Error('Invalid administrator or school credentials.');
        }
      }

      const sid = matchUser.schoolId || matchUser.school_id || '';
      const normalized = {
        id: matchUser.id,
        email: matchUser.email,
        role: matchUser.role,
        name: matchUser.name,
        position: matchPerson?.position || matchPerson?.Position || matchUser.role,
        employeeNumber: matchPerson?.employeeNumber || matchPerson?.EmployeeNumber || '',
        isVerified: true,
        school_id: sid,
        schoolId: sid
      };
      setStoredSession({ token: `offline-${matchUser.id}-${sid || 'admin'}`, user: normalized });
      return normalized;
    }
  });
};

// 2. Schools Directory
export const getSchools = async () =>
  withBackendFallback({
    apiCall: async () => (await client.get('/schools')).data.map(normalizeSchool),
    supabaseCall: async () => {
      await ensureSupabaseSeeded(defaultOfflineUsers).catch(() => {});
      const rows = await sbGetSchools();
      return (rows && rows.length > 0) ? rows.map(normalizeSchool) : null;
    },
    offlineCall: () => {
      const store = getStore('schools', seededData.schools || fallbackSchools);
      return store.map(normalizeSchool);
    }
  }).then((rows) => rows || (getStore('schools', seededData.schools || fallbackSchools)).map(normalizeSchool));

export const saveSchool = async (schoolData) => {
  const sid = schoolData.schoolId || schoolData.school_id;
  const payload = {
    schoolId: sid,
    name: schoolData.name,
    level: schoolData.level,
    zone: schoolData.zone,
    principal: schoolData.principal,
    contact: schoolData.contact,
    logoUrl: schoolData.logoUrl || schoolData.logo_url,
    coverUrl: schoolData.coverUrl || schoolData.cover_url,
    motto: schoolData.motto,
    bio: schoolData.bio,
    fbPageUrl: schoolData.fbPageUrl || schoolData.fb_page_url,
    twitterUrl: schoolData.twitterUrl || schoolData.twitter_url,
    youtubeUrl: schoolData.youtubeUrl || schoolData.youtube_url,
    status: schoolData.status || 'Operational',
    address: schoolData.address,
    gradeLevels: schoolData.gradeLevels || schoolData.grade_levels,
    totalEnrollment: parseInt(schoolData.totalEnrollment || schoolData.total_enrollment) || 0,
    teachingCount: parseInt(schoolData.teachingCount || schoolData.teaching_count) || 0,
    nonTeachingCount: parseInt(schoolData.nonTeachingCount || schoolData.non_teaching_count) || 0,
    classroomsCount: parseInt(schoolData.classroomsCount || schoolData.classrooms_count) || 0,
    facilities: schoolData.facilities,
    programs: schoolData.programs,
    classification: schoolData.classification,
    specialCurricular: schoolData.specialCurricular || schoolData.special_curricular,
    loginEmail: schoolData.loginEmail || '',
    loginPassword: schoolData.loginPassword || ''
  };
  return withBackendFallback({
    fallbackMessage: 'Failed to save school.',
    apiCall: async () => normalizeSchool((await client.post('/schools', payload)).data),
    supabaseCall: async () => {
      const actor = requireSchoolOrAdminAccess(sid);
      const saved = await sbSaveSchool(payload, isAdminRole(actor.role));
      return normalizeSchool(saved);
    },
    offlineCall: () => {
      const actor = requireSchoolOrAdminAccess(sid);
      const store = getStore('schools', seededData.schools || fallbackSchools);
      const idx = store.findIndex((s) => (s.schoolId || s.SchoolId || s.school_id) === sid);
      if (idx < 0 && !isAdminRole(actor.role)) {
        throw new Error('Only the District Superintendent can register new schools.');
      }

      const { loginEmail, loginPassword, ...schoolOnlyPayload } = payload;
      const updated = { ...(store[idx] || {}), ...schoolOnlyPayload };
      if (idx >= 0) store[idx] = updated;
      else store.push(updated);
      setStore('schools', store);

      if (isAdminRole(actor.role) && loginEmail && loginPassword) {
        const users = getStore('users', defaultOfflineUsers);
        const cleanEmail = loginEmail.trim().toLowerCase();
        const uIdx = users.findIndex((u) => (u.email || '').toLowerCase() === cleanEmail || u.schoolId === sid);
        const userRecord = {
          id: uIdx >= 0 ? users[uIdx].id : Date.now(),
          email: cleanEmail,
          password: loginPassword,
          role: 'School Head',
          schoolId: sid,
          name: payload.principal || `School Head (${sid})`,
          isVerified: true
        };
        if (uIdx >= 0) users[uIdx] = userRecord;
        else users.push(userRecord);
        setStore('users', users);
      }

      return normalizeSchool(updated);
    }
  });
};

export const deleteSchool = async (schoolId) =>
  withBackendFallback({
    fallbackMessage: 'Failed to delete school.',
    apiCall: () => client.delete(`/schools/${schoolId}`),
    supabaseCall: async () => {
      requireAdminAccess();
      await sbDeleteSchool(schoolId);
    },
    offlineCall: () => {
      requireAdminAccess();
      const store = getStore('schools', seededData.schools || fallbackSchools);
      setStore('schools', store.filter((s) => (s.schoolId || s.SchoolId || s.school_id) !== schoolId));
    }
  });

// 3. PSDS Profile & Achievements
export const getPsdsProfile = async () =>
  withBackendFallback({
    apiCall: async () => {
      const res = await client.get('/psds/profile');
      const d = res.data;
      return {
        name: d.name || d.Name,
        title: d.title || d.Title,
        bio: d.bio || d.Bio,
        achievements: d.achievements || d.Achievements,
        photoUrl: d.photoUrl || d.PhotoUrl || ''
      };
    },
    supabaseCall: async () => (await sbGetPsdsProfile()) || {
      name: 'Dr. Ruby Almonte Balignasay, PSDS',
      title: 'Public Schools District Supervisor',
      bio: 'Pioneering digital governance, educational equity, and instructional excellence across Umingan District II public institutions.',
      achievements: '🏆 National Awardee - Outstanding District Supervisor (2025)\n📜 Author of District Memo on AI & Digital Classroom Integration\n🎓 Doctor of Education in Educational Management',
      photoUrl: ''
    },
    offlineCall: () => {
      const stored = getStore('psds_profile', null);
      if (stored && !Array.isArray(stored)) return stored;
      return {
        name: 'Dr. Ruby Almonte Balignasay, PSDS',
        title: 'Public Schools District Supervisor',
        bio: 'Pioneering digital governance, educational equity, and instructional excellence across Umingan District II public institutions.',
        achievements: '🏆 National Awardee - Outstanding District Supervisor (2025)\n📜 Author of District Memo on AI & Digital Classroom Integration\n🎓 Doctor of Education in Educational Management',
        photoUrl: ''
      };
    }
  });

export const savePsdsProfile = async (profileData) =>
  withBackendFallback({
    fallbackMessage: 'Failed to save PSDS profile.',
    apiCall: async () => (await client.put('/psds/profile', profileData)).data,
    supabaseCall: async () => {
      requireAdminAccess();
      return sbSavePsdsProfile(profileData);
    },
    offlineCall: () => {
      requireAdminAccess();
      setStore('psds_profile', profileData);
      return profileData;
    }
  });

export const getPsdsAchievements = async () =>
  withBackendFallback({
    apiCall: async () => (await client.get('/psds/achievements')).data.map((a) => ({
      id: a.id || a.Id,
      category: a.category || a.Category,
      title: a.title || a.Title,
      description: a.description || a.Description,
      file_url: a.fileUrl || a.FileUrl,
      created_at: a.createdAt || a.CreatedAt
    })),
    supabaseCall: () => sbGetPsdsAchievements(),
    offlineCall: () => getStore('achievements', seededData.achievements || [])
  });

export const savePsdsAchievement = async (data) => {
  const payload = {
    districtId: 'umingan-district',
    category: data.category,
    title: data.title,
    description: data.description,
    fileUrl: data.fileUrl || data.file_url
  };
  return withBackendFallback({
    fallbackMessage: 'Failed to save achievement.',
    apiCall: async () => (await client.post('/psds/achievements', payload)).data,
    supabaseCall: async () => {
      requireAdminAccess();
      return sbSavePsdsAchievement(payload);
    },
    offlineCall: () => {
      requireAdminAccess();
      const store = getStore('achievements', seededData.achievements || []);
      const created = { ...payload, id: Date.now(), file_url: payload.fileUrl, created_at: new Date().toISOString() };
      store.unshift(created);
      setStore('achievements', store);
      return created;
    }
  });
};

export const deletePsdsAchievement = async (id) =>
  withBackendFallback({
    fallbackMessage: 'Failed to delete achievement.',
    apiCall: () => client.delete(`/psds/achievements/${id}`),
    supabaseCall: async () => {
      requireAdminAccess();
      await sbDeletePsdsAchievement(id);
    },
    offlineCall: () => {
      requireAdminAccess();
      const store = getStore('achievements', seededData.achievements || []);
      setStore('achievements', store.filter((a) => a.id !== id));
    }
  });

// 8. Documents Hub
export const getDocuments = async (schoolId, category) =>
  withBackendFallback({
    apiCall: async () => {
      const params = {};
      if (schoolId && schoolId !== 'ALL') params.schoolId = schoolId;
      if (category) params.category = category;
      const res = await client.get('/documents', { params });
      return res.data.map((d) => ({
        id: d.id || d.Id,
        school_id: d.schoolId || d.SchoolId,
        category: d.category || d.Category,
        title: d.title || d.Title,
        description: d.description || d.Description,
        file_url: d.fileUrl || d.FileUrl,
        created_at: d.createdAt || d.CreatedAt
      }));
    },
    supabaseCall: () => sbGetDocuments(schoolId, category),
    offlineCall: () => {
      const store = getStore('documents', seededData.documents || []);
      return store.filter((d) => {
        const sidMatch = !schoolId || schoolId === 'ALL' || (d.schoolId || d.school_id) === schoolId;
        const catMatch = !category || (d.category || d.Category) === category;
        return sidMatch && catMatch;
      });
    }
  });

export const saveDocument = async (data) => {
  const sid = data.school_id || data.schoolId;
  const payload = {
    districtId: 'umingan-district',
    schoolId: sid,
    category: data.category,
    title: data.title,
    description: data.description,
    fileUrl: data.fileUrl || data.file_url
  };
  return withBackendFallback({
    fallbackMessage: 'Failed to submit document.',
    apiCall: async () => (await client.post('/documents', payload)).data,
    supabaseCall: async () => {
      requireSchoolAccess(sid);
      return sbSaveDocument(payload);
    },
    offlineCall: () => {
      requireSchoolAccess(sid);
      const store = getStore('documents', seededData.documents || []);
      const created = { ...payload, id: Date.now(), school_id: sid, file_url: payload.fileUrl, created_at: new Date().toISOString() };
      store.unshift(created);
      setStore('documents', store);
      return created;
    }
  });
};

export const deleteDocument = async (id) =>
  withBackendFallback({
    fallbackMessage: 'Failed to delete document.',
    apiCall: () => client.delete(`/documents/${id}`),
    supabaseCall: async () => {
      const existing = await sbGetDocumentById(id);
      if (!existing) return;
      requireSchoolOrAdminAccess(getRecordSchoolId(existing));
      await sbDeleteDocument(id);
    },
    offlineCall: () => {
      const store = getStore('documents', seededData.documents || []);
      const existing = store.find((d) => d.id === id);
      if (!existing) return;
      requireSchoolOrAdminAccess(getRecordSchoolId(existing));
      setStore('documents', store.filter((d) => d.id !== id));
    }
  });

// 9. Posts & Feeds
export const getPosts = async (schoolId, moduleType, limit = 20) =>
  withBackendFallback({
    apiCall: async () => {
      const params = {};
      if (schoolId) params.schoolId = schoolId;
      if (moduleType) params.moduleType = moduleType;
      if (limit) params.limit = limit;
      return (await client.get('/posts', { params })).data.map(normalizePost);
    },
    supabaseCall: async () => (await sbGetPosts(schoolId, moduleType, limit)).map(normalizePost),
    offlineCall: () => {
      const store = getStore('posts', seededData.posts || []);
      let filtered = store;
      if (schoolId) filtered = filtered.filter((p) => (p.schoolId || p.school_id) === schoolId);
      if (moduleType) filtered = filtered.filter((p) => (p.moduleType || p.module_type) === moduleType);
      return filtered.slice(0, limit).map(normalizePost);
    }
  });

export const savePost = async (data) => {
  const schoolId = data.school_id || data.schoolId;
  const payload = {
    schoolId,
    moduleType: data.module_type || data.moduleType,
    title: data.title,
    description: data.description,
    fileUrl: data.file_url || data.fileUrl
  };
  return saveScopedRecord({
    storeKey: 'posts',
    defaultData: seededData.posts || [],
    putPath: `/posts/${data.id}`,
    postPath: '/posts',
    schoolId,
    id: data.id,
    payload,
    normalize: normalizePost,
    prepend: true
  });
};

export const deletePost = async (id) =>
  deleteScopedRecord({
    storeKey: 'posts',
    defaultData: seededData.posts || [],
    deletePath: `/posts/${id}`,
    id
  });

export const savePsdsPublication = async (data) => {
  const payload = {
    schoolId: 'DISTRICT',
    moduleType: 'publications',
    title: String(data.title || '').trim(),
    description: data.description || '',
    fileUrl: data.file_url || data.fileUrl || ''
  };
  return withBackendFallback({
    fallbackMessage: 'Failed to save PSDS publication.',
    apiCall: async () => {
      requireAdminAccess();
      if (data.id) {
        return normalizePost((await client.put(`/posts/${data.id}`, payload)).data);
      }
      return normalizePost((await client.post('/posts', payload)).data);
    },
    supabaseCall: async () => {
      requireAdminAccess();
      if (data.id) {
        const existing = await sbGetById('school_posts', data.id);
        if (!existing) throw new Error('Publication record not found.');
        return normalizePost(await sbSavePost(data.id, payload, getRecordSchoolId(existing) || 'DISTRICT'));
      }
      return normalizePost(await sbSavePost(null, payload, 'DISTRICT'));
    },
    offlineCall: () => {
      requireAdminAccess();
      const store = getStore('posts', seededData.posts || []);
      if (data.id) {
        const idx = store.findIndex((p) => p.id === data.id);
        if (idx < 0) throw new Error('Publication record not found.');
        const updated = { ...store[idx], ...payload, schoolId: 'DISTRICT', id: data.id };
        store[idx] = updated;
        setStore('posts', store);
        return normalizePost(updated);
      }
      const created = {
        ...payload,
        id: Date.now(),
        createdAt: new Date().toISOString()
      };
      store.unshift(created);
      setStore('posts', store);
      return normalizePost(created);
    }
  });
};

export const deletePsdsPublication = async (id) =>
  withBackendFallback({
    fallbackMessage: 'Failed to delete PSDS publication.',
    apiCall: async () => {
      requireAdminAccess();
      await client.delete(`/posts/${id}`);
    },
    supabaseCall: async () => {
      requireAdminAccess();
      await sbDeleteById('school_posts', id);
    },
    offlineCall: () => {
      requireAdminAccess();
      const store = getStore('posts', seededData.posts || []);
      setStore('posts', store.filter((p) => p.id !== id));
    }
  });

// 10. Teachers / Faculty
export const getTeachers = async (schoolId) =>
  withBackendFallback({
    apiCall: async () => (await client.get('/teachers', { params: { schoolId } })).data.map(normalizeTeacher),
    supabaseCall: async () => (await sbGetTeachers(schoolId)).map(normalizeTeacher),
    offlineCall: () => {
      const store = getStore('teachers', seededData.teachers || []);
      return store.filter((t) => !schoolId || getRecordSchoolId(t) === schoolId).map(normalizeTeacher);
    }
  });

export const saveTeacher = async (data) => {
  const schoolId = data.school_id || data.schoolId;
  const payload = {
    schoolId,
    name: data.name,
    position: data.position,
    major: data.major,
    email: data.email,
    photoUrl: data.photoUrl || data.photo_url
  };
  return withBackendFallback({
    fallbackMessage: 'Failed to add teacher.',
    apiCall: async () => normalizeTeacher((await client.post('/teachers', payload)).data),
    supabaseCall: async () => {
      requireSchoolAccess(schoolId);
      return normalizeTeacher(await sbSaveTeacher(payload, schoolId));
    },
    offlineCall: () => {
      requireSchoolAccess(schoolId);
      const store = getStore('teachers', seededData.teachers || []);
      const created = { ...payload, id: Date.now() };
      store.push(created);
      setStore('teachers', store);
      return normalizeTeacher(created);
    }
  });
};

export const deleteTeacher = async (id) =>
  deleteScopedRecord({
    storeKey: 'teachers',
    defaultData: seededData.teachers || [],
    deletePath: `/teachers/${id}`,
    id
  });

// 11. Monitoring Analytics
export const getMonitoring = async (schoolId) =>
  withBackendFallback({
    apiCall: async () => {
      const d = (await client.get(`/monitoring/${schoolId}`)).data;
      return {
        male_students: d.maleStudents ?? d.MaleStudents ?? 285,
        female_students: d.femaleStudents ?? d.FemaleStudents ?? 264,
        attendance_rate: d.attendanceRate ?? d.AttendanceRate ?? 96.8,
        academic_performance: d.academicPerformance ?? d.AcademicPerformance ?? 89.2
      };
    },
    supabaseCall: async () => (await sbGetMonitoring(schoolId)) || {
      male_students: 285,
      female_students: 264,
      attendance_rate: 96.8,
      academic_performance: 89.2
    },
    offlineCall: () => {
      const store = getStore('monitoring', {});
      if (store && store[schoolId]) return store[schoolId];
      return {
        male_students: 285,
        female_students: 264,
        attendance_rate: 96.8,
        academic_performance: 89.2
      };
    }
  });

export const saveMonitoring = async (schoolId, data) => {
  const payload = {
    schoolId,
    maleStudents: parseInt(data.male_students) || 0,
    femaleStudents: parseInt(data.female_students) || 0,
    attendanceRate: parseFloat(data.attendance_rate) || 0,
    academicPerformance: parseFloat(data.academic_performance) || 0
  };
  return withBackendFallback({
    fallbackMessage: 'Failed to update monitoring stats.',
    apiCall: async () => (await client.post('/monitoring', payload)).data,
    supabaseCall: async () => {
      requireSchoolAccess(schoolId);
      return sbSaveMonitoring(schoolId, data);
    },
    offlineCall: () => {
      requireSchoolAccess(schoolId);
      const store = getStore('monitoring', {});
      store[schoolId] = {
        male_students: payload.maleStudents,
        female_students: payload.femaleStudents,
        attendance_rate: payload.attendanceRate,
        academic_performance: payload.academicPerformance
      };
      setStore('monitoring', store);
      return store[schoolId];
    }
  });
};

// 12. Backward-compatible calls for Articles, Announcements, Events
export const getSchoolProfile = async () => {
  try {
    const res = await client.get('/school/profile');
    return res.data;
  } catch {
    return null;
  }
};

export const getArticles = async () => {
  try {
    const res = await client.get('/content/articles');
    return res.data;
  } catch {
    return [];
  }
};

export const getAnnouncements = async () => {
  try {
    const res = await client.get('/content/announcements');
    return res.data;
  } catch {
    return [];
  }
};

export const getEvents = async () => {
  try {
    const res = await client.get('/content/events');
    return res.data;
  } catch {
    return [];
  }
};

// ==========================================
// 13. PER-SCHOOL ADVANCED DATABASE MODULES
// ==========================================

function normalizePersonnel(p) {
  if (!p) return null;
  return {
    id: p.id || p.Id,
    schoolId: p.schoolId || p.SchoolId,
    itemNumber: p.itemNumber || p.ItemNumber || '',
    employeeNumber: p.employeeNumber || p.EmployeeNumber || '',
    fullName: p.fullName || p.FullName || '',
    sex: p.sex || p.Sex || 'F',
    civilStatus: p.civilStatus || p.CivilStatus || 'Single',
    dateOfBirth: p.dateOfBirth || p.DateOfBirth || '',
    tin: p.tin || p.Tin || p.TIN || '',
    gsisBpn: p.gsisBpNumber || p.GsisBpNumber || p.gsisBpn || p.GsisBpn || '',
    philHealthNumber: p.philHealthNumber || p.PhilHealthNumber || '',
    pagIbigNumber: p.pagIbigNumber || p.PagIbigNumber || '',
    residentialAddress: p.permanentAddress || p.PermanentAddress || p.residentialAddress || p.ResidentialAddress || '',
    contactNumber: p.contactNumber || p.ContactNumber || '',
    emailDepEd: p.emailAddress || p.EmailAddress || p.emailDepEd || p.EmailDepEd || '',
    emailPersonal: p.emailPersonal || p.EmailPersonal || '',
    plantillaPosition: p.position || p.Position || p.plantillaPosition || p.PlantillaPosition || '',
    salaryGrade: p.salaryGrade ?? p.SalaryGrade ?? 11,
    stepIncrement: p.step ?? p.Step ?? p.stepIncrement ?? p.StepIncrement ?? 1,
    monthlySalary: p.actualSalary ?? p.ActualSalary ?? p.monthlySalary ?? p.MonthlySalary ?? p.authorizedSalary ?? p.AuthorizedSalary ?? 0,
    employmentStatus: p.employmentStatus || p.EmploymentStatus || 'Permanent',
    dateOfOriginalAppointment: p.dateOfOriginalAppointment || p.DateOfOriginalAppointment || '',
    dateOfLastPromotion: p.dateOfLatestAppointment || p.DateOfLatestAppointment || p.dateOfLastPromotion || p.DateOfLastPromotion || '',
    firstDayOfService: p.dateOfOriginalAppointment || p.FirstDayOfService || p.firstDayOfService || '',
    civilServiceEligibility: p.civilServiceEligibility || p.CivilServiceEligibility || 'RA 1080 (LET)',
    highestEducationalAttainment: p.highestEducationalAttainment || p.HighestEducationalAttainment || 'Bachelor of Elementary Education (BEEd)',
    courseDegree: p.courseDegree || p.CourseDegree || 'Bachelor of Elementary Education',
    postGraduateDegree: p.postGraduateDegree || p.PostGraduateDegree || '',
    majorSpecialization: p.majorSpecialization || p.MajorSpecialization || 'General Education',
    teachingAssignmentGradeLevel: p.gradeAssignment || p.GradeAssignment || p.teachingAssignmentGradeLevel || p.TeachingAssignmentGradeLevel || '',
    teachingAssignmentSection: p.sectionAssignment || p.SectionAssignment || p.teachingAssignmentSection || p.TeachingAssignmentSection || '',
    teachingSubjectSpecialization: p.teachingSubjectSpecialization || p.TeachingSubjectSpecialization || p.gradeAssignment || '',
    ancillaryDesignation: p.ancillaryDesignation || p.AncillaryDesignation || '',
    department: p.department || p.Department || 'Elementary',
    personnelType: p.personnelType || p.PersonnelType || 'Teaching',
    remarks: p.remarks || p.Remarks || '',
    yearsInService: p.yearsInService || p.YearsInService || '',
    age: p.age ?? p.Age ?? 0,
    facebookName: p.facebookName || p.FacebookName || ''
  };
}

function normalizeSection(s) {
  if (!s) return null;
  return {
    id: s.id || s.Id,
    schoolId: s.schoolId || s.SchoolId,
    schoolYear: s.schoolYear || s.SchoolYear || '2026-2027',
    gradeLevel: s.gradeLevel || s.GradeLevel || '',
    sectionName: s.sectionName || s.SectionName || '',
    maleCount: s.maleCount ?? s.MaleCount ?? 0,
    femaleCount: s.femaleCount ?? s.FemaleCount ?? 0,
    totalCount: s.totalCount ?? s.TotalCount ?? 0,
    adviserTeacher: s.adviserTeacher || s.AdviserTeacher || '',
    adviserEmployeeNo: s.adviserEmployeeNo || s.AdviserEmployeeNo || '',
    roomNumber: s.roomNumber || s.RoomNumber || '',
    curriculumTrack: s.curriculumTrack || s.CurriculumTrack || 'Standard Curriculum'
  };
}

function normalizeEnrollmentTrend(t) {
  if (!t) return null;
  const is2223 = (t.schoolYear || '').includes('2022');
  const is2324 = (t.schoolYear || '').includes('2023');
  const is2425 = (t.schoolYear || '').includes('2024');
  const is2526 = (t.schoolYear || '').includes('2025');
  const is2627 = (t.schoolYear || '').includes('2026');

  const elemTot = t.elementaryTotal ?? (is2627 ? 414 : is2526 ? 437 : is2425 ? 438 : is2324 ? 455 : 463);
  const jhsTot = t.jhsTotal ?? (is2627 ? 135 : is2526 ? 85 : is2425 ? 40 : 0);
  const alsTot = t.alsTotal ?? t.alsCount ?? 0;
  const grandTot = t.grandTotal ?? t.totalCount ?? (elemTot + jhsTot + alsTot);
  const growth = t.growthRate ?? (is2627 ? 11.49 : is2526 ? 9.21 : is2425 ? 5.05 : is2324 ? -1.73 : 0);

  return {
    id: t.id || t.Id,
    schoolId: t.schoolId || t.SchoolId,
    schoolYear: t.schoolYear || t.SchoolYear,
    elementaryMale: t.elementaryMale ?? (is2627 ? 218 : is2526 ? 229 : is2425 ? 233 : is2324 ? 254 : 261),
    elementaryFemale: t.elementaryFemale ?? (is2627 ? 196 : is2526 ? 208 : is2425 ? 205 : is2324 ? 201 : 202),
    elementaryTotal: elemTot,
    jhsMale: t.jhsMale ?? (is2627 ? 67 : is2526 ? 47 : is2425 ? 20 : 0),
    jhsFemale: t.jhsFemale ?? (is2627 ? 68 : is2526 ? 38 : is2425 ? 20 : 0),
    jhsTotal: jhsTot,
    alsMale: t.alsMale ?? (is2627 ? 18 : is2526 ? 9 : is2425 ? 28 : is2324 ? 80 : 0),
    alsFemale: t.alsFemale ?? (is2627 ? 15 : is2526 ? 7 : is2425 ? 22 : is2324 ? 67 : 0),
    alsTotal: alsTot,
    grandTotal: grandTot,
    growthRate: growth,
    remarks: t.remarks || t.notes || t.Remarks || t.Notes || ''
  };
}

function normalizeMovement(m) {
  if (!m) return null;
  return {
    id: m.id || m.Id,
    schoolId: m.schoolId || m.SchoolId,
    employeeNumber: m.employeeNumber || m.EmployeeNumber || 'DEPED-HR',
    fullName: m.fullName || m.FullName || m.employeeName || m.EmployeeName || '',
    movementType: m.movementType || m.MovementType || '',
    previousPosition: m.previousPosition || m.PreviousPosition || m.position || m.Position || '',
    newPositionOrStation: m.newPositionOrStation || m.NewPositionOrStation || m.newStation || m.NewStation || 'N/A',
    effectiveDate: m.effectiveDate || m.EffectiveDate || m.effectivityDate || m.EffectivityDate || '',
    reasonOrAuthority: m.reasonOrAuthority || m.ReasonOrAuthority || m.remarks || m.Remarks || 'Official DepEd Reassignment',
    schoolYear: m.schoolYear || m.SchoolYear || '2026-2027'
  };
}

export const getSchoolPersonnel = async (schoolId, filters = {}) =>
  withBackendFallback({
    apiCall: async () => (await client.get(`/schools/${schoolId}/personnel`, { params: filters })).data.map(normalizePersonnel),
    supabaseCall: async () => (await sbGetPersonnel(schoolId)).map(normalizePersonnel),
    offlineCall: () => {
      const store = getStore('personnel', seededData.personnel || []);
      return store.filter((p) => getRecordSchoolId(p) === schoolId).map(normalizePersonnel);
    }
  });

export const saveSchoolPersonnel = async (schoolId, data) => {
  const payload = {
    schoolId,
    itemNumber: data.itemNumber || '',
    employeeNumber: data.employeeNumber || '',
    fullName: data.fullName || '',
    sex: data.sex || 'F',
    civilStatus: data.civilStatus || 'Single',
    dateOfBirth: data.dateOfBirth || '',
    tin: data.tin || '',
    gsisBpn: data.gsisBpn || '',
    philHealthNumber: data.philHealthNumber || '',
    pagIbigNumber: data.pagIbigNumber || '',
    residentialAddress: data.residentialAddress || '',
    contactNumber: data.contactNumber || '',
    emailDepEd: data.emailDepEd || '',
    emailPersonal: data.emailPersonal || '',
    plantillaPosition: data.plantillaPosition || '',
    position: data.plantillaPosition || '',
    salaryGrade: parseInt(data.salaryGrade) || 11,
    stepIncrement: parseInt(data.stepIncrement) || 1,
    step: parseInt(data.stepIncrement) || 1,
    monthlySalary: parseFloat(data.monthlySalary) || 0,
    actualSalary: parseFloat(data.monthlySalary) || 0,
    employmentStatus: data.employmentStatus || 'Permanent',
    dateOfOriginalAppointment: data.dateOfOriginalAppointment || '',
    dateOfLastPromotion: data.dateOfLastPromotion || '',
    firstDayOfService: data.firstDayOfService || '',
    civilServiceEligibility: data.civilServiceEligibility || '',
    highestEducationalAttainment: data.highestEducationalAttainment || '',
    courseDegree: data.courseDegree || '',
    postGraduateDegree: data.postGraduateDegree || '',
    majorSpecialization: data.majorSpecialization || '',
    teachingAssignmentGradeLevel: data.teachingAssignmentGradeLevel || '',
    gradeAssignment: data.teachingAssignmentGradeLevel || '',
    teachingAssignmentSection: data.teachingAssignmentSection || '',
    sectionAssignment: data.teachingAssignmentSection || '',
    teachingSubjectSpecialization: data.teachingSubjectSpecialization || '',
    ancillaryDesignation: data.ancillaryDesignation || '',
    department: data.department || 'Elementary',
    personnelType: data.personnelType || 'Teaching',
    remarks: data.remarks || '',
    loginPassword: data.loginPassword || ''
  };
  const saved = await saveScopedRecord({
    storeKey: 'personnel',
    defaultData: seededData.personnel || [],
    putPath: `/personnel/${data.id}`,
    postPath: `/schools/${schoolId}/personnel`,
    schoolId,
    id: data.id,
    payload,
    normalize: normalizePersonnel
  });
  // Keep offline store login credential synced when backend is unreachable
  if (saved) {
    syncOfflinePersonnelUser({ ...payload, id: saved.id, schoolId }, data.loginPassword || '');
  }
  return saved;
};

export const deleteSchoolPersonnel = async (id) => {
  const store = getStore('personnel', seededData.personnel || []);
  const target = store.find((p) => p.id === id);
  await deleteScopedRecord({
    storeKey: 'personnel',
    defaultData: seededData.personnel || [],
    deletePath: `/personnel/${id}`,
    id
  });
  if (target) {
    const sid = getRecordSchoolId(target);
    const email = resolvePersonnelEmail(target, sid);
    const users = getStore('users', defaultOfflineUsers);
    setStore('users', users.filter((u) => !(u.role === 'School Personnel' && String(u.schoolId || u.school_id) === String(sid) && (u.email || '').toLowerCase() === email)));
  }
};

export const getSchoolStaffAccounts = async (schoolId) =>
  withBackendFallback({
    fallbackMessage: 'Failed to fetch staff accounts.',
    apiCall: async () => (await client.get(`/schools/${schoolId}/staff-accounts`)).data,
    supabaseCall: async () => {
      requireSchoolAccess(schoolId);
      return sbGetStaffAccounts(schoolId);
    },
    offlineCall: () => {
      requireSchoolAccess(schoolId);
      const staff = getStore('personnel', seededData.personnel || []).filter((p) => String(getRecordSchoolId(p)) === String(schoolId));
      const users = getStore('users', defaultOfflineUsers).filter((u) => String(u.schoolId || u.school_id || '') === String(schoolId));
      const defaultPassword = `deped${schoolId}`;
      return staff.map((p) => {
        const loginEmail = resolvePersonnelEmail(p, schoolId);
        const matched = users.find((u) => (u.email || '').toLowerCase() === loginEmail);
        return {
          personnelId: p.id,
          schoolId,
          fullName: p.fullName || p.FullName,
          employeeNumber: p.employeeNumber || p.EmployeeNumber || '',
          position: p.position || p.Position || 'Teacher I',
          department: p.department || p.Department || 'Elementary',
          loginEmail,
          defaultPassword,
          hasCustomPassword: Boolean(matched && matched.password !== defaultPassword)
        };
      });
    }
  });

export const updateStaffPassword = async (schoolId, personnelId, password) =>
  withBackendFallback({
    fallbackMessage: 'Failed to update staff password.',
    apiCall: async () => (await client.put(`/schools/${schoolId}/staff-accounts/${personnelId}/password`, { password })).data,
    supabaseCall: async () => {
      requireSchoolAccess(schoolId);
      if (!password || password.trim().length < 4) {
        throw new Error('Password must be at least 4 characters long.');
      }
      return sbUpdateStaffPassword(schoolId, personnelId, password);
    },
    offlineCall: () => {
      requireSchoolAccess(schoolId);
      if (!password || password.trim().length < 4) {
        throw new Error('Password must be at least 4 characters long.');
      }
      const staff = getStore('personnel', seededData.personnel || []).find((p) => p.id === personnelId && String(getRecordSchoolId(p)) === String(schoolId));
      if (!staff) throw new Error('Personnel not found in this school.');
      syncOfflinePersonnelUser(staff, password.trim());
      return { message: `Login password updated for ${staff.fullName || staff.FullName}.`, loginEmail: resolvePersonnelEmail(staff, schoolId) };
    }
  });

export const getSchoolSections = async (schoolId, schoolYear) =>
  withBackendFallback({
    apiCall: async () => (await client.get(`/schools/${schoolId}/sections`, { params: { schoolYear } })).data.map(normalizeSection),
    supabaseCall: async () => (await sbGetSections(schoolId)).map(normalizeSection),
    offlineCall: () => {
      const store = getStore('sections', seededData.sections || []);
      return store.filter((s) => getRecordSchoolId(s) === schoolId).map(normalizeSection);
    }
  });

export const getSchoolEnrollmentTrends = async (schoolId) =>
  withBackendFallback({
    apiCall: async () => (await client.get(`/schools/${schoolId}/enrollment-trends`)).data.map(normalizeEnrollmentTrend),
    supabaseCall: async () => (await sbGetTrends(schoolId)).map(normalizeEnrollmentTrend),
    offlineCall: () => {
      const store = getStore('trends', seededData.trends || []);
      return store.filter((t) => getRecordSchoolId(t) === schoolId).map(normalizeEnrollmentTrend);
    }
  });

export const getSchoolMovements = async (schoolId) =>
  withBackendFallback({
    apiCall: async () => (await client.get(`/schools/${schoolId}/movements`)).data.map(normalizeMovement),
    supabaseCall: async () => (await sbGetMovements(schoolId)).map(normalizeMovement),
    offlineCall: () => {
      const store = getStore('movements', seededData.movements || []);
      return store.filter((m) => getRecordSchoolId(m) === schoolId).map(normalizeMovement);
    }
  });

// ==========================================
// 14. ADVANCED SCHOOL DATABASE SYSTEM CLIENTS
// ==========================================

function normalizeLearner(l) {
  if (!l) return null;
  return {
    id: l.id || l.Id,
    schoolId: l.schoolId || l.SchoolId,
    lrn: l.lrn || l.LRN || '',
    fullName: l.fullName || l.FullName || '',
    lastName: l.lastName || l.LastName || '',
    firstName: l.firstName || l.FirstName || '',
    middleName: l.middleName || l.MiddleName || '',
    sex: l.sex || l.Sex || 'Male',
    birthDate: l.birthDate || l.BirthDate || '',
    age: l.age ?? l.Age ?? 0,
    gradeLevel: l.gradeLevel || l.GradeLevel || 'Grade 1',
    section: l.section || l.Section || '',
    adviser: l.adviser || l.Adviser || '',
    guardianName: l.guardianName || l.GuardianName || '',
    guardianContact: l.guardianContact || l.GuardianContact || '',
    address: l.address || l.Address || '',
    is4PsBeneficiary: l.is4PsBeneficiary ?? l.Is4PsBeneficiary ?? false,
    nutritionalStatus: l.nutritionalStatus || l.NutritionalStatus || 'Normal',
    enrollmentStatus: l.enrollmentStatus || l.EnrollmentStatus || 'Enrolled',
    schoolYear: l.schoolYear || l.SchoolYear || 'SY 2026-2027'
  };
}

function normalizeInventory(i) {
  if (!i) return null;
  return {
    id: i.id || i.Id,
    schoolId: i.schoolId || i.SchoolId,
    propertyNumber: i.propertyNumber || i.PropertyNumber || '',
    itemName: i.itemName || i.ItemName || '',
    category: i.category || i.Category || 'DCP IT Package / Computer',
    quantity: i.quantity ?? i.Quantity ?? 1,
    unit: i.unit || i.Unit || 'Units',
    condition: i.condition || i.Condition || 'Serviceable',
    location: i.location || i.Location || 'E-Classroom',
    sourceOfFund: i.sourceOfFund || i.SourceOfFund || 'DepEd Central DCP',
    dateAcquired: i.dateAcquired || i.DateAcquired || '',
    estimatedValue: i.estimatedValue ?? i.EstimatedValue ?? 0,
    custodianPerson: i.custodianPerson || i.CustodianPerson || ''
  };
}

function normalizeMooe(m) {
  if (!m) return null;
  return {
    id: m.id || m.Id,
    schoolId: m.schoolId || m.SchoolId,
    monthPeriod: m.monthPeriod || m.MonthPeriod || '',
    activityTitle: m.activityTitle || m.ActivityTitle || '',
    category: m.category || m.Category || 'Utilities',
    amountAllocated: m.amountAllocated ?? m.AmountAllocated ?? 0,
    amountDisbursed: m.amountDisbursed ?? m.AmountDisbursed ?? 0,
    disbursementDate: m.disbursementDate || m.DisbursementDate || '',
    voucherNumber: m.voucherNumber || m.VoucherNumber || '',
    liquidationStatus: m.liquidationStatus || m.LiquidationStatus || 'Liquidated',
    remarks: m.remarks || m.Remarks || ''
  };
}

function normalizeHealth(h) {
  if (!h) return null;
  return {
    id: h.id || h.Id,
    schoolId: h.schoolId || h.SchoolId,
    schoolYear: h.schoolYear || h.SchoolYear || 'SY 2026-2027',
    baselinePeriod: h.baselinePeriod || h.BaselinePeriod || 'Beginning of School Year (BoSY)',
    totalWeighed: h.totalWeighed ?? h.TotalWeighed ?? 0,
    normalCount: h.normalCount ?? h.NormalCount ?? 0,
    wastedCount: h.wastedCount ?? h.WastedCount ?? 0,
    severelyWastedCount: h.severelyWastedCount ?? h.SeverelyWastedCount ?? 0,
    overweightCount: h.overweightCount ?? h.OverweightCount ?? 0,
    sbfpBeneficiaries: h.sbfpBeneficiaries ?? h.SbfpBeneficiaries ?? 0,
    dewormedCount: h.dewormedCount ?? h.DewormedCount ?? 0,
    fourPsCount: h.fourPsCount ?? h.FourPsCount ?? 0,
    washFacilitiesStatus: h.washFacilitiesStatus || h.WashFacilitiesStatus || 'Complete WASH facilities',
    schoolNurseOrCoordinator: h.schoolNurseOrCoordinator || h.SchoolNurseOrCoordinator || ''
  };
}

// Learners API
export const getSchoolLearners = async (schoolId, params = {}) =>
  withBackendFallback({
    apiCall: async () => (await client.get(`/schools/${schoolId}/learners`, { params })).data.map(normalizeLearner),
    supabaseCall: async () => (await sbGetLearners(schoolId)).map(normalizeLearner),
    offlineCall: () => {
      const store = getStore('learners', seededData.learners || []);
      return store.filter((l) => getRecordSchoolId(l) === schoolId).map(normalizeLearner);
    }
  });

export const saveSchoolLearner = async (schoolId, data) =>
  saveScopedRecord({
    storeKey: 'learners',
    defaultData: seededData.learners || [],
    putPath: `/learners/${data.id}`,
    postPath: `/schools/${schoolId}/learners`,
    schoolId,
    id: data.id,
    payload: {
      schoolId,
      lrn: data.lrn || '',
      fullName: data.fullName || '',
      lastName: data.lastName || '',
      firstName: data.firstName || '',
      middleName: data.middleName || '',
      sex: data.sex || 'Male',
      birthDate: data.birthDate || '',
      age: parseInt(data.age) || 0,
      gradeLevel: data.gradeLevel || 'Grade 1',
      section: data.section || '',
      adviser: data.adviser || '',
      guardianName: data.guardianName || '',
      guardianContact: data.guardianContact || '',
      address: data.address || '',
      is4PsBeneficiary: Boolean(data.is4PsBeneficiary),
      nutritionalStatus: data.nutritionalStatus || 'Normal',
      enrollmentStatus: data.enrollmentStatus || 'Enrolled',
      schoolYear: data.schoolYear || 'SY 2026-2027'
    },
    normalize: normalizeLearner
  });

export const deleteSchoolLearner = async (id) =>
  deleteScopedRecord({
    storeKey: 'learners',
    defaultData: seededData.learners || [],
    deletePath: `/learners/${id}`,
    id
  });

// Class Sections API
export const saveSchoolSection = async (schoolId, data) =>
  saveScopedRecord({
    storeKey: 'sections',
    defaultData: seededData.sections || [],
    putPath: `/sections/${data.id}`,
    postPath: `/schools/${schoolId}/sections`,
    schoolId,
    id: data.id,
    payload: {
      schoolId,
      schoolYear: data.schoolYear || 'SY 2026-2027',
      gradeLevel: data.gradeLevel || 'Grade 1',
      sectionName: data.sectionName || '',
      maleCount: parseInt(data.maleCount) || 0,
      femaleCount: parseInt(data.femaleCount) || 0,
      totalCount: (parseInt(data.maleCount) || 0) + (parseInt(data.femaleCount) || 0),
      adviserTeacher: data.adviserTeacher || ''
    },
    normalize: normalizeSection
  });

export const deleteSchoolSection = async (id) =>
  deleteScopedRecord({
    storeKey: 'sections',
    defaultData: seededData.sections || [],
    deletePath: `/sections/${id}`,
    id
  });

// Inventory API
export const getSchoolInventory = async (schoolId, params = {}) =>
  withBackendFallback({
    apiCall: async () => (await client.get(`/schools/${schoolId}/inventory`, { params })).data.map(normalizeInventory),
    supabaseCall: async () => (await sbGetInventory(schoolId)).map(normalizeInventory),
    offlineCall: () => {
      const store = getStore('inventory', seededData.inventory || []);
      return store.filter((i) => getRecordSchoolId(i) === schoolId).map(normalizeInventory);
    }
  });

export const saveSchoolInventory = async (schoolId, data) =>
  saveScopedRecord({
    storeKey: 'inventory',
    defaultData: seededData.inventory || [],
    putPath: `/inventory/${data.id}`,
    postPath: `/schools/${schoolId}/inventory`,
    schoolId,
    id: data.id,
    payload: {
      schoolId,
      propertyNumber: data.propertyNumber || '',
      itemName: data.itemName || '',
      category: data.category || 'DCP IT Package / Computer',
      quantity: parseInt(data.quantity) || 1,
      unit: data.unit || 'Units',
      condition: data.condition || 'Serviceable',
      location: data.location || 'E-Classroom',
      sourceOfFund: data.sourceOfFund || 'DepEd Central DCP',
      dateAcquired: data.dateAcquired || '',
      estimatedValue: parseFloat(data.estimatedValue) || 0,
      custodianPerson: data.custodianPerson || ''
    },
    normalize: normalizeInventory
  });

export const deleteSchoolInventory = async (id) =>
  deleteScopedRecord({
    storeKey: 'inventory',
    defaultData: seededData.inventory || [],
    deletePath: `/inventory/${id}`,
    id
  });

// MOOE Disbursals API
export const getSchoolMooe = async (schoolId) =>
  withBackendFallback({
    apiCall: async () => (await client.get(`/schools/${schoolId}/mooe`)).data.map(normalizeMooe),
    supabaseCall: async () => (await sbGetMooe(schoolId)).map(normalizeMooe),
    offlineCall: () => {
      const store = getStore('mooe', seededData.mooe || []);
      return store.filter((m) => getRecordSchoolId(m) === schoolId).map(normalizeMooe);
    }
  });

export const saveSchoolMooe = async (schoolId, data) =>
  saveScopedRecord({
    storeKey: 'mooe',
    defaultData: seededData.mooe || [],
    putPath: `/mooe/${data.id}`,
    postPath: `/schools/${schoolId}/mooe`,
    schoolId,
    id: data.id,
    payload: {
      schoolId,
      monthPeriod: data.monthPeriod || '',
      activityTitle: data.activityTitle || '',
      category: data.category || 'Utilities',
      amountAllocated: parseFloat(data.amountAllocated) || 0,
      amountDisbursed: parseFloat(data.amountDisbursed) || 0,
      disbursementDate: data.disbursementDate || '',
      voucherNumber: data.voucherNumber || '',
      liquidationStatus: data.liquidationStatus || 'Liquidated',
      remarks: data.remarks || ''
    },
    normalize: normalizeMooe
  });

export const deleteSchoolMooe = async (id) =>
  deleteScopedRecord({
    storeKey: 'mooe',
    defaultData: seededData.mooe || [],
    deletePath: `/mooe/${id}`,
    id
  });

// Health & Nutrition API
export const getSchoolHealth = async (schoolId) =>
  withBackendFallback({
    apiCall: async () => (await client.get(`/schools/${schoolId}/health`)).data.map(normalizeHealth),
    supabaseCall: async () => (await sbGetHealth(schoolId)).map(normalizeHealth),
    offlineCall: () => {
      const store = getStore('health', seededData.health || []);
      return store.filter((h) => getRecordSchoolId(h) === schoolId).map(normalizeHealth);
    }
  });

export const saveSchoolHealth = async (schoolId, data) =>
  saveScopedRecord({
    storeKey: 'health',
    defaultData: seededData.health || [],
    putPath: `/health/${data.id}`,
    postPath: `/schools/${schoolId}/health`,
    schoolId,
    id: data.id,
    payload: {
      schoolId,
      schoolYear: data.schoolYear || 'SY 2026-2027',
      baselinePeriod: data.baselinePeriod || 'Beginning of School Year (BoSY)',
      totalWeighed: parseInt(data.totalWeighed) || 0,
      normalCount: parseInt(data.normalCount) || 0,
      wastedCount: parseInt(data.wastedCount) || 0,
      severelyWastedCount: parseInt(data.severelyWastedCount) || 0,
      overweightCount: parseInt(data.overweightCount) || 0,
      sbfpBeneficiaries: parseInt(data.sbfpBeneficiaries) || 0,
      dewormedCount: parseInt(data.dewormedCount) || 0,
      fourPsCount: parseInt(data.fourPsCount) || 0,
      washFacilitiesStatus: data.washFacilitiesStatus || 'Complete WASH facilities',
      schoolNurseOrCoordinator: data.schoolNurseOrCoordinator || ''
    },
    normalize: normalizeHealth
  });

export const deleteSchoolHealth = async (id) =>
  deleteScopedRecord({
    storeKey: 'health',
    defaultData: seededData.health || [],
    deletePath: `/health/${id}`,
    id
  });

// Trends and Movements CRUD
export const saveSchoolTrend = async (schoolId, data) =>
  saveScopedRecord({
    storeKey: 'trends',
    defaultData: seededData.trends || [],
    putPath: `/enrollment-trends/${data.id}`,
    postPath: `/schools/${schoolId}/enrollment-trends`,
    schoolId,
    id: data.id,
    payload: {
      schoolId,
      schoolYear: data.schoolYear || '',
      maleCount: parseInt(data.maleCount) || 0,
      femaleCount: parseInt(data.femaleCount) || 0,
      totalCount: parseInt(data.totalCount) || 0,
      alsCount: parseInt(data.alsCount) || 0,
      notes: data.notes || data.remarks || ''
    },
    normalize: normalizeEnrollmentTrend
  });

export const deleteSchoolTrend = async (id) =>
  deleteScopedRecord({
    storeKey: 'trends',
    defaultData: seededData.trends || [],
    deletePath: `/enrollment-trends/${id}`,
    id
  });

export const saveSchoolMovement = async (schoolId, data) =>
  saveScopedRecord({
    storeKey: 'movements',
    defaultData: seededData.movements || [],
    putPath: `/movements/${data.id}`,
    postPath: `/schools/${schoolId}/movements`,
    schoolId,
    id: data.id,
    payload: {
      schoolId,
      employeeName: data.employeeName || data.fullName || '',
      position: data.position || data.previousPosition || '',
      movementType: data.movementType || 'TRANSFERRED',
      newStation: data.newStation || data.newPositionOrStation || '',
      effectivityDate: data.effectivityDate || data.effectiveDate || '',
      remarks: data.remarks || data.reasonOrAuthority || ''
    },
    normalize: normalizeMovement
  });

export const deleteSchoolMovement = async (id) =>
  deleteScopedRecord({
    storeKey: 'movements',
    defaultData: seededData.movements || [],
    deletePath: `/movements/${id}`,
    id
  });

// 14. School Database Filing System & Photo Vault API
function normalizeSchoolFile(f) {
  if (!f) return null;
  return {
    id: f.id || f.Id,
    schoolId: f.schoolId || f.SchoolId,
    category: f.category || f.Category || 'Photo Documentation',
    title: f.title || f.Title || '',
    description: f.description || f.Description || '',
    schoolYear: f.schoolYear || f.SchoolYear || 'SY 2026-2027',
    activityDate: f.activityDate || f.ActivityDate || '',
    fileUrl: f.fileUrl || f.FileUrl || '',
    fileName: f.fileName || f.FileName || '',
    fileType: f.fileType || f.FileType || 'image',
    fileSize: f.fileSize || f.FileSize || '',
    tags: f.tags || f.Tags || '',
    referenceNumber: f.referenceNumber || f.ReferenceNumber || '',
    amount: f.amount ?? f.Amount ?? null,
    custodianOrUploader: f.custodianOrUploader || f.CustodianOrUploader || '',
    createdAt: f.createdAt || f.CreatedAt || new Date().toISOString()
  };
}

export const getSchoolFiles = async (schoolId, params = {}) => {
  const list = await withBackendFallback({
    apiCall: async () => (await client.get(`/schools/${schoolId}/files`, { params })).data.map(normalizeSchoolFile),
    supabaseCall: async () => (await sbGetFiles(schoolId)).map(normalizeSchoolFile),
    offlineCall: () => {
      const store = getStore('files', seededData.files || []);
      return store.filter((f) => getRecordSchoolId(f) === schoolId).map(normalizeSchoolFile);
    }
  });
  return (list || []).filter((f) => !String(f.category || '').startsWith('__SYS_'));
};

export const getAllDistrictGalleryFiles = async (category = 'Photo Documentation') => {
  const list = await withBackendFallback({
    apiCall: async () => (await client.get('/school-files', { params: { category } })).data.map(normalizeSchoolFile),
    supabaseCall: async () => (await sbGetAllFiles(category)).map(normalizeSchoolFile),
    offlineCall: () => {
      const store = getStore('files', seededData.files || []);
      return store
        .filter((f) => !category || category === 'ALL' || (f.category || f.Category) === category)
        .map(normalizeSchoolFile);
    }
  });
  return (list || []).filter((f) => !String(f.category || '').startsWith('__SYS_'));
};

export const saveSchoolFile = async (schoolId, data) =>
  saveScopedRecord({
    storeKey: 'files',
    defaultData: seededData.files || [],
    putPath: `/school-files/${data.id}`,
    postPath: `/schools/${schoolId}/files`,
    schoolId,
    id: data.id,
    payload: {
      schoolId,
      category: data.category || 'Photo Documentation',
      title: data.title || '',
      description: data.description || '',
      schoolYear: data.schoolYear || 'SY 2026-2027',
      activityDate: data.activityDate || new Date().toISOString().substring(0, 10),
      fileUrl: data.fileUrl || '',
      fileName: data.fileName || '',
      fileType: data.fileType || 'image',
      fileSize: data.fileSize || '',
      tags: data.tags || '',
      referenceNumber: data.referenceNumber || '',
      amount: data.amount !== undefined && data.amount !== '' && data.amount !== null ? parseFloat(data.amount) : null,
      custodianOrUploader: data.custodianOrUploader || ''
    },
    normalize: normalizeSchoolFile,
    prepend: true
  });

export const deleteSchoolFile = async (id) =>
  deleteScopedRecord({
    storeKey: 'files',
    defaultData: seededData.files || [],
    deletePath: `/school-files/${id}`,
    id
  });

// ==========================================
// 15. DEPED SERVICE RECORD SYSTEM API (CSC FORM 211)
// ==========================================

function normalizeServiceRecordEntry(e) {
  if (!e) return null;
  return {
    id: e.id || e.Id,
    serviceRecordId: e.serviceRecordId || e.ServiceRecordId,
    schoolId: e.schoolId || e.SchoolId || '',
    sortOrder: e.sortOrder ?? e.SortOrder ?? 1,
    dateFrom: e.dateFrom || e.DateFrom || '',
    dateTo: e.dateTo || e.DateTo || '',
    designation: e.designation || e.Designation || '',
    status: e.status || e.Status || '',
    salary: e.salary !== undefined && e.salary !== null ? String(e.salary) : (e.Salary !== undefined && e.Salary !== null ? String(e.Salary) : ''),
    officeEntityDiv: e.officeEntityDiv || e.OfficeEntityDiv || '',
    leaveAbsWop: e.leaveAbsWop || e.LeaveAbsWop || 'None',
    separationDate: e.separationDate || e.SeparationDate || 'None',
    separationCause: e.separationCause || e.SeparationCause || 'None',
    remarks: e.remarks || e.Remarks || ''
  };
}

function normalizeServiceRecord(r) {
  if (!r) return null;
  const rawEntries = r.entries || r.Entries || [];
  return {
    id: r.id || r.Id,
    schoolId: r.schoolId || r.SchoolId || '',
    personnelId: r.personnelId ?? r.PersonnelId ?? null,
    employeeName: r.employeeName || r.EmployeeName || '',
    maidenName: r.maidenName || r.MaidenName || '',
    birthDate: r.birthDate || r.BirthDate || '',
    birthPlace: r.birthPlace || r.BirthPlace || '',
    firstDayOfService: r.firstDayOfService || r.FirstDayOfService || '',
    tin: r.tin || r.Tin || '',
    gsisBpNumber: r.gsisBpNumber || r.GsisBpNumber || '',
    employeeNumber: r.employeeNumber || r.EmployeeNumber || '',
    certifiedCorrectName: r.certifiedCorrectName || r.CertifiedCorrectName || '',
    certifiedCorrectTitle: r.certifiedCorrectTitle || r.CertifiedCorrectTitle || '',
    certifiedByName: r.certifiedByName || r.CertifiedByName || '',
    certifiedByTitle: r.certifiedByTitle || r.CertifiedByTitle || '',
    notedByName: r.notedByName || r.NotedByName || '',
    notedByTitle: r.notedByTitle || r.NotedByTitle || '',
    updatedAt: r.updatedAt || r.UpdatedAt || new Date().toISOString(),
    entries: rawEntries
      .map(normalizeServiceRecordEntry)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || (a.id || 0) - (b.id || 0))
  };
}

export const getSchoolServiceRecords = async (schoolId) =>
  withBackendFallback({
    apiCall: async () => (await client.get(`/schools/${schoolId}/service-records`)).data.map(normalizeServiceRecord),
    supabaseCall: async () => (await sbGetServiceRecords(schoolId)).map(normalizeServiceRecord),
    offlineCall: () => {
      const store = getStore('serviceRecords', seededData.serviceRecords || []);
      return store
        .filter((r) => String(getRecordSchoolId(r)) === String(schoolId))
        .map(normalizeServiceRecord)
        .sort((a, b) => (a.employeeName || '').localeCompare(b.employeeName || ''));
    }
  });

export const saveSchoolServiceRecord = async (schoolId, data) => {
  const payload = {
    schoolId,
    personnelId: data.personnelId ? parseInt(data.personnelId) : null,
    employeeName: (data.employeeName || '').trim(),
    maidenName: (data.maidenName || '').trim(),
    birthDate: (data.birthDate || '').trim(),
    birthPlace: (data.birthPlace || '').trim(),
    firstDayOfService: (data.firstDayOfService || '').trim(),
    tin: (data.tin || '').trim(),
    gsisBpNumber: (data.gsisBpNumber || '').trim(),
    employeeNumber: (data.employeeNumber || '').trim(),
    certifiedCorrectName: (data.certifiedCorrectName || '').trim(),
    certifiedCorrectTitle: (data.certifiedCorrectTitle || '').trim(),
    certifiedByName: (data.certifiedByName || '').trim(),
    certifiedByTitle: (data.certifiedByTitle || '').trim(),
    notedByName: (data.notedByName || '').trim(),
    notedByTitle: (data.notedByTitle || '').trim(),
    entries: Array.isArray(data.entries) ? data.entries.map((e, idx) => ({
      schoolId,
      sortOrder: parseInt(e.sortOrder) || idx + 1,
      dateFrom: (e.dateFrom || '').trim(),
      dateTo: (e.dateTo || '').trim(),
      designation: (e.designation || '').trim(),
      status: (e.status || '').trim(),
      salary: e.salary !== undefined && e.salary !== null ? String(e.salary).trim() : '',
      officeEntityDiv: (e.officeEntityDiv || '').trim(),
      leaveAbsWop: (e.leaveAbsWop || 'None').trim(),
      separationDate: (e.separationDate || 'None').trim(),
      separationCause: (e.separationCause || 'None').trim(),
      remarks: (e.remarks || '').trim()
    })) : []
  };

  return withBackendFallback({
    fallbackMessage: 'Failed to save service record.',
    apiCall: async () => {
      if (data.id) {
        return normalizeServiceRecord((await client.put(`/service-records/${data.id}`, payload)).data);
      }
      return normalizeServiceRecord((await client.post(`/schools/${schoolId}/service-records`, payload)).data);
    },
    supabaseCall: async () => {
      if (data.id) {
        const existing = await sbGetById('service_records', data.id);
        if (!existing) throw new Error('Service record not found.');
        const existingSchoolId = getRecordSchoolId(existing);
        requireSchoolAccess(existingSchoolId);
        return normalizeServiceRecord(await sbSaveServiceRecord(existingSchoolId, { ...payload, id: data.id }));
      }
      requireSchoolAccess(schoolId);
      return normalizeServiceRecord(await sbSaveServiceRecord(schoolId, payload));
    },
    offlineCall: () => {
      const store = getStore('serviceRecords', seededData.serviceRecords || []);
      if (data.id) {
        const idx = store.findIndex((r) => r.id === data.id);
        if (idx < 0) throw new Error('Service record not found.');
        const existingSchoolId = getRecordSchoolId(store[idx]);
        requireSchoolAccess(existingSchoolId);
        const updated = {
          ...store[idx],
          ...payload,
          schoolId: existingSchoolId,
          id: data.id,
          updatedAt: new Date().toISOString(),
          entries: store[idx].entries || payload.entries || []
        };
        store[idx] = updated;
        setStore('serviceRecords', store);
        return normalizeServiceRecord(updated);
      } else {
        requireSchoolAccess(schoolId);
        const newId = Date.now();
        const created = {
          ...payload,
          id: newId,
          schoolId,
          updatedAt: new Date().toISOString(),
          entries: (payload.entries || []).map((e, i) => ({
            ...e,
            id: newId + i + 1,
            serviceRecordId: newId,
            schoolId
          }))
        };
        store.push(created);
        setStore('serviceRecords', store);
        return normalizeServiceRecord(created);
      }
    }
  });
};

export const deleteSchoolServiceRecord = async (id) =>
  deleteScopedRecord({
    storeKey: 'serviceRecords',
    defaultData: seededData.serviceRecords || [],
    deletePath: `/service-records/${id}`,
    id
  });

export const saveServiceRecordEntry = async (serviceRecordId, schoolId, entryData) => {
  const payload = {
    serviceRecordId,
    schoolId,
    sortOrder: parseInt(entryData.sortOrder) || 0,
    dateFrom: (entryData.dateFrom || '').trim(),
    dateTo: (entryData.dateTo || '').trim(),
    designation: (entryData.designation || '').trim(),
    status: (entryData.status || '').trim(),
    salary: entryData.salary !== undefined && entryData.salary !== null ? String(entryData.salary).trim() : '',
    officeEntityDiv: (entryData.officeEntityDiv || '').trim(),
    leaveAbsWop: (entryData.leaveAbsWop || 'None').trim(),
    separationDate: (entryData.separationDate || 'None').trim(),
    separationCause: (entryData.separationCause || 'None').trim(),
    remarks: (entryData.remarks || '').trim()
  };

  return withBackendFallback({
    fallbackMessage: 'Failed to save service record entry.',
    apiCall: async () => {
      if (entryData.id) {
        return normalizeServiceRecordEntry((await client.put(`/service-records/entries/${entryData.id}`, payload)).data);
      }
      return normalizeServiceRecordEntry((await client.post(`/service-records/${serviceRecordId}/entries`, payload)).data);
    },
    supabaseCall: async () => {
      const parent = await sbGetById('service_records', serviceRecordId);
      if (!parent) throw new Error('Parent service record not found.');
      const recSchoolId = getRecordSchoolId(parent);
      requireSchoolAccess(recSchoolId);
      return normalizeServiceRecordEntry(await sbSaveServiceEntry(serviceRecordId, recSchoolId, { ...payload, id: entryData.id }));
    },
    offlineCall: () => {
      const store = getStore('serviceRecords', seededData.serviceRecords || []);
      const recIdx = store.findIndex((r) => r.id === serviceRecordId);
      if (recIdx < 0) throw new Error('Parent service record not found.');
      const recSchoolId = getRecordSchoolId(store[recIdx]);
      requireSchoolAccess(recSchoolId);

      const existingEntries = Array.isArray(store[recIdx].entries) ? [...store[recIdx].entries] : [];
      if (entryData.id) {
        const eIdx = existingEntries.findIndex((e) => e.id === entryData.id);
        if (eIdx < 0) throw new Error('Service record entry not found.');
        const updatedEntry = {
          ...existingEntries[eIdx],
          ...payload,
          id: entryData.id,
          serviceRecordId,
          schoolId: recSchoolId,
          sortOrder: payload.sortOrder > 0 ? payload.sortOrder : existingEntries[eIdx].sortOrder
        };
        existingEntries[eIdx] = updatedEntry;
        store[recIdx] = { ...store[recIdx], entries: existingEntries, updatedAt: new Date().toISOString() };
        setStore('serviceRecords', store);
        return normalizeServiceRecordEntry(updatedEntry);
      } else {
        const maxOrder = existingEntries.reduce((m, e) => Math.max(m, e.sortOrder || 0), 0);
        const createdEntry = {
          ...payload,
          id: Date.now(),
          serviceRecordId,
          schoolId: recSchoolId,
          sortOrder: payload.sortOrder > 0 ? payload.sortOrder : maxOrder + 1
        };
        existingEntries.push(createdEntry);
        store[recIdx] = { ...store[recIdx], entries: existingEntries, updatedAt: new Date().toISOString() };
        setStore('serviceRecords', store);
        return normalizeServiceRecordEntry(createdEntry);
      }
    }
  });
};

export const deleteServiceRecordEntry = async (entryId) =>
  withBackendFallback({
    fallbackMessage: 'Failed to delete service record entry.',
    apiCall: () => client.delete(`/service-records/entries/${entryId}`),
    supabaseCall: async () => {
      const existing = await sbGetById('service_record_entries', entryId);
      if (!existing) return;
      requireSchoolAccess(getRecordSchoolId(existing));
      await sbDeleteById('service_record_entries', entryId);
    },
    offlineCall: () => {
      const store = getStore('serviceRecords', seededData.serviceRecords || []);
      const recIdx = store.findIndex((r) => (r.entries || []).some((e) => e.id === entryId));
      if (recIdx < 0) return;
      requireSchoolAccess(getRecordSchoolId(store[recIdx]));
      store[recIdx] = {
        ...store[recIdx],
        entries: (store[recIdx].entries || []).filter((e) => e.id !== entryId),
        updatedAt: new Date().toISOString()
      };
      setStore('serviceRecords', store);
    }
  });

// ==========================================
// 16. DEPED AUTOMATED LEAVE MANAGEMENT & CS FORM NO. 6 API
// ==========================================
export { LEAVE_SQL_MIGRATION };
export const getLeaveStorageStatus = () => ({
  mode: _activeDataMode,
  cloudBridge: isLeaveUsingCloudBridge()
});

const normalizeLeaveBalance = (b) => ({
  id: b.id,
  schoolId: getRecordSchoolId(b),
  personnelId: b.personnelId ?? b.PersonnelId ?? null,
  employeeKey: b.employeeKey || b.EmployeeKey || b.employeeName || b.EmployeeName || '',
  employeeName: b.employeeName || b.EmployeeName || b.employeeKey || '',
  position: b.position || b.Position || '',
  personnelGroup: b.personnelGroup || b.PersonnelGroup || 'Non-Teaching',
  monthlySalary: Number(b.monthlySalary ?? b.MonthlySalary ?? 0),
  vlEarned: Number(b.vlEarned ?? b.VlEarned ?? 0),
  slEarned: Number(b.slEarned ?? b.SlEarned ?? 0),
  serviceCredits: Number(b.serviceCredits ?? b.ServiceCredits ?? 0),
  wellnessQuota: Number(b.wellnessQuota ?? b.WellnessQuota ?? 5),
  splQuota: Number(b.splQuota ?? b.SplQuota ?? 3),
  forcedLeaveQuota: Number(b.forcedLeaveQuota ?? b.ForcedLeaveQuota ?? 5),
  calamityQuota: Number(b.calamityQuota ?? b.CalamityQuota ?? 5),
  asOfDate: b.asOfDate || b.AsOfDate || '',
  lastAccrualMonth: b.lastAccrualMonth || b.LastAccrualMonth || '',
  remarks: b.remarks || b.Remarks || '',
  updatedAt: b.updatedAt || b.UpdatedAt || new Date().toISOString()
});

const normalizeLeaveApplication = (a) => ({
  id: a.id,
  schoolId: getRecordSchoolId(a),
  personnelId: a.personnelId ?? a.PersonnelId ?? null,
  employeeKey: a.employeeKey || a.EmployeeKey || '',
  officeDepartment: a.officeDepartment || a.OfficeDepartment || '',
  lastName: a.lastName || a.LastName || '',
  firstName: a.firstName || a.FirstName || '',
  middleName: a.middleName || a.MiddleName || '',
  dateOfFiling: a.dateOfFiling || a.DateOfFiling || '',
  position: a.position || a.Position || '',
  salary: Number(a.salary ?? a.Salary ?? 0),
  personnelGroup: a.personnelGroup || a.PersonnelGroup || 'Non-Teaching',
  leaveType: a.leaveType || a.LeaveType || 'Vacation Leave',
  leaveDetailsType: a.leaveDetailsType || a.LeaveDetailsType || 'Within the Philippines',
  leaveDetailsSpecify: a.leaveDetailsSpecify || a.LeaveDetailsSpecify || '',
  workingDaysApplied: Number(a.workingDaysApplied ?? a.WorkingDaysApplied ?? 1),
  inclusiveDates: a.inclusiveDates || a.InclusiveDates || '',
  commutation: a.commutation || a.Commutation || 'Not Requested',
  certAsOfDate: a.certAsOfDate || a.CertAsOfDate || '',
  vlTotalEarned: Number(a.vlTotalEarned ?? a.VlTotalEarned ?? 0),
  vlLessThisApp: Number(a.vlLessThisApp ?? a.VlLessThisApp ?? 0),
  vlBalance: Number(a.vlBalance ?? a.VlBalance ?? 0),
  slTotalEarned: Number(a.slTotalEarned ?? a.SlTotalEarned ?? 0),
  slLessThisApp: Number(a.slLessThisApp ?? a.SlLessThisApp ?? 0),
  slBalance: Number(a.slBalance ?? a.SlBalance ?? 0),
  recommendation: a.recommendation || a.Recommendation || 'For approval',
  disapprovalReason: a.disapprovalReason || a.DisapprovalReason || '',
  approvedDaysWithPay: Number(a.approvedDaysWithPay ?? a.ApprovedDaysWithPay ?? 0),
  approvedDaysWithoutPay: Number(a.approvedDaysWithoutPay ?? a.ApprovedDaysWithoutPay ?? 0),
  approvedOthersSpecify: a.approvedOthersSpecify || a.ApprovedOthersSpecify || '',
  status: a.status || a.Status || 'Pending',
  certifyingOfficerName: a.certifyingOfficerName || a.CertifyingOfficerName || '',
  certifyingOfficerTitle: a.certifyingOfficerTitle || a.CertifyingOfficerTitle || 'Administrative Officer II',
  recommendingOfficerName: a.recommendingOfficerName || a.RecommendingOfficerName || '',
  recommendingOfficerTitle: a.recommendingOfficerTitle || a.RecommendingOfficerTitle || 'Principal III',
  approvingOfficerName: a.approvingOfficerName || a.ApprovingOfficerName || '',
  approvingOfficerTitle: a.approvingOfficerTitle || a.ApprovingOfficerTitle || 'Assistant Schools Division Superintendent',
  createdAt: a.createdAt || a.CreatedAt || new Date().toISOString(),
  updatedAt: a.updatedAt || a.UpdatedAt || new Date().toISOString()
});

export const getSchoolLeaveBalances = async (schoolId) =>
  withBackendFallback({
    apiCall: async () => (await client.get(`/schools/${schoolId}/leave-balances`)).data.map(normalizeLeaveBalance),
    supabaseCall: async () => (await sbGetLeaveBalances(schoolId)).map(normalizeLeaveBalance),
    offlineCall: () => {
      let store = getStore('leaveBalances', seededLeaveBalances || []);
      const hasLegacyNonPlantilla = store.some((b) =>
        ['AVIGUETERO, RONNEL MISLANG', 'AVIGUETERO, JOVELYN DAPLINAN', 'AGAS, GLIMAR LABISTE'].includes(
          String(b.employeeKey || '').toUpperCase()
        )
      );
      if (hasLegacyNonPlantilla && store.length <= 10) {
        store = seededLeaveBalances || [];
        setStore('leaveBalances', store);
      }
      return store.filter((b) => getRecordSchoolId(b) === String(schoolId)).map(normalizeLeaveBalance);
    }
  });

export const saveSchoolLeaveBalance = async (schoolId, data) => {
  const empKey = String(data.employeeKey || data.employeeName || '').trim().toUpperCase();
  const payload = {
    ...data,
    schoolId: String(schoolId),
    employeeKey: empKey,
    employeeName: String(data.employeeName || empKey).trim(),
    vlEarned: Number(data.vlEarned ?? 0),
    slEarned: Number(data.slEarned ?? 0),
    serviceCredits: Number(data.serviceCredits ?? 0),
    wellnessQuota: Number(data.wellnessQuota ?? 5),
    splQuota: Number(data.splQuota ?? 3),
    forcedLeaveQuota: Number(data.forcedLeaveQuota ?? 5),
    calamityQuota: Number(data.calamityQuota ?? 5),
    monthlySalary: Number(data.monthlySalary ?? 0)
  };
  return withBackendFallback({
    fallbackMessage: 'Failed to save leave credit balance.',
    apiCall: async () => normalizeLeaveBalance((await client.post(`/schools/${schoolId}/leave-balances`, payload)).data),
    supabaseCall: async () => {
      requireSchoolAccess(schoolId);
      return normalizeLeaveBalance(await sbSaveLeaveBalance(schoolId, payload));
    },
    offlineCall: () => {
      requireSchoolAccess(schoolId);
      const store = getStore('leaveBalances', seededLeaveBalances || []);
      const idx = payload.id
        ? store.findIndex((b) => b.id === payload.id)
        : store.findIndex((b) => getRecordSchoolId(b) === String(schoolId) && String(b.employeeKey || '').toUpperCase() === empKey);
      if (idx >= 0) {
        store[idx] = { ...store[idx], ...payload, id: store[idx].id, updatedAt: new Date().toISOString() };
        setStore('leaveBalances', store);
        return normalizeLeaveBalance(store[idx]);
      }
      const created = { ...payload, id: Date.now(), updatedAt: new Date().toISOString() };
      store.push(created);
      setStore('leaveBalances', store);
      return normalizeLeaveBalance(created);
    }
  });
};

export const accrueMonthlyLeaveCredits = async (schoolId, targetMonth) => {
  const month = targetMonth || new Date().toISOString().substring(0, 7);
  return withBackendFallback({
    fallbackMessage: 'Failed to run monthly leave accrual.',
    apiCall: async () => {
      const res = await client.post(`/schools/${schoolId}/leave-balances/accrue-monthly`, null, { params: { month } });
      return { ...res.data, balances: (res.data.balances || []).map(normalizeLeaveBalance) };
    },
    supabaseCall: async () => {
      requireSchoolAccess(schoolId);
      const res = await sbAccrueMonthlyLeaveCredits(schoolId, month);
      return { ...res, balances: (res.balances || []).map(normalizeLeaveBalance) };
    },
    offlineCall: () => {
      requireSchoolAccess(schoolId);
      const store = getStore('leaveBalances', seededLeaveBalances || []);
      let accruedCount = 0;
      const today = new Date().toISOString().substring(0, 10);
      const updated = store.map((b) => {
        if (getRecordSchoolId(b) === String(schoolId) && b.personnelGroup === 'Non-Teaching' && b.lastAccrualMonth !== month) {
          accruedCount += 1;
          return {
            ...b,
            vlEarned: Number((Number(b.vlEarned || 0) + 1.25).toFixed(3)),
            slEarned: Number((Number(b.slEarned || 0) + 1.25).toFixed(3)),
            lastAccrualMonth: month,
            asOfDate: today
          };
        }
        return b;
      });
      setStore('leaveBalances', updated);
      return {
        accruedCount,
        targetMonth: month,
        balances: updated.filter((b) => getRecordSchoolId(b) === String(schoolId)).map(normalizeLeaveBalance)
      };
    }
  });
};

export const deleteSchoolLeaveBalance = async (schoolId, id) =>
  withBackendFallback({
    fallbackMessage: 'Failed to delete leave ledger.',
    apiCall: () => client.delete(`/leave-balances/${id}`),
    supabaseCall: async () => {
      requireSchoolAccess(schoolId);
      await sbDeleteLeaveBalance(id);
    },
    offlineCall: () => {
      requireSchoolAccess(schoolId);
      const store = getStore('leaveBalances', seededLeaveBalances || []).filter((b) => b.id !== id);
      setStore('leaveBalances', store);
    }
  });

export const getSchoolLeaveApplications = async (schoolId) =>
  withBackendFallback({
    apiCall: async () => (await client.get(`/schools/${schoolId}/leave-applications`)).data.map(normalizeLeaveApplication),
    supabaseCall: async () => (await sbGetLeaveApplications(schoolId)).map(normalizeLeaveApplication),
    offlineCall: () => {
      let store = getStore('leaveApplications', seededLeaveApplications || []);
      const hasLegacyNonPlantilla = store.some((a) =>
        ['AVIGUETERO, RONNEL MISLANG', 'AVIGUETERO, JOVELYN DAPLINAN', 'AGAS, GLIMAR LABISTE'].includes(
          String(a.employeeKey || '').toUpperCase()
        )
      );
      if (hasLegacyNonPlantilla && store.length <= 15) {
        store = seededLeaveApplications || [];
        setStore('leaveApplications', store);
      }
      return store
        .filter((a) => getRecordSchoolId(a) === String(schoolId))
        .sort((a, b) => String(b.dateOfFiling || '').localeCompare(String(a.dateOfFiling || '')) || Number(b.id) - Number(a.id))
        .map(normalizeLeaveApplication);
    }
  });

export const saveSchoolLeaveApplication = async (schoolId, data) => {
  const empKey = String(
    data.employeeKey ||
      `${String(data.lastName || '').trim()}, ${String(data.firstName || '').trim()}${data.middleName ? ' ' + String(data.middleName).trim() : ''}`
  )
    .trim()
    .toUpperCase();
  const payload = {
    ...data,
    schoolId: String(schoolId),
    employeeKey: empKey,
    workingDaysApplied: Number(data.workingDaysApplied ?? 1),
    salary: Number(data.salary ?? 0),
    vlTotalEarned: Number(data.vlTotalEarned ?? 0),
    vlLessThisApp: Number(data.vlLessThisApp ?? 0),
    vlBalance: Number(data.vlBalance ?? 0),
    slTotalEarned: Number(data.slTotalEarned ?? 0),
    slLessThisApp: Number(data.slLessThisApp ?? 0),
    slBalance: Number(data.slBalance ?? 0),
    approvedDaysWithPay: Number(data.approvedDaysWithPay ?? 0),
    approvedDaysWithoutPay: Number(data.approvedDaysWithoutPay ?? 0)
  };
  return withBackendFallback({
    fallbackMessage: 'Failed to save leave application.',
    apiCall: async () => {
      if (data.id) {
        return normalizeLeaveApplication((await client.put(`/leave-applications/${data.id}`, payload)).data);
      }
      return normalizeLeaveApplication((await client.post(`/schools/${schoolId}/leave-applications`, payload)).data);
    },
    supabaseCall: async () => {
      requireSchoolAccess(schoolId);
      return normalizeLeaveApplication(await sbSaveLeaveApplication(schoolId, payload));
    },
    offlineCall: () => {
      requireSchoolAccess(schoolId);
      const store = getStore('leaveApplications', seededLeaveApplications || []);
      if (data.id) {
        const idx = store.findIndex((a) => a.id === data.id);
        if (idx >= 0) {
          store[idx] = { ...store[idx], ...payload, id: data.id, updatedAt: new Date().toISOString() };
          setStore('leaveApplications', store);
          return normalizeLeaveApplication(store[idx]);
        }
      }
      const created = { ...payload, id: Date.now(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      store.unshift(created);
      setStore('leaveApplications', store);
      return normalizeLeaveApplication(created);
    }
  });
};

export const deleteSchoolLeaveApplication = async (schoolId, id) =>
  withBackendFallback({
    fallbackMessage: 'Failed to delete leave application.',
    apiCall: () => client.delete(`/leave-applications/${id}`),
    supabaseCall: async () => {
      requireSchoolAccess(schoolId);
      await sbDeleteLeaveApplication(id);
    },
    offlineCall: () => {
      requireSchoolAccess(schoolId);
      const store = getStore('leaveApplications', seededLeaveApplications || []).filter((a) => a.id !== id);
      setStore('leaveApplications', store);
    }
  });

// ==========================================
// 17. EARLY-WARNING DISTRICT PROGRAMS, EVENTS & ADVISORIES API
// ==========================================
const safeJsonList = (raw, fallback = []) => {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const normalizeDistrictEvent = (ev) => ({
  id: ev.id ?? ev.Id,
  schoolId: String(ev.schoolId ?? ev.SchoolId ?? ev.school_id ?? 'DISTRICT'),
  scopeLabel: ev.scopeLabel || ev.ScopeLabel || 'UMINGAN DISTRICT II',
  category: ev.category || ev.Category || 'Urgent Advisory / Memo',
  priority: ev.priority || ev.Priority || 'Urgent',
  targetAudiences: safeJsonList(ev.targetAudiences ?? ev.TargetAudiencesJson ?? ev.target_audiences_json, [
    'School Heads',
    'Teaching Staff',
    'Non-Teaching Staff'
  ]),
  title: ev.title || ev.Title || '',
  description: ev.description || ev.Description || '',
  eventDate: ev.eventDate || ev.EventDate || ev.event_date || '',
  eventTime: ev.eventTime || ev.EventTime || ev.event_time || '',
  deadlineDate: ev.deadlineDate || ev.DeadlineDate || ev.deadline_date || '',
  venueOrLink: ev.venueOrLink || ev.VenueOrLink || ev.venue_or_link || '',
  memoRefNumber: ev.memoRefNumber || ev.MemoRefNumber || ev.memo_ref_number || '',
  requiredAction: ev.requiredAction || ev.RequiredAction || ev.required_action || '',
  attachmentUrl: ev.attachmentUrl || ev.AttachmentUrl || ev.attachment_url || '',
  postedBy: ev.postedBy || ev.PostedBy || ev.posted_by || '',
  postedRole: ev.postedRole || ev.PostedRole || ev.posted_role || '',
  isPinned: Boolean(ev.isPinned ?? ev.IsPinned ?? ev.is_pinned),
  acknowledgements: safeJsonList(ev.acknowledgements ?? ev.AcknowledgementsJson ?? ev.acknowledgements_json, []),
  createdAt: ev.createdAt || ev.CreatedAt || ev.created_at || new Date().toISOString()
});

export const getDistrictEventsList = async () =>
  withBackendFallback({
    apiCall: async () => (await client.get('/district-events')).data.map(normalizeDistrictEvent),
    supabaseCall: async () => (await sbGetDistrictEvents()).map(normalizeDistrictEvent),
    offlineCall: () => {
      const store = getStore('districtEvents', seededDistrictEvents || []);
      return store.map(normalizeDistrictEvent);
    }
  });

export const saveDistrictEvent = async (data) => {
  const targetSid = String(data.schoolId || 'DISTRICT');
  const payload = {
    schoolId: targetSid,
    scopeLabel: data.scopeLabel || (targetSid === 'DISTRICT' ? 'UMINGAN DISTRICT II (ALL 30+ SCHOOLS)' : `School ID ${targetSid}`),
    category: data.category || 'Urgent Advisory / Memo',
    priority: data.priority || 'Urgent',
    targetAudiencesJson: JSON.stringify(data.targetAudiences || ['School Heads', 'Teaching Staff', 'Non-Teaching Staff']),
    targetAudiences: data.targetAudiences || ['School Heads', 'Teaching Staff', 'Non-Teaching Staff'],
    title: (data.title || '').trim(),
    description: (data.description || '').trim(),
    eventDate: data.eventDate || '',
    eventTime: data.eventTime || '',
    deadlineDate: data.deadlineDate || '',
    venueOrLink: data.venueOrLink || '',
    memoRefNumber: data.memoRefNumber || '',
    requiredAction: data.requiredAction || '',
    attachmentUrl: data.attachmentUrl || '',
    postedBy: data.postedBy || '',
    postedRole: data.postedRole || '',
    isPinned: Boolean(data.isPinned),
    acknowledgementsJson: JSON.stringify(data.acknowledgements || []),
    acknowledgements: data.acknowledgements || []
  };

  return withBackendFallback({
    fallbackMessage: 'Failed to save program/event advisory.',
    apiCall: async () => {
      if (data.id) {
        return normalizeDistrictEvent((await client.put(`/district-events/${data.id}`, payload)).data);
      }
      return normalizeDistrictEvent((await client.post('/district-events', payload)).data);
    },
    supabaseCall: async () => {
      if (targetSid === 'DISTRICT') requireAdminAccess();
      else requireSchoolOrAdminAccess(targetSid);
      return normalizeDistrictEvent(await sbSaveDistrictEvent({ ...payload, id: data.id }));
    },
    offlineCall: () => {
      if (targetSid === 'DISTRICT') requireAdminAccess();
      else requireSchoolOrAdminAccess(targetSid);
      const store = getStore('districtEvents', seededDistrictEvents || []);
      if (data.id) {
        const idx = store.findIndex((x) => x.id === data.id);
        if (idx >= 0) {
          store[idx] = { ...store[idx], ...payload, id: data.id };
          setStore('districtEvents', store);
          return normalizeDistrictEvent(store[idx]);
        }
      }
      const created = { ...payload, id: Date.now(), createdAt: new Date().toISOString() };
      store.unshift(created);
      setStore('districtEvents', store);
      return normalizeDistrictEvent(created);
    }
  });
};

export const acknowledgeDistrictEvent = async (id, ackInfo = {}) => {
  const user = getStoredSession()?.user;
  if (!user) {
    throw new Error('Please sign in with your School Head, Teacher, or Non-Teaching Staff account to mark Informed.');
  }
  const ackEntry = {
    schoolId: user.school_id || user.schoolId || ackInfo.schoolId || 'DISTRICT',
    name: ackInfo.name || user.name || user.email,
    role: ackInfo.role || user.role || 'Personnel',
    acknowledgedAt: new Date().toISOString()
  };

  return withBackendFallback({
    fallbackMessage: 'Failed to record acknowledgement.',
    apiCall: async () => normalizeDistrictEvent((await client.post(`/district-events/${id}/acknowledge`, ackEntry)).data),
    supabaseCall: async () => normalizeDistrictEvent(await sbAcknowledgeDistrictEvent(id, ackEntry)),
    offlineCall: () => {
      const store = getStore('districtEvents', seededDistrictEvents || []);
      const idx = store.findIndex((x) => x.id === id);
      if (idx < 0) throw new Error('Event dispatch not found.');
      const curAcks = Array.isArray(store[idx].acknowledgements) ? [...store[idx].acknowledgements] : [];
      const dup = curAcks.some(
        (a) => String(a.schoolId) === String(ackEntry.schoolId) && String(a.name).toLowerCase() === String(ackEntry.name).toLowerCase()
      );
      if (!dup) curAcks.push(ackEntry);
      store[idx] = { ...store[idx], acknowledgements: curAcks };
      setStore('districtEvents', store);
      return normalizeDistrictEvent(store[idx]);
    }
  });
};

export const deleteDistrictEvent = async (id, targetSid = 'DISTRICT') =>
  withBackendFallback({
    fallbackMessage: 'Failed to delete advisory.',
    apiCall: () => client.delete(`/district-events/${id}`),
    supabaseCall: async () => {
      if (targetSid === 'DISTRICT') requireAdminAccess();
      else requireSchoolOrAdminAccess(targetSid);
      await sbDeleteDistrictEvent(id);
    },
    offlineCall: () => {
      if (targetSid === 'DISTRICT') requireAdminAccess();
      else requireSchoolOrAdminAccess(targetSid);
      const store = getStore('districtEvents', seededDistrictEvents || []).filter((x) => x.id !== id);
      setStore('districtEvents', store);
    }
  });
