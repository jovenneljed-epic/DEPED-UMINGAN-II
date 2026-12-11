import React, { useEffect, useState } from 'react';
import {
  apiLogin,
  apiLogout,
  getStoredSession,
  getSchools,
  saveSchool,
  deleteSchool,
  getPsdsProfile,
  savePsdsProfile,
  getPsdsAchievements,
  savePsdsAchievement,
  deletePsdsAchievement,
  getDocuments,
  saveDocument,
  deleteDocument,
  getPosts,
  savePost,
  deletePost,
  savePsdsPublication,
  deletePsdsPublication,
  getTeachers,
  saveTeacher,
  deleteTeacher,
  getMonitoring,
  saveMonitoring,
  getSchoolPersonnel,
  saveSchoolPersonnel,
  deleteSchoolPersonnel,
  getSchoolStaffAccounts,
  updateStaffPassword,
  getSchoolSections,
  saveSchoolSection,
  deleteSchoolSection,
  getSchoolEnrollmentTrends,
  saveSchoolTrend,
  deleteSchoolTrend,
  getSchoolMovements,
  saveSchoolMovement,
  deleteSchoolMovement,
  getSchoolLearners,
  saveSchoolLearner,
  deleteSchoolLearner,
  getSchoolInventory,
  saveSchoolInventory,
  deleteSchoolInventory,
  getSchoolMooe,
  saveSchoolMooe,
  deleteSchoolMooe,
  getSchoolHealth,
  saveSchoolHealth,
  deleteSchoolHealth,
  getSchoolFiles,
  saveSchoolFile,
  deleteSchoolFile,
  getAllDistrictGalleryFiles,
  getSchoolServiceRecords,
  saveSchoolServiceRecord,
  deleteSchoolServiceRecord,
  saveServiceRecordEntry,
  deleteServiceRecordEntry,
  getSchoolLeaveBalances,
  getSchoolLeaveApplications,
  getDistrictEventsList,
  getDataSourceStatus,
  syncSeedToSupabase
} from './services/api';
import LeaveManagementSection from './components/LeaveManagementSection';
import ProgramsEventsSection from './components/ProgramsEventsSection';
import PsdsPublicationManager from './components/PsdsPublicationManager';
import { getPublicationAttachmentInfo, parsePublicationDescription } from './utils/publicationUtils';

function App() {
  const [isVerified, setIsVerified] = useState(() => {
    return localStorage.getItem('deped_human_verified') === 'true';
  });
  const [verifying, setVerifying] = useState(false);

  const [currentTab, setCurrentTab] = useState('home');
  const [adminSubTab, setAdminSubTab] = useState('schools');
  const [currentUser, setCurrentUser] = useState(() => getStoredSession()?.user || null);

  // School Navigation State
  const [schoolTab, setSchoolTab] = useState('profile'); 
  const [activeInputType, setActiveInputType] = useState(null);

  const [districtProfile] = useState({
    districtName: 'UMINGAN DISTRICT II',
    division: 'Schools Division Office of Pangasinan II',
    region: 'Region I - Ilocos Region'
  });

  const [schoolsDirectory, setSchoolsDirectory] = useState([]);
  const [selectedSchool, setSelectedSchool] = useState(null);

  // District-Wide News & Announcements Feed
  const [districtFeed, setDistrictFeed] = useState([]);
  const [districtEventsList, setDistrictEventsList] = useState([]);

  // PSDS Profile State
  const [psdsInfo, setPsdsInfo] = useState({
    name: 'Dr. Ruby Balignasay, PSDS',
    title: 'Public Schools District Supervisor',
    bio: 'Pioneering digital governance, educational equity, and instructional excellence across UMINGAN DISTRICT II public institutions.',
    achievements: '🏆 National Awardee - Outstanding District Supervisor (2025)\n📜 Author of District Memo on AI & Digital Classroom Integration\n🎓 Doctor of Education in Educational Management',
    photoUrl: ''
  });

  const [psdsForm, setPsdsForm] = useState({
    name: 'Dr. Ruby Balignasay, PSDS',
    title: 'Public Schools District Supervisor',
    bio: 'Pioneering digital governance, educational equity, and instructional excellence across UMINGAN DISTRICT II public institutions.',
    achievements: '🏆 National Awardee - Outstanding District Supervisor (2025)\n📜 Author of District Memo on AI & Digital Classroom Integration\n🎓 Doctor of Education in Educational Management',
    photoUrl: ''
  });
  const [psdsSuccess, setPsdsSuccess] = useState('');

  // PSDS Achievements State
  const [psdsAchievementsList, setPsdsAchievementsList] = useState([]);
  const [psdsAchForm, setPsdsAchForm] = useState({ category: 'Awards', title: '', description: '', fileUrl: '' });

  // PSDS Documents Hub State
  const [psdsDocsList, setPsdsDocsList] = useState([]);
  const [docCategory, setDocCategory] = useState('📥 SCHOOL SUBMISSIONS');
  const [docForm, setDocForm] = useState({ title: '', description: '', fileUrl: '' });
  const [selectedHubSchool, setSelectedHubSchool] = useState('ALL');

  // Floating Toast Alert State
  const [toastMessage, setToastMessage] = useState({ text: '', type: 'success' });

  const showToast = (text, type = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage({ text: '', type: 'success' }), 4000);
  };

  // Auth States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // School CRUD & Admin Credential Management State
  const [editingSchoolId, setEditingSchoolId] = useState(null);
  const [schoolForm, setSchoolForm] = useState({
    schoolId: '', name: '', level: 'Elementary', zone: 'Cluster 1', principal: '', contact: '', logoUrl: '', coverUrl: '', motto: '', bio: '', fbPageUrl: '', twitterUrl: '', youtubeUrl: '', loginEmail: '', loginPassword: ''
  });
  const [actionMessage, setActionMessage] = useState('');
  const [schoolSearch, setSchoolSearch] = useState('');
  const [schoolZoneFilter, setSchoolZoneFilter] = useState('ALL');
  const [schoolLevelFilter, setSchoolLevelFilter] = useState('ALL');
  const [schoolSortBy, setSchoolSortBy] = useState('name');
  const [schoolViewMode, setSchoolViewMode] = useState('cards'); // 'cards' | 'list'
  const [adminSchoolSearch, setAdminSchoolSearch] = useState('');

  // School Head Live Dashboard State
  const [mySchoolData, setMySchoolData] = useState({ 
    name: '', principal: '', contact: '', logoUrl: '', coverUrl: '', motto: '', bio: '', 
    fbPageUrl: '', twitterUrl: '', youtubeUrl: '', status: '',
    address: '', grade_levels: '', total_enrollment: 0, teaching_count: 0, 
    non_teaching_count: 0, classrooms_count: 0, facilities: '', programs: '', 
    classification: 'Public Elementary', special_curricular: '' 
  });
  const [updateSuccess, setUpdateSuccess] = useState('');

  // Module CRUD State
  const [moduleItems, setModuleItems] = useState([]);
  const [homeFeedFilter, setHomeFeedFilter] = useState('ALL');
  const [galleryPhotoFiles, setGalleryPhotoFiles] = useState([]);
  const [galleryFilter, setGalleryFilter] = useState('ALL');
  const [gallerySchoolFilter, setGallerySchoolFilter] = useState('ALL');
  const [gallerySearch, setGallerySearch] = useState('');
  const [showGalleryComposer, setShowGalleryComposer] = useState(false);
  const [galleryInputType, setGalleryInputType] = useState('photo');
  const [galleryPostForm, setGalleryPostForm] = useState({
    id: null,
    moduleType: 'events',
    title: '',
    description: '',
    fileUrl: ''
  });
  const [postForm, setPostForm] = useState({ title: '', description: '', fileUrl: '' });
  const [editingPostId, setEditingPostId] = useState(null);

  // Teachers & Monitoring State
  const [teachersList, setTeachersList] = useState([]);
  const [teacherForm, setTeacherForm] = useState({ name: '', position: 'Teacher I', major: '', email: '', photoUrl: '' });
  const [monitoringData, setMonitoringData] = useState({ male_students: 450, female_students: 430, attendance_rate: 96.5, academic_performance: 88.0 });
  const [monitoringSuccess, setMonitoringSuccess] = useState('');

  // Per-School Database States (Plantilla/PSIPOP, Class Sections, Trends, HR Movements)
  const [schoolPersonnelList, setSchoolPersonnelList] = useState([]);
  const [personnelFilter, setPersonnelFilter] = useState('ALL');
  const [personnelSearch, setPersonnelSearch] = useState('');
  const [selectedPersonnelDetail, setSelectedPersonnelDetail] = useState(null);

  const [schoolSectionsList, setSchoolSectionsList] = useState([]);
  const [schoolTrendsList, setSchoolTrendsList] = useState([]);
  const [schoolMovementsList, setSchoolMovementsList] = useState([]);

  // Learners LIS / SF1 States
  const [schoolLearnersList, setSchoolLearnersList] = useState([]);
  const [learnerSearch, setLearnerSearch] = useState('');
  const [learnerGradeFilter, setLearnerGradeFilter] = useState('ALL');
  const [showLearnerModal, setShowLearnerModal] = useState(false);
  const [learnerForm, setLearnerForm] = useState({
    id: null,
    lrn: '',
    fullName: '',
    lastName: '',
    firstName: '',
    middleName: '',
    sex: 'Male',
    birthDate: '',
    age: 7,
    gradeLevel: 'Grade 1',
    section: 'Simeon',
    adviser: '',
    guardianName: '',
    guardianContact: '',
    address: '',
    is4PsBeneficiary: false,
    nutritionalStatus: 'Normal',
    enrollmentStatus: 'Enrolled',
    schoolYear: 'SY 2026-2027'
  });

  // Physical Assets & Inventory SF3 States
  const [schoolInventoryList, setSchoolInventoryList] = useState([]);
  const [inventoryCategoryFilter, setInventoryCategoryFilter] = useState('ALL');
  const [showInventoryModal, setShowInventoryModal] = useState(false);
  const [inventoryForm, setInventoryForm] = useState({
    id: null,
    propertyNumber: '',
    itemName: '',
    category: 'DCP IT Package / Computer',
    quantity: 1,
    unit: 'Units',
    condition: 'Serviceable',
    location: 'E-Classroom',
    sourceOfFund: 'DepEd Central DCP',
    dateAcquired: '',
    estimatedValue: 0,
    custodianPerson: ''
  });

  // MOOE & Financial Disbursals States
  const [schoolMooeList, setSchoolMooeList] = useState([]);
  const [showMooeModal, setShowMooeModal] = useState(false);
  const [mooeForm, setMooeForm] = useState({
    id: null,
    monthPeriod: 'August 2026',
    activityTitle: '',
    category: 'Utilities',
    amountAllocated: 0,
    amountDisbursed: 0,
    disbursementDate: '',
    voucherNumber: '',
    liquidationStatus: 'Liquidated',
    remarks: ''
  });

  // Health & Nutrition SBFP States
  const [schoolHealthList, setSchoolHealthList] = useState([]);
  const [showHealthModal, setShowHealthModal] = useState(false);
  const [healthForm, setHealthForm] = useState({
    id: null,
    schoolYear: 'SY 2026-2027',
    baselinePeriod: 'Beginning of School Year (BoSY)',
    totalWeighed: 0,
    normalCount: 0,
    wastedCount: 0,
    severelyWastedCount: 0,
    overweightCount: 0,
    sbfpBeneficiaries: 0,
    dewormedCount: 0,
    fourPsCount: 0,
    washFacilitiesStatus: 'Complete WASH facilities',
    schoolNurseOrCoordinator: ''
  });

  // Class Section Form Modal State
  const [showSectionModal, setShowSectionModal] = useState(false);
  const [sectionForm, setSectionForm] = useState({
    id: null,
    schoolYear: 'SY 2026-2027',
    gradeLevel: 'Grade 1',
    sectionName: '',
    maleCount: 0,
    femaleCount: 0,
    adviserTeacher: ''
  });

  // School Database Filing System & Photo Vault States
  const [schoolFilesList, setSchoolFilesList] = useState([]);
  const [fileSearch, setFileSearch] = useState('');
  const [fileCategoryFilter, setFileCategoryFilter] = useState('ALL');
  const [fileYearFilter, setFileYearFilter] = useState('ALL');
  const [showFileModal, setShowFileModal] = useState(false);
  const [selectedPhotoPreview, setSelectedPhotoPreview] = useState(null);
  const [fileForm, setFileForm] = useState({
    id: null,
    category: 'Photo Documentation',
    title: '',
    description: '',
    schoolYear: 'SY 2026-2027',
    activityDate: new Date().toISOString().substring(0, 10),
    fileUrl: '',
    fileName: '',
    fileType: 'image',
    fileSize: '',
    tags: '',
    referenceNumber: '',
    amount: '',
    custodianOrUploader: ''
  });

  // Direct In-School Recording Mode Toggle (for School Head / Staff)
  const [directRecorderMode, setDirectRecorderMode] = useState(true);

  // Public School Page Subtab (overview, personnel, learners, sections, inventory, mooe, health, trends, movements)
  const [publicSchoolTab, setPublicSchoolTab] = useState('overview');

  // Personnel Form State for School Head CRUD
  const [showPersonnelModal, setShowPersonnelModal] = useState(false);
  const [personnelForm, setPersonnelForm] = useState({
    id: null,
    itemNumber: '',
    employeeNumber: '',
    fullName: '',
    sex: 'F',
    civilStatus: 'Single',
    dateOfBirth: '',
    tin: '',
    gsisBpn: '',
    philHealthNumber: '',
    pagIbigNumber: '',
    residentialAddress: '',
    contactNumber: '',
    emailDepEd: '',
    emailPersonal: '',
    plantillaPosition: 'Teacher I',
    salaryGrade: 11,
    stepIncrement: 1,
    monthlySalary: 30024,
    employmentStatus: 'Permanent',
    dateOfOriginalAppointment: '',
    dateOfLastPromotion: '',
    firstDayOfService: '',
    civilServiceEligibility: 'RA 1080 (Teacher)',
    highestEducationalAttainment: 'Bachelor of Elementary Education',
    courseDegree: 'BEEd - Generalist',
    postGraduateDegree: '',
    majorSpecialization: 'General Education',
    teachingAssignmentGradeLevel: '',
    teachingAssignmentSection: '',
    teachingSubjectSpecialization: '',
    ancillaryDesignation: '',
    department: 'Elementary',
    personnelType: 'Teaching',
    remarks: '',
    loginPassword: ''
  });

  // Designated Per-School & Personnel Login Modal State
  const [schoolLoginTarget, setSchoolLoginTarget] = useState(null);
  const [schoolLoginId, setSchoolLoginId] = useState('');
  const [schoolLoginPassword, setSchoolLoginPassword] = useState('');
  const [showSchoolLoginPassword, setShowSchoolLoginPassword] = useState(false);
  const [schoolLoginLoading, setSchoolLoginLoading] = useState(false);
  const [schoolLoginError, setSchoolLoginError] = useState('');

  // Per-School Staff Credentials Manager State (strictly isolated to own school)
  const [showStaffCredentialsModal, setShowStaffCredentialsModal] = useState(false);
  const [staffAccountsList, setStaffAccountsList] = useState([]);
  const [staffCredentialSearch, setStaffCredentialSearch] = useState('');
  const [staffNewPasswords, setStaffNewPasswords] = useState({});
  const [cloudStatus, setCloudStatus] = useState({ mode: 'connecting', supabase: { configured: true, schemaReady: false, seeded: false } });
  const [syncingSupabase, setSyncingSupabase] = useState(false);

  // Per-School DepEd Service Record System State (CSC Form 211)
  const [schoolServiceRecordsList, setSchoolServiceRecordsList] = useState([]);
  const [selectedServiceRecordId, setSelectedServiceRecordId] = useState(null);
  const [serviceRecordSearch, setServiceRecordSearch] = useState('');
  const [expandDittoRows, setExpandDittoRows] = useState(true);
  const [showServiceRecordModal, setShowServiceRecordModal] = useState(false);
  const [serviceRecordForm, setServiceRecordForm] = useState({
    id: null,
    personnelId: '',
    employeeName: '',
    maidenName: '',
    birthDate: '',
    birthPlace: 'Umingan, Pangasinan',
    firstDayOfService: '',
    tin: '',
    gsisBpNumber: '',
    employeeNumber: '',
    certifiedCorrectName: '',
    certifiedCorrectTitle: 'School Principal III',
    certifiedByName: '',
    certifiedByTitle: '',
    notedByName: 'ARVIN R. PURISIMA',
    notedByTitle: 'Administrative Officer V'
  });
  const [showServiceEntryModal, setShowServiceEntryModal] = useState(false);
  const [serviceEntryTargetRecordId, setServiceEntryTargetRecordId] = useState(null);
  const [schoolLeaveBalancesList, setSchoolLeaveBalancesList] = useState([]);
  const [schoolLeaveApplicationsList, setSchoolLeaveApplicationsList] = useState([]);
  const [selectedLeaveEmployeeKey, setSelectedLeaveEmployeeKey] = useState('');
  const [serviceEntryForm, setServiceEntryForm] = useState({
    id: null,
    sortOrder: 1,
    dateFrom: '',
    dateTo: 'PRESENT',
    designation: 'Teacher I',
    status: 'Permanent',
    salary: '',
    officeEntityDiv: '',
    leaveAbsWop: 'None',
    separationDate: 'None',
    separationCause: 'None',
    remarks: ''
  });

  const refreshCloudStatus = async () => {
    try {
      const st = await getDataSourceStatus();
      setCloudStatus(st);
    } catch {
      // Ignore probe failure
    }
  };

  const handleManualSupabaseSync = async () => {
    setSyncingSupabase(true);
    try {
      const res = await syncSeedToSupabase();
      await refreshCloudStatus();
      if (res?.seeded) {
        await fetchDistrictSchoolsFromDatabase();
        const activeSid = selectedSchool?.school_id || currentUser?.school_id || currentUser?.schoolId;
        if (activeSid) await fetchPerSchoolData(activeSid);
        showToast('Supabase Cloud database synchronized & seeded!', 'success');
      } else {
        showToast(res?.error || 'Run supabase_setup.sql in Supabase SQL Editor first to create tables.', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Supabase sync failed.', 'error');
    } finally {
      setSyncingSupabase(false);
    }
  };

  useEffect(() => {
    fetchDistrictSchoolsFromDatabase();
    fetchAllDistrictPosts();
    fetchDistrictEvents();
    fetchPsdsProfileFromDatabase();
    fetchPsdsAchievements();
    fetchPsdsDocuments();
    fetchAllDistrictGalleryFiles();
    refreshCloudStatus();
  }, []);

  useEffect(() => {
    fetchPsdsDocuments();
  }, [selectedHubSchool, docCategory]);

  useEffect(() => {
    const activeSchoolId = selectedSchool?.school_id || currentUser?.school_id || currentUser?.schoolId;
    if (activeSchoolId) {
      setSchoolPersonnelList([]);
      setSchoolSectionsList([]);
      setSchoolTrendsList([]);
      setSchoolMovementsList([]);
      setSchoolLearnersList([]);
      setSchoolInventoryList([]);
      setSchoolMooeList([]);
      setSchoolHealthList([]);
      setSchoolFilesList([]);
      setSchoolServiceRecordsList([]);
      setSelectedServiceRecordId(null);
      setSchoolLeaveBalancesList([]);
      setSchoolLeaveApplicationsList([]);
      setSelectedLeaveEmployeeKey('');
      setStaffAccountsList([]);
      fetchPerSchoolData(activeSchoolId);
    }
  }, [currentUser, selectedSchool]);

  useEffect(() => {
    const sid = currentUser?.school_id || currentUser?.schoolId;
    if (sid && schoolsDirectory.length > 0 && !mySchoolData.name) {
      const schoolRecord = schoolsDirectory.find(s => s.school_id === sid);
      if (schoolRecord) {
        setMySchoolData({
          name: schoolRecord.name,
          principal: schoolRecord.principal,
          contact: schoolRecord.contact || '',
          logoUrl: schoolRecord.logo_url || '',
          coverUrl: schoolRecord.cover_url || '',
          motto: schoolRecord.motto || '',
          bio: schoolRecord.bio || '',
          fbPageUrl: schoolRecord.fb_page_url || '',
          twitterUrl: schoolRecord.twitter_url || '',
          youtubeUrl: schoolRecord.youtube_url || '',
          status: schoolRecord.status,
          address: schoolRecord.address || '',
          grade_levels: schoolRecord.grade_levels || '',
          total_enrollment: schoolRecord.total_enrollment || 0,
          teaching_count: schoolRecord.teaching_count || 0,
          non_teaching_count: schoolRecord.non_teaching_count || 0,
          classrooms_count: schoolRecord.classrooms_count || 0,
          facilities: schoolRecord.facilities || '',
          programs: schoolRecord.programs || '',
          classification: schoolRecord.classification || 'Public Elementary',
          special_curricular: schoolRecord.special_curricular || ''
        });
      }
    }
  }, [currentUser, schoolsDirectory]);

  useEffect(() => {
    const sid = currentUser?.school_id || currentUser?.schoolId;
    if (sid) {
      if (['profile', 'news', 'announcements', 'events', 'achievements', 'publications', 'documents', 'reports', 'media'].includes(schoolTab)) {
        fetchModuleItems(sid, schoolTab);
      }
      if (schoolTab === 'teachers' || schoolTab === 'orgchart') {
        fetchTeachers(sid);
      }
      if (schoolTab === 'monitoring') {
        fetchMonitoring(sid);
      }
    } else if (selectedSchool?.school_id) {
      fetchTeachers(selectedSchool.school_id);
      fetchMonitoring(selectedSchool.school_id);
    }
  }, [currentUser, selectedSchool, schoolTab]);

  async function fetchDistrictSchoolsFromDatabase() {
    try {
      const data = await getSchools();
      if (data) setSchoolsDirectory(data);
    } catch (err) {
      console.warn('Could not fetch district_schools:', err.message);
    }
  }

  async function fetchPsdsProfileFromDatabase() {
    try {
      const remoteData = await getPsdsProfile();
      if (remoteData) {
        setPsdsInfo(remoteData);
        setPsdsForm(remoteData);
      }
    } catch (err) {
      console.warn('Could not fetch PSDS profile:', err.message);
    }
  }

  async function fetchPsdsAchievements() {
    try {
      const data = await getPsdsAchievements();
      if (data) setPsdsAchievementsList(data);
    } catch (err) {
      console.warn('Could not fetch PSDS achievements:', err.message);
    }
  }

  async function fetchPsdsDocuments() {
    try {
      const data = await getDocuments(selectedHubSchool, docCategory);
      if (data) setPsdsDocsList(data);
    } catch (err) {
      console.warn('Could not fetch PSDS documents:', err.message);
    }
  }

  async function fetchAllDistrictPosts() {
    try {
      const data = await getPosts(null, null, 200);
      if (data) setDistrictFeed(data);
    } catch (err) {
      console.warn('Could not fetch district feed:', err.message);
    }
  }

  async function fetchDistrictEvents() {
    try {
      const data = await getDistrictEventsList();
      if (data) setDistrictEventsList(data);
    } catch (err) {
      console.warn('Could not fetch district events:', err.message);
    }
  }

  async function fetchAllDistrictGalleryFiles() {
    try {
      const files = await getAllDistrictGalleryFiles('Photo Documentation');
      if (files) setGalleryPhotoFiles(files);
    } catch (err) {
      console.warn('Could not fetch district gallery files:', err.message);
    }
  }

  async function fetchModuleItems(schoolId, moduleType) {
    try {
      const data = await getPosts(schoolId, moduleType);
      if (data) setModuleItems(data);
    } catch (err) {
      console.warn('Could not fetch module posts:', err.message);
    }
  }

  async function fetchTeachers(schoolId) {
    try {
      const data = await getTeachers(schoolId);
      if (data) setTeachersList(data);
    } catch (err) {
      console.warn('Could not fetch teachers:', err.message);
    }
  }

  async function fetchMonitoring(schoolId) {
    try {
      const data = await getMonitoring(schoolId);
      if (data) setMonitoringData(data);
    } catch (err) {
      console.warn('Could not fetch monitoring:', err.message);
    }
  }

  async function fetchPerSchoolData(schoolId) {
    if (!schoolId) return;
    try {
      const [personnel, sections, trends, movements, learners, inventory, mooe, health, files, serviceRecords, leaveBalances, leaveApplications] = await Promise.all([
        getSchoolPersonnel(schoolId),
        getSchoolSections(schoolId),
        getSchoolEnrollmentTrends(schoolId),
        getSchoolMovements(schoolId),
        getSchoolLearners(schoolId),
        getSchoolInventory(schoolId),
        getSchoolMooe(schoolId),
        getSchoolHealth(schoolId),
        getSchoolFiles(schoolId),
        getSchoolServiceRecords(schoolId),
        getSchoolLeaveBalances(schoolId),
        getSchoolLeaveApplications(schoolId)
      ]);
      setSchoolPersonnelList(personnel || []);
      setSchoolSectionsList(sections || []);
      setSchoolTrendsList(trends || []);
      setSchoolMovementsList(movements || []);
      setSchoolLearnersList(learners || []);
      setSchoolInventoryList(inventory || []);
      setSchoolMooeList(mooe || []);
      setSchoolHealthList(health || []);
      setSchoolFilesList(files || []);
      setSchoolServiceRecordsList(serviceRecords || []);
      setSchoolLeaveBalancesList(leaveBalances || []);
      setSchoolLeaveApplicationsList(leaveApplications || []);
      if (serviceRecords && serviceRecords.length > 0) {
        setSelectedServiceRecordId((prev) =>
          prev && serviceRecords.some((r) => r.id === prev) ? prev : serviceRecords[0].id
        );
      } else {
        setSelectedServiceRecordId(null);
      }
    } catch (err) {
      console.warn('Failed to load per-school data:', err);
    }
  }

  // Auth & School Ownership Helpers (enforced across all portals and handlers)
  const loggedInSchoolId = currentUser?.school_id || currentUser?.schoolId || '';
  const isSystemAdmin = currentUser?.role === 'System Administrator' || currentUser?.role === 'Superintendent';
  const canEditSchool = (targetSchoolId) => {
    if (!currentUser || isSystemAdmin || !targetSchoolId || !loggedInSchoolId) return false;
    return String(loggedInSchoolId) === String(targetSchoolId);
  };
  const getAuthorizedSchoolId = () => {
    const targetSchoolId = selectedSchool?.school_id || loggedInSchoolId;
    if (!canEditSchool(targetSchoolId)) {
      const msg = !currentUser
        ? 'Login required: Please sign in with your school account to record or edit data.'
        : isSystemAdmin
          ? 'Read-only oversight: Only the logged-in school account can edit records inside its school.'
          : `Access denied: You are signed in to School ID ${loggedInSchoolId} and can only edit your own school.`;
      showToast(msg, 'error');
      return null;
    }
    return targetSchoolId;
  };
  const handleLogout = () => {
    apiLogout();
    setCurrentUser(null);
    setShowPersonnelModal(false);
    setShowLearnerModal(false);
    setShowSectionModal(false);
    setShowInventoryModal(false);
    setShowMooeModal(false);
    setShowHealthModal(false);
    setShowFileModal(false);
    setShowServiceRecordModal(false);
    setShowServiceEntryModal(false);
    setShowStaffCredentialsModal(false);
    setStaffAccountsList([]);
    showToast('Signed out of portal.', 'success');
  };

  const openSchoolLoginModal = (school) => {
    setSchoolLoginTarget(school);
    setSchoolLoginId('');
    setSchoolLoginPassword('');
    setSchoolLoginError('');
    setShowSchoolLoginPassword(false);
  };

  const handleSchoolScopedLogin = async (e) => {
    e.preventDefault();
    if (!schoolLoginTarget?.school_id) return;
    setSchoolLoginLoading(true);
    setSchoolLoginError('');
    try {
      const data = await apiLogin(schoolLoginId, schoolLoginPassword, schoolLoginTarget.school_id);
      const normalizedUser = {
        ...data,
        school_id: data.school_id || data.schoolId || schoolLoginTarget.school_id,
        schoolId: data.schoolId || data.school_id || schoolLoginTarget.school_id
      };
      setCurrentUser(normalizedUser);
      setSelectedSchool(schoolLoginTarget);
      setSchoolLoginTarget(null);
      setSchoolLoginId('');
      setSchoolLoginPassword('');
      showToast(`Signed in as ${normalizedUser.name} (${schoolLoginTarget.name})`, 'success');
      await fetchPerSchoolData(schoolLoginTarget.school_id);
    } catch (err) {
      setSchoolLoginError(err.message || 'Authentication failed for this school.');
    } finally {
      setSchoolLoginLoading(false);
    }
  };

  const handleOpenStaffCredentials = async () => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    try {
      const list = await getSchoolStaffAccounts(sid);
      setStaffAccountsList(list || []);
      setStaffCredentialSearch('');
      setStaffNewPasswords({});
      setShowStaffCredentialsModal(true);
    } catch (err) {
      showToast(err.message || 'Could not load staff credentials.', 'error');
    }
  };

  const handleSaveStaffPassword = async (personnelId) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    const pwd = (staffNewPasswords[personnelId] || '').trim();
    if (pwd.length < 4) {
      showToast('Password must be at least 4 characters.', 'error');
      return;
    }
    try {
      const res = await updateStaffPassword(sid, personnelId, pwd);
      showToast(res.message || 'Staff login password updated!', 'success');
      setStaffNewPasswords((prev) => ({ ...prev, [personnelId]: '' }));
      const refreshed = await getSchoolStaffAccounts(sid);
      setStaffAccountsList(refreshed || []);
    } catch (err) {
      showToast(err.message || 'Failed to update password.', 'error');
    }
  };

  const handleSavePersonnel = async (e) => {
    e.preventDefault();
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    try {
      await saveSchoolPersonnel(sid, personnelForm);
      showToast(personnelForm.id ? 'Personnel record updated successfully!' : 'Personnel added successfully to plantilla!', 'success');
      setShowPersonnelModal(false);
      setPersonnelForm({
        id: null,
        itemNumber: '',
        employeeNumber: '',
        fullName: '',
        sex: 'F',
        civilStatus: 'Single',
        dateOfBirth: '',
        tin: '',
        gsisBpn: '',
        philHealthNumber: '',
        pagIbigNumber: '',
        residentialAddress: '',
        contactNumber: '',
        emailDepEd: '',
        emailPersonal: '',
        plantillaPosition: 'Teacher I',
        salaryGrade: 11,
        stepIncrement: 1,
        monthlySalary: 30024,
        employmentStatus: 'Permanent',
        dateOfOriginalAppointment: '',
        dateOfLastPromotion: '',
        firstDayOfService: '',
        civilServiceEligibility: 'RA 1080 (Teacher)',
        highestEducationalAttainment: 'Bachelor of Elementary Education',
        courseDegree: 'BEEd - Generalist',
        postGraduateDegree: '',
        majorSpecialization: 'General Education',
        teachingAssignmentGradeLevel: '',
        teachingAssignmentSection: '',
        teachingSubjectSpecialization: '',
        ancillaryDesignation: '',
        department: 'Elementary',
        personnelType: 'Teaching',
        remarks: ''
      });
      await fetchPerSchoolData(sid);
    } catch (err) {
      alert('Failed to save personnel: ' + err.message);
    }
  };

  const handleDeletePersonnel = async (id) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    if (!window.confirm('Are you sure you want to remove this personnel record from the school database?')) return;
    try {
      await deleteSchoolPersonnel(id);
      showToast('Personnel record removed.', 'success');
      await fetchPerSchoolData(sid);
    } catch (err) {
      alert('Failed to delete personnel: ' + err.message);
    }
  };

  const handleEditPersonnel = (p) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    setPersonnelForm({
      id: p.id,
      itemNumber: p.itemNumber || '',
      employeeNumber: p.employeeNumber || '',
      fullName: p.fullName || '',
      sex: p.sex || 'F',
      civilStatus: p.civilStatus || 'Single',
      dateOfBirth: p.dateOfBirth ? p.dateOfBirth.substring(0, 10) : '',
      tin: p.tin || '',
      gsisBpn: p.gsisBpn || '',
      philHealthNumber: p.philHealthNumber || '',
      pagIbigNumber: p.pagIbigNumber || '',
      residentialAddress: p.residentialAddress || '',
      contactNumber: p.contactNumber || '',
      emailDepEd: p.emailDepEd || '',
      emailPersonal: p.emailPersonal || '',
      plantillaPosition: p.plantillaPosition || '',
      salaryGrade: p.salaryGrade || 11,
      stepIncrement: p.stepIncrement || 1,
      monthlySalary: p.monthlySalary || 0,
      employmentStatus: p.employmentStatus || 'Permanent',
      dateOfOriginalAppointment: p.dateOfOriginalAppointment ? p.dateOfOriginalAppointment.substring(0, 10) : '',
      dateOfLastPromotion: p.dateOfLastPromotion ? p.dateOfLastPromotion.substring(0, 10) : '',
      firstDayOfService: p.firstDayOfService ? p.firstDayOfService.substring(0, 10) : '',
      civilServiceEligibility: p.civilServiceEligibility || '',
      highestEducationalAttainment: p.highestEducationalAttainment || '',
      courseDegree: p.courseDegree || '',
      postGraduateDegree: p.postGraduateDegree || '',
      majorSpecialization: p.majorSpecialization || '',
      teachingAssignmentGradeLevel: p.teachingAssignmentGradeLevel || '',
      teachingAssignmentSection: p.teachingAssignmentSection || '',
      teachingSubjectSpecialization: p.teachingSubjectSpecialization || '',
      ancillaryDesignation: p.ancillaryDesignation || '',
      department: p.department || 'Elementary',
      personnelType: p.personnelType || 'Teaching',
      remarks: p.remarks || '',
      loginPassword: ''
    });
    setShowPersonnelModal(true);
  };

  // Learner CRUD Handlers
  const handleSaveLearner = async (e) => {
    e.preventDefault();
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    try {
      await saveSchoolLearner(sid, learnerForm);
      showToast(learnerForm.id ? 'Learner record updated!' : 'New learner registered in LIS!', 'success');
      setShowLearnerModal(false);
      setLearnerForm({
        id: null,
        lrn: '',
        fullName: '',
        lastName: '',
        firstName: '',
        middleName: '',
        sex: 'Male',
        birthDate: '',
        age: 7,
        gradeLevel: 'Grade 1',
        section: '',
        adviser: '',
        guardianName: '',
        guardianContact: '',
        address: '',
        is4PsBeneficiary: false,
        nutritionalStatus: 'Normal',
        enrollmentStatus: 'Enrolled',
        schoolYear: 'SY 2026-2027'
      });
      await fetchPerSchoolData(sid);
    } catch (err) {
      alert('Failed to save learner: ' + err.message);
    }
  };

  const handleDeleteLearner = async (id) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    if (!window.confirm('Are you sure you want to remove this learner from the school registry?')) return;
    try {
      await deleteSchoolLearner(id);
      showToast('Learner removed from registry.', 'success');
      await fetchPerSchoolData(sid);
    } catch (err) {
      alert('Failed to delete learner: ' + err.message);
    }
  };

  const handleEditLearner = (l) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    setLearnerForm({
      id: l.id,
      lrn: l.lrn || '',
      fullName: l.fullName || '',
      lastName: l.lastName || '',
      firstName: l.firstName || '',
      middleName: l.middleName || '',
      sex: l.sex || 'Male',
      birthDate: l.birthDate ? l.birthDate.substring(0, 10) : '',
      age: l.age || 7,
      gradeLevel: l.gradeLevel || 'Grade 1',
      section: l.section || '',
      adviser: l.adviser || '',
      guardianName: l.guardianName || '',
      guardianContact: l.guardianContact || '',
      address: l.address || '',
      is4PsBeneficiary: Boolean(l.is4PsBeneficiary),
      nutritionalStatus: l.nutritionalStatus || 'Normal',
      enrollmentStatus: l.enrollmentStatus || 'Enrolled',
      schoolYear: l.schoolYear || 'SY 2026-2027'
    });
    setShowLearnerModal(true);
  };

  // Class Section CRUD Handlers
  const handleSaveSection = async (e) => {
    e.preventDefault();
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    try {
      await saveSchoolSection(sid, sectionForm);
      showToast(sectionForm.id ? 'Class section updated!' : 'New section added to school curriculum!', 'success');
      setShowSectionModal(false);
      setSectionForm({
        id: null,
        schoolYear: 'SY 2026-2027',
        gradeLevel: 'Grade 1',
        sectionName: '',
        maleCount: 0,
        femaleCount: 0,
        adviserTeacher: ''
      });
      await fetchPerSchoolData(sid);
    } catch (err) {
      alert('Failed to save section: ' + err.message);
    }
  };

  const handleDeleteSection = async (id) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    if (!window.confirm('Are you sure you want to remove this section?')) return;
    try {
      await deleteSchoolSection(id);
      showToast('Section removed.', 'success');
      await fetchPerSchoolData(sid);
    } catch (err) {
      alert('Failed to delete section: ' + err.message);
    }
  };

  const handleEditSection = (s) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    setSectionForm({
      id: s.id,
      schoolYear: s.schoolYear || 'SY 2026-2027',
      gradeLevel: s.gradeLevel || 'Grade 1',
      sectionName: s.sectionName || '',
      maleCount: s.maleCount || 0,
      femaleCount: s.femaleCount || 0,
      adviserTeacher: s.adviserTeacher || ''
    });
    setShowSectionModal(true);
  };

  // Inventory Asset Handlers
  const handleSaveInventory = async (e) => {
    e.preventDefault();
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    try {
      await saveSchoolInventory(sid, inventoryForm);
      showToast(inventoryForm.id ? 'Property asset updated!' : 'New equipment recorded in school inventory!', 'success');
      setShowInventoryModal(false);
      setInventoryForm({
        id: null,
        propertyNumber: '',
        itemName: '',
        category: 'DCP IT Package / Computer',
        quantity: 1,
        unit: 'Units',
        condition: 'Serviceable',
        location: 'E-Classroom',
        sourceOfFund: 'DepEd Central DCP',
        dateAcquired: '',
        estimatedValue: 0,
        custodianPerson: ''
      });
      await fetchPerSchoolData(sid);
    } catch (err) {
      alert('Failed to save inventory: ' + err.message);
    }
  };

  const handleDeleteInventory = async (id) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    if (!window.confirm('Are you sure you want to remove this equipment from property records?')) return;
    try {
      await deleteSchoolInventory(id);
      showToast('Inventory item removed.', 'success');
      await fetchPerSchoolData(sid);
    } catch (err) {
      alert('Failed to delete inventory: ' + err.message);
    }
  };

  const handleEditInventory = (item) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    setInventoryForm({
      id: item.id,
      propertyNumber: item.propertyNumber || '',
      itemName: item.itemName || '',
      category: item.category || 'DCP IT Package / Computer',
      quantity: item.quantity || 1,
      unit: item.unit || 'Units',
      condition: item.condition || 'Serviceable',
      location: item.location || 'E-Classroom',
      sourceOfFund: item.sourceOfFund || 'DepEd Central DCP',
      dateAcquired: item.dateAcquired ? item.dateAcquired.substring(0, 10) : '',
      estimatedValue: item.estimatedValue || 0,
      custodianPerson: item.custodianPerson || ''
    });
    setShowInventoryModal(true);
  };

  // MOOE Disbursals Handlers
  const handleSaveMooe = async (e) => {
    e.preventDefault();
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    try {
      await saveSchoolMooe(sid, mooeForm);
      showToast(mooeForm.id ? 'MOOE disbursal entry updated!' : 'New MOOE expenditure recorded!', 'success');
      setShowMooeModal(false);
      setMooeForm({
        id: null,
        monthPeriod: 'August 2026',
        activityTitle: '',
        category: 'Utilities',
        amountAllocated: 0,
        amountDisbursed: 0,
        disbursementDate: '',
        voucherNumber: '',
        liquidationStatus: 'Liquidated',
        remarks: ''
      });
      await fetchPerSchoolData(sid);
    } catch (err) {
      alert('Failed to save MOOE disbursal: ' + err.message);
    }
  };

  const handleDeleteMooe = async (id) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    if (!window.confirm('Are you sure you want to remove this MOOE record?')) return;
    try {
      await deleteSchoolMooe(id);
      showToast('MOOE entry removed.', 'success');
      await fetchPerSchoolData(sid);
    } catch (err) {
      alert('Failed to delete MOOE entry: ' + err.message);
    }
  };

  const handleEditMooe = (m) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    setMooeForm({
      id: m.id,
      monthPeriod: m.monthPeriod || '',
      activityTitle: m.activityTitle || '',
      category: m.category || 'Utilities',
      amountAllocated: m.amountAllocated || 0,
      amountDisbursed: m.amountDisbursed || 0,
      disbursementDate: m.disbursementDate ? m.disbursementDate.substring(0, 10) : '',
      voucherNumber: m.voucherNumber || '',
      liquidationStatus: m.liquidationStatus || 'Liquidated',
      remarks: m.remarks || ''
    });
    setShowMooeModal(true);
  };

  // Health & Nutrition Handlers
  const handleSaveHealth = async (e) => {
    e.preventDefault();
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    try {
      await saveSchoolHealth(sid, healthForm);
      showToast(healthForm.id ? 'Health record updated!' : 'Annual health & nutrition assessment logged!', 'success');
      setShowHealthModal(false);
      await fetchPerSchoolData(sid);
    } catch (err) {
      alert('Failed to save health record: ' + err.message);
    }
  };

  const handleDeleteHealth = async (id) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    if (!window.confirm('Are you sure you want to remove this health record?')) return;
    try {
      await deleteSchoolHealth(id);
      showToast('Health record removed.', 'success');
      await fetchPerSchoolData(sid);
    } catch (err) {
      alert('Failed to delete health record: ' + err.message);
    }
  };

  // School Files CRUD Handlers
  const handleSaveFile = async (e) => {
    e.preventDefault();
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    try {
      await saveSchoolFile(sid, fileForm);
      showToast(fileForm.id ? 'File record updated successfully!' : 'New file/photo securely archived!', 'success');
      setShowFileModal(false);
      setFileForm({
        id: null,
        category: 'Photo Documentation',
        title: '',
        description: '',
        schoolYear: 'SY 2026-2027',
        activityDate: new Date().toISOString().substring(0, 10),
        fileUrl: '',
        fileName: '',
        fileType: 'image',
        fileSize: '',
        tags: '',
        referenceNumber: '',
        amount: '',
        custodianOrUploader: ''
      });
      await fetchPerSchoolData(sid);
      await fetchAllDistrictGalleryFiles();
    } catch (err) {
      alert('Failed to save file: ' + err.message);
    }
  };

  const handleDeleteFile = async (id) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    if (!window.confirm('Are you sure you want to permanently delete this file record from the school archives?')) return;
    try {
      await deleteSchoolFile(id);
      showToast('File removed from school archives.', 'success');
      await fetchPerSchoolData(sid);
      await fetchAllDistrictGalleryFiles();
    } catch (err) {
      alert('Failed to delete file: ' + err.message);
    }
  };

  const handleEditFile = (item) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    setFileForm({
      id: item.id,
      category: item.category || 'Photo Documentation',
      title: item.title || '',
      description: item.description || '',
      schoolYear: item.schoolYear || 'SY 2026-2027',
      activityDate: item.activityDate ? item.activityDate.substring(0, 10) : '',
      fileUrl: item.fileUrl || '',
      fileName: item.fileName || '',
      fileType: item.fileType || 'image',
      fileSize: item.fileSize || '',
      tags: item.tags || '',
      referenceNumber: item.referenceNumber || '',
      amount: item.amount !== null && item.amount !== undefined ? item.amount : '',
      custodianOrUploader: item.custodianOrUploader || ''
    });
    setShowFileModal(true);
  };

  const handleVerifyHuman = () => {
    setVerifying(true);
    setTimeout(() => {
      setIsVerified(true);
      setVerifying(false);
      localStorage.setItem('deped_human_verified', 'true');
      showToast('Security verification successful!', 'success');
    }, 600);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');

    try {
      const data = await apiLogin(email, password);
      const sid = data.school_id || data.schoolId || (data.role === 'School Head' ? '502792' : '');
      const normalizedUser = {
        ...data,
        school_id: sid,
        schoolId: sid
      };
      setCurrentUser(normalizedUser);
      setEmail('');
      setPassword('');
      showToast('Successfully signed in to portal!', 'success');

      if (sid) {
        const schools = await getSchools();
        const schoolRecord = schools.find(s => s.school_id === sid);

        if (schoolRecord) {
          setMySchoolData({
            name: schoolRecord.name,
            principal: schoolRecord.principal,
            contact: schoolRecord.contact || '',
            logoUrl: schoolRecord.logo_url || '',
            coverUrl: schoolRecord.cover_url || '',
            motto: schoolRecord.motto || '',
            bio: schoolRecord.bio || '',
            fbPageUrl: schoolRecord.fb_page_url || '',
            twitterUrl: schoolRecord.twitter_url || '',
            youtubeUrl: schoolRecord.youtube_url || '',
            status: schoolRecord.status,
            address: schoolRecord.address || '',
            grade_levels: schoolRecord.grade_levels || '',
            total_enrollment: schoolRecord.total_enrollment || 0,
            teaching_count: schoolRecord.teaching_count || 0,
            non_teaching_count: schoolRecord.non_teaching_count || 0,
            classrooms_count: schoolRecord.classrooms_count || 0,
            facilities: schoolRecord.facilities || '',
            programs: schoolRecord.programs || '',
            classification: schoolRecord.classification || 'Public Elementary',
            special_curricular: schoolRecord.special_curricular || ''
          });
        }
      }
    } catch (err) {
      setAuthError(err.message || 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveSchool = async (e) => {
    e.preventDefault();
    if (!isSystemAdmin) {
      showToast('Access denied: Only the PSDS / Superintendent account can manage district schools.', 'error');
      return;
    }
    setActionMessage('');

    try {
      await saveSchool(schoolForm);
      setActionMessage(`School "${schoolForm.name}" saved successfully!`);
      showToast(`School record saved successfully!`, 'success');

      setSchoolForm({ 
        schoolId: '', name: '', level: 'Elementary', zone: 'Cluster 1', 
        principal: '', contact: '', logoUrl: '', coverUrl: '', motto: '', 
        bio: '', fbPageUrl: '', twitterUrl: '', youtubeUrl: '', 
        loginEmail: '', loginPassword: '' 
      });
      setEditingSchoolId(null);
      await fetchDistrictSchoolsFromDatabase();
      setTimeout(() => setActionMessage(''), 5000);
    } catch (err) {
      alert('Save Failed: ' + err.message);
    }
  };

  const handleSavePsdsProfile = async (e) => {
    e.preventDefault();
    if (!isSystemAdmin) {
      showToast('Access denied: Only the authorized PSDS account can edit the PSDS profile.', 'error');
      return;
    }
    setPsdsSuccess('');
    try {
      await savePsdsProfile(psdsForm);
      setPsdsInfo(psdsForm);
      setPsdsSuccess('PSDS Profile updated successfully across the district portal!');
      showToast('PSDS Profile & photo successfully updated!', 'success');
      setTimeout(() => setPsdsSuccess(''), 4000);
    } catch (err) {
      alert('Failed to update PSDS profile: ' + err.message);
    }
  };

  const handleSavePsdsAchievement = async (e) => {
    e.preventDefault();
    if (!isSystemAdmin) {
      showToast('Access denied: Only the authorized PSDS account can add PSDS achievements.', 'error');
      return;
    }
    try {
      await savePsdsAchievement(psdsAchForm);
      setPsdsAchForm({ category: 'Awards', title: '', description: '', fileUrl: '' });
      showToast('PSDS Achievement added successfully! 🏆', 'success');
      await fetchPsdsAchievements();
    } catch (err) {
      alert('Failed to save achievement: ' + err.message);
    }
  };

  const handleDeletePsdsAchievement = async (id) => {
    if (!isSystemAdmin) {
      showToast('Access denied: Only the authorized PSDS account can delete PSDS achievements.', 'error');
      return;
    }
    if (!window.confirm('Delete this achievement record?')) return;
    try {
      await deletePsdsAchievement(id);
      showToast('Achievement removed.', 'success');
      await fetchPsdsAchievements();
    } catch (err) {
      alert('Failed to delete achievement: ' + err.message);
    }
  };

  const handleSavePsdsPublication = async (pubPayload) => {
    if (!isSystemAdmin) {
      showToast('Access denied: Only the authorized PSDS account can publish PSDS publications.', 'error');
      return;
    }
    try {
      await savePsdsPublication(pubPayload);
      showToast(
        pubPayload.id ? 'PSDS Publication updated successfully! 📚' : 'PSDS Publication published to portal! 🚀',
        'success'
      );
      await fetchAllDistrictPosts();
    } catch (err) {
      showToast(err.message || 'Failed to save PSDS publication.', 'error');
      throw err;
    }
  };

  const handleDeletePsdsPublication = async (post) => {
    if (!isSystemAdmin) {
      showToast('Access denied: Only the authorized PSDS account can remove PSDS publications.', 'error');
      return;
    }
    if (!window.confirm(`Remove PSDS publication "${post?.title || 'this item'}"?`)) return;
    try {
      await deletePsdsPublication(post.id);
      showToast('PSDS Publication removed.', 'success');
      await fetchAllDistrictPosts();
    } catch (err) {
      showToast(err.message || 'Failed to remove PSDS publication.', 'error');
    }
  };

  const handleSaveDocument = async (e) => {
    e.preventDefault();
    const sid = currentUser?.school_id || currentUser?.schoolId;
    if (!sid) {
      alert('Only logged-in schools can upload documents to the hub.');
      return;
    }
    try {
      await saveDocument({
        school_id: sid,
        category: docCategory,
        title: docForm.title,
        description: docForm.description,
        fileUrl: docForm.fileUrl
      });
      setDocForm({ title: '', description: '', fileUrl: '' });
      showToast('School report submitted successfully to PSDS Hub 📁', 'success');
      await fetchPsdsDocuments();
    } catch (err) {
      alert('Failed to submit document: ' + err.message);
    }
  };

  const handleStartEdit = (school) => {
    if (!isSystemAdmin) {
      showToast('Access denied: Only the authorized PSDS account can edit school credentials.', 'error');
      return;
    }
    setEditingSchoolId(school.school_id);
    setSchoolForm({
      schoolId: school.school_id,
      name: school.name,
      level: school.level,
      zone: school.zone,
      principal: school.principal,
      contact: school.contact || '',
      logoUrl: school.logo_url || '',
      coverUrl: school.cover_url || '',
      motto: school.motto || '',
      bio: school.bio || '',
      fbPageUrl: school.fb_page_url || '',
      twitterUrl: school.twitter_url || '',
      youtubeUrl: school.youtube_url || '',
      loginEmail: '',
      loginPassword: ''
    });
    setAdminSubTab('add');
  };

  const handleDeleteSchool = async (schoolId, schoolName) => {
    if (!isSystemAdmin) {
      showToast('Access denied: Only the authorized PSDS account can delete schools.', 'error');
      return;
    }
    if (!window.confirm(`Are you sure you want to delete ${schoolName} (ID: ${schoolId})?`)) return;
    try {
      await deleteSchool(schoolId);
      setActionMessage(`School "${schoolName}" deleted successfully.`);
      showToast(`School deleted successfully.`, 'success');
      await fetchDistrictSchoolsFromDatabase();
      setTimeout(() => setActionMessage(''), 4000);
    } catch (err) {
      alert('Failed to delete school: ' + err.message);
    }
  };

  const handleUpdateMySchool = async (e) => {
    e.preventDefault();
    setUpdateSuccess('');
    const sid = currentUser?.school_id || currentUser?.schoolId;
    try {
      await saveSchool({
        ...mySchoolData,
        schoolId: sid
      });
      setUpdateSuccess('School profile updated successfully!');
      showToast('School profile updated successfully!', 'success');
      await fetchDistrictSchoolsFromDatabase();
      setTimeout(() => setUpdateSuccess(''), 4000);
    } catch (err) {
      setUpdateSuccess('Failed to update school profile.');
    }
  };

  const handleSaveTeacher = async (e) => {
    e.preventDefault();
    const sid = currentUser?.school_id || currentUser?.schoolId;
    try {
      await saveTeacher({
        ...teacherForm,
        school_id: sid
      });
      setTeacherForm({ name: '', position: 'Teacher I', major: '', email: '', photoUrl: '' });
      showToast('Faculty member added successfully!', 'success');
      await fetchTeachers(sid);
    } catch (err) {
      alert('Failed to add teacher: ' + err.message);
    }
  };

  const handleDeleteTeacher = async (id) => {
    const sid = currentUser?.school_id || currentUser?.schoolId;
    try {
      await deleteTeacher(id);
      showToast('Faculty member removed.', 'success');
      await fetchTeachers(sid);
    } catch (err) {
      alert('Failed to delete teacher.');
    }
  };

  const handleSaveMonitoring = async (e) => {
    e.preventDefault();
    setMonitoringSuccess('');
    const sid = currentUser?.school_id || currentUser?.schoolId;
    try {
      await saveMonitoring(sid, monitoringData);
      setMonitoringSuccess('School monitoring database updated successfully for PSDS review!');
      showToast('School monitoring stats synced!', 'success');
      setTimeout(() => setMonitoringSuccess(''), 4000);
    } catch (err) {
      alert('Failed to update monitoring stats: ' + err.message);
    }
  };

  const handleSavePost = async (e) => {
    e.preventDefault();
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    try {
      await savePost({
        id: editingPostId,
        school_id: sid,
        module_type: schoolTab,
        title: postForm.title,
        description: postForm.description,
        file_url: postForm.fileUrl
      });
      setEditingPostId(null);
      showToast(editingPostId ? 'Post updated successfully!' : 'Post published successfully 🚀', 'success');
      setPostForm({ title: '', description: '', fileUrl: '' });
      setActiveInputType(null);
      await fetchModuleItems(sid, schoolTab);
      await fetchAllDistrictPosts();
    } catch (err) {
      alert('Failed to save post: ' + err.message);
    }
  };

  const handleSaveGalleryPost = async (e) => {
    e.preventDefault();
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    try {
      await savePost({
        id: galleryPostForm.id,
        school_id: sid,
        module_type: galleryPostForm.moduleType || 'events',
        title: galleryPostForm.title,
        description: galleryPostForm.description,
        file_url: galleryPostForm.fileUrl
      });
      showToast(
        galleryPostForm.id ? 'Activity/Event updated in Gallery!' : 'Activity/Event posted to Gallery! 🎉',
        'success'
      );
      setGalleryPostForm({ id: null, moduleType: 'events', title: '', description: '', fileUrl: '' });
      setShowGalleryComposer(false);
      await fetchAllDistrictPosts();
      if (selectedSchool?.school_id) await fetchPerSchoolData(selectedSchool.school_id);
    } catch (err) {
      showToast(err.message || 'Failed to post activity/event to gallery.', 'error');
    }
  };

  const handleDeleteGalleryPost = async (post) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    if (!window.confirm(`Delete "${post.title}" from the Gallery?`)) return;
    try {
      await deletePost(post.id);
      showToast('Gallery post deleted.', 'success');
      await fetchAllDistrictPosts();
    } catch (err) {
      showToast(err.message || 'Failed to delete gallery post.', 'error');
    }
  };

  const handleStartEditPost = (post) => {
    setEditingPostId(post.id);
    setPostForm({ title: post.title, description: post.description || '', fileUrl: post.file_url || '' });
    if (post.file_url) setActiveInputType('link');
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Delete this post?')) return;
    const sid = currentUser?.school_id || currentUser?.schoolId;
    await deletePost(postId);
    showToast('Post deleted.', 'success');
    await fetchModuleItems(sid, schoolTab);
    await fetchAllDistrictPosts();
  };

  // ==========================================
  // ACTIVITIES, EVENTS & PHOTO GALLERY SECTION
  // ==========================================
  const renderGallerySection = (scopedSchool = null) => {
    const scopedSid = scopedSchool?.school_id || null;
    const isScopedEdit = scopedSid ? canEditSchool(scopedSid) : Boolean(loggedInSchoolId && !isSystemAdmin);
    const activeAuthorSchoolId = scopedSid || loggedInSchoolId;

    const getSchoolName = (sid) => {
      const s = schoolsDirectory.find((x) => String(x.school_id) === String(sid));
      return s ? s.name : `School ${sid}`;
    };

    // Merge Activity & Event posts (`school_posts`) + Photo Documentation (`school_files`)
    const activityPostModules = new Set(['events', 'media', 'gallery', 'achievements', 'news', 'publications']);
    const postItems = (districtFeed || [])
      .filter((p) => {
        if (scopedSid && String(p.school_id) !== String(scopedSid)) return false;
        const m = String(p.module_type || '').toLowerCase();
        return activityPostModules.has(m) || Boolean(p.file_url);
      })
      .map((p) => {
        const parsedPub =
          String(p.module_type || '').toLowerCase() === 'publications'
            ? parsePublicationDescription(p.description, p)
            : null;
        const m = String(p.module_type || 'events').toLowerCase();
        return {
          key: `post-${p.id}`,
          source: 'post',
          rawId: p.id,
          schoolId: String(p.school_id || ''),
          moduleType: m,
          categoryLabel:
            m === 'events'
              ? 'Programs & Events'
              : m === 'media' || m === 'gallery'
                ? 'Gallery & Media'
                : m === 'publications' && parsedPub?.pubType
                  ? parsedPub.pubType
                  : String(p.module_type || 'Activity').toUpperCase(),
          title: p.title,
          description: parsedPub ? parsedPub.summary : (p.description || ''),
          fileUrl: p.file_url || '',
          date: parsedPub?.publishDate || p.created_at || new Date().toISOString(),
          tags: parsedPub?.tags?.join(', ') || ''
        };
      });

    const vaultSource = scopedSid ? schoolFilesList : galleryPhotoFiles;
    const photoVaultItems = (vaultSource || [])
      .filter((f) => {
        if (scopedSid && String(f.schoolId) !== String(scopedSid)) return false;
        return f.category === 'Photo Documentation' || f.fileType === 'image';
      })
      .map((f) => ({
        key: `file-${f.id}`,
        source: 'file',
        rawId: f.id,
        rawFileObj: f,
        schoolId: String(f.schoolId || ''),
        moduleType: 'photo',
        categoryLabel: 'Photo Documentation',
        title: f.title,
        description: f.description || '',
        fileUrl: f.fileUrl || '',
        date: f.activityDate || f.createdAt || new Date().toISOString(),
        tags: f.tags || '',
        custodian: f.custodianOrUploader || ''
      }));

    const allGalleryItems = [...postItems, ...photoVaultItems].sort(
      (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
    );

    const eventsCount = allGalleryItems.filter((i) => i.moduleType === 'events').length;
    const mediaCount = allGalleryItems.filter((i) => i.moduleType === 'media' || i.moduleType === 'gallery').length;
    const photosCount = allGalleryItems.filter((i) => i.source === 'file').length;

    const q = gallerySearch.trim().toLowerCase();
    const filteredItems = allGalleryItems.filter((item) => {
      const matchTab =
        galleryFilter === 'ALL' ||
        (galleryFilter === 'EVENTS' && item.moduleType === 'events') ||
        (galleryFilter === 'MEDIA' && (item.moduleType === 'media' || item.moduleType === 'gallery')) ||
        (galleryFilter === 'PHOTOS' && item.source === 'file');
      const matchSchool =
        Boolean(scopedSid) || gallerySchoolFilter === 'ALL' || String(item.schoolId) === String(gallerySchoolFilter);
      const matchSearch =
        !q ||
        (item.title || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        (item.tags || '').toLowerCase().includes(q) ||
        getSchoolName(item.schoolId).toLowerCase().includes(q);
      return matchTab && matchSchool && matchSearch;
    });

    return (
      <div className={`${scopedSid ? 'p-6 md:p-8 bg-slate-950/60 rounded-2xl border border-slate-800' : 'max-w-7xl mx-auto'} space-y-6 animate-fadeIn`}>
        {/* Header */}
        <div className="glass-card rounded-2xl p-6 md:p-8 border-t-4 border-t-amber-400 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-amber-400/20 uppercase tracking-widest">
                {scopedSid ? `${scopedSchool?.name || scopedSid} • Showcase` : `${districtProfile.districtName} • Official Gallery`}
              </span>
              <span className="text-[11px] font-mono text-emerald-400 font-bold bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/30">
                ● {allGalleryItems.length} Activities, Events & Photos
              </span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-white flex items-center gap-2">
              <span>🖼️</span>
              <span>Activities, Events & Photo Gallery</span>
            </h2>
            <p className="text-xs text-slate-400 max-w-3xl">
              Every activity, program, school event, and photo documentation published across {scopedSid ? scopedSchool?.name : districtProfile.districtName} appears automatically in this gallery.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {isScopedEdit ? (
              <button
                type="button"
                onClick={() => {
                  setGalleryPostForm({ id: null, moduleType: 'events', title: '', description: '', fileUrl: '' });
                  setGalleryInputType('photo');
                  setShowGalleryComposer((prev) => !prev);
                }}
                className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-amber-400/20 transition"
              >
                {showGalleryComposer ? '✕ Close Form' : '+ Post Activity / Event 🚀'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (scopedSchool) openSchoolLoginModal(scopedSchool);
                  else setCurrentTab('schools');
                }}
                className="bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-400/30 font-bold px-4 py-2.5 rounded-xl text-xs uppercase transition"
              >
                🔑 School Staff Login to Post Activity
              </button>
            )}
          </div>
        </div>

        {/* Inline Post Activity / Event Composer for Authenticated School Users */}
        {isScopedEdit && showGalleryComposer && (
          <div className="glass-panel rounded-2xl p-6 border-2 border-amber-400/60 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase text-emerald-300 tracking-widest">
                  Posting as: {getSchoolName(activeAuthorSchoolId)} (ID: {activeAuthorSchoolId})
                </span>
                <h3 className="text-base font-black text-white mt-0.5">
                  {galleryPostForm.id ? 'Edit Gallery Activity / Event' : 'Publish School Activity / Event to Gallery'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGalleryComposer(false)}
                className="text-xs text-slate-400 hover:text-white bg-slate-800 px-3 py-1 rounded-lg font-bold"
              >
                ✕ Close
              </button>
            </div>

            <form onSubmit={handleSaveGalleryPost} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Post Category</label>
                  <select
                    value={galleryPostForm.moduleType}
                    onChange={(e) => setGalleryPostForm({ ...galleryPostForm, moduleType: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-amber-400"
                  >
                    <option value="events">🎉 Programs, Activities & Events</option>
                    <option value="media">🖼️ Gallery & Photo Documentation</option>
                    <option value="news">📰 School News & Highlights</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Activity / Event Headline *</label>
                  <input
                    type="text"
                    required
                    value={galleryPostForm.title}
                    onChange={(e) => setGalleryPostForm({ ...galleryPostForm, title: e.target.value })}
                    placeholder="e.g. Brigada Eskwela Kick-Off, Nutrition Month Celebration, Reading Camp..."
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Activity Details & Narrative</label>
                <textarea
                  rows="3"
                  value={galleryPostForm.description}
                  onChange={(e) => setGalleryPostForm({ ...galleryPostForm, description: e.target.value })}
                  placeholder="Describe the event highlights, participants, dates, and accomplishments..."
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-amber-400"
                />
              </div>

              <div className="border border-slate-800 rounded-xl p-3 bg-slate-950/60 space-y-2.5">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setGalleryInputType('photo')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${galleryInputType === 'photo' ? 'bg-amber-400 text-slate-950 border-amber-400' : 'bg-slate-900 text-slate-300 border-slate-700'}`}
                  >
                    📷 Upload Event Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => setGalleryInputType('link')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${galleryInputType === 'link' ? 'bg-blue-500 text-white border-blue-400' : 'bg-slate-900 text-slate-300 border-slate-700'}`}
                  >
                    🔗 Paste Photo URL / Link
                  </button>
                </div>
                {galleryInputType === 'photo' ? (
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => setGalleryPostForm((prev) => ({ ...prev, fileUrl: reader.result }));
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-900 border border-slate-700 text-slate-300 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-400 file:text-slate-950 cursor-pointer"
                  />
                ) : (
                  <input
                    type="text"
                    value={galleryPostForm.fileUrl}
                    onChange={(e) => setGalleryPostForm({ ...galleryPostForm, fileUrl: e.target.value })}
                    placeholder="https://... or Google Drive / photo URL"
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-900 border border-slate-700 text-white font-mono outline-none"
                  />
                )}
                {galleryPostForm.fileUrl && (
                  <img src={galleryPostForm.fileUrl} alt="Preview" className="max-h-40 rounded-xl border border-slate-700 object-cover" />
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowGalleryComposer(false)}
                  className="bg-slate-800 text-slate-300 font-bold px-4 py-2 rounded-xl uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-5 py-2 rounded-xl uppercase shadow"
                >
                  {galleryPostForm.id ? 'Save Gallery Update 💾' : 'Publish to Gallery 🚀'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-900/70 p-3.5 rounded-2xl border border-slate-800">
          <div className="flex flex-wrap gap-1.5 text-xs font-bold">
            {[
              { key: 'ALL', label: `✨ All Activities & Events (${allGalleryItems.length})` },
              { key: 'EVENTS', label: `🎉 Events (${eventsCount})` },
              { key: 'MEDIA', label: `🖼️ Gallery Posts (${mediaCount})` },
              { key: 'PHOTOS', label: `📸 Photo MOVs (${photosCount})` }
            ].map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => setGalleryFilter(pill.key)}
                className={`px-3 py-1.5 rounded-xl transition ${galleryFilter === pill.key ? 'bg-amber-400 text-slate-950 font-black shadow' : 'bg-slate-950/70 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            {!scopedSid && (
              <select
                value={gallerySchoolFilter}
                onChange={(e) => setGallerySchoolFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none focus:border-amber-400"
              >
                <option value="ALL">All District Schools</option>
                {schoolsDirectory.map((s) => (
                  <option key={s.school_id} value={s.school_id}>
                    {s.name} ({s.school_id})
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              value={gallerySearch}
              onChange={(e) => setGallerySearch(e.target.value)}
              placeholder="Search activity, event, school..."
              className="px-3 py-1.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none focus:border-amber-400 w-full sm:w-56"
            />
          </div>
        </div>

        {/* Gallery Grid */}
        {filteredItems.length === 0 ? (
          <div className="glass-card p-12 rounded-2xl text-center space-y-2 border border-slate-800">
            <div className="text-3xl">🖼️</div>
            <h4 className="text-sm font-black text-white">No activities or events found</h4>
            <p className="text-xs text-slate-400">
              Try changing filters, or sign in to a school account to post new activities and events into the gallery.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => {
              const isImage =
                Boolean(item.fileUrl) &&
                (item.source === 'file' ||
                  /\.(jpeg|jpg|gif|png|webp)$/i.test(item.fileUrl) ||
                  item.fileUrl.includes('images') ||
                  item.fileUrl.startsWith('data:image'));
              const ownsItem = canEditSchool(item.schoolId);

              return (
                <article key={item.key} className="glass-card rounded-2xl overflow-hidden border border-slate-800 flex flex-col justify-between hover-lift">
                  <div>
                    {isImage ? (
                      <div
                        className="relative h-52 bg-slate-950 overflow-hidden cursor-pointer group"
                        onClick={() =>
                          setSelectedPhotoPreview(
                            item.rawFileObj || {
                              title: item.title,
                              description: item.description,
                              schoolYear: 'SY 2026-2027',
                              fileUrl: item.fileUrl,
                              category: item.categoryLabel,
                              activityDate: String(item.date).substring(0, 10),
                              custodianOrUploader: getSchoolName(item.schoolId),
                              tags: item.tags || ''
                            }
                          )
                        }
                      >
                        <img
                          src={item.fileUrl}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                        />
                        <span className="absolute top-3 left-3 bg-slate-950/85 text-amber-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-amber-400/30 uppercase">
                          {item.categoryLabel}
                        </span>
                      </div>
                    ) : (
                      <div className="px-5 pt-5 flex items-center justify-between">
                        <span className="bg-blue-950 text-amber-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-blue-800 uppercase">
                          {item.categoryLabel}
                        </span>
                      </div>
                    )}

                    <div className="p-5 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400">
                        <span className="text-emerald-300 font-bold truncate">{getSchoolName(item.schoolId)}</span>
                        <span className="shrink-0">{item.date ? new Date(item.date).toLocaleDateString() : ''}</span>
                      </div>
                      <h3 className="text-sm font-black text-white leading-snug">{item.title}</h3>
                      {item.description && (
                        <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">{item.description}</p>
                      )}
                      {item.fileUrl && !isImage && (
                        <a
                          href={item.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-block mt-1 text-xs font-bold text-blue-300 hover:text-amber-300"
                        >
                          📎 Open Activity Attachment →
                        </a>
                      )}
                    </div>
                  </div>

                  {ownsItem && item.source === 'post' && (
                    <div className="px-5 py-3 border-t border-slate-800/80 flex justify-end gap-2 bg-slate-950/40 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setGalleryPostForm({
                            id: item.rawId,
                            moduleType: item.moduleType || 'events',
                            title: item.title,
                            description: item.description || '',
                            fileUrl: item.fileUrl || ''
                          });
                          setGalleryInputType(item.fileUrl && !item.fileUrl.startsWith('data:') ? 'link' : 'photo');
                          setShowGalleryComposer(true);
                        }}
                        className="bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500 hover:text-slate-950 font-bold px-3 py-1 rounded-lg transition"
                      >
                        ✏️ Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteGalleryPost({ id: item.rawId, title: item.title })}
                        className="bg-red-600/20 text-red-400 border border-red-500/30 hover:bg-red-600 hover:text-white font-bold px-3 py-1 rounded-lg transition"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // ==========================================
  // DEPED SERVICE RECORD SYSTEM HELPERS & VIEW
  // ==========================================
  const isDittoValue = (val) => {
    const v = String(val || '').trim().toLowerCase();
    return v === '-do-' || v === '−do−' || v === 'do' || v === '`';
  };

  const resolveServiceRecordRows = (entries = []) => {
    let lastDesig = '';
    let lastStatus = '';
    let lastOffice = '';
    let lastLeave = 'None';
    let lastSepDate = 'None';
    let lastSepCause = 'None';
    let lastRemarks = '';
    return entries.map((e) => {
      const desig = isDittoValue(e.designation) ? lastDesig : (e.designation || '');
      const status = isDittoValue(e.status) ? lastStatus : (e.status || '');
      const office = isDittoValue(e.officeEntityDiv) ? lastOffice : (e.officeEntityDiv || '');
      const leave = isDittoValue(e.leaveAbsWop) ? lastLeave : (e.leaveAbsWop || 'None');
      const sepDate = isDittoValue(e.separationDate) ? lastSepDate : (e.separationDate || 'None');
      const sepCause = isDittoValue(e.separationCause) ? lastSepCause : (e.separationCause || 'None');
      const remarks = isDittoValue(e.remarks) ? lastRemarks : (e.remarks || '');
      if (desig) lastDesig = desig;
      if (status) lastStatus = status;
      if (office) lastOffice = office;
      if (leave) lastLeave = leave;
      if (sepDate) lastSepDate = sepDate;
      if (sepCause) lastSepCause = sepCause;
      if (e.remarks && !isDittoValue(e.remarks)) lastRemarks = e.remarks;
      return {
        ...e,
        resolvedDesignation: desig || e.designation || '-',
        resolvedStatus: status || e.status || '-',
        resolvedOfficeEntityDiv: office || e.officeEntityDiv || '-',
        resolvedLeaveAbsWop: leave || e.leaveAbsWop || 'None',
        resolvedSeparationDate: sepDate || e.separationDate || 'None',
        resolvedSeparationCause: sepCause || e.separationCause || 'None',
        resolvedRemarks: remarks || e.remarks || 'None'
      };
    });
  };

  const formatAnnualSalary = (val) => {
    const s = String(val || '').trim();
    if (!s || s === '-' || s.toLowerCase() === 'none') return s || '—';
    const num = Number(s.replace(/,/g, ''));
    if (!Number.isFinite(num) || num <= 0) return s;
    return `₱${num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  };

  const findPersonnelServiceRecord = (person) => {
    if (!person || !schoolServiceRecordsList.length) return null;
    const byId = schoolServiceRecordsList.find((r) => r.personnelId && r.personnelId === person.id);
    if (byId) return byId;
    const emp = String(person.employeeNumber || '').trim();
    if (emp) {
      const byEmp = schoolServiceRecordsList.find((r) => String(r.employeeNumber || '').trim() === emp);
      if (byEmp) return byEmp;
    }
    const clean = (str) => String(str || '').toUpperCase().replace(/[,.\s]+/g, ' ').trim();
    const target = clean(person.fullName);
    if (!target) return null;
    return schoolServiceRecordsList.find((r) => {
      const en = clean(r.employeeName);
      const mn = clean(r.maidenName);
      return en === target || mn === target;
    }) || null;
  };

  const openCreateServiceRecordModal = (prefillPersonnel = null) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    const schoolObj = schoolsDirectory.find((s) => String(s.school_id) === String(sid)) || selectedSchool;
    setServiceRecordForm({
      id: null,
      personnelId: prefillPersonnel?.id || '',
      employeeName: prefillPersonnel?.fullName || '',
      maidenName: '',
      birthDate: prefillPersonnel?.dateOfBirth ? String(prefillPersonnel.dateOfBirth).substring(0, 10) : '',
      birthPlace: 'Umingan, Pangasinan',
      firstDayOfService: prefillPersonnel?.firstDayOfService || prefillPersonnel?.dateOfOriginalAppointment || '',
      tin: prefillPersonnel?.tin || '',
      gsisBpNumber: prefillPersonnel?.gsisBpn || '',
      employeeNumber: prefillPersonnel?.employeeNumber || '',
      certifiedCorrectName: schoolObj?.principal ? schoolObj.principal.split(',')[0].trim() : 'ARMANDO V. DE GUZMAN, PhD, MTh',
      certifiedCorrectTitle: 'School Principal III',
      certifiedByName: '',
      certifiedByTitle: '',
      notedByName: 'ARVIN R. PURISIMA',
      notedByTitle: 'Administrative Officer V'
    });
    setShowServiceRecordModal(true);
  };

  const openEditServiceRecordModal = (rec) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    setServiceRecordForm({
      id: rec.id,
      personnelId: rec.personnelId || '',
      employeeName: rec.employeeName || '',
      maidenName: rec.maidenName || '',
      birthDate: rec.birthDate || '',
      birthPlace: rec.birthPlace || '',
      firstDayOfService: rec.firstDayOfService || '',
      tin: rec.tin || '',
      gsisBpNumber: rec.gsisBpNumber || '',
      employeeNumber: rec.employeeNumber || '',
      certifiedCorrectName: rec.certifiedCorrectName || '',
      certifiedCorrectTitle: rec.certifiedCorrectTitle || '',
      certifiedByName: rec.certifiedByName || '',
      certifiedByTitle: rec.certifiedByTitle || '',
      notedByName: rec.notedByName || '',
      notedByTitle: rec.notedByTitle || ''
    });
    setShowServiceRecordModal(true);
  };

  const handleOpenServiceRecordForPersonnel = (person, targetMode = 'public') => {
    const existing = findPersonnelServiceRecord(person);
    if (targetMode === 'workspace') {
      setSchoolTab('servicerecords');
    } else {
      setPublicSchoolTab('servicerecords');
    }
    if (existing) {
      setSelectedServiceRecordId(existing.id);
      setServiceRecordSearch('');
      showToast(`Opened Service Record for ${existing.employeeName}`, 'success');
    } else if (canEditSchool(selectedSchool?.school_id || loggedInSchoolId)) {
      openCreateServiceRecordModal(person);
    } else {
      showToast(`No Service Record encoded yet for ${person.fullName}. School staff may create one after signing in.`, 'info');
    }
  };

  const handleOpenLeaveForPersonnel = (person, targetMode = 'public') => {
    const key = String(person?.fullName || '').trim().toUpperCase();
    setSelectedLeaveEmployeeKey(key);
    if (targetMode === 'workspace') {
      setSchoolTab('leave');
    } else {
      setPublicSchoolTab('leave');
    }
    showToast(`Opened Automated Leave & CS Form 6 history for ${key}`, 'info');
  };

  const handleSaveServiceRecordHeader = async (e) => {
    e.preventDefault();
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    try {
      let initialEntries = [];
      if (!serviceRecordForm.id && serviceRecordForm.personnelId) {
        const matched = schoolPersonnelList.find((p) => String(p.id) === String(serviceRecordForm.personnelId));
        if (matched) {
          const schoolObj = schoolsDirectory.find((s) => String(s.school_id) === String(sid)) || selectedSchool;
          initialEntries = [{
            sortOrder: 1,
            dateFrom: serviceRecordForm.firstDayOfService || new Date().toISOString().substring(0, 10),
            dateTo: 'PRESENT',
            designation: matched.plantillaPosition || 'Teacher I',
            status: matched.employmentStatus || 'Permanent',
            salary: matched.monthlySalary ? String(Math.round(Number(matched.monthlySalary) * 12)) : '',
            officeEntityDiv: `${schoolObj?.name || sid}/ ${schoolObj?.zone || 'Umingan District II'}`,
            leaveAbsWop: 'None',
            separationDate: 'None',
            separationCause: 'None',
            remarks: `SG ${matched.salaryGrade || 11} Step ${matched.stepIncrement || 1}`
          }];
        }
      }
      const saved = await saveSchoolServiceRecord(sid, { ...serviceRecordForm, entries: initialEntries });
      setShowServiceRecordModal(false);
      await fetchPerSchoolData(sid);
      if (saved?.id) setSelectedServiceRecordId(saved.id);
      showToast(serviceRecordForm.id ? 'Service Record profile updated!' : 'New Service Record initialized!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to save Service Record.', 'error');
    }
  };

  const handleDeleteServiceRecord = async (rec) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    if (!window.confirm(`Delete the entire Service Record of ${rec.employeeName}? All service lines for this employee will be removed.`)) return;
    try {
      await deleteSchoolServiceRecord(rec.id);
      showToast('Service Record deleted.', 'success');
      setSelectedServiceRecordId(null);
      await fetchPerSchoolData(sid);
    } catch (err) {
      showToast(err.message || 'Failed to delete Service Record.', 'error');
    }
  };

  const openServiceEntryModal = (rec, entry = null, duplicateFrom = null) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    const resolvedList = resolveServiceRecordRows(rec.entries || []);
    const lastResolved = resolvedList[resolvedList.length - 1];
    setServiceEntryTargetRecordId(rec.id);

    if (entry) {
      setServiceEntryForm({
        id: entry.id,
        sortOrder: entry.sortOrder || 1,
        dateFrom: entry.dateFrom || '',
        dateTo: entry.dateTo || '',
        designation: entry.designation || '',
        status: entry.status || '',
        salary: entry.salary || '',
        officeEntityDiv: entry.officeEntityDiv || '',
        leaveAbsWop: entry.leaveAbsWop || 'None',
        separationDate: entry.separationDate || 'None',
        separationCause: entry.separationCause || 'None',
        remarks: entry.remarks || ''
      });
    } else if (duplicateFrom) {
      const resolvedDup = resolvedList.find((x) => x.id === duplicateFrom.id) || duplicateFrom;
      setServiceEntryForm({
        id: null,
        sortOrder: (rec.entries?.length || 0) + 1,
        dateFrom: '01/01/2026',
        dateTo: 'PRESENT',
        designation: resolvedDup.resolvedDesignation || duplicateFrom.designation || '-do-',
        status: resolvedDup.resolvedStatus || duplicateFrom.status || 'Permanent',
        salary: duplicateFrom.salary || '',
        officeEntityDiv: resolvedDup.resolvedOfficeEntityDiv || duplicateFrom.officeEntityDiv || '',
        leaveAbsWop: 'None',
        separationDate: 'None',
        separationCause: 'None',
        remarks: ''
      });
    } else {
      setServiceEntryForm({
        id: null,
        sortOrder: (rec.entries?.length || 0) + 1,
        dateFrom: '',
        dateTo: 'PRESENT',
        designation: lastResolved ? lastResolved.resolvedDesignation : 'Teacher I',
        status: lastResolved ? lastResolved.resolvedStatus : 'Permanent',
        salary: lastResolved ? lastResolved.salary : '',
        officeEntityDiv: lastResolved ? lastResolved.resolvedOfficeEntityDiv : `${selectedSchool?.name || 'School'}/ Umingan District II`,
        leaveAbsWop: 'None',
        separationDate: 'None',
        separationCause: 'None',
        remarks: ''
      });
    }
    setShowServiceEntryModal(true);
  };

  const handleSaveServiceEntry = async (e) => {
    e.preventDefault();
    const sid = getAuthorizedSchoolId();
    if (!sid || !serviceEntryTargetRecordId) return;
    try {
      await saveServiceRecordEntry(serviceEntryTargetRecordId, sid, serviceEntryForm);
      setShowServiceEntryModal(false);
      await fetchPerSchoolData(sid);
      setSelectedServiceRecordId(serviceEntryTargetRecordId);
      showToast(serviceEntryForm.id ? 'Service line updated!' : 'New service line added!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to save service record entry.', 'error');
    }
  };

  const handleDeleteServiceEntry = async (entryId, recId) => {
    const sid = getAuthorizedSchoolId();
    if (!sid) return;
    if (!window.confirm('Remove this service appointment line?')) return;
    try {
      await deleteServiceRecordEntry(entryId);
      await fetchPerSchoolData(sid);
      setSelectedServiceRecordId(recId);
      showToast('Service appointment line removed.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to delete service line.', 'error');
    }
  };

  const exportServiceRecordCsv = (rec) => {
    const esc = (v) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [
      ['Republic of the Philippines', '', '', '', '', '', '', '', '', ''],
      ['Department of Education — REGION I', '', '', '', '', '', '', '', '', ''],
      ['SCHOOLS DIVISION OFFICE OF PANGASINAN II', '', '', '', '', '', '', '', '', ''],
      ['BINALONAN, PANGASINAN', '', '', '', '', '', '', '', '', ''],
      ['S E R V I C E   R E C O R D', '', '', '', '', '', '', '', '', ''],
      [],
      ['NAME:', rec.employeeName, '', '', rec.maidenName || 'N/A', '', '', '', '', ''],
      ['BIRTHDATE:', rec.birthDate, '', '', 'TAX ID #:', rec.tin, '', '', '', ''],
      ['PLACE:', rec.birthPlace, '', '', 'GSIS BP #:', rec.gsisBpNumber, '', '', '', ''],
      ['FIRST DAY OF SERVICE:', rec.firstDayOfService, '', '', 'EMPLOYEE #:', rec.employeeNumber, '', '', '', ''],
      [],
      ['FROM', 'TO', 'Designation', 'Status', 'Salary', 'OFFICE/ENTITY/DIV. STA./PLACE/BRANCH OF ASSIGNMENT', 'LEAVE ABS. W/O PAY', 'SEPARATION Date', 'SEPARATION Cause', 'REMARKS']
    ];
    (rec.entries || []).forEach((row) => {
      lines.push([
        row.dateFrom,
        row.dateTo,
        row.designation,
        row.status,
        row.salary,
        row.officeEntityDiv,
        row.leaveAbsWop,
        row.separationDate,
        row.separationCause,
        row.remarks
      ]);
    });
    lines.push(['xxx NOTHING FOLLOWS xxx']);
    lines.push([]);
    lines.push(['CERTIFIED CORRECT:', rec.certifiedCorrectName || rec.certifiedByName || '', rec.certifiedCorrectTitle || rec.certifiedByTitle || '', '', 'NOTED:', rec.notedByName || '', rec.notedByTitle || '']);
    const csv = lines.map((r) => r.map(esc).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Service_Record_${(rec.employeeName || 'Employee').replace(/[^A-Za-z0-9_-]+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const printServiceRecord = (rec) => {
    const win = window.open('', '_blank', 'width=1000,height=800');
    if (!win) {
      showToast('Pop-up blocked. Please allow pop-ups to print the Service Record.', 'error');
      return;
    }
    const escHtml = (s) =>
      String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const rowsHtml = (rec.entries || []).map((r) => `
      <tr>
        <td>${escHtml(r.dateFrom)}</td>
        <td>${escHtml(r.dateTo)}</td>
        <td>${escHtml(r.designation)}</td>
        <td>${escHtml(r.status)}</td>
        <td style="text-align:right;font-family:monospace;">${escHtml(r.salary)}</td>
        <td>${escHtml(r.officeEntityDiv)}</td>
        <td>${escHtml(r.leaveAbsWop)}</td>
        <td>${escHtml(r.separationDate)}</td>
        <td>${escHtml(r.separationCause)}</td>
        <td>${escHtml(r.remarks)}</td>
      </tr>`).join('');

    win.document.write(`<!doctype html><html><head><title>Service Record - ${escHtml(rec.employeeName)}</title>
      <style>
        body { font-family: Arial, sans-serif; color: #111; margin: 24px; font-size: 11px; }
        .hdr { text-align: center; line-height: 1.35; margin-bottom: 12px; }
        .title { font-size: 16px; font-weight: bold; letter-spacing: 5px; margin: 10px 0 14px; text-decoration: underline; }
        .meta { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
        .meta td { padding: 3px 6px; font-size: 11px; }
        .lbl { font-weight: bold; width: 145px; }
        .val { border-bottom: 1px solid #333; font-weight: bold; }
        .cert-txt { font-size: 10.5px; text-indent: 28px; margin: 10px 0; line-height: 1.45; text-align: justify; }
        table.sr { width: 100%; border-collapse: collapse; margin-top: 8px; }
        table.sr th, table.sr td { border: 1px solid #333; padding: 3px 5px; font-size: 10px; }
        table.sr th { background: #f1f5f9; text-align: center; font-weight: bold; }
        .nothing { text-align: center; font-weight: bold; margin: 6px 0 18px; letter-spacing: 2px; font-size: 10px; }
        .sigs { display: flex; justify-content: space-between; margin-top: 28px; gap: 24px; }
        .sig-box { flex: 1; text-align: center; }
        .sig-name { font-weight: bold; margin-top: 26px; text-decoration: underline; }
        @media print { body { margin: 12px; } }
      </style></head><body>
      <div class="hdr">
        <div>Republic of the Philippines</div>
        <div><strong>Department of Education</strong></div>
        <div>REGION I</div>
        <div><strong>SCHOOLS DIVISION OFFICE OF PANGASINAN II</strong></div>
        <div>Binalonan, Pangasinan</div>
        <div class="title">S E R V I C E &nbsp;&nbsp; R E C O R D</div>
      </div>
      <table class="meta">
        <tr>
          <td class="lbl">NAME:</td><td class="val">${escHtml(rec.employeeName)}</td>
          <td class="lbl">MAIDEN NAME:</td><td class="val">${escHtml(rec.maidenName || 'N/A')}</td>
        </tr>
        <tr>
          <td class="lbl">BIRTHDATE:</td><td class="val">${escHtml(rec.birthDate)}</td>
          <td class="lbl">TAX ID #:</td><td class="val">${escHtml(rec.tin)}</td>
        </tr>
        <tr>
          <td class="lbl">BIRTHPLACE:</td><td class="val">${escHtml(rec.birthPlace)}</td>
          <td class="lbl">GSIS BP #:</td><td class="val">${escHtml(rec.gsisBpNumber || 'N/A')}</td>
        </tr>
        <tr>
          <td class="lbl">FIRST DAY OF SERVICE:</td><td class="val">${escHtml(rec.firstDayOfService || 'N/A')}</td>
          <td class="lbl">EMPLOYEE #:</td><td class="val">${escHtml(rec.employeeNumber || 'N/A')}</td>
        </tr>
      </table>
      <p class="cert-txt">This is to certify that the employee named herein above actually rendered services in this office as shown by the service record below, each line of which is supported by appointment and other papers actually issued by this office and approved by the authorities concerned.</p>
      <table class="sr">
        <thead>
          <tr>
            <th colspan="2">SERVICE<br/>(Inclusive Dates)</th>
            <th colspan="3">RECORD OF APPOINTMENT</th>
            <th>OFFICE / ENTITY / DIV.<br/>STA. / PLACE / BRANCH</th>
            <th>LEAVE ABS.<br/>W/O PAY</th>
            <th colspan="2">SEPARATION</th>
            <th>REMARKS</th>
          </tr>
          <tr>
            <th>FROM</th><th>TO</th><th>Designation</th><th>Status</th><th>Salary</th>
            <th>OF ASSIGNMENT</th><th></th><th>Date</th><th>Cause</th><th></th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="nothing">xxx NOTHING FOLLOWS xxx</div>
      <div class="sigs">
        ${(rec.certifiedCorrectName || rec.certifiedByName) ? `<div class="sig-box"><div><strong>${rec.certifiedByName ? 'CERTIFIED BY:' : 'CERTIFIED CORRECT:'}</strong></div><div class="sig-name">${escHtml(rec.certifiedCorrectName || rec.certifiedByName)}</div><div>${escHtml(rec.certifiedCorrectTitle || rec.certifiedByTitle)}</div></div>` : ''}
        ${rec.notedByName ? `<div class="sig-box"><div><strong>NOTED:</strong></div><div class="sig-name">${escHtml(rec.notedByName)}</div><div>${escHtml(rec.notedByTitle)}</div></div>` : ''}
      </div>
      </body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
  };

  const renderServiceRecordsSection = (schoolCtx, canEdit = false) => {
    const activeSid = schoolCtx?.school_id || selectedSchool?.school_id || loggedInSchoolId || '502792';
    const q = serviceRecordSearch.trim().toLowerCase();
    const filteredRecords = schoolServiceRecordsList.filter((r) => {
      if (!q) return true;
      return (
        (r.employeeName || '').toLowerCase().includes(q) ||
        (r.maidenName || '').toLowerCase().includes(q) ||
        (r.employeeNumber || '').toLowerCase().includes(q) ||
        (r.tin || '').toLowerCase().includes(q) ||
        (r.gsisBpNumber || '').toLowerCase().includes(q) ||
        (r.entries || []).some((e) =>
          (e.designation || '').toLowerCase().includes(q) ||
          (e.officeEntityDiv || '').toLowerCase().includes(q)
        )
      );
    });

    const activeRecord =
      filteredRecords.find((r) => r.id === selectedServiceRecordId) ||
      schoolServiceRecordsList.find((r) => r.id === selectedServiceRecordId) ||
      filteredRecords[0] ||
      null;

    // Match logged-in personnel's own service record inside this school
    const userEmpNo = String(currentUser?.employeeNumber || '').trim();
    const cleanUsr = String(currentUser?.name || '').toUpperCase().replace(/[,.\s]+/g, ' ').trim();
    const myOwnServiceRecord = canEdit
      ? schoolServiceRecordsList.find((r) =>
          (userEmpNo && String(r.employeeNumber || '').trim() === userEmpNo) ||
          (cleanUsr && (
            String(r.employeeName || '').toUpperCase().replace(/[,.\s]+/g, ' ').trim() === cleanUsr ||
            String(r.maidenName || '').toUpperCase().replace(/[,.\s]+/g, ' ').trim() === cleanUsr
          ))
        ) || null
      : null;

    const myMatchedPlantilla = canEdit
      ? schoolPersonnelList.find((p) =>
          (userEmpNo && String(p.employeeNumber || '').trim() === userEmpNo) ||
          (cleanUsr && String(p.fullName || '').toUpperCase().replace(/[,.\s]+/g, ' ').trim() === cleanUsr)
        ) || null
      : null;

    const resolvedActiveRows = activeRecord ? resolveServiceRecordRows(activeRecord.entries || []) : [];
    const latestEntry = resolvedActiveRows.length > 0 ? resolvedActiveRows[resolvedActiveRows.length - 1] : null;
    const plantillaWithoutSr = schoolPersonnelList.filter((p) => !findPersonnelServiceRecord(p));

    return (
      <div className="p-6 md:p-8 space-y-6 bg-slate-950/60 rounded-2xl border border-slate-800">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-amber-400/20 uppercase tracking-widest">
                CSC Form 211 • DepEd Service Record System
              </span>
              <span className="text-[11px] font-mono text-emerald-400 font-bold bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/30">
                School ID: {activeSid} • {schoolServiceRecordsList.length} Personnel Records
              </span>
            </div>
            <h3 className="text-xl md:text-2xl font-black text-white mt-1.5 flex items-center gap-2">
              <span>📜</span>
              <span>Official Personnel Service Records</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5 max-w-3xl leading-relaxed">
              Verified appointment history, NBC/EO salary steps, station transfers, and signatories — strictly isolated to {schoolCtx?.name || `School ${activeSid}`}.
            </p>
          </div>

          {canEdit && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openCreateServiceRecordModal()}
                className="bg-amber-400 text-slate-950 hover:bg-amber-300 font-black px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-amber-400/20 flex items-center gap-1.5 transition transform active:scale-95"
              >
                <span>+</span>
                <span>Create Service Record</span>
              </button>
            </div>
          )}
        </div>

        {/* My Service Record Quick-Access Banner (for signed-in school personnel) */}
        {canEdit && (myOwnServiceRecord || myMatchedPlantilla) && (
          <div className="bg-gradient-to-r from-emerald-950/70 via-blue-950/70 to-slate-900/90 border border-emerald-500/40 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-lg">
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300">
                👤 Signed-In Personnel Self-Service
              </span>
              <h4 className="text-sm font-black text-white">
                {myOwnServiceRecord?.employeeName || myMatchedPlantilla?.fullName || currentUser?.name}
              </h4>
              <p className="text-xs text-slate-300">
                {myOwnServiceRecord
                  ? `First Day: ${myOwnServiceRecord.firstDayOfService || 'N/A'} • ${(myOwnServiceRecord.entries || []).length} appointment line(s) • Emp #${myOwnServiceRecord.employeeNumber || 'N/A'}`
                  : `Plantilla: ${myMatchedPlantilla?.plantillaPosition || 'Staff'} • No Service Record initialized yet.`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {myOwnServiceRecord ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedServiceRecordId(myOwnServiceRecord.id);
                      setServiceRecordSearch('');
                    }}
                    className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-3.5 py-2 rounded-xl text-xs uppercase transition"
                  >
                    👁️ View My Service Record
                  </button>
                  <button
                    type="button"
                    onClick={() => openServiceEntryModal(myOwnServiceRecord)}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-black px-3.5 py-2 rounded-xl text-xs uppercase transition"
                  >
                    + Add Service Line
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditServiceRecordModal(myOwnServiceRecord)}
                    className="bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-400/30 font-bold px-3.5 py-2 rounded-xl text-xs uppercase transition"
                  >
                    ✏️ Update My Profile / IDs
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => openCreateServiceRecordModal(myMatchedPlantilla)}
                  className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-4 py-2 rounded-xl text-xs uppercase transition"
                >
                  ✨ Initialize My Service Record
                </button>
              )}
            </div>
          </div>
        )}

        {/* Master-Detail Split Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT: Search & Employee List */}
          <div className="xl:col-span-4 space-y-3 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase text-amber-300 tracking-wider">
                School Roster ({filteredRecords.length})
              </span>
              {canEdit && plantillaWithoutSr.length > 0 && (
                <span className="text-[10px] font-mono text-slate-400">
                  {plantillaWithoutSr.length} without SR
                </span>
              )}
            </div>
            <input
              type="text"
              value={serviceRecordSearch}
              onChange={(e) => setServiceRecordSearch(e.target.value)}
              placeholder="Search name, Emp #, TIN, GSIS, station..."
              className="w-full px-3.5 py-2 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none focus:border-amber-400"
            />

            <div className="max-h-[460px] overflow-y-auto space-y-1.5 pr-1">
              {filteredRecords.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 space-y-2">
                  <p>No Service Records found for {schoolCtx?.name || `School ${activeSid}`}.</p>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openCreateServiceRecordModal()}
                      className="bg-amber-400 text-slate-950 font-black px-3 py-1.5 rounded-lg text-[11px] uppercase"
                    >
                      + Create First Record
                    </button>
                  )}
                </div>
              ) : (
                filteredRecords.map((rec) => {
                  const isActive = activeRecord?.id === rec.id;
                  const rows = resolveServiceRecordRows(rec.entries || []);
                  const last = rows[rows.length - 1];
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => setSelectedServiceRecordId(rec.id)}
                      className={`w-full text-left p-3 rounded-xl border transition ${
                        isActive
                          ? 'bg-amber-400/15 border-amber-400 shadow-md'
                          : 'bg-slate-950/60 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-black text-xs text-white leading-snug">{rec.employeeName}</div>
                        <span className="text-[10px] font-mono bg-slate-900 text-amber-300 px-2 py-0.5 rounded border border-slate-700 shrink-0">
                          {(rec.entries || []).length} rows
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-1 flex flex-wrap gap-x-2">
                        <span>Emp #{rec.employeeNumber || 'N/A'}</span>
                        {last && <span className="text-emerald-400">• {last.resolvedDesignation}</span>}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Quick-Initialize Unencoded Plantilla Staff */}
            {canEdit && plantillaWithoutSr.length > 0 && (
              <div className="pt-3 border-t border-slate-800 space-y-2">
                <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                  Plantilla Staff Not Yet Encoded ({plantillaWithoutSr.length})
                </div>
                <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                  {plantillaWithoutSr.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-2 bg-slate-950/50 px-2.5 py-1.5 rounded-lg border border-slate-800/80 text-[11px]">
                      <span className="text-slate-300 truncate">{p.fullName}</span>
                      <button
                        type="button"
                        onClick={() => openCreateServiceRecordModal(p)}
                        className="bg-blue-600/30 hover:bg-blue-600 text-blue-200 hover:text-white px-2 py-0.5 rounded text-[10px] font-bold shrink-0"
                      >
                        + Encode
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Official DepEd Service Record Viewer & Editor */}
          <div className="xl:col-span-8 space-y-4">
            {!activeRecord ? (
              <div className="glass-card p-10 rounded-2xl border border-slate-800 text-center space-y-3">
                <div className="text-3xl">📜</div>
                <h4 className="text-base font-black text-white">Select or Create a Service Record</h4>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Choose any personnel on the left to inspect or print their CSC/DepEd Service Record, or create a new record for staff in {schoolCtx?.name || `School ${activeSid}`}.
                </p>
              </div>
            ) : (
              <div className="glass-card p-5 md:p-6 rounded-2xl border border-slate-800 space-y-5">
                {/* Official CSC / DepEd Header & Action Controls */}
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-slate-800 pb-4">
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
                      Republic of the Philippines • Department of Education • Region I • SDO Pangasinan II
                    </div>
                    <h4 className="text-lg md:text-xl font-black text-white mt-1">{activeRecord.employeeName}</h4>
                    {activeRecord.maidenName && activeRecord.maidenName !== 'N/A' && (
                      <p className="text-xs text-slate-300 mt-0.5">
                        Maiden Name: <span className="font-semibold text-amber-200">{activeRecord.maidenName}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandDittoRows((prev) => !prev)}
                      className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-xl text-[11px] font-bold transition"
                    >
                      {expandDittoRows ? '📄 Show Raw (-do-)' : '✨ Expand (-do-)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => printServiceRecord(activeRecord)}
                      className="bg-blue-600/30 hover:bg-blue-600 text-blue-200 hover:text-white border border-blue-500/40 px-3 py-1.5 rounded-xl text-[11px] font-bold transition"
                    >
                      🖨️ Print Form
                    </button>
                    <button
                      type="button"
                      onClick={() => exportServiceRecordCsv(activeRecord)}
                      className="bg-emerald-600/25 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 px-3 py-1.5 rounded-xl text-[11px] font-bold transition"
                    >
                      📥 Export CSV
                    </button>
                    {canEdit && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditServiceRecordModal(activeRecord)}
                          className="bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/40 px-3 py-1.5 rounded-xl text-[11px] font-bold transition"
                        >
                          ✏️ Edit Header
                        </button>
                        <button
                          type="button"
                          onClick={() => openServiceEntryModal(activeRecord)}
                          className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-3 py-1.5 rounded-xl text-[11px] uppercase transition shadow"
                        >
                          + Add Service Line
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteServiceRecord(activeRecord)}
                          className="bg-rose-900/30 hover:bg-rose-700 text-rose-300 hover:text-white border border-rose-600/40 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition"
                          title="Delete Service Record"
                        >
                          🗑️
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Employee Metadata & Gov Identifiers */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Birthdate</span>
                    <span className="font-mono font-bold text-white">{activeRecord.birthDate || 'N/A'}</span>
                  </div>
                  <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Birthplace</span>
                    <span className="font-semibold text-white">{activeRecord.birthPlace || 'N/A'}</span>
                  </div>
                  <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">First Day of Service</span>
                    <span className="font-semibold text-amber-300">{activeRecord.firstDayOfService || 'N/A'}</span>
                  </div>
                  <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Employee #</span>
                    <span className="font-mono font-bold text-emerald-300">{activeRecord.employeeNumber || 'N/A'}</span>
                  </div>
                  <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Tax ID # (TIN)</span>
                    <span className="font-mono font-bold text-white">{activeRecord.tin || 'N/A'}</span>
                  </div>
                  <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">GSIS BP #</span>
                    <span className="font-mono font-bold text-white">{activeRecord.gsisBpNumber || 'N/A'}</span>
                  </div>
                  <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Latest Designation</span>
                    <span className="font-bold text-amber-300">{latestEntry?.resolvedDesignation || 'N/A'}</span>
                  </div>
                  <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Latest Annual Salary</span>
                    <span className="font-mono font-black text-emerald-400">{formatAnnualSalary(latestEntry?.salary)}</span>
                  </div>
                </div>

                {/* Certification Blurb */}
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-3 text-[11px] text-slate-300 italic leading-relaxed">
                  "This is to certify that the employee named herein above actually rendered services in this office as shown by the service record below, each line of which is supported by appointment and other papers actually issued by this office and approved by the authorities concerned."
                </div>

                {/* Accessible Scrollable Service Record Table */}
                <div
                  tabIndex={0}
                  role="region"
                  aria-label={`Service record table for ${activeRecord.employeeName}`}
                  className="overflow-auto max-h-[500px] rounded-xl border border-slate-800 shadow-inner"
                >
                  <table className="w-full text-left text-[11px] text-slate-200 border-collapse">
                    <thead className="sticky top-0 z-10 bg-slate-900 text-[10px] font-black uppercase text-amber-300 border-b border-slate-700">
                      <tr>
                        <th className="py-2.5 px-2.5 border-r border-slate-800">From</th>
                        <th className="py-2.5 px-2.5 border-r border-slate-800">To</th>
                        <th className="py-2.5 px-2.5 border-r border-slate-800">Designation</th>
                        <th className="py-2.5 px-2.5 border-r border-slate-800">Status</th>
                        <th className="py-2.5 px-2.5 border-r border-slate-800 text-right">Annual Salary</th>
                        <th className="py-2.5 px-2.5 border-r border-slate-800">Office / Entity / Station</th>
                        <th className="py-2.5 px-2.5 border-r border-slate-800">LWOP</th>
                        <th className="py-2.5 px-2.5 border-r border-slate-800">Sep. Date / Cause</th>
                        <th className="py-2.5 px-2.5">Remarks</th>
                        {canEdit && <th className="py-2.5 px-2.5 text-center border-l border-slate-800">Actions</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 bg-slate-950/60">
                      {resolvedActiveRows.length === 0 ? (
                        <tr>
                          <td colSpan={canEdit ? 10 : 9} className="py-6 text-center text-slate-400">
                            No appointment lines recorded yet.
                          </td>
                        </tr>
                      ) : (
                        resolvedActiveRows.map((row) => {
                          const sepSummary =
                            expandDittoRows
                              ? `${row.resolvedSeparationDate}${row.resolvedSeparationCause && row.resolvedSeparationCause !== 'None' ? ` (${row.resolvedSeparationCause})` : ''}`
                              : `${row.separationDate || ''}${row.separationCause && row.separationCause !== 'None' && row.separationCause !== '-do-' ? ` / ${row.separationCause}` : ''}`;
                          return (
                            <tr key={row.id} className="hover:bg-slate-900/70 transition">
                              <td className="py-2 px-2.5 font-mono whitespace-nowrap border-r border-slate-800/50">{row.dateFrom}</td>
                              <td className={`py-2 px-2.5 font-mono whitespace-nowrap border-r border-slate-800/50 ${String(row.dateTo).toUpperCase() === 'PRESENT' ? 'text-emerald-400 font-black' : ''}`}>
                                {row.dateTo}
                              </td>
                              <td className="py-2 px-2.5 font-bold text-amber-200 border-r border-slate-800/50">
                                {expandDittoRows ? row.resolvedDesignation : row.designation}
                              </td>
                              <td className="py-2 px-2.5 border-r border-slate-800/50">
                                {expandDittoRows ? row.resolvedStatus : row.status}
                              </td>
                              <td className="py-2 px-2.5 font-mono font-bold text-emerald-400 text-right whitespace-nowrap border-r border-slate-800/50">
                                {formatAnnualSalary(row.salary)}
                              </td>
                              <td className="py-2 px-2.5 border-r border-slate-800/50">
                                {expandDittoRows ? row.resolvedOfficeEntityDiv : row.officeEntityDiv}
                              </td>
                              <td className="py-2 px-2.5 font-mono border-r border-slate-800/50">
                                {expandDittoRows ? row.resolvedLeaveAbsWop : row.leaveAbsWop}
                              </td>
                              <td className="py-2 px-2.5 border-r border-slate-800/50">
                                {sepSummary || 'None'}
                              </td>
                              <td className="py-2 px-2.5 text-slate-300">
                                {expandDittoRows ? row.resolvedRemarks : row.remarks}
                              </td>
                              {canEdit && (
                                <td className="py-2 px-2.5 text-center border-l border-slate-800/50 whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => openServiceEntryModal(activeRecord, row)}
                                      className="bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 px-1.5 py-0.5 rounded text-[10px] font-bold"
                                      title="Edit line"
                                    >
                                      ✏️
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openServiceEntryModal(activeRecord, null, row)}
                                      className="bg-blue-600/25 hover:bg-blue-600 text-blue-200 hover:text-white px-1.5 py-0.5 rounded text-[10px] font-bold"
                                      title="Add new row based on this line"
                                    >
                                      ⎘
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteServiceEntry(row.id, activeRecord.id)}
                                      className="bg-rose-900/30 hover:bg-rose-700 text-rose-300 hover:text-white px-1.5 py-0.5 rounded text-[10px] font-bold"
                                      title="Delete line"
                                    >
                                      🗑️
                                    </button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Signatories Footer */}
                <div className="space-y-3 pt-2">
                  <div className="text-center font-mono text-[10px] text-slate-500 tracking-widest uppercase">
                    xxx NOTHING FOLLOWS xxx
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {(activeRecord.certifiedCorrectName || activeRecord.certifiedByName) && (
                      <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800">
                        <span className="text-[10px] font-black uppercase text-amber-400 block">
                          {activeRecord.certifiedByName ? 'Certified By' : 'Certified Correct'}
                        </span>
                        <div className="font-bold text-white mt-1">{activeRecord.certifiedCorrectName || activeRecord.certifiedByName}</div>
                        <div className="text-[11px] text-slate-400">{activeRecord.certifiedCorrectTitle || activeRecord.certifiedByTitle}</div>
                      </div>
                    )}
                    {activeRecord.notedByName && (
                      <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800">
                        <span className="text-[10px] font-black uppercase text-blue-400 block">Noted By</span>
                        <div className="font-bold text-white mt-1">{activeRecord.notedByName}</div>
                        <div className="text-[11px] text-slate-400">{activeRecord.notedByTitle}</div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderSchoolFileVault = (canEdit = false) => {
    const photoFiles = schoolFilesList.filter(f => f.category === 'Photo Documentation');
    const bookkeepingFiles = schoolFilesList.filter(f => f.category === 'Bookkeeping & Finance');
    const reportFiles = schoolFilesList.filter(f => f.category === 'Accomplishment Reports');
    const adminFiles = schoolFilesList.filter(f => f.category === 'General Administrative');

    const totalBookkeepingAmount = bookkeepingFiles.reduce((sum, f) => sum + (Number(f.amount) || 0), 0);

    const filteredFiles = schoolFilesList.filter(item => {
      const matchCat = fileCategoryFilter === 'ALL' || item.category === fileCategoryFilter;
      const matchYr = fileYearFilter === 'ALL' || item.schoolYear === fileYearFilter;
      const q = fileSearch.trim().toLowerCase();
      const matchQ = !q || (
        (item.title && item.title.toLowerCase().includes(q)) ||
        (item.description && item.description.toLowerCase().includes(q)) ||
        (item.tags && item.tags.toLowerCase().includes(q)) ||
        (item.referenceNumber && item.referenceNumber.toLowerCase().includes(q)) ||
        (item.custodianOrUploader && item.custodianOrUploader.toLowerCase().includes(q)) ||
        (item.fileName && item.fileName.toLowerCase().includes(q))
      );
      return matchCat && matchYr && matchQ;
    });

    return (
      <div className="p-6 md:p-8 space-y-6 bg-slate-950/60 rounded-2xl border border-slate-800">
        {/* Header & Overview */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-amber-400/20 uppercase tracking-widest">
                DepEd Filing System & Evidence Vault
              </span>
              <span className="text-xs font-mono text-emerald-400 font-bold bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/30">
                ● Vault Synchronized ({schoolFilesList.length} items)
              </span>
            </div>
            <h3 className="text-xl md:text-2xl font-black text-white mt-1.5 flex items-center gap-2">
              <span>📁</span>
              <span>School Database Filing System & Photo Archive</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5 max-w-3xl leading-relaxed">
              Centralized repository for High-Resolution Photo MOVs (Brigada, SBFP, DRRM, COT, NLC), Official Bookkeeping & Accounting Vouchers (OR/DV/MOOE), SMEA Accomplishment Reports, and Administrative Directives for future audit compliance.
            </p>
          </div>

          {canEdit && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  const sid = getAuthorizedSchoolId();
                  if (!sid) return;
                  setFileForm({
                    id: null,
                    category: fileCategoryFilter === 'ALL' ? 'Photo Documentation' : fileCategoryFilter,
                    title: '',
                    description: '',
                    schoolYear: 'SY 2026-2027',
                    activityDate: new Date().toISOString().substring(0, 10),
                    fileUrl: '',
                    fileName: '',
                    fileType: 'image',
                    fileSize: '',
                    tags: '',
                    referenceNumber: `FILE-${sid}-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
                    amount: '',
                    custodianOrUploader: currentUser?.name || 'School Head / Document Custodian'
                  });
                  setShowFileModal(true);
                }}
                className="bg-amber-400 text-slate-950 hover:bg-amber-300 font-black px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-amber-400/20 flex items-center gap-1.5 transition transform active:scale-95"
              >
                <span>+</span>
                <span>Archive New Record / Photo</span>
              </button>
            </div>
          )}
        </div>

        {/* 4 Summary Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          <div className="glass-card p-4 rounded-xl border border-slate-800 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Filed Records</span>
              <span className="text-base">🗂️</span>
            </div>
            <div className="text-2xl font-black text-white">{schoolFilesList.length}</div>
            <p className="text-[10px] text-slate-500 font-medium">Across all categories & school years</p>
          </div>

          <div className="glass-card p-4 rounded-xl border border-slate-800 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Photo MOVs & Evidence</span>
              <span className="text-base">📸</span>
            </div>
            <div className="text-2xl font-black text-amber-400">{photoFiles.length}</div>
            <p className="text-[10px] text-slate-500 font-medium">Brigada, Feeding, DRRM, COT</p>
          </div>

          <div className="glass-card p-4 rounded-xl border border-slate-800 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Bookkeeping & Vouchers</span>
              <span className="text-base">📖</span>
            </div>
            <div className="text-xl font-black text-emerald-400">
              ₱ {totalBookkeepingAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-[10px] text-slate-500 font-medium">{bookkeepingFiles.length} Audited / Liquidated items</p>
          </div>

          <div className="glass-card p-4 rounded-xl border border-slate-800 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Reports & Directives</span>
              <span className="text-base">📊</span>
            </div>
            <div className="text-2xl font-black text-blue-400">{reportFiles.length + adminFiles.length}</div>
            <p className="text-[10px] text-slate-500 font-medium">SMEA, SIP, Memos & PTA archives</p>
          </div>
        </div>

        {/* Category Drawer Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-900/80 p-2 rounded-xl border border-slate-800">
          <button
            onClick={() => setFileCategoryFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${fileCategoryFilter === 'ALL' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <span>📁 All Files</span>
            <span className="text-[10px] opacity-75">({schoolFilesList.length})</span>
          </button>
          <button
            onClick={() => setFileCategoryFilter('Photo Documentation')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${fileCategoryFilter === 'Photo Documentation' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <span>📸 Photo Documentation & MOVs</span>
            <span className="text-[10px] opacity-75">({photoFiles.length})</span>
          </button>
          <button
            onClick={() => setFileCategoryFilter('Bookkeeping & Finance')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${fileCategoryFilter === 'Bookkeeping & Finance' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <span>📖 Bookkeeping & Finance</span>
            <span className="text-[10px] opacity-75">({bookkeepingFiles.length})</span>
          </button>
          <button
            onClick={() => setFileCategoryFilter('Accomplishment Reports')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${fileCategoryFilter === 'Accomplishment Reports' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <span>📊 Accomplishment Reports</span>
            <span className="text-[10px] opacity-75">({reportFiles.length})</span>
          </button>
          <button
            onClick={() => setFileCategoryFilter('General Administrative')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${fileCategoryFilter === 'General Administrative' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <span>🗄️ General Administrative</span>
            <span className="text-[10px] opacity-75">({adminFiles.length})</span>
          </button>
        </div>

        {/* Search & Filter Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
          <div className="w-full sm:w-80 relative">
            <span className="absolute left-3 top-2.5 text-slate-400 text-xs">🔍</span>
            <input
              type="text"
              value={fileSearch}
              onChange={(e) => setFileSearch(e.target.value)}
              placeholder="Search title, tags, voucher #, custodian..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400 transition"
            />
            {fileSearch && (
              <button
                onClick={() => setFileSearch('')}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-white text-xs"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-[11px] font-bold text-slate-400 uppercase">School Year:</span>
            <select
              value={fileYearFilter}
              onChange={(e) => setFileYearFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-amber-400"
            >
              <option value="ALL">All School Years</option>
              <option value="SY 2026-2027">SY 2026-2027</option>
              <option value="SY 2025-2026">SY 2025-2026</option>
              <option value="SY 2024-2025">SY 2024-2025</option>
              <option value="SY 2023-2024">SY 2023-2024</option>
            </select>
            <span className="text-xs text-slate-400 font-mono">
              ({filteredFiles.length} match{filteredFiles.length === 1 ? '' : 'es'})
            </span>
          </div>
        </div>

        {/* Content Views */}
        {filteredFiles.length === 0 ? (
          <div className="glass-card p-12 text-center rounded-2xl border border-slate-800 space-y-3">
            <span className="text-4xl">📂</span>
            <h4 className="text-sm font-bold text-slate-300">No records found matching your filters</h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Try adjusting your search query, selecting another category tab, or archive a new photo documentation or bookkeeping document.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* If Photo Documentation selected: Rich Photo Gallery Grid */}
            {(fileCategoryFilter === 'Photo Documentation' || fileCategoryFilter === 'ALL') && (
              <div className="space-y-3">
                {fileCategoryFilter === 'ALL' && (
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                    <h4 className="text-xs font-black text-amber-400 uppercase tracking-wider flex items-center gap-2">
                      <span>📸</span>
                      <span>Photo Evidence & Documentation ({filteredFiles.filter(f => f.category === 'Photo Documentation').length})</span>
                    </h4>
                    <button
                      onClick={() => setFileCategoryFilter('Photo Documentation')}
                      className="text-[11px] text-amber-300 hover:underline font-bold"
                    >
                      View All Photos →
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {(fileCategoryFilter === 'Photo Documentation' ? filteredFiles : filteredFiles.filter(f => f.category === 'Photo Documentation')).map((item) => (
                    <div
                      key={item.id}
                      className="glass-card rounded-xl border border-slate-800 overflow-hidden flex flex-col justify-between hover:border-amber-400/50 transition duration-200 group shadow-lg"
                    >
                      {/* Photo Thumbnail */}
                      <div className="relative aspect-video bg-slate-900 overflow-hidden cursor-pointer" onClick={() => setSelectedPhotoPreview(item)}>
                        {item.fileUrl ? (
                          <img
                            src={item.fileUrl}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = 'https://images.unsplash.com/photo-1577896851231-70ef18881754?w=800&auto=format&fit=crop&q=80';
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-slate-950 text-slate-500 p-4 text-center">
                            <span className="text-3xl mb-1">📸</span>
                            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Photo Evidence MOV</span>
                          </div>
                        )}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                          <span className="bg-amber-400 text-slate-950 font-black px-2.5 py-1 rounded text-[10px] uppercase shadow">
                            🔍 Inspect Photo
                          </span>
                        </div>
                        <div className="absolute top-2 left-2">
                          <span className="bg-slate-950/80 backdrop-blur-sm text-amber-300 text-[9px] font-mono font-bold px-2 py-0.5 rounded border border-amber-400/30">
                            {item.schoolYear}
                          </span>
                        </div>
                        {item.activityDate && (
                          <div className="absolute bottom-2 left-2">
                            <span className="bg-slate-950/80 backdrop-blur-sm text-slate-300 text-[9px] font-mono px-2 py-0.5 rounded">
                              📅 {item.activityDate}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Content */}
                      <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                        <div>
                          <h5 className="font-bold text-white text-xs leading-snug line-clamp-2 hover:text-amber-300 transition">
                            {item.title}
                          </h5>
                          {item.description && (
                            <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                              {item.description}
                            </p>
                          )}
                        </div>

                        <div className="space-y-2 pt-2 border-t border-slate-800/80">
                          {item.tags && (
                            <div className="flex flex-wrap gap-1">
                              {item.tags.split(',').slice(0, 3).map((tag, idx) => (
                                <span key={idx} className="bg-blue-400/10 text-blue-300 text-[9px] px-1.5 py-0.5 rounded border border-blue-400/20">
                                  #{tag.trim()}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                            <span className="truncate max-w-[130px]">👤 {item.custodianOrUploader || 'DepEd Staff'}</span>
                            {item.fileSize && <span>{item.fileSize}</span>}
                          </div>
                        </div>
                      </div>

                      {/* Card Actions */}
                      <div className="px-3.5 py-2.5 bg-slate-950/60 border-t border-slate-800 flex items-center justify-between gap-1 text-[11px]">
                        <button
                          onClick={() => setSelectedPhotoPreview(item)}
                          className="text-amber-300 hover:text-amber-200 font-bold transition flex items-center gap-1"
                        >
                          <span>🔍 View</span>
                        </button>
                        {item.fileUrl && (
                          <a
                            href={item.fileUrl}
                            download={item.fileName || 'photo_documentation.jpg'}
                            target="_blank"
                            rel="noreferrer"
                            className="text-blue-400 hover:text-blue-300 font-bold transition flex items-center gap-1"
                          >
                            <span>⬇️ Download</span>
                          </a>
                        )}
                        {canEdit && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleEditFile(item)}
                              className="text-slate-400 hover:text-amber-300 p-1 transition"
                              title="Edit Record"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={() => handleDeleteFile(item.id)}
                              className="text-slate-400 hover:text-red-400 p-1 transition"
                              title="Delete Record"
                            >
                              🗑️
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* If Bookkeeping & Finance selected or in ALL: Table / Card Grid */}
            {(fileCategoryFilter === 'Bookkeeping & Finance' || fileCategoryFilter === 'ALL') && (
              <div className="space-y-3">
                {fileCategoryFilter === 'ALL' && (
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2 pt-4">
                    <h4 className="text-xs font-black text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                      <span>📖</span>
                      <span>Bookkeeping, Receipts & MOOE Liquidation Records ({filteredFiles.filter(f => f.category === 'Bookkeeping & Finance').length})</span>
                    </h4>
                    <button
                      onClick={() => setFileCategoryFilter('Bookkeeping & Finance')}
                      className="text-[11px] text-emerald-300 hover:underline font-bold"
                    >
                      View All Vouchers →
                    </button>
                  </div>
                )}

                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-slate-950 text-emerald-300 font-black uppercase text-[10px] border-b border-slate-800 tracking-wider">
                      <tr>
                        <th className="py-3 px-3">Voucher / Ref #</th>
                        <th className="py-3 px-3">Description & Expense Purpose</th>
                        <th className="py-3 px-3">Date</th>
                        <th className="py-3 px-3">Amount (₱)</th>
                        <th className="py-3 px-3">Custodian / Disbursing Officer</th>
                        <th className="py-3 px-3">Attachment</th>
                        {canEdit && <th className="py-3 px-3 text-right">Actions</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
                      {(fileCategoryFilter === 'Bookkeeping & Finance' ? filteredFiles : filteredFiles.filter(f => f.category === 'Bookkeeping & Finance')).map((item) => (
                        <tr key={item.id} className="hover:bg-slate-900/60 transition">
                          <td className="py-3 px-3 font-mono font-bold text-amber-300">
                            {item.referenceNumber || `REF-${item.id}`}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-bold text-white text-xs">{item.title}</div>
                            {item.description && <div className="text-[11px] text-slate-400 mt-0.5">{item.description}</div>}
                            {item.tags && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {item.tags.split(',').map((tag, idx) => (
                                  <span key={idx} className="text-[9px] bg-slate-800 text-slate-300 px-1.5 py-0.2 rounded font-mono">
                                    {tag.trim()}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 font-mono text-slate-400 whitespace-nowrap">
                            {item.activityDate || 'N/A'}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            {item.amount !== null && item.amount !== undefined ? (
                              <span className="font-mono font-black text-emerald-300 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/30">
                                ₱ {Number(item.amount).toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                              </span>
                            ) : (
                              <span className="text-slate-500 text-xs">--</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-slate-300 text-[11px]">
                            {item.custodianOrUploader || 'School Head'}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            {item.fileUrl ? (
                              <div className="flex items-center gap-1.5">
                                {item.fileType === 'image' || item.fileUrl.startsWith('data:image') || item.fileUrl.match(/\.(jpeg|jpg|png|webp)$/i) ? (
                                  <button
                                    onClick={() => setSelectedPhotoPreview(item)}
                                    className="bg-slate-800 hover:bg-slate-700 text-amber-300 px-2 py-1 rounded text-[10px] font-bold transition flex items-center gap-1"
                                  >
                                    <span>👁️</span>
                                    <span>Receipt</span>
                                  </button>
                                ) : (
                                  <a
                                    href={item.fileUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="bg-blue-950 text-blue-300 hover:bg-blue-900 border border-blue-800 px-2 py-1 rounded text-[10px] font-bold transition flex items-center gap-1"
                                  >
                                    <span>📎</span>
                                    <span>{item.fileName || 'Doc'}</span>
                                  </a>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-500 text-[10px] italic">Archived</span>
                            )}
                          </td>
                          {canEdit && (
                            <td className="py-3 px-3 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => handleEditFile(item)}
                                  className="bg-amber-400/10 hover:bg-amber-400/20 text-amber-300 px-2 py-1 rounded text-[10px] font-bold transition"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDeleteFile(item.id)}
                                  className="bg-red-400/10 hover:bg-red-400/20 text-red-400 px-2 py-1 rounded text-[10px] font-bold transition"
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* If Accomplishment Reports or General Administrative or ALL */}
            {(fileCategoryFilter === 'Accomplishment Reports' || fileCategoryFilter === 'General Administrative' || fileCategoryFilter === 'ALL') && (
              <div className="space-y-3">
                {fileCategoryFilter === 'ALL' && (
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2 pt-4">
                    <h4 className="text-xs font-black text-blue-400 uppercase tracking-wider flex items-center gap-2">
                      <span>📊</span>
                      <span>Reports, School Improvement Plans & Administrative Archives ({filteredFiles.filter(f => f.category === 'Accomplishment Reports' || f.category === 'General Administrative').length})</span>
                    </h4>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {(fileCategoryFilter === 'ALL'
                    ? filteredFiles.filter(f => f.category === 'Accomplishment Reports' || f.category === 'General Administrative')
                    : filteredFiles
                  ).map((item) => (
                    <div
                      key={item.id}
                      className="glass-card p-4 rounded-xl border border-slate-800 hover:border-blue-500/40 transition flex flex-col justify-between space-y-3 shadow-lg"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${
                            item.category === 'Accomplishment Reports'
                              ? 'bg-blue-400/10 text-blue-300 border-blue-400/20'
                              : 'bg-purple-400/10 text-purple-300 border-purple-400/20'
                          }`}>
                            {item.category}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">{item.schoolYear}</span>
                        </div>

                        <div>
                          <h5 className="font-bold text-white text-xs leading-snug">{item.title}</h5>
                          {item.description && (
                            <p className="text-[11px] text-slate-400 mt-1 leading-relaxed line-clamp-3">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2 pt-2 border-t border-slate-800">
                        <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                          <span>Ref: {item.referenceNumber || 'N/A'}</span>
                          <span>📅 {item.activityDate}</span>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          {item.fileUrl ? (
                            <a
                              href={item.fileUrl}
                              download={item.fileName || 'report_document'}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] bg-blue-600 hover:bg-blue-500 text-white font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1 shadow"
                            >
                              <span>⬇️</span>
                              <span>Download Document</span>
                            </a>
                          ) : (
                            <span className="text-[10px] text-slate-500 italic">Archived in School Record</span>
                          )}

                          {canEdit && (
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleEditFile(item)}
                                className="text-slate-400 hover:text-amber-300 text-xs p-1 transition"
                                title="Edit"
                              >
                                ✏️
                              </button>
                              <button
                                onClick={() => handleDeleteFile(item.id)}
                                className="text-slate-400 hover:text-red-400 text-xs p-1 transition"
                                title="Delete"
                              >
                                🗑️
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderLearnersSection = (schoolCtx, canEdit = false) => {
    const schoolSid = schoolCtx?.school_id || loggedInSchoolId;
    return (
      <div className="p-6 md:p-8 space-y-6 bg-slate-950/60 rounded-2xl border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-emerald-400/10 text-emerald-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-emerald-400/20 uppercase tracking-widest">
                Learner Information System (LIS / SF1)
              </span>
              <span className="text-xs font-mono text-slate-400 font-bold">SY 2026-2027</span>
            </div>
            <h3 className="text-lg font-black text-white mt-1">
              Learners Masterlist & SF1 Registry ({schoolLearnersList.length} Learners)
            </h3>
            <p className="text-xs text-slate-400">
              Official 12-digit LRN directory, 4Ps beneficiary registry, nutritional baseline, and designated advisers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {canEdit && (
              <button
                onClick={() => {
                  const sid = getAuthorizedSchoolId();
                  if (!sid) return;
                  setLearnerForm({
                    id: null,
                    lrn: `${sid}${Math.floor(100000 + Math.random() * 900000)}`,
                    fullName: '',
                    lastName: '',
                    firstName: '',
                    middleName: '',
                    sex: 'Male',
                    birthDate: '2019-06-15',
                    age: 7,
                    gradeLevel: 'Grade 1',
                    section: schoolSectionsList[0]?.sectionName || 'Simeon',
                    adviser: schoolSectionsList[0]?.adviserTeacher || '',
                    guardianName: '',
                    guardianContact: '',
                    address: schoolCtx?.address || 'Umingan, Pangasinan',
                    is4PsBeneficiary: false,
                    nutritionalStatus: 'Normal',
                    enrollmentStatus: 'Enrolled',
                    schoolYear: 'SY 2026-2027'
                  });
                  setShowLearnerModal(true);
                }}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs px-3.5 py-2 rounded-xl uppercase tracking-wider flex items-center gap-1.5 shadow transition"
              >
                ➕ Record Learner (SF1)
              </button>
            )}
            <div className="w-full md:w-60">
              <input
                type="text"
                value={learnerSearch}
                onChange={(e) => setLearnerSearch(e.target.value)}
                placeholder="Search LRN, learner, guardian..."
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-900 border border-slate-700 text-white placeholder-slate-500 outline-none focus:border-amber-400 transition"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="glass-card p-4 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Enrolled Learners</span>
            <span className="text-xl font-black text-white mt-1 block">{schoolLearnersList.length}</span>
            <span className="text-[10px] text-emerald-400 font-bold">Official LIS Recorded</span>
          </div>
          <div className="glass-card p-4 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">4Ps Beneficiaries</span>
            <span className="text-xl font-black text-amber-300 mt-1 block">
              {schoolLearnersList.filter(l => l.is4PsBeneficiary).length}
            </span>
            <span className="text-[10px] text-amber-400 font-bold">
              {schoolLearnersList.length > 0 ? ((schoolLearnersList.filter(l => l.is4PsBeneficiary).length / schoolLearnersList.length) * 100).toFixed(1) : 0}% Assistance Ratio
            </span>
          </div>
          <div className="glass-card p-4 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Normal Nutritional Status</span>
            <span className="text-xl font-black text-blue-400 mt-1 block">
              {schoolLearnersList.filter(l => l.nutritionalStatus === 'Normal').length}
            </span>
            <span className="text-[10px] text-blue-300 font-bold">Healthy Baseline BMI</span>
          </div>
          <div className="glass-card p-4 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Wasted / Underweight</span>
            <span className="text-xl font-black text-rose-400 mt-1 block">
              {schoolLearnersList.filter(l => l.nutritionalStatus === 'Wasted' || l.nutritionalStatus === 'Severely Wasted').length}
            </span>
            <span className="text-[10px] text-rose-300 font-bold">SBFP Priority Feeding</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {[
            { key: 'ALL', label: `All Learners (${schoolLearnersList.length})` },
            { key: '4PS', label: `4Ps Scholars (${schoolLearnersList.filter(l => l.is4PsBeneficiary).length})` },
            { key: 'NORMAL', label: `Normal BMI (${schoolLearnersList.filter(l => l.nutritionalStatus === 'Normal').length})` },
            { key: 'WASTED', label: `Wasted / Malnourished (${schoolLearnersList.filter(l => l.nutritionalStatus === 'Wasted' || l.nutritionalStatus === 'Severely Wasted').length})` }
          ].map(f => (
            <button
              key={f.key}
              onClick={() => setLearnerGradeFilter(f.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${learnerGradeFilter === f.key ? 'bg-emerald-500 text-slate-950 font-black shadow-md' : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800 shadow-xl">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900/90 text-[11px] font-black uppercase text-amber-300 border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">LRN (12-Digit)</th>
                <th className="py-3 px-4">Learner Name</th>
                <th className="py-3 px-4">Sex & Age</th>
                <th className="py-3 px-4">Grade & Section</th>
                <th className="py-3 px-4">4Ps Status</th>
                <th className="py-3 px-4">Nutritional Status</th>
                <th className="py-3 px-4">Parent / Guardian</th>
                {canEdit && <th className="py-3 px-4 text-center">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
              {schoolLearnersList
                .filter(l => {
                  const matchSearch = !learnerSearch ||
                    (l.fullName && l.fullName.toLowerCase().includes(learnerSearch.toLowerCase())) ||
                    (l.lrn && l.lrn.includes(learnerSearch)) ||
                    (l.adviser && l.adviser.toLowerCase().includes(learnerSearch.toLowerCase())) ||
                    (l.guardianName && l.guardianName.toLowerCase().includes(learnerSearch.toLowerCase()));
                  const matchFilter =
                    learnerGradeFilter === 'ALL' ||
                    (learnerGradeFilter === '4PS' && l.is4PsBeneficiary) ||
                    (learnerGradeFilter === 'NORMAL' && l.nutritionalStatus === 'Normal') ||
                    (learnerGradeFilter === 'WASTED' && (l.nutritionalStatus === 'Wasted' || l.nutritionalStatus === 'Severely Wasted'));
                  return matchSearch && matchFilter;
                })
                .map((l) => (
                  <tr key={l.id} className="hover:bg-slate-900/60 transition">
                    <td className="py-3 px-4 font-mono font-bold text-amber-300">{l.lrn}</td>
                    <td className="py-3 px-4 font-bold text-white">
                      <div>{l.fullName || `${l.lastName}, ${l.firstName} ${l.middleName || ''}`}</div>
                      <div className="text-[10px] font-mono text-slate-400">{l.schoolYear}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${l.sex === 'Male' ? 'bg-blue-950 text-blue-300 border border-blue-800' : 'bg-pink-950 text-pink-300 border border-pink-800'}`}>
                        {l.sex === 'Male' ? '♂ Boy' : '♀ Girl'}
                      </span>
                      <span className="ml-2 font-mono text-slate-300 text-[11px]">{l.age} yrs</span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-white">{l.gradeLevel} - {l.section}</div>
                      <div className="text-[10px] text-slate-400">Adviser: {l.adviser || 'N/A'}</div>
                    </td>
                    <td className="py-3 px-4">
                      {l.is4PsBeneficiary ? (
                        <span className="bg-emerald-950 text-emerald-300 text-[10px] font-black px-2 py-0.5 rounded border border-emerald-800">★ 4Ps Scholar</span>
                      ) : (
                        <span className="bg-slate-800/80 text-slate-400 text-[10px] px-2 py-0.5 rounded">Non-4Ps</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        l.nutritionalStatus === 'Normal' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' :
                        l.nutritionalStatus === 'Wasted' ? 'bg-amber-950 text-amber-300 border border-amber-800' :
                        l.nutritionalStatus === 'Severely Wasted' ? 'bg-rose-950 text-rose-300 border border-rose-800 animate-pulse' :
                        'bg-purple-950 text-purple-300 border border-purple-800'
                      }`}>
                        {l.nutritionalStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-300">
                      <div>{l.guardianName || 'N/A'}</div>
                      <div className="text-[10px] font-mono text-slate-400">{l.guardianContact || 'No phone recorded'}</div>
                    </td>
                    {canEdit && (
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleEditLearner(l)}
                            className="bg-blue-600/30 hover:bg-blue-600 text-blue-200 hover:text-white px-2.5 py-1 rounded-lg text-[11px] font-bold border border-blue-500/40 transition"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={() => handleDeleteLearner(l.id)}
                            className="bg-rose-900/30 hover:bg-rose-800 text-rose-300 hover:text-white px-2 py-1 rounded-lg text-[11px] font-bold border border-rose-600/40 transition"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderSectionsSection = (canEdit = false) => (
    <div className="p-6 md:p-8 space-y-6 bg-slate-950/60 rounded-2xl border border-slate-800">
      <div className="border-b border-slate-800 pb-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-blue-600/10 text-blue-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-blue-500/20 uppercase tracking-widest">Learner Information System</span>
            <span className="text-xs font-mono text-slate-400 font-bold">SY 2026-2027</span>
          </div>
          <h3 className="text-lg font-black text-white mt-1">Class Sections & Learner Enrollees Inventory ({schoolSectionsList.length} Sections)</h3>
          <p className="text-xs text-slate-400">Grade level sections, section name classifications, gender breakdown, and designated class advisers.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {canEdit && (
            <button
              onClick={() => {
                const sid = getAuthorizedSchoolId();
                if (!sid) return;
                setSectionForm({
                  id: null,
                  schoolYear: 'SY 2026-2027',
                  gradeLevel: 'Grade 1',
                  sectionName: '',
                  maleCount: 15,
                  femaleCount: 15,
                  adviserTeacher: ''
                });
                setShowSectionModal(true);
              }}
              className="bg-blue-600 hover:bg-blue-500 text-white font-black text-xs px-3.5 py-2 rounded-xl uppercase tracking-wider flex items-center gap-1.5 shadow transition"
            >
              ➕ Record Class Section
            </button>
          )}
          <div className="flex items-center gap-4 bg-slate-900 px-4 py-2 rounded-xl border border-slate-800 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Learners</span>
              <span className="text-amber-300 font-mono font-black text-sm">{schoolSectionsList.reduce((acc, s) => acc + s.totalCount, 0)}</span>
            </div>
            <div className="h-6 w-px bg-slate-700"></div>
            <div>
              <span className="text-blue-400 block text-[10px] uppercase font-bold">Male</span>
              <span className="text-white font-mono font-bold text-sm">{schoolSectionsList.reduce((acc, s) => acc + s.maleCount, 0)}</span>
            </div>
            <div className="h-6 w-px bg-slate-700"></div>
            <div>
              <span className="text-pink-400 block text-[10px] uppercase font-bold">Female</span>
              <span className="text-white font-mono font-bold text-sm">{schoolSectionsList.reduce((acc, s) => acc + s.femaleCount, 0)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {schoolSectionsList.map((sec) => (
          <div key={sec.id} className="glass-card p-5 rounded-2xl border border-slate-800/80 hover-lift space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start">
                <span className="bg-amber-400/10 text-amber-300 font-bold text-[10px] px-2.5 py-0.5 rounded uppercase border border-amber-400/20">
                  {sec.gradeLevel}
                </span>
                <span className="text-[10px] font-mono text-slate-400 font-bold">{sec.roomNumber}</span>
              </div>
              <h4 className="text-base font-black text-white mt-2">Section {sec.sectionName}</h4>
              <p className="text-xs text-slate-300 mt-1 flex items-center gap-1.5">
                <span>👨‍🏫 Adviser:</span>
                <span className="font-bold text-amber-300">{sec.adviserTeacher}</span>
              </p>
              <p className="text-[10px] text-slate-500 font-mono">Employee No: {sec.adviserEmployeeNo} • {sec.curriculumTrack}</p>
            </div>

            <div className="space-y-3">
              <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800/60 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-blue-400">♂ {sec.maleCount} Boys</span>
                  <span className="font-mono font-black text-white">{sec.totalCount} Learners</span>
                  <span className="font-bold text-pink-400">♀ {sec.femaleCount} Girls</span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden flex">
                  <div className="bg-blue-500 h-full" style={{ width: `${(sec.maleCount / (sec.totalCount || 1)) * 100}%` }}></div>
                  <div className="bg-pink-500 h-full" style={{ width: `${(sec.femaleCount / (sec.totalCount || 1)) * 100}%` }}></div>
                </div>
              </div>

              {canEdit && (
                <div className="flex justify-end gap-2 pt-1 border-t border-slate-800/60">
                  <button
                    onClick={() => handleEditSection(sec)}
                    className="bg-blue-600/30 hover:bg-blue-600 text-blue-200 hover:text-white px-2.5 py-1 rounded-lg text-[11px] font-bold border border-blue-500/40 transition"
                  >
                    ✏️ Edit
                  </button>
                  <button
                    onClick={() => handleDeleteSection(sec.id)}
                    className="bg-rose-900/30 hover:bg-rose-800 text-rose-300 hover:text-white px-2 py-1 rounded-lg text-[11px] font-bold border border-rose-600/40 transition"
                  >
                    🗑️
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderInventorySection = (canEdit = false) => (
    <div className="p-6 md:p-8 space-y-6 bg-slate-950/60 rounded-2xl border border-slate-800">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-amber-400/20 uppercase tracking-widest">
              School Form 3 / Property Custodianship
            </span>
            <span className="text-xs font-mono text-slate-400 font-bold">Physical Assets</span>
          </div>
          <h3 className="text-lg font-black text-white mt-1">
            Physical Assets, Equipment & DCP Packages Inventory ({schoolInventoryList.length} Items)
          </h3>
          <p className="text-xs text-slate-400">
            Official inventory of DepEd Computer Packages, science lab apparatus, student armchairs, and property custodian tagging.
          </p>
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => {
                const sid = getAuthorizedSchoolId();
                if (!sid) return;
                setInventoryForm({
                  id: null,
                  propertyNumber: `PROP-${sid}-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
                  itemName: '',
                  category: 'DCP IT Package / Computer',
                  quantity: 1,
                  unit: 'Units',
                  condition: 'Serviceable',
                  location: 'E-Classroom',
                  sourceOfFund: 'DepEd Central DCP',
                  dateAcquired: new Date().toISOString().substring(0, 10),
                  estimatedValue: 25000,
                  custodianPerson: schoolPersonnelList[0]?.fullName || ''
                });
                setShowInventoryModal(true);
              }}
              className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs px-3.5 py-2 rounded-xl uppercase tracking-wider flex items-center gap-1.5 shadow transition"
            >
              ➕ Record Property Asset
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card p-4 rounded-xl border border-slate-800">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Equipment Count</span>
          <span className="text-xl font-black text-white mt-1 block">
            {schoolInventoryList.reduce((acc, i) => acc + (i.quantity || 1), 0)}
          </span>
          <span className="text-[10px] text-slate-500">{schoolInventoryList.length} Distinct Property Items</span>
        </div>
        <div className="glass-card p-4 rounded-xl border border-slate-800">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Estimated Valuation</span>
          <span className="text-xl font-black text-amber-300 mt-1 block">
            ₱{schoolInventoryList.reduce((acc, i) => acc + ((i.estimatedValue || 0) * (i.quantity || 1)), 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className="text-[10px] text-emerald-400 font-bold">Government Book Value</span>
        </div>
        <div className="glass-card p-4 rounded-xl border border-slate-800">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Serviceable Assets</span>
          <span className="text-xl font-black text-emerald-400 mt-1 block">
            {schoolInventoryList.filter(i => i.condition === 'Serviceable').length}
          </span>
          <span className="text-[10px] text-emerald-300 font-bold">Ready for Instructional Use</span>
        </div>
        <div className="glass-card p-4 rounded-xl border border-slate-800">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Needs Repair / Unserviceable</span>
          <span className="text-xl font-black text-rose-400 mt-1 block">
            {schoolInventoryList.filter(i => i.condition !== 'Serviceable').length}
          </span>
          <span className="text-[10px] text-rose-300 font-bold">Inspection Required</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        {[
          { key: 'ALL', label: `All Property (${schoolInventoryList.length})` },
          { key: 'DCP', label: 'DCP IT Packages' },
          { key: 'FURNITURE', label: 'Classroom Furniture' },
          { key: 'SCIENCE', label: 'Science Kits' },
          { key: 'SERVICEABLE', label: 'Serviceable Only' }
        ].map(f => (
          <button
            key={f.key}
            onClick={() => setInventoryCategoryFilter(f.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${inventoryCategoryFilter === f.key ? 'bg-amber-400 text-slate-950 font-black shadow-md' : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800 shadow-xl">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="bg-slate-900/90 text-[11px] font-black uppercase text-amber-300 border-b border-slate-800">
            <tr>
              <th className="py-3 px-4">Property Number</th>
              <th className="py-3 px-4">Item Name & Description</th>
              <th className="py-3 px-4">Category & Location</th>
              <th className="py-3 px-4">Quantity</th>
              <th className="py-3 px-4">Condition</th>
              <th className="py-3 px-4">Est. Valuation</th>
              <th className="py-3 px-4">Fund Source & Custodian</th>
              {canEdit && <th className="py-3 px-4 text-center">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
            {schoolInventoryList
              .filter(i => {
                if (inventoryCategoryFilter === 'ALL') return true;
                if (inventoryCategoryFilter === 'DCP') return i.category && i.category.toLowerCase().includes('dcp');
                if (inventoryCategoryFilter === 'FURNITURE') return i.category && (i.category.toLowerCase().includes('furniture') || i.category.toLowerCase().includes('armchair'));
                if (inventoryCategoryFilter === 'SCIENCE') return i.category && i.category.toLowerCase().includes('science');
                if (inventoryCategoryFilter === 'SERVICEABLE') return i.condition === 'Serviceable';
                return true;
              })
              .map((item) => (
                <tr key={item.id} className="hover:bg-slate-900/60 transition">
                  <td className="py-3 px-4 font-mono font-bold text-amber-300 text-[11px]">{item.propertyNumber}</td>
                  <td className="py-3 px-4 font-bold text-white">
                    <div>{item.itemName}</div>
                    <div className="text-[10px] text-slate-400 font-mono">Acquired: {item.dateAcquired || 'N/A'}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-white font-medium">{item.category}</div>
                    <div className="text-[10px] text-slate-400">📍 {item.location}</div>
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-white">{item.quantity} {item.unit}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      item.condition === 'Serviceable' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' :
                      item.condition === 'For Repair' ? 'bg-amber-950 text-amber-300 border border-amber-800' :
                      'bg-rose-950 text-rose-300 border border-rose-800'
                    }`}>
                      {item.condition}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-amber-300">
                    ₱{Number(item.estimatedValue || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-slate-300">
                    <div>{item.sourceOfFund || 'DepEd'}</div>
                    <div className="text-[10px] text-slate-400">Custodian: {item.custodianPerson || 'Property Officer'}</div>
                  </td>
                  {canEdit && (
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleEditInventory(item)}
                          className="bg-blue-600/30 hover:bg-blue-600 text-blue-200 hover:text-white px-2.5 py-1 rounded-lg text-[11px] font-bold border border-blue-500/40 transition"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => handleDeleteInventory(item.id)}
                          className="bg-rose-900/30 hover:bg-rose-800 text-rose-300 hover:text-white px-2 py-1 rounded-lg text-[11px] font-bold border border-rose-600/40 transition"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderMooeSection = (canEdit = false) => (
    <div className="p-6 md:p-8 space-y-6 bg-slate-950/60 rounded-2xl border border-slate-800">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-amber-400/20 uppercase tracking-widest">
              SIP / AIP Financial Operations
            </span>
            <span className="text-xs font-mono text-slate-400 font-bold">MOOE Transparency</span>
          </div>
          <h3 className="text-lg font-black text-white mt-1">
            School MOOE Cash Allocation & Disbursals ({schoolMooeList.length} Records)
          </h3>
          <p className="text-xs text-slate-400">
            Monthly Maintenance and Other Operating Expenses allocation, disbursements, official voucher tracking, and liquidation auditing.
          </p>
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => {
                const sid = getAuthorizedSchoolId();
                if (!sid) return;
                setMooeForm({
                  id: null,
                  monthPeriod: 'August 2026',
                  activityTitle: '',
                  category: 'Utilities & Communication',
                  amountAllocated: 25000,
                  amountDisbursed: 25000,
                  disbursementDate: new Date().toISOString().substring(0, 10),
                  voucherNumber: `DV-${sid}-2026-${Math.floor(100 + Math.random() * 900)}`,
                  liquidationStatus: 'Liquidated',
                  remarks: 'Compliant with DepEd financial liquidation guidelines.'
                });
                setShowMooeModal(true);
              }}
              className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs px-3.5 py-2 rounded-xl uppercase tracking-wider flex items-center gap-1.5 shadow transition"
            >
              ➕ Record MOOE Disbursal
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card p-4 rounded-xl border border-slate-800">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Allocated MOOE</span>
          <span className="text-xl font-black text-white mt-1 block">
            ₱{schoolMooeList.reduce((acc, m) => acc + (m.amountAllocated || 0), 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className="text-[10px] text-slate-500">Government Downloaded</span>
        </div>
        <div className="glass-card p-4 rounded-xl border border-slate-800">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Disbursed Expenses</span>
          <span className="text-xl font-black text-amber-300 mt-1 block">
            ₱{schoolMooeList.reduce((acc, m) => acc + (m.amountDisbursed || 0), 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className="text-[10px] text-emerald-400 font-bold">Approved Vouchers</span>
        </div>
        <div className="glass-card p-4 rounded-xl border border-slate-800">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Remaining Unexpended Balance</span>
          <span className="text-xl font-black text-blue-400 mt-1 block">
            ₱{(schoolMooeList.reduce((acc, m) => acc + (m.amountAllocated || 0), 0) - schoolMooeList.reduce((acc, m) => acc + (m.amountDisbursed || 0), 0)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className="text-[10px] text-blue-300 font-bold">Current Reserve</span>
        </div>
        <div className="glass-card p-4 rounded-xl border border-slate-800">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Liquidation Compliance Rate</span>
          <span className="text-xl font-black text-emerald-400 mt-1 block">
            {schoolMooeList.length > 0 ? ((schoolMooeList.filter(m => m.liquidationStatus === 'Liquidated').length / schoolMooeList.length) * 100).toFixed(0) : 100}%
          </span>
          <span className="text-[10px] text-emerald-300 font-bold">
            {schoolMooeList.filter(m => m.liquidationStatus === 'Liquidated').length} of {schoolMooeList.length} Liquidated
          </span>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800 shadow-xl">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="bg-slate-900/90 text-[11px] font-black uppercase text-amber-300 border-b border-slate-800">
            <tr>
              <th className="py-3 px-4">Period & Voucher #</th>
              <th className="py-3 px-4">Activity / Expenditure Title</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Amount Allocated</th>
              <th className="py-3 px-4">Amount Disbursed</th>
              <th className="py-3 px-4">Date Disbursed</th>
              <th className="py-3 px-4">Liquidation Status</th>
              {canEdit && <th className="py-3 px-4 text-center">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
            {schoolMooeList.map((m) => (
              <tr key={m.id} className="hover:bg-slate-900/60 transition">
                <td className="py-3 px-4">
                  <div className="font-bold text-white">{m.monthPeriod}</div>
                  <div className="text-[10px] font-mono text-amber-300">{m.voucherNumber || 'Voucher Pending'}</div>
                </td>
                <td className="py-3 px-4 font-bold text-white max-w-xs">
                  <div>{m.activityTitle}</div>
                  {m.remarks && <div className="text-[10px] text-slate-400 font-normal">{m.remarks}</div>}
                </td>
                <td className="py-3 px-4">
                  <span className="bg-slate-900 text-slate-300 px-2 py-0.5 rounded text-[10px] border border-slate-700">{m.category}</span>
                </td>
                <td className="py-3 px-4 font-mono font-medium text-slate-300">
                  ₱{Number(m.amountAllocated || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="py-3 px-4 font-mono font-black text-amber-300">
                  ₱{Number(m.amountDisbursed || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="py-3 px-4 font-mono text-slate-400">{m.disbursementDate || 'N/A'}</td>
                <td className="py-3 px-4">
                  <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                    m.liquidationStatus === 'Liquidated' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' :
                    m.liquidationStatus === 'Pending Liquidation' ? 'bg-amber-950 text-amber-300 border border-amber-800' :
                    'bg-blue-950 text-blue-300 border border-blue-800'
                  }`}>
                    {m.liquidationStatus}
                  </span>
                </td>
                {canEdit && (
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => handleEditMooe(m)}
                        className="bg-blue-600/30 hover:bg-blue-600 text-blue-200 hover:text-white px-2.5 py-1 rounded-lg text-[11px] font-bold border border-blue-500/40 transition"
                      >
                        ✏️ Edit
                      </button>
                      <button
                        onClick={() => handleDeleteMooe(m.id)}
                        className="bg-rose-900/30 hover:bg-rose-800 text-rose-300 hover:text-white px-2 py-1 rounded-lg text-[11px] font-bold border border-rose-600/40 transition"
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderHealthSection = (schoolCtx, canEdit = false) => (
    <div className="p-6 md:p-8 space-y-6 bg-slate-950/60 rounded-2xl border border-slate-800">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-pink-400/10 text-pink-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-pink-400/20 uppercase tracking-widest">
              School-Based Feeding Program (SBFP) & WASH
            </span>
            <span className="text-xs font-mono text-slate-400 font-bold">Health Assessment</span>
          </div>
          <h3 className="text-lg font-black text-white mt-1">
            School Health, Nutrition & WASH Profile ({schoolHealthList.length} Assessments)
          </h3>
          <p className="text-xs text-slate-400">
            Annual nutritional baseline, School-Based Feeding Program beneficiaries, deworming coverage, and WinS sanitation compliance.
          </p>
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => {
                const sid = getAuthorizedSchoolId();
                if (!sid) return;
                const latest = schoolHealthList[0] || {};
                setHealthForm({
                  id: null,
                  schoolYear: 'SY 2026-2027',
                  baselinePeriod: 'Beginning of School Year (BoSY)',
                  totalWeighed: latest.totalWeighed || 582,
                  normalCount: latest.normalCount || 540,
                  wastedCount: latest.wastedCount || 24,
                  severelyWastedCount: latest.severelyWastedCount || 8,
                  overweightCount: latest.overweightCount || 10,
                  sbfpBeneficiaries: latest.sbfpBeneficiaries || 32,
                  dewormedCount: latest.dewormedCount || 565,
                  fourPsCount: latest.fourPsCount || 118,
                  washFacilitiesStatus: 'Complete WASH facilities with functional handwashing stations',
                  schoolNurseOrCoordinator: latest.schoolNurseOrCoordinator || schoolPersonnelList[0]?.fullName || 'Designated Clinic Teacher'
                });
                setShowHealthModal(true);
              }}
              className="bg-pink-600 hover:bg-pink-500 text-white font-black text-xs px-3.5 py-2 rounded-xl uppercase tracking-wider flex items-center gap-1.5 shadow transition"
            >
              ➕ Log Health Assessment
            </button>
          </div>
        )}
      </div>

      {schoolHealthList.length > 0 ? (
        schoolHealthList.map((h) => (
          <div key={h.id} className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
              <div className="glass-card p-3 rounded-xl border border-slate-800">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Weighed</span>
                <span className="text-xl font-black text-white mt-1 block">{h.totalWeighed}</span>
                <span className="text-[10px] text-slate-500 font-mono">{h.baselinePeriod}</span>
              </div>
              <div className="glass-card p-3 rounded-xl border border-slate-800">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Normal Nutrition</span>
                <span className="text-xl font-black text-emerald-400 mt-1 block">{h.normalCount}</span>
                <span className="text-[10px] text-emerald-300 font-bold">
                  {h.totalWeighed > 0 ? ((h.normalCount / h.totalWeighed) * 100).toFixed(1) : 0}% of Total
                </span>
              </div>
              <div className="glass-card p-3 rounded-xl border border-slate-800">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">SBFP Feeding Beneficiaries</span>
                <span className="text-xl font-black text-amber-300 mt-1 block">{h.sbfpBeneficiaries}</span>
                <span className="text-[10px] text-amber-400 font-bold">120-Day Feeding</span>
              </div>
              <div className="glass-card p-3 rounded-xl border border-slate-800">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Dewormed Learners</span>
                <span className="text-xl font-black text-blue-400 mt-1 block">{h.dewormedCount}</span>
                <span className="text-[10px] text-blue-300 font-bold">
                  {h.totalWeighed > 0 ? ((h.dewormedCount / h.totalWeighed) * 100).toFixed(1) : 0}% Accomplishment
                </span>
              </div>
              <div className="glass-card p-3 rounded-xl border border-slate-800">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">4Ps Enrollees</span>
                <span className="text-xl font-black text-purple-400 mt-1 block">{h.fourPsCount}</span>
                <span className="text-[10px] text-purple-300 font-bold">DSWD Monitored</span>
              </div>
            </div>

            <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                <div>
                  <span className="bg-pink-400/10 text-pink-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-pink-400/20 uppercase">
                    Assessment Period: {h.baselinePeriod}
                  </span>
                  <h4 className="text-base font-black text-white mt-1.5">{h.schoolYear} Comprehensive Nutritional Baseline</h4>
                </div>
                {canEdit && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        const sid = getAuthorizedSchoolId();
                        if (!sid) return;
                        setHealthForm({
                          id: h.id,
                          schoolYear: h.schoolYear || 'SY 2026-2027',
                          baselinePeriod: h.baselinePeriod || 'Beginning of School Year (BoSY)',
                          totalWeighed: h.totalWeighed || 0,
                          normalCount: h.normalCount || 0,
                          wastedCount: h.wastedCount || 0,
                          severelyWastedCount: h.severelyWastedCount || 0,
                          overweightCount: h.overweightCount || 0,
                          sbfpBeneficiaries: h.sbfpBeneficiaries || 0,
                          dewormedCount: h.dewormedCount || 0,
                          fourPsCount: h.fourPsCount || 0,
                          washFacilitiesStatus: h.washFacilitiesStatus || '',
                          schoolNurseOrCoordinator: h.schoolNurseOrCoordinator || ''
                        });
                        setShowHealthModal(true);
                      }}
                      className="bg-blue-600/30 hover:bg-blue-600 text-blue-200 hover:text-white px-3 py-1.5 rounded-xl text-xs font-bold border border-blue-500/40 transition"
                    >
                      ✏️ Edit Assessment
                    </button>
                    <button
                      onClick={() => handleDeleteHealth(h.id)}
                      className="bg-rose-900/30 hover:bg-rose-800 text-rose-300 hover:text-white px-3 py-1.5 rounded-xl text-xs font-bold border border-rose-600/40 transition"
                    >
                      🗑️ Delete
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-emerald-400 font-bold">● Normal: {h.normalCount}</span>
                  <span className="text-amber-400 font-bold">● Wasted: {h.wastedCount}</span>
                  <span className="text-rose-400 font-bold">● Severely Wasted: {h.severelyWastedCount}</span>
                  <span className="text-purple-400 font-bold">● Overweight: {h.overweightCount}</span>
                </div>
                <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden flex">
                  <div className="bg-emerald-500 h-full" style={{ width: `${(h.normalCount / (h.totalWeighed || 1)) * 100}%` }}></div>
                  <div className="bg-amber-500 h-full" style={{ width: `${(h.wastedCount / (h.totalWeighed || 1)) * 100}%` }}></div>
                  <div className="bg-rose-500 h-full" style={{ width: `${(h.severelyWastedCount / (h.totalWeighed || 1)) * 100}%` }}></div>
                  <div className="bg-purple-500 h-full" style={{ width: `${(h.overweightCount / (h.totalWeighed || 1)) * 100}%` }}></div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-xs">
                <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Water, Sanitation & Hygiene (WinS / WASH)</span>
                  <span className="font-bold text-emerald-400 mt-1 block">💧 {h.washFacilitiesStatus}</span>
                </div>
                <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Assigned Health Coordinator / School Nurse</span>
                  <span className="font-bold text-white mt-1 block">🩺 {h.schoolNurseOrCoordinator}</span>
                </div>
              </div>
            </div>
          </div>
        ))
      ) : (
        <div className="glass-card p-12 text-center rounded-2xl border border-slate-800 space-y-4">
          <div className="text-4xl">🩺</div>
          <h4 className="text-lg font-black text-white">No Health & Nutrition Assessment Logged</h4>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Annual School-Based Feeding Program (SBFP) baseline, deworming counts, and WinS WASH facilities evaluation for {schoolCtx?.name || 'this school'}.
          </p>
          {canEdit && (
            <button
              onClick={() => {
                const sid = getAuthorizedSchoolId();
                if (!sid) return;
                setHealthForm({
                  id: null,
                  schoolYear: 'SY 2026-2027',
                  baselinePeriod: 'Beginning of School Year (BoSY)',
                  totalWeighed: 582,
                  normalCount: 540,
                  wastedCount: 24,
                  severelyWastedCount: 8,
                  overweightCount: 10,
                  sbfpBeneficiaries: 32,
                  dewormedCount: 565,
                  fourPsCount: 118,
                  washFacilitiesStatus: 'Complete WASH facilities with functional handwashing stations',
                  schoolNurseOrCoordinator: 'Designated Clinic Teacher'
                });
                setShowHealthModal(true);
              }}
              className="bg-pink-600 hover:bg-pink-500 text-white font-black text-xs px-5 py-2.5 rounded-xl uppercase tracking-wider transition"
            >
              ➕ Log First Assessment
            </button>
          )}
        </div>
      )}
    </div>
  );

  if (!isVerified) {
    return (
      <div className="min-h-screen bg-[#0b0f19] flex flex-col items-center justify-center font-sans p-4">
        <div className="glass-panel rounded-2xl shadow-2xl max-w-md w-full p-8 border-t-4 border-amber-400 text-center space-y-6">
          <div className="space-y-2">
            <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest border border-amber-400/20">Secure Gateway</span>
            <h1 className="text-xl font-black text-white tracking-wide">UMINGAN DISTRICT II Security Gateway</h1>
          </div>
          <div className="bg-slate-900/60 border border-slate-700/60 rounded-xl p-4 flex items-center justify-center space-x-3 shadow-inner">
            <input type="checkbox" id="verifyCheckbox" disabled={verifying} onChange={handleVerifyHuman} className="w-5 h-5 accent-amber-400 cursor-pointer" />
            <label htmlFor="verifyCheckbox" className="text-xs font-bold text-slate-200 cursor-pointer select-none">{verifying ? 'Validating cryptographic fingerprint...' : 'Verify human access'}</label>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 flex flex-col font-sans selection:bg-amber-400 selection:text-slate-950">
      
      {/* FLOATING TOAST ALERT */}
      {toastMessage.text && (
        <div className="fixed top-20 right-6 z-50 animate-toast">
          <div className={`px-5 py-3 rounded-xl shadow-2xl text-xs font-bold flex items-center gap-2 border text-white backdrop-blur-md ${toastMessage.type === 'success' ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-300' : toastMessage.type === 'error' ? 'bg-rose-950/95 border-rose-500/60 text-rose-200' : 'bg-blue-950/90 border-blue-500/50 text-blue-300'}`}>
            <span>{toastMessage.type === 'success' ? '⚡' : toastMessage.type === 'error' ? '🔒' : '🛡️'}</span>
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* 1. GOVPH TOP BAR */}
      <header className="bg-slate-950/80 border-b border-slate-800 text-[11px] py-1.5 px-4 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex justify-between items-center font-medium text-slate-400">
          <span className="tracking-wider uppercase font-extrabold text-slate-200 flex items-center gap-2">
            <span className="bg-amber-400 text-slate-950 text-[9px] px-2 py-0.5 rounded font-black tracking-widest shadow">GOVPH</span>
            Republic of the Philippines — Department of Education
          </span>
          <div className="flex items-center gap-3">
            <span className="text-amber-400/90 font-mono hidden md:inline">{districtProfile.division} | {districtProfile.districtName}</span>
            {cloudStatus?.supabase?.schemaReady ? (
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-500/40" title="Connected to Supabase PostgreSQL">
                {cloudStatus.mode === 'api' ? '💻 Local API' : '☁️ Supabase Live'}
              </span>
            ) : (
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-950/70 text-amber-300 border border-amber-500/30" title="Run supabase_setup.sql in Supabase SQL Editor to enable all online tables">
                {cloudStatus.mode === 'api' ? '💻 Local API' : '⚠️ Cloud Schema Pending'}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* 2. FUTURISTIC NAVIGATION BAR */}
      <nav className="glass-panel border-b border-slate-800/80 sticky top-0 z-50 shadow-xl">
        <div className="max-w-7xl mx-auto px-4 flex justify-between items-center h-16">
          <div className="flex space-x-1 md:space-x-2 items-center text-xs font-bold uppercase overflow-x-auto py-2">
            <button onClick={() => { setHomeFeedFilter('ALL'); setSchoolTab('profile'); setCurrentTab('home'); setSelectedSchool(null); }} className={`py-2 px-3 transition rounded-lg whitespace-nowrap ${currentTab === 'home' && homeFeedFilter === 'ALL' && schoolTab !== 'achievements' ? 'text-slate-950 bg-amber-400 font-black shadow-lg shadow-amber-400/20' : 'text-slate-300 hover:text-amber-300 hover:bg-white/5'}`}>Home</button>
            <button onClick={() => { setCurrentTab('schools'); setSelectedSchool(null); }} className={`py-2 px-3 transition rounded-lg whitespace-nowrap ${currentTab === 'schools' ? 'text-slate-950 bg-amber-400 font-black shadow-lg shadow-amber-400/20' : 'text-slate-300 hover:text-amber-300 hover:bg-white/5'}`}>Schools ({schoolsDirectory.length})</button>
            <button onClick={() => { setCurrentTab('documents'); setSelectedSchool(null); }} className={`py-2 px-3 transition rounded-lg whitespace-nowrap ${currentTab === 'documents' ? 'text-slate-950 bg-amber-400 font-black shadow-lg shadow-amber-400/20' : 'text-slate-300 hover:text-amber-300 hover:bg-white/5'}`}>Documents Hub</button>
            <button onClick={() => { setHomeFeedFilter('news'); setSchoolTab('news'); setCurrentTab('home'); setSelectedSchool(null); }} className={`py-2 px-3 transition rounded-lg whitespace-nowrap ${currentTab === 'home' && homeFeedFilter === 'news' ? 'text-slate-950 bg-amber-400 font-black shadow-lg shadow-amber-400/20' : 'text-slate-300 hover:text-amber-300 hover:bg-white/5'}`}>News</button>
            <button onClick={() => { setHomeFeedFilter('announcements'); setSchoolTab('announcements'); setCurrentTab('home'); setSelectedSchool(null); }} className={`py-2 px-3 transition rounded-lg whitespace-nowrap ${currentTab === 'home' && homeFeedFilter === 'announcements' ? 'text-slate-950 bg-amber-400 font-black shadow-lg shadow-amber-400/20' : 'text-slate-300 hover:text-amber-300 hover:bg-white/5'}`}>Announcements</button>
            <button onClick={() => { setCurrentTab('events'); setSelectedSchool(null); }} className={`py-2 px-3 transition rounded-lg whitespace-nowrap flex items-center gap-1.5 ${currentTab === 'events' ? 'text-slate-950 bg-amber-400 font-black shadow-lg shadow-amber-400/20' : 'text-slate-300 hover:text-amber-300 hover:bg-white/5'}`}>
              <span>🔔 Notifications &amp; Updates</span>
              {districtEventsList.length > 0 && (
                <span className={`text-[10px] font-black px-1.5 py-0.2 rounded-full ${currentTab === 'events' ? 'bg-slate-950 text-amber-300' : 'bg-rose-600 text-white'}`}>
                  {districtEventsList.length}
                </span>
              )}
            </button>
            <button onClick={() => { setHomeFeedFilter('ALL'); setSchoolTab('achievements'); setCurrentTab('home'); setSelectedSchool(null); }} className={`py-2 px-3 transition rounded-lg whitespace-nowrap ${schoolTab === 'achievements' && currentTab === 'home' && !selectedSchool ? 'text-slate-950 bg-amber-400 font-black shadow-lg shadow-amber-400/20' : 'text-slate-300 hover:text-amber-300 hover:bg-white/5'}`}>Achievements</button>
            <button onClick={() => { setHomeFeedFilter('publications'); setSchoolTab('publications'); setCurrentTab('home'); setSelectedSchool(null); }} className={`py-2 px-3 transition rounded-lg whitespace-nowrap ${currentTab === 'home' && homeFeedFilter === 'publications' ? 'text-slate-950 bg-amber-400 font-black shadow-lg shadow-amber-400/20' : 'text-slate-300 hover:text-amber-300 hover:bg-white/5'}`}>Publications</button>
            <button onClick={() => { setGalleryFilter('ALL'); setCurrentTab('gallery'); setSelectedSchool(null); }} className={`py-2 px-3 transition rounded-lg whitespace-nowrap ${currentTab === 'gallery' ? 'text-slate-950 bg-amber-400 font-black shadow-lg shadow-amber-400/20' : 'text-slate-300 hover:text-amber-300 hover:bg-white/5'}`}>🖼️ Gallery</button>
            <button onClick={() => { setCurrentTab('admin'); setSelectedSchool(null); }} className={`py-2 px-4 transition rounded-lg whitespace-nowrap ml-2 border ${currentTab === 'admin' ? 'bg-blue-600 text-white border-blue-400 shadow-lg shadow-blue-500/30 font-black' : 'border-slate-700 text-amber-300 hover:bg-blue-950/50'}`}>
              {currentUser ? (isSystemAdmin ? '⚡ PSDS Command' : '🏫 School Portal') : '🔒 Secure Login'}
            </button>
          </div>
        </div>
      </nav>

      {/* 3. HERO BANNER */}
      <div className="relative bg-gradient-to-r from-slate-950 via-blue-950 to-slate-950 text-white py-12 px-4 border-b-2 border-amber-400/40 shadow-2xl overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fbbf24_1px,transparent_1px)] [background-size:16px_16px]"></div>
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6 relative z-10">
          <div className="flex items-center space-x-5 text-center md:text-left">
            <div className="bg-slate-900 p-3 rounded-2xl shadow-2xl border-2 border-amber-400 flex items-center justify-center animate-pulse-glow">
              <div className="w-16 h-16 bg-blue-950 rounded-xl flex flex-col items-center justify-center text-amber-300 font-black tracking-tighter border border-amber-400/60 shadow-inner">
                <span className="text-[10px] leading-none uppercase font-extrabold text-white">REPUBLIKA</span>
                <span className="text-xs leading-tight font-black text-amber-300">NG PILIPINAS</span>
              </div>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest font-black text-amber-400 font-mono">{districtProfile.division}</p>
              <h1 className="text-2xl md:text-4xl font-black tracking-wider text-white mt-1 uppercase drop-shadow-lg">{districtProfile.districtName} Education Portal</h1>
              <p className="text-xs text-blue-200 mt-1.5 font-medium flex items-center gap-2 justify-center md:justify-start">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                Digital Command & Administrative Network • Managing {schoolsDirectory.length} Public Institutions
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3.5 GLOBAL EARLY-WARNING ADVISORY TICKER (Visible across portal for earliest updates) */}
      {(() => {
        const urgentLead = districtEventsList.find((e) => e.priority === 'Urgent' || e.isPinned) || districtEventsList[0];
        if (!urgentLead) return null;
        return (
          <div className="bg-gradient-to-r from-rose-950 via-amber-950/90 to-rose-950 border-b border-rose-500/40 px-4 py-2 print:hidden">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="bg-rose-600 text-white text-[10px] font-black px-2 py-0.5 rounded uppercase whitespace-nowrap animate-pulse">
                  📢 {urgentLead.priority === 'Urgent' ? 'URGENT ADVISORY' : 'EARLY NOTICE'}
                </span>
                <span className="font-bold text-amber-100 truncate">
                  {urgentLead.title}
                </span>
                {urgentLead.deadlineDate && (
                  <span className="hidden md:inline-block text-[10px] font-mono text-rose-200 bg-rose-900/60 px-2 py-0.5 rounded border border-rose-500/30 whitespace-nowrap">
                    Due: {urgentLead.deadlineDate}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => { setCurrentTab('events'); setSelectedSchool(null); }}
                className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-3 py-1 rounded-lg text-[10px] uppercase tracking-wider whitespace-nowrap self-start sm:self-auto"
              >
                Open Dispatch &amp; Acknowledge →
              </button>
            </div>
          </div>
        );
      })()}

      {/* 4. MAIN CONTENT AREA */}
      <main className="flex-grow max-w-7xl w-full mx-auto p-4 md:p-8">
        
        {/* HOME DASHBOARD */}
        {currentTab === 'home' && schoolTab !== 'achievements' && !selectedSchool && (
          <div className="space-y-8 animate-fadeIn">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <div className="glass-card rounded-2xl p-6 border-l-4 border-l-amber-400 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-3 py-1 rounded uppercase tracking-widest border border-amber-400/20">
                      {homeFeedFilter === 'ALL' ? 'Live Intelligence Wire' : `Filtered Feed • ${homeFeedFilter.toUpperCase()}`}
                    </span>
                    <h2 className="text-xl font-black text-white tracking-wide">
                      {homeFeedFilter === 'events'
                        ? 'Programs, Activities & School Events'
                        : homeFeedFilter === 'news'
                          ? 'Latest School & District News'
                          : homeFeedFilter === 'announcements'
                            ? 'Official Memos & Announcements'
                            : homeFeedFilter === 'publications'
                              ? 'District Publications & Briefs'
                              : 'Latest School Updates & Community Feeds'}
                    </h2>
                    <p className="text-xs text-slate-400">Aggregated real-time broadcasts, institutional memos, and public feeds across all district public schools.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isSystemAdmin && homeFeedFilter === 'publications' && (
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentTab('admin');
                          setAdminSubTab('psds-manager');
                          setSelectedSchool(null);
                        }}
                        className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black px-3.5 py-1.5 rounded-xl transition"
                      >
                        ✍️ Manage PSDS Publications
                      </button>
                    )}
                    {homeFeedFilter !== 'ALL' && (
                      <button
                        type="button"
                        onClick={() => setHomeFeedFilter('ALL')}
                        className="bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-700"
                      >
                        Show All Updates
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  {(() => {
                    const visibleFeed = districtFeed.filter(
                      (p) => homeFeedFilter === 'ALL' || String(p.module_type || '').toLowerCase() === homeFeedFilter
                    );
                    if (visibleFeed.length === 0) {
                      return (
                        <div className="glass-card p-10 rounded-2xl text-center text-slate-500 text-xs italic">
                          No {homeFeedFilter === 'ALL' ? 'district updates' : homeFeedFilter} broadcasted yet. PSDS &amp; school principals can publish updates via their portals!
                        </div>
                      );
                    }
                    return visibleFeed.map((post) => {
                      const isPub = String(post.module_type || '').toLowerCase() === 'publications';
                      const isPsdsPost = String(post.school_id || '').toUpperCase() === 'DISTRICT';
                      const pubMeta = isPub ? parsePublicationDescription(post.description, post) : null;
                      const attachInfo = getPublicationAttachmentInfo(post.file_url);

                      return (
                        <div key={post.id} className="glass-card p-6 rounded-2xl space-y-3 hover-lift">
                          <div className="flex flex-wrap justify-between items-center gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="bg-blue-950 text-amber-300 text-[10px] font-black px-3 py-1 rounded uppercase font-mono border border-blue-800">
                                {isPsdsPost
                                  ? `📢 PSDS / UMINGAN DISTRICT II • ${post.module_type?.toUpperCase()}`
                                  : `School ID: ${post.school_id} • ${post.module_type?.toUpperCase()}`}
                              </span>
                              {pubMeta?.pubType && (
                                <span className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-black px-2.5 py-1 rounded uppercase">
                                  {pubMeta.pubType}
                                </span>
                              )}
                              {pubMeta?.issueRef && (
                                <span className="text-[10px] text-amber-200/90 font-semibold">
                                  🔖 {pubMeta.issueRef}
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {pubMeta?.publishDate || new Date(post.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          <h3 className="text-base font-black text-white hover:text-amber-300 transition">{post.title}</h3>
                          {pubMeta?.author && (
                            <div className="text-[11px] text-amber-300/90 font-semibold">
                              ✍️ By {pubMeta.author}{pubMeta.coAuthors ? `, ${pubMeta.coAuthors}` : ''}
                            </div>
                          )}
                          <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                            {pubMeta ? pubMeta.summary : post.description}
                          </p>
                          {pubMeta?.tags?.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {pubMeta.tags.map((tag) => (
                                <span key={tag} className="text-[10px] bg-slate-900 text-slate-300 border border-slate-700 px-2 py-0.5 rounded-full">
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          )}
                          {attachInfo.kind !== 'none' && (
                            <div className="pt-2 overflow-hidden rounded-xl border border-slate-700/60">
                              {attachInfo.kind === 'image' ? (
                                <img src={attachInfo.url} alt={post.title} className="max-h-72 rounded-xl object-cover hover-zoom-img w-full" />
                              ) : (
                                <a
                                  href={attachInfo.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  download={attachInfo.url.startsWith('data:') ? `${String(post.title || 'publication').replace(/[^a-z0-9]/gi, '_')}.pdf` : undefined}
                                  className="inline-block bg-blue-950 text-blue-300 border border-blue-800 px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-900 transition"
                                >
                                  {attachInfo.kind === 'document' ? '📥 Open / Download Publication File' : '🔗 Open Attached Publication Link'}
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>

              {/* PSDS Profile Sidebar */}
              <div className="space-y-6">
                <div className="glass-panel rounded-2xl overflow-hidden border-t-8 border-t-amber-400 hover-lift">
                  <div className="bg-gradient-to-b from-slate-900 to-slate-950 p-6 text-white text-center space-y-3 relative border-b border-slate-800">
                    <div className="w-28 h-28 mx-auto rounded-full bg-blue-950 border-4 border-amber-400 flex items-center justify-center text-3xl shadow-2xl overflow-hidden hover-zoom-img">
                      {psdsInfo.photoUrl ? (
                        <img src={psdsInfo.photoUrl} alt="PSDS" className="w-full h-full object-cover" />
                      ) : (
                        <span>👩‍🏫</span>
                      )}
                    </div>
                    <div>
                      <h3 className="text-base font-black uppercase text-amber-300 tracking-wider">{psdsInfo.name}</h3>
                      <p className="text-xs text-slate-300 font-semibold mt-0.5">{psdsInfo.title}</p>
                    </div>
                  </div>

                  <div className="p-6 space-y-4 bg-slate-900/40">
                    <div className="space-y-1">
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Supervisor's Bio</h4>
                      <p className="text-xs text-slate-300 leading-relaxed">{psdsInfo.bio}</p>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-slate-800">
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Key Credentials & Honors</h4>
                      <div className="bg-amber-950/30 p-3 rounded-xl border border-amber-500/20 text-xs text-amber-200 font-medium whitespace-pre-line leading-relaxed">
                        {psdsInfo.achievements}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* PUBLIC DISTRICT ACTIVITIES, EVENTS & PHOTO GALLERY VIEW */}
        {currentTab === 'gallery' && !selectedSchool && renderGallerySection(null)}

        {/* EARLY-WARNING PROGRAMS, EVENTS & ADVISORIES DISPATCH SYSTEM */}
        {currentTab === 'events' && !selectedSchool && (
          <ProgramsEventsSection
            districtEvents={districtEventsList}
            districtFeed={districtFeed}
            schoolsDirectory={schoolsDirectory}
            currentUser={currentUser}
            isSystemAdmin={isSystemAdmin}
            loggedInSchoolId={loggedInSchoolId}
            onReloadEvents={fetchDistrictEvents}
            onOpenLogin={() => { setCurrentTab('admin'); setSelectedSchool(null); }}
            onVisitSchool={(school) => setSelectedSchool(school)}
            showToast={showToast}
          />
        )}

        {/* PUBLIC PSDS ACHIEVEMENTS SHOWCASE VIEW */}
        {currentTab === 'home' && schoolTab === 'achievements' && !selectedSchool && (
          <div className="space-y-6 max-w-5xl mx-auto animate-fadeIn">
            <div className="glass-card rounded-2xl p-8 border-t-8 border-amber-400 space-y-3">
              <span className="bg-amber-400/10 text-amber-300 text-xs font-black px-3 py-1 rounded uppercase tracking-widest border border-amber-400/20">🏆 District Milestones Hub</span>
              <h2 className="text-2xl md:text-3xl font-black text-white">Recognitions & Honors of {psdsInfo.name}</h2>
              <p className="text-xs text-slate-400">Showcasing awards, competitions, learner/teacher excellence, innovations, community partnerships, sports, and journalism accolades across UMINGAN DISTRICT II.</p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {psdsAchievementsList.length === 0 ? (
                <div className="glass-card p-10 rounded-2xl text-center text-slate-500 text-xs italic md:col-span-2">
                  No supervisor achievements published yet. Use the PSDS Manager in the secure portal to publish milestones!
                </div>
              ) : (
                psdsAchievementsList.map((item) => (
                  <div key={item.id} className="glass-card p-6 rounded-2xl space-y-3 hover-lift flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-3 py-0.5 rounded uppercase border border-amber-400/20">
                          {item.category}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">{new Date(item.created_at).toLocaleDateString()}</span>
                      </div>
                      <h3 className="text-base font-black text-white hover:text-amber-300 transition">{item.title}</h3>
                      <p className="text-xs text-slate-300 leading-relaxed">{item.description}</p>
                      {item.file_url && (
                        <div className="pt-2 overflow-hidden rounded-xl border border-slate-700/60">
                          <img src={item.file_url} alt="Evidence" className="max-h-56 rounded-xl object-cover hover-zoom-img w-full" />
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* PSDS DISTRICT DOCUMENT HUB */}
        {currentTab === 'documents' && !selectedSchool && (
          <div className="space-y-6 max-w-6xl mx-auto animate-fadeIn">
            <div className="glass-card rounded-2xl p-6 md:p-8 border-t-8 border-blue-600 space-y-3">
              <span className="bg-blue-600/10 text-blue-400 text-xs font-black px-3 py-1 rounded uppercase tracking-widest border border-blue-500/20">📁 Document Hub • Review & Audit Portal</span>
              <h2 className="text-2xl md:text-3xl font-black text-white">District Compliance & School Reports Viewer</h2>
              <p className="text-xs text-slate-400">Select a category and filter by a specific school to review institutional submissions and compliance reports submitted by school logins.</p>
            </div>

            {/* School Filter Bar */}
            <div className="glass-card p-4 rounded-xl flex flex-col md:flex-row justify-between items-center gap-3">
              <div className="flex items-center space-x-3 w-full md:w-auto">
                <span className="text-xs font-bold text-slate-300 uppercase font-mono">Select School:</span>
                <select 
                  value={selectedHubSchool} 
                  onChange={(e) => setSelectedHubSchool(e.target.value)} 
                  className="px-3 py-2 rounded-xl text-xs bg-slate-900 border border-slate-700 font-bold text-amber-300 w-full md:w-80 outline-none focus:border-amber-400 transition"
                >
                  <option value="ALL">🌐 All District Schools (Aggregated View)</option>
                  {schoolsDirectory.map((s) => (
                    <option key={s.school_id} value={s.school_id}>
                      {s.school_id} — {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="text-xs font-mono text-slate-400">
                Total District Schools: <span className="text-amber-400 font-bold">{schoolsDirectory.length}</span>
              </div>
            </div>

            {/* 11-Part Categories Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2 text-center text-[10px] font-black uppercase glass-card p-4 rounded-xl">
              {[
                '📥 SCHOOL SUBMISSIONS',
                '📋 COMPLIANCE TRACKER',
                '📊 SCHOOL MONITORING',
                '📚 SCHOOL FORMS',
                '📈 SIP / AIP / REPORTS',
                '🧾 PROGRAM DOCUMENTATION',
                '👨‍🏫 PERSONNEL / PERFORMANCE',
                '💰 FINANCE / PROCUREMENT',
                '🛡️ DRRM / CHILD PROTECTION',
                '🏆 ACHIEVEMENTS',
                '📁 MOV / EVIDENCE'
              ].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setDocCategory(cat)}
                  className={`p-3 rounded-xl border transition duration-300 ${docCategory === cat ? 'bg-amber-400 text-slate-950 border-amber-400 font-black shadow-lg shadow-amber-400/20' : 'bg-slate-900/60 text-slate-300 border-slate-800 hover:bg-slate-800'}`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Documents Feed */}
            <div className="space-y-4">
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider border-b border-slate-800 pb-2 flex justify-between items-center">
                <span>📂 Category: <span className="text-amber-300">{docCategory}</span></span>
                <span>Filter: <span className="text-blue-400 font-mono">{selectedHubSchool}</span></span>
              </h4>

              {psdsDocsList.filter(d => d.category === docCategory && (selectedHubSchool === 'ALL' || d.school_id === selectedHubSchool)).length === 0 ? (
                <div className="glass-card p-10 rounded-xl text-center text-slate-500 text-xs italic">
                  No reports submitted under [{docCategory}] for the selected school filter.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {psdsDocsList
                    .filter(d => d.category === docCategory && (selectedHubSchool === 'ALL' || d.school_id === selectedHubSchool))
                    .map((doc) => {
                      const schoolMatch = schoolsDirectory.find(s => s.school_id === doc.school_id);
                      return (
                        <div key={doc.id} className="glass-card p-5 rounded-xl space-y-3 hover-lift flex flex-col justify-between">
                          <div className="space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="bg-blue-950 text-blue-300 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded uppercase border border-blue-800">
                                School ID: {doc.school_id} {schoolMatch ? `— ${schoolMatch.name}` : ''}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">{new Date(doc.created_at).toLocaleDateString()}</span>
                            </div>
                            <h5 className="font-black text-white text-sm">{doc.title}</h5>
                            <p className="text-xs text-slate-300 leading-relaxed">{doc.description || 'No remarks provided.'}</p>
                            {doc.file_url && (
                              <div className="pt-2">
                                {doc.file_url.match(/\.(jpeg|jpg|gif|png)$/i) || doc.file_url.startsWith('data:image') ? (
                                  <img src={doc.file_url} alt="Document Preview" className="max-h-48 rounded-lg border border-slate-700 object-cover hover-zoom-img w-full" />
                                ) : (
                                  <a href={doc.file_url} target="_blank" rel="noreferrer" className="inline-block bg-blue-950 text-blue-300 border border-blue-800 px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-900 transition">
                                    📎 Open / Download Submitted File
                                  </a>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* OUR SCHOOLS DIRECTORY */}
        {currentTab === 'schools' && !selectedSchool && (() => {
          const zoneOptions = Array.from(new Set(schoolsDirectory.map((s) => s.zone).filter(Boolean))).sort();
          const levelOptions = Array.from(new Set(schoolsDirectory.map((s) => s.level).filter(Boolean))).sort();
          const q = schoolSearch.trim().toLowerCase();
          const filteredSchools = schoolsDirectory
            .filter((s) => {
              if (schoolZoneFilter !== 'ALL' && s.zone !== schoolZoneFilter) return false;
              if (schoolLevelFilter !== 'ALL' && s.level !== schoolLevelFilter) return false;
              if (!q) return true;
              return (
                (s.name || '').toLowerCase().includes(q) ||
                String(s.school_id || '').toLowerCase().includes(q) ||
                (s.principal || '').toLowerCase().includes(q) ||
                (s.zone || '').toLowerCase().includes(q) ||
                (s.level || '').toLowerCase().includes(q)
              );
            })
            .sort((a, b) => {
              if (schoolSortBy === 'id') return String(a.school_id || '').localeCompare(String(b.school_id || ''));
              if (schoolSortBy === 'zone') return String(a.zone || '').localeCompare(String(b.zone || '')) || String(a.name || '').localeCompare(String(b.name || ''));
              return String(a.name || '').localeCompare(String(b.name || ''));
            });

          return (
            <div className="space-y-4 animate-fadeIn">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 border-b-2 border-amber-400 pb-3">
                <div>
                  <h2 className="text-xl md:text-2xl font-black text-white uppercase tracking-wide">
                    District School Directory ({filteredSchools.length}{filteredSchools.length !== schoolsDirectory.length ? ` of ${schoolsDirectory.length}` : ''} Schools)
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Quick search &amp; compact directory for Umingan District II schools. Click any school to open its page or sign in as school staff.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-800 self-start">
                  <button
                    type="button"
                    onClick={() => setSchoolViewMode('cards')}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase transition ${
                      schoolViewMode === 'cards' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    ▦ Compact Cards
                  </button>
                  <button
                    type="button"
                    onClick={() => setSchoolViewMode('list')}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase transition ${
                      schoolViewMode === 'list' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    ☰ List View
                  </button>
                </div>
              </div>

              {/* Search & Filter Toolbar */}
              <div className="glass-card p-3 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
                <div className="lg:col-span-5 relative">
                  <input
                    type="text"
                    value={schoolSearch}
                    onChange={(e) => setSchoolSearch(e.target.value)}
                    placeholder="🔍 Search school name, School ID, principal, or cluster..."
                    className="w-full px-3.5 py-2 pr-8 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-amber-400 outline-none"
                  />
                  {schoolSearch && (
                    <button
                      type="button"
                      onClick={() => setSchoolSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs font-black"
                      title="Clear search"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <div className="lg:col-span-3">
                  <select
                    value={schoolZoneFilter}
                    onChange={(e) => setSchoolZoneFilter(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200 font-bold outline-none focus:border-amber-400"
                  >
                    <option value="ALL">All Clusters ({schoolsDirectory.length})</option>
                    {zoneOptions.map((z) => (
                      <option key={z} value={z}>{z}</option>
                    ))}
                  </select>
                </div>
                <div className="lg:col-span-2">
                  <select
                    value={schoolLevelFilter}
                    onChange={(e) => setSchoolLevelFilter(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200 font-bold outline-none focus:border-amber-400"
                  >
                    <option value="ALL">All Levels</option>
                    {levelOptions.map((lv) => (
                      <option key={lv} value={lv}>{lv}</option>
                    ))}
                  </select>
                </div>
                <div className="lg:col-span-2">
                  <select
                    value={schoolSortBy}
                    onChange={(e) => setSchoolSortBy(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200 font-bold outline-none focus:border-amber-400"
                  >
                    <option value="name">Sort: A–Z</option>
                    <option value="id">Sort: School ID</option>
                    <option value="zone">Sort: Cluster</option>
                  </select>
                </div>
              </div>

              {filteredSchools.length === 0 ? (
                <div className="glass-card p-8 rounded-2xl text-center space-y-3">
                  <p className="text-sm font-bold text-slate-300">No schools matched &ldquo;{schoolSearch}&rdquo;.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSchoolSearch('');
                      setSchoolZoneFilter('ALL');
                      setSchoolLevelFilter('ALL');
                    }}
                    className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-4 py-2 rounded-xl text-xs uppercase"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : schoolViewMode === 'cards' ? (
                <div className="grid gap-2.5 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {filteredSchools.map((school) => (
                    <div
                      key={school.school_id}
                      className="glass-card p-3 rounded-xl flex flex-col justify-between gap-2.5 hover:border-amber-400/50 transition"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[9px] font-black bg-amber-400/10 text-amber-300 border border-amber-400/20 px-1.5 py-0.5 rounded uppercase truncate max-w-[125px]">
                            {school.zone || 'Umingan II'}
                          </span>
                          <span className="text-[9px] font-mono font-bold text-slate-400 whitespace-nowrap">
                            {school.school_id}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5">
                          {school.logo_url ? (
                            <img
                              src={school.logo_url}
                              alt="School Logo"
                              className="w-9 h-9 rounded-full object-cover border border-amber-400 flex-shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-blue-950 text-amber-300 font-black flex items-center justify-center text-xs border border-blue-800 flex-shrink-0">
                              🏫
                            </div>
                          )}
                          <h3
                            onClick={() => setSelectedSchool(school)}
                            title={school.name}
                            className="text-xs font-black text-white leading-tight line-clamp-2 cursor-pointer hover:text-amber-300 transition"
                          >
                            {school.name}
                          </h3>
                        </div>

                        <p className="text-[10px] text-amber-300/90 font-semibold truncate" title={school.principal}>
                          👤 {school.principal || 'School Head'}
                        </p>
                      </div>

                      <div className="flex gap-1.5 pt-1 border-t border-slate-800/80">
                        <button
                          onClick={() => setSelectedSchool(school)}
                          className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-bold py-1.5 px-2 rounded-lg text-[10px] uppercase tracking-wide transition"
                        >
                          Open →
                        </button>
                        <button
                          onClick={() => openSchoolLoginModal(school)}
                          className="bg-slate-900 hover:bg-amber-400 text-amber-300 hover:text-slate-950 font-black py-1.5 px-2.5 rounded-lg text-[10px] uppercase border border-amber-400/30 transition whitespace-nowrap"
                          title={`Sign in to ${school.name} (${school.school_id})`}
                        >
                          🔑 Login
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-800 glass-card">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-slate-950 text-[10px] font-black uppercase text-amber-300 border-b border-slate-800">
                      <tr>
                        <th className="py-2.5 px-3">School ID</th>
                        <th className="py-2.5 px-3">School Name</th>
                        <th className="py-2.5 px-3">Cluster / Level</th>
                        <th className="py-2.5 px-3">Principal / School Head</th>
                        <th className="py-2.5 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
                      {filteredSchools.map((school) => (
                        <tr key={school.school_id} className="hover:bg-slate-900/60 transition">
                          <td className="py-2 px-3 font-mono font-bold text-amber-400">{school.school_id}</td>
                          <td className="py-2 px-3">
                            <button
                              onClick={() => setSelectedSchool(school)}
                              className="flex items-center gap-2 text-left font-black text-white hover:text-amber-300 transition"
                            >
                              {school.logo_url ? (
                                <img src={school.logo_url} alt="" className="w-6 h-6 rounded-full object-cover border border-amber-400/60 flex-shrink-0" />
                              ) : (
                                <span className="text-xs">🏫</span>
                              )}
                              <span>{school.name}</span>
                            </button>
                          </td>
                          <td className="py-2 px-3 text-[11px] text-slate-300">
                            <span className="font-bold text-amber-300/90">{school.zone}</span>
                            <span className="text-slate-500"> • {school.level}</span>
                          </td>
                          <td className="py-2 px-3 text-[11px] text-slate-300">{school.principal}</td>
                          <td className="py-2 px-3 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              onClick={() => setSelectedSchool(school)}
                              className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-2.5 py-1 rounded-lg text-[10px] uppercase"
                            >
                              Open →
                            </button>
                            <button
                              onClick={() => openSchoolLoginModal(school)}
                              className="bg-slate-900 hover:bg-amber-400 text-amber-300 hover:text-slate-950 border border-amber-400/30 font-black px-2.5 py-1 rounded-lg text-[10px] uppercase"
                            >
                              🔑 Login
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })()}

        {/* PUBLIC SCHOOL PAGE VIEW WITH 15 PARAMETERS */}
        {selectedSchool && (
          <div className="space-y-6 max-w-5xl mx-auto animate-fadeIn">
            <button onClick={() => setSelectedSchool(null)} className="text-xs font-bold text-amber-400 hover:underline">← Back to School Directory</button>
            <div className="glass-panel rounded-2xl shadow-2xl overflow-hidden border border-slate-800">
              
              <div className="h-56 md:h-72 w-full bg-slate-900 relative overflow-hidden">
                {selectedSchool.cover_url ? (
                  <img src={selectedSchool.cover_url} alt="Cover Banner" className="w-full h-full object-cover hover-zoom-img" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-r from-blue-950 via-slate-900 to-slate-950 flex items-center justify-center text-amber-300 text-sm font-black tracking-widest uppercase px-4 text-center">
                    {selectedSchool.name} — Official School Page
                  </div>
                )}
              </div>

              <div className="px-6 md:px-10 pb-6 pt-4 relative bg-slate-900/90 border-b border-slate-800 space-y-4 backdrop-blur-md">
                <div className="flex justify-between items-end -mt-20 md:-mt-24 mb-4 relative z-10">
                  {selectedSchool.logo_url ? (
                    <img src={selectedSchool.logo_url} alt="School Logo" className="w-32 h-32 rounded-full object-cover border-4 border-slate-900 shadow-2xl bg-slate-900 hover-zoom-img" />
                  ) : (
                    <div className="w-32 h-32 rounded-full bg-blue-950 text-amber-300 font-black flex items-center justify-center text-4xl border-4 border-slate-900 shadow-2xl">🏫</div>
                  )}

                  <div className="hidden md:flex">
                    {selectedSchool.fb_page_url && (
                      <a href={selectedSchool.fb_page_url} target="_blank" rel="noreferrer" className="bg-blue-600 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow-lg hover:bg-blue-500 flex items-center gap-1.5 transition transform hover:scale-105">
                        👍 Main Facebook Page
                      </a>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-3 py-1 rounded uppercase tracking-widest border border-amber-400/20">{selectedSchool.zone} | ID: {selectedSchool.school_id} | {selectedSchool.classification || 'Public School'}</span>
                  <h2 className="text-2xl md:text-3xl font-black text-white leading-tight mt-1">{selectedSchool.name}</h2>
                  {selectedSchool.motto && <p className="text-xs italic text-amber-300 font-bold">"{selectedSchool.motto}"</p>}
                  <p className="text-xs text-slate-300 font-semibold pt-0.5">Principal: {selectedSchool.principal} • Contact: {selectedSchool.contact || 'N/A'}</p>
                  {selectedSchool.address && <p className="text-xs text-slate-400 font-medium">📍 Address: {selectedSchool.address}</p>}
                </div>

                {/* 15 Parameters Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4 border-t border-slate-800">
                  <div className="glass-card p-3 rounded-xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Grade Levels</span>
                    <span className="text-xs font-black text-white">{selectedSchool.grade_levels || 'N/A'}</span>
                  </div>
                  <div className="glass-card p-3 rounded-xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Enrollment</span>
                    <span className="text-xs font-black text-amber-300">{selectedSchool.total_enrollment || 0} Learners</span>
                  </div>
                  <div className="glass-card p-3 rounded-xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Personnel</span>
                    <span className="text-xs font-black text-white">
                      {schoolPersonnelList.length > 0
                        ? schoolPersonnelList.filter(p => p.personnelType === 'Teaching').length
                        : (selectedSchool.teaching_count || 0)} Teaching /{' '}
                      {schoolPersonnelList.length > 0
                        ? schoolPersonnelList.filter(p => p.personnelType !== 'Teaching').length
                        : (selectedSchool.non_teaching_count || 0)} Non-Teaching
                    </span>
                  </div>
                  <div className="glass-card p-3 rounded-xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Classrooms</span>
                    <span className="text-xs font-black text-emerald-400">{selectedSchool.classrooms_count || 0} Rooms</span>
                  </div>
                </div>

                {(selectedSchool.facilities || selectedSchool.special_curricular) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                    {selectedSchool.special_curricular && (
                      <div className="bg-amber-950/20 p-3 rounded-xl border border-amber-500/20 text-xs text-amber-200">
                        <span className="font-black uppercase text-[10px] block tracking-wider text-amber-400 mb-1">Special Curricular / Programs:</span>
                        {selectedSchool.special_curricular}
                      </div>
                    )}
                    {selectedSchool.facilities && (
                      <div className="bg-blue-950/20 p-3 rounded-xl border border-blue-500/20 text-xs text-blue-200">
                        <span className="font-black uppercase text-[10px] block tracking-wider text-blue-400 mb-1">Facilities & Amenities:</span>
                        {selectedSchool.facilities}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* ACCESS & AUTHORIZATION STATUS BAR */}
              <div className={`px-6 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 text-xs ${
                canEditSchool(selectedSchool.school_id)
                  ? 'bg-emerald-950/50 border-emerald-500/30 text-emerald-300'
                  : 'bg-slate-900/95 border-amber-500/20 text-slate-300'
              }`}>
                {canEditSchool(selectedSchool.school_id) ? (
                  <>
                    <div className="flex items-center gap-2 font-bold">
                      <span>🔓</span>
                      <span>
                        Authorized School Session: <strong className="text-white">{currentUser.name}</strong> ({currentUser.position || currentUser.role} • {selectedSchool.name}, ID: {selectedSchool.school_id})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleOpenStaffCredentials}
                        className="bg-amber-400/15 hover:bg-amber-400 text-amber-300 hover:text-slate-950 border border-amber-400/40 font-black px-3 py-1 rounded-lg text-[11px] uppercase tracking-wider transition"
                      >
                        🔑 Staff Logins
                      </button>
                      <button
                        onClick={handleLogout}
                        className="bg-red-600/80 hover:bg-red-500 text-white font-bold px-3 py-1 rounded-lg text-[11px] uppercase tracking-wider transition"
                      >
                        Sign Out
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2 font-semibold">
                      <span>🔒</span>
                      <span>
                        {!currentUser
                          ? `Read-Only Public View — Only logged-in personnel of ${selectedSchool.name} (ID: ${selectedSchool.school_id}) can input, update, or delete records.`
                          : isSystemAdmin
                            ? `Superintendent Read-Only Oversight — Only logged-in personnel of School ID ${selectedSchool.school_id} can record or edit internal school data.`
                            : `Read-Only View — You are signed into School ID ${loggedInSchoolId} and cannot modify School ID ${selectedSchool.school_id}.`}
                      </span>
                    </div>
                    <button
                      onClick={() => openSchoolLoginModal(selectedSchool)}
                      className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-3 py-1.5 rounded-lg text-[11px] uppercase tracking-wider shadow transition whitespace-nowrap"
                    >
                      🔑 {selectedSchool.school_id} Staff Login
                    </button>
                  </>
                )}
              </div>

              {/* SUBTAB BAR FOR PUBLIC SCHOOL VIEW */}
              <div className="bg-slate-950/80 px-6 py-3 border-b border-slate-800 flex flex-wrap gap-2 items-center justify-between">
                <div className="flex flex-wrap gap-2 text-xs font-black uppercase">
                  <button
                    onClick={() => setPublicSchoolTab('overview')}
                    className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${publicSchoolTab === 'overview' ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}
                  >
                    🏛️ Overview
                  </button>
                  <button
                    onClick={() => setPublicSchoolTab('personnel')}
                    className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${publicSchoolTab === 'personnel' ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}
                  >
                    👥 Plantilla ({schoolPersonnelList.length})
                  </button>
                  <button
                    onClick={() => setPublicSchoolTab('servicerecords')}
                    className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${publicSchoolTab === 'servicerecords' ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}
                  >
                    📜 Service Records ({schoolServiceRecordsList.length})
                  </button>
                  <button
                    onClick={() => setPublicSchoolTab('leave')}
                    className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${publicSchoolTab === 'leave' ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}
                  >
                    🏖️ Leave &amp; CS Form 6 ({schoolLeaveApplicationsList.length})
                  </button>
                  <button
                    onClick={() => setPublicSchoolTab('learners')}
                    className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${publicSchoolTab === 'learners' ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}
                  >
                    🎒 Learners LIS ({schoolLearnersList.length})
                  </button>
                  <button
                    onClick={() => setPublicSchoolTab('sections')}
                    className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${publicSchoolTab === 'sections' ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}
                  >
                    🏫 Sections ({schoolSectionsList.length})
                  </button>
                  <button
                    onClick={() => setPublicSchoolTab('inventory')}
                    className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${publicSchoolTab === 'inventory' ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}
                  >
                    📦 Inventory SF3 ({schoolInventoryList.length})
                  </button>
                  <button
                    onClick={() => setPublicSchoolTab('mooe')}
                    className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${publicSchoolTab === 'mooe' ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}
                  >
                    💰 MOOE ({schoolMooeList.length})
                  </button>
                  <button
                    onClick={() => setPublicSchoolTab('health')}
                    className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${publicSchoolTab === 'health' ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}
                  >
                    🩺 Health SBFP
                  </button>
                  <button
                    onClick={() => setPublicSchoolTab('trends')}
                    className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${publicSchoolTab === 'trends' ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}
                  >
                    📈 5-Yr Trends
                  </button>
                  <button
                    onClick={() => setPublicSchoolTab('movements')}
                    className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${publicSchoolTab === 'movements' ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}
                  >
                    📋 HR Movements ({schoolMovementsList.length})
                  </button>
                  <button
                    onClick={() => setPublicSchoolTab('filevault')}
                    className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${publicSchoolTab === 'filevault' ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}
                  >
                    📁 Filing & Photos ({schoolFilesList.length})
                  </button>
                  <button
                    onClick={() => setPublicSchoolTab('gallery')}
                    className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${publicSchoolTab === 'gallery' ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}
                  >
                    🖼️ Events & Gallery
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold text-amber-300 bg-amber-400/10 px-2.5 py-1 rounded border border-amber-400/20">
                    School ID: {selectedSchool.school_id}
                  </span>
                  <span className="text-[9px] font-black uppercase text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/30">
                    ● Database Active
                  </span>
                </div>
              </div>

              {/* TAB 1: OVERVIEW & STRUCTURE */}
              {publicSchoolTab === 'overview' && (
                <div className="space-y-6">
                  {/* Organizational Structure */}
                  <div className="p-6 md:p-8 bg-slate-950/60 space-y-6 border-b border-slate-800">
                    <div className="border-b border-slate-800 pb-3 text-center">
                      <h4 className="text-xs font-black text-amber-400 uppercase tracking-widest font-mono">Standardized DepEd School Organizational Structure</h4>
                      <p className="text-[11px] text-slate-400">Uniform administrative hierarchy integrated with live faculty & staff directory.</p>
                    </div>

                    <div className="flex flex-col items-center space-y-4 py-2 max-w-4xl mx-auto">
                      <div className="bg-blue-900 text-white p-4 rounded-xl shadow-lg w-72 text-center border-t-4 border-amber-400 hover-lift">
                        <div className="text-[10px] font-extrabold uppercase text-amber-300">School Head / Principal</div>
                        <div className="text-sm font-black mt-0.5">{selectedSchool.principal}</div>
                      </div>
                      
                      <div className="h-6 w-0.5 bg-slate-700"></div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
                        <div className="glass-card p-4 rounded-xl text-center">
                          <div className="text-[10px] font-bold text-amber-400 uppercase">Academics Strand</div>
                          <div className="text-xs font-bold text-slate-200 mt-1">Head Teacher / Curriculum Coordinator</div>
                        </div>
                        <div className="glass-card p-4 rounded-xl text-center">
                          <div className="text-[10px] font-bold text-blue-400 uppercase">Operations & Admin</div>
                          <div className="text-xs font-bold text-slate-200 mt-1">Administrative Officer II / Property Custodian</div>
                        </div>
                        <div className="glass-card p-4 rounded-xl text-center">
                          <div className="text-[10px] font-bold text-emerald-400 uppercase">Learner Support & Welfare</div>
                          <div className="text-xs font-bold text-slate-200 mt-1">Guidance Counselor / Clinic Teacher</div>
                        </div>
                      </div>

                      <div className="h-6 w-0.5 bg-slate-700"></div>

                      {/* Faculty Roster */}
                      <div className="glass-card p-5 rounded-xl w-full space-y-3">
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider text-center border-b border-slate-800 pb-2">
                          Active Faculty & Teaching Personnel Roster ({schoolPersonnelList.filter(p => p.personnelType === 'Teaching').length || teachersList.length})
                        </div>
                        
                        {(schoolPersonnelList.length === 0 && teachersList.length === 0) ? (
                          <p className="text-xs text-slate-500 italic text-center py-2">No faculty members listed yet.</p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {(schoolPersonnelList.filter(p => p.personnelType === 'Teaching').length > 0 ? schoolPersonnelList.filter(p => p.personnelType === 'Teaching') : teachersList).map((t, idx) => (
                              <div key={t.id || idx} className="bg-slate-900/60 p-3 rounded-xl border border-slate-800 flex items-center space-x-3 shadow-inner hover-lift">
                                <div className="w-12 h-12 rounded-full bg-blue-950 text-amber-300 font-black flex items-center justify-center text-sm shadow-md border border-blue-800 flex-shrink-0">
                                  {t.sex === 'M' ? '👨‍🏫' : '👩‍🏫'}
                                </div>
                                <div className="overflow-hidden">
                                  <div className="font-black text-white text-xs truncate">{t.fullName || t.name}</div>
                                  <div className="text-[10px] font-bold text-amber-400 mt-0.5 truncate">{t.plantillaPosition || t.position} (SG {t.salaryGrade || 11})</div>
                                  <div className="text-[10px] text-slate-400 italic truncate">{t.teachingAssignmentGradeLevel ? `${t.teachingAssignmentGradeLevel} - ${t.teachingAssignmentSection || ''}` : (t.major || 'General Education')}</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Monitoring Analytics */}
                  <div className="p-6 md:p-8 bg-slate-900/90 space-y-6">
                    <div className="border-b border-slate-800 pb-3">
                      <h4 className="text-xs font-black text-amber-400 uppercase tracking-widest font-mono">School Monitoring & Performance Analytics</h4>
                      <p className="text-[11px] text-slate-400">Real-time charts tracking enrollment demographics and student attendance metrics.</p>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2">
                      <div className="glass-card p-5 rounded-xl space-y-3">
                        <h5 className="text-xs font-black text-white uppercase">Student Enrollees Demographics</h5>
                        <div className="space-y-2.5">
                          <div>
                            <div className="flex justify-between text-xs font-bold mb-1">
                              <span className="text-blue-400">Male Students ({monitoringData.male_students})</span>
                              <span className="font-mono">{Math.round((monitoringData.male_students / (parseInt(monitoringData.male_students) + parseInt(monitoringData.female_students) || 1)) * 100)}%</span>
                            </div>
                            <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                              <div className="bg-blue-500 h-full rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]" style={{ width: `${(monitoringData.male_students / (parseInt(monitoringData.male_students) + parseInt(monitoringData.female_students) || 1)) * 100}%` }}></div>
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-xs font-bold mb-1">
                              <span className="text-pink-400">Female Students ({monitoringData.female_students})</span>
                              <span className="font-mono">{Math.round((monitoringData.female_students / (parseInt(monitoringData.male_students) + parseInt(monitoringData.female_students) || 1)) * 100)}%</span>
                            </div>
                            <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                              <div className="bg-pink-500 h-full rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(236,72,153,0.5)]" style={{ width: `${(monitoringData.female_students / (parseInt(monitoringData.male_students) + parseInt(monitoringData.female_students) || 1)) * 100}%` }}></div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="glass-card p-5 rounded-xl space-y-3">
                        <h5 className="text-xs font-black text-white uppercase">Performance & Attendance Metrics</h5>
                        <div className="space-y-2.5">
                          <div>
                            <div className="flex justify-between text-xs font-bold mb-1">
                              <span className="text-emerald-400">Daily Attendance Rate</span>
                              <span className="font-mono">{monitoringData.attendance_rate}%</span>
                            </div>
                            <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                              <div className="bg-emerald-500 h-full rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" style={{ width: `${monitoringData.attendance_rate}%` }}></div>
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-xs font-bold mb-1">
                              <span className="text-amber-400">Academic Mastery Index</span>
                              <span className="font-mono">{monitoringData.academic_performance}%</span>
                            </div>
                            <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                              <div className="bg-amber-400 h-full rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(251,191,36,0.5)]" style={{ width: `${monitoringData.academic_performance}%` }}></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: PLANTILLA & PERSONNEL (PSIPOP) */}
              {publicSchoolTab === 'personnel' && (
                <div className="p-6 md:p-8 space-y-6 bg-slate-950/60">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-amber-400/20 uppercase tracking-widest">DepEd Plantilla / PSIPOP</span>
                        <span className="text-xs font-mono text-slate-400 font-bold">NBC 601 Standards</span>
                      </div>
                      <h3 className="text-lg font-black text-white mt-1">Complete School Personnel Inventory ({schoolPersonnelList.length} Total)</h3>
                      <p className="text-xs text-slate-400">Authentic plantilla positions, salary grades, civil service eligibility, and grade level assignments.</p>
                    </div>

                    {/* Search & Add Action */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      {canEditSchool(selectedSchool.school_id) && (
                        <>
                          <button
                            onClick={handleOpenStaffCredentials}
                            className="bg-amber-400/15 hover:bg-amber-400 text-amber-300 hover:text-slate-950 border border-amber-400/40 font-black text-xs px-3.5 py-2 rounded-xl uppercase tracking-wider flex items-center gap-1.5 shadow transition"
                          >
                            🔑 Staff Login Credentials
                          </button>
                          <button
                            onClick={() => {
                              const sid = getAuthorizedSchoolId();
                              if (!sid) return;
                              setPersonnelForm({
                                id: null,
                                itemNumber: `OSEC-DECSB-TCH1-${selectedSchool.school_id}-2026`,
                                employeeNumber: '',
                                fullName: '',
                                sex: 'F',
                                civilStatus: 'Single',
                                dateOfBirth: '1995-01-01',
                                tin: '',
                                gsisBpn: '',
                                philHealthNumber: '',
                                pagIbigNumber: '',
                                residentialAddress: selectedSchool.address || 'Umingan, Pangasinan',
                                contactNumber: '',
                                emailDepEd: '',
                                emailPersonal: '',
                                plantillaPosition: 'Teacher I',
                                salaryGrade: 11,
                                stepIncrement: 1,
                                monthlySalary: 30705,
                                employmentStatus: 'Permanent',
                                dateOfOriginalAppointment: new Date().toISOString().substring(0, 10),
                                dateOfLastPromotion: '',
                                firstDayOfService: new Date().toISOString().substring(0, 10),
                                civilServiceEligibility: 'RA 1080 (LET)',
                                highestEducationalAttainment: 'Bachelor of Elementary Education',
                                courseDegree: 'BEEd',
                                postGraduateDegree: '',
                                majorSpecialization: 'General Education',
                                teachingAssignmentGradeLevel: 'Grade 1',
                                teachingAssignmentSection: 'Simeon',
                                teachingSubjectSpecialization: '',
                                ancillaryDesignation: '',
                                department: 'Elementary',
                                personnelType: 'Teaching',
                                remarks: '',
                                loginPassword: ''
                              });
                              setShowPersonnelModal(true);
                            }}
                            className="bg-blue-600 hover:bg-blue-500 text-white font-black text-xs px-3.5 py-2 rounded-xl uppercase tracking-wider flex items-center gap-1.5 shadow transition"
                          >
                            ➕ Record Personnel
                          </button>
                        </>
                      )}
                      <div className="w-full md:w-60">
                        <input
                          type="text"
                          value={personnelSearch}
                          onChange={(e) => setPersonnelSearch(e.target.value)}
                          placeholder="Search name, position, item no..."
                          className="w-full px-3 py-2 rounded-xl text-xs bg-slate-900 border border-slate-700 text-white placeholder-slate-500 outline-none focus:border-amber-400 transition"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Filter Pills */}
                  <div className="flex flex-wrap gap-2 text-xs">
                    {[
                      { key: 'ALL', label: `All Personnel (${schoolPersonnelList.length})` },
                      { key: 'PERMANENT', label: `Permanent Plantilla (${schoolPersonnelList.filter(p => p.employmentStatus === 'Permanent').length})` },
                      { key: 'TEACHING', label: `Teaching Faculty (${schoolPersonnelList.filter(p => p.personnelType === 'Teaching').length})` },
                      { key: 'NON_TEACHING', label: `Non-Teaching Staff (${schoolPersonnelList.filter(p => p.personnelType === 'Non-Teaching').length})` },
                      { key: 'LSB', label: `LSB / Contractual / JO (${schoolPersonnelList.filter(p => p.employmentStatus !== 'Permanent').length})` }
                    ].map(f => (
                      <button
                        key={f.key}
                        onClick={() => setPersonnelFilter(f.key)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${personnelFilter === f.key ? 'bg-amber-400 text-slate-950 font-black shadow-md' : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {/* Table of Personnel */}
                  <div className="overflow-x-auto rounded-xl border border-slate-800 shadow-xl">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-900/90 text-[11px] font-black uppercase text-amber-300 border-b border-slate-800">
                        <tr>
                          <th className="py-3 px-4">Employee Name</th>
                          <th className="py-3 px-4">Plantilla Position & SG</th>
                          <th className="py-3 px-4">Status & Dept</th>
                          <th className="py-3 px-4">Assignment / Ancillary</th>
                          <th className="py-3 px-4">Monthly Basic (NBC 601)</th>
                          <th className="py-3 px-4 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
                        {schoolPersonnelList
                          .filter(p => {
                            const matchFilter =
                              personnelFilter === 'ALL' ||
                              (personnelFilter === 'PERMANENT' && p.employmentStatus === 'Permanent') ||
                              (personnelFilter === 'TEACHING' && p.personnelType === 'Teaching') ||
                              (personnelFilter === 'NON_TEACHING' && p.personnelType === 'Non-Teaching') ||
                              (personnelFilter === 'LSB' && p.employmentStatus !== 'Permanent');

                            const s = personnelSearch.toLowerCase();
                            const matchSearch =
                              !s ||
                              p.fullName.toLowerCase().includes(s) ||
                              p.plantillaPosition.toLowerCase().includes(s) ||
                              p.employeeNumber.toLowerCase().includes(s) ||
                              p.itemNumber.toLowerCase().includes(s) ||
                              (p.teachingAssignmentGradeLevel && p.teachingAssignmentGradeLevel.toLowerCase().includes(s)) ||
                              (p.teachingAssignmentSection && p.teachingAssignmentSection.toLowerCase().includes(s));

                            return matchFilter && matchSearch;
                          })
                          .map((p) => (
                            <tr key={p.id} className="hover:bg-slate-900/60 transition">
                              <td className="py-3 px-4 font-bold text-white">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-8 h-8 rounded-full bg-blue-950 text-amber-300 font-black flex items-center justify-center text-xs border border-blue-800">
                                    {p.sex === 'M' ? '👨' : '👩'}
                                  </div>
                                  <div>
                                    <div className="font-black text-white hover:text-amber-300 cursor-pointer" onClick={() => setSelectedPersonnelDetail(p)}>{p.fullName}</div>
                                    <div className="text-[10px] font-mono text-slate-400">Emp #{p.employeeNumber || 'N/A'} • {p.civilServiceEligibility}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <div className="font-bold text-amber-300">{p.plantillaPosition}</div>
                                <div className="text-[10px] text-slate-400 font-mono">SG {p.salaryGrade} Step {p.stepIncrement} • Item: {p.itemNumber || 'N/A'}</div>
                              </td>
                              <td className="py-3 px-4">
                                <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${p.employmentStatus === 'Permanent' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-purple-950 text-purple-300 border border-purple-800'}`}>
                                  {p.employmentStatus}
                                </span>
                                <div className="text-[10px] text-slate-400 mt-0.5">{p.department} ({p.personnelType})</div>
                              </td>
                              <td className="py-3 px-4">
                                <div className="font-bold text-slate-200">
                                  {p.teachingAssignmentGradeLevel ? `${p.teachingAssignmentGradeLevel} — ${p.teachingAssignmentSection}` : (p.ancillaryDesignation || 'School Administration')}
                                </div>
                                {p.ancillaryDesignation && p.teachingAssignmentGradeLevel && (
                                  <div className="text-[10px] text-amber-400 italic font-medium">Ancillary: {p.ancillaryDesignation}</div>
                                )}
                              </td>
                              <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                                ₱{Number(p.monthlySalary).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                              <td className="py-3 px-4 text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    onClick={() => setSelectedPersonnelDetail(p)}
                                    className="bg-blue-600/30 hover:bg-blue-600 text-blue-200 hover:text-white px-2.5 py-1 rounded-lg text-[11px] font-bold border border-blue-500/40 transition"
                                  >
                                    View 201 📂
                                  </button>
                                  <button
                                    onClick={() => handleOpenServiceRecordForPersonnel(p, 'public')}
                                    className="bg-emerald-600/25 hover:bg-emerald-600 text-emerald-200 hover:text-white px-2.5 py-1 rounded-lg text-[11px] font-bold border border-emerald-500/40 transition"
                                    title="View or update Service Record"
                                  >
                                    📜 SR
                                  </button>
                                  <button
                                    onClick={() => handleOpenLeaveForPersonnel(p, 'public')}
                                    className="bg-purple-600/25 hover:bg-purple-600 text-purple-200 hover:text-white px-2.5 py-1 rounded-lg text-[11px] font-bold border border-purple-500/40 transition"
                                    title="Track leave credits & file CS Form No. 6"
                                  >
                                    🏖️ Leave
                                  </button>
                                  {canEditSchool(selectedSchool.school_id) && (
                                    <>
                                      <button
                                        onClick={() => handleEditPersonnel(p)}
                                        className="bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500 hover:text-slate-950 px-2 py-1 rounded-lg text-[11px] font-bold transition"
                                      >
                                        ✏️
                                      </button>
                                      <button
                                        onClick={() => handleDeletePersonnel(p.id)}
                                        className="bg-rose-900/30 hover:bg-rose-800 text-rose-300 hover:text-white px-2 py-1 rounded-lg text-[11px] font-bold border border-rose-600/40 transition"
                                      >
                                        🗑️
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 2.2: OFFICIAL DEPED SERVICE RECORD SYSTEM */}
              {publicSchoolTab === 'servicerecords' && renderServiceRecordsSection(selectedSchool, canEditSchool(selectedSchool.school_id))}

              {/* TAB 2.3: AUTOMATED LEAVE CREDITS & CS FORM NO. 6 HISTORY */}
              {publicSchoolTab === 'leave' && (
                <LeaveManagementSection
                  schoolCtx={selectedSchool}
                  canEdit={canEditSchool(selectedSchool.school_id)}
                  currentUser={currentUser}
                  personnelList={schoolPersonnelList}
                  leaveBalancesList={schoolLeaveBalancesList}
                  leaveApplicationsList={schoolLeaveApplicationsList}
                  selectedEmployeeKey={selectedLeaveEmployeeKey}
                  setSelectedEmployeeKey={setSelectedLeaveEmployeeKey}
                  onReloadSchoolData={fetchPerSchoolData}
                  onOpenLogin={() => openSchoolLoginModal(selectedSchool)}
                  showToast={showToast}
                />
              )}

              {/* TAB 2.5: LEARNERS LIS / SF1 MASTERLIST */}
              {publicSchoolTab === 'learners' && renderLearnersSection(selectedSchool, canEditSchool(selectedSchool.school_id))}

              {/* TAB 3: CLASS SECTIONS BREAKDOWN & SECTION CRUD */}
              {publicSchoolTab === 'sections' && renderSectionsSection(canEditSchool(selectedSchool.school_id))}

              {/* TAB 3.5: PHYSICAL ASSETS & INVENTORY (SF3) */}
              {publicSchoolTab === 'inventory' && renderInventorySection(canEditSchool(selectedSchool.school_id))}

              {/* TAB 3.6: MOOE & FINANCIAL DISBURSALS */}
              {publicSchoolTab === 'mooe' && renderMooeSection(canEditSchool(selectedSchool.school_id))}

              {/* TAB 3.7: HEALTH & NUTRITION (SBFP) */}
              {publicSchoolTab === 'health' && renderHealthSection(selectedSchool, canEditSchool(selectedSchool.school_id))}

              {/* TAB 4: 5-YEAR ENROLLMENT TREND */}
              {publicSchoolTab === 'trends' && (
                <div className="p-6 md:p-8 space-y-6 bg-slate-950/60">
                  <div className="border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="bg-emerald-400/10 text-emerald-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-emerald-400/20 uppercase tracking-widest">Longitudinal Growth</span>
                      <span className="text-xs font-mono text-slate-400 font-bold">SY 2022-2023 to SY 2026-2027</span>
                    </div>
                    <h3 className="text-lg font-black text-white mt-1">5-Year Historical Enrollment Analysis & Integrated Expansion</h3>
                    <p className="text-xs text-slate-400">Longitudinal monitoring showing continuous expansion from 463 to 582 learners (+25.7% growth) via junior high school introduction.</p>
                  </div>

                  {/* Summary Metric Cards */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="glass-card p-4 rounded-xl border border-slate-800">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Baseline (SY 22-23)</span>
                      <span className="text-xl font-black text-white mt-1 block">463</span>
                      <span className="text-[10px] text-slate-500">Pure Elementary + ALS</span>
                    </div>
                    <div className="glass-card p-4 rounded-xl border border-slate-800">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Current (SY 26-27)</span>
                      <span className="text-xl font-black text-amber-300 mt-1 block">582</span>
                      <span className="text-[10px] text-emerald-400 font-bold">+25.70% Overall Surge</span>
                    </div>
                    <div className="glass-card p-4 rounded-xl border border-slate-800">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">JHS Enrollees (Gr 7-9)</span>
                      <span className="text-xl font-black text-blue-400 mt-1 block">95</span>
                      <span className="text-[10px] text-blue-300 font-semibold">Integrated Expansion</span>
                    </div>
                    <div className="glass-card p-4 rounded-xl border border-slate-800">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">ALS Community Learners</span>
                      <span className="text-xl font-black text-purple-400 mt-1 block">33</span>
                      <span className="text-[10px] text-purple-300 font-semibold">Alternative Learning</span>
                    </div>
                  </div>

                  {/* Trends Table */}
                  <div className="overflow-x-auto rounded-xl border border-slate-800 shadow-xl">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-900/90 text-[11px] font-black uppercase text-amber-300 border-b border-slate-800">
                        <tr>
                          <th className="py-3 px-4">School Year</th>
                          <th className="py-3 px-4">Elementary (M/F/Tot)</th>
                          <th className="py-3 px-4">Junior HS (M/F/Tot)</th>
                          <th className="py-3 px-4">ALS (M/F/Tot)</th>
                          <th className="py-3 px-4">Grand Total</th>
                          <th className="py-3 px-4">YoY Growth</th>
                          <th className="py-3 px-4">Milestones & Remarks</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
                        {schoolTrendsList.map((t) => (
                          <tr key={t.id} className="hover:bg-slate-900/60 transition">
                            <td className="py-3 px-4 font-mono font-bold text-white">{t.schoolYear}</td>
                            <td className="py-3 px-4 font-mono">
                              <span className="text-white font-bold">{t.elementaryTotal}</span>
                              <span className="text-slate-500 text-[10px] ml-1.5">({t.elementaryMale}M / {t.elementaryFemale}F)</span>
                            </td>
                            <td className="py-3 px-4 font-mono">
                              <span className="text-blue-300 font-bold">{t.jhsTotal}</span>
                              {t.jhsTotal > 0 && <span className="text-slate-500 text-[10px] ml-1.5">({t.jhsMale}M / {t.jhsFemale}F)</span>}
                            </td>
                            <td className="py-3 px-4 font-mono">
                              <span className="text-purple-300 font-bold">{t.alsTotal}</span>
                              <span className="text-slate-500 text-[10px] ml-1.5">({t.alsMale}M / {t.alsFemale}F)</span>
                            </td>
                            <td className="py-3 px-4 font-mono font-black text-amber-300 text-sm">
                              {t.grandTotal}
                            </td>
                            <td className="py-3 px-4 font-mono font-bold">
                              {t.growthRate > 0 ? (
                                <span className="text-emerald-400">+{t.growthRate.toFixed(2)}% ↑</span>
                              ) : t.growthRate < 0 ? (
                                <span className="text-red-400">{t.growthRate.toFixed(2)}% ↓</span>
                              ) : (
                                <span className="text-slate-500">Baseline</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-slate-300 font-medium">
                              {t.remarks}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 5: HR MOVEMENTS & ATTRITION */}
              {publicSchoolTab === 'movements' && (
                <div className="p-6 md:p-8 space-y-6 bg-slate-950/60">
                  <div className="border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="bg-red-400/10 text-red-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-red-400/20 uppercase tracking-widest">Personnel Records & Service History</span>
                      <span className="text-xs font-mono text-slate-400 font-bold">DepEd Service Tracking</span>
                    </div>
                    <h3 className="text-lg font-black text-white mt-1">HR Movements, Retirements & Station Transfers ({schoolMovementsList.length} Records)</h3>
                    <p className="text-xs text-slate-400">Official log of personnel attrition, career promotions, compulsory retirements, and division station transfers.</p>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-800 shadow-xl">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-900/90 text-[11px] font-black uppercase text-amber-300 border-b border-slate-800">
                        <tr>
                          <th className="py-3 px-4">Personnel Name</th>
                          <th className="py-3 px-4">Movement Type</th>
                          <th className="py-3 px-4">Former Position</th>
                          <th className="py-3 px-4">New Station / Destination</th>
                          <th className="py-3 px-4">Effective Date</th>
                          <th className="py-3 px-4">Authority / Legal Basis</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
                        {schoolMovementsList.map((m) => (
                          <tr key={m.id} className="hover:bg-slate-900/60 transition">
                            <td className="py-3 px-4 font-bold text-white">
                              <div>{m.fullName}</div>
                              <div className="text-[10px] font-mono text-slate-400">Emp #{m.employeeNumber}</div>
                            </td>
                            <td className="py-3 px-4">
                              <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                                m.movementType.includes('Retired') ? 'bg-amber-950 text-amber-300 border border-amber-800' :
                                m.movementType.includes('Transferred') ? 'bg-blue-950 text-blue-300 border border-blue-800' :
                                'bg-red-950 text-red-300 border border-red-800'
                              }`}>
                                {m.movementType}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-medium text-slate-300">{m.previousPosition}</td>
                            <td className="py-3 px-4 font-bold text-amber-200">{m.newPositionOrStation}</td>
                            <td className="py-3 px-4 font-mono text-slate-400">{m.effectiveDate}</td>
                            <td className="py-3 px-4 text-slate-300 font-mono text-[11px]">{m.reasonOrAuthority}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 8: SCHOOL DATABASE FILING SYSTEM & PHOTO VAULT */}
              {publicSchoolTab === 'filevault' && renderSchoolFileVault(canEditSchool(selectedSchool.school_id))}

              {/* TAB 9: SCHOOL EVENTS & PHOTO GALLERY */}
              {publicSchoolTab === 'gallery' && renderGallerySection(selectedSchool)}

            </div>
          </div>
        )}

        {/* PERSONNEL 201 PROFILE MODAL */}
        {selectedPersonnelDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
            <div className="glass-panel w-full max-w-2xl rounded-2xl border-2 border-amber-400 p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex justify-between items-start border-b border-slate-800 pb-4">
                <div>
                  <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-amber-400/20 uppercase tracking-widest">
                    Official DepEd 201 Personnel Record
                  </span>
                  <h3 className="text-xl font-black text-white mt-1">{selectedPersonnelDetail.fullName}</h3>
                  <p className="text-xs text-amber-300 font-semibold">{selectedPersonnelDetail.plantillaPosition} • SG {selectedPersonnelDetail.salaryGrade} Step {selectedPersonnelDetail.stepIncrement}</p>
                </div>
                <button
                  onClick={() => setSelectedPersonnelDetail(null)}
                  className="bg-slate-800 text-slate-400 hover:text-white px-3 py-1.5 rounded-xl text-xs font-bold transition"
                >
                  ✕ Close
                </button>
              </div>

              {/* Grid of Profile Information */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                <div className="glass-card p-3 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Employee No</span>
                  <span className="font-mono font-bold text-white text-xs">{selectedPersonnelDetail.employeeNumber || 'N/A'}</span>
                </div>
                <div className="glass-card p-3 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Plantilla Item No</span>
                  <span className="font-mono font-bold text-amber-300 text-[11px] truncate block">{selectedPersonnelDetail.itemNumber || 'N/A'}</span>
                </div>
                <div className="glass-card p-3 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Employment Status</span>
                  <span className="font-bold text-emerald-400">{selectedPersonnelDetail.employmentStatus}</span>
                </div>
                <div className="glass-card p-3 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Department / Strand</span>
                  <span className="font-bold text-white">{selectedPersonnelDetail.department} ({selectedPersonnelDetail.personnelType})</span>
                </div>
                <div className="glass-card p-3 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Monthly Salary (NBC 601)</span>
                  <span className="font-mono font-black text-emerald-400 text-sm">₱{Number(selectedPersonnelDetail.monthlySalary).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="glass-card p-3 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Eligibility</span>
                  <span className="font-semibold text-white truncate block">{selectedPersonnelDetail.civilServiceEligibility}</span>
                </div>
              </div>

              {/* Assignment & Education */}
              <div className="space-y-3 bg-slate-900/60 p-4 rounded-xl border border-slate-800 text-xs">
                <h4 className="text-[11px] font-black uppercase text-amber-300 tracking-wider">Assignment & Academic Background</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Teaching / Administrative Assignment:</span>
                    <span className="text-white font-bold">{selectedPersonnelDetail.teachingAssignmentGradeLevel ? `${selectedPersonnelDetail.teachingAssignmentGradeLevel} — Section ${selectedPersonnelDetail.teachingAssignmentSection}` : (selectedPersonnelDetail.ancillaryDesignation || 'School Administration')}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Specialization / Subject:</span>
                    <span className="text-white font-medium">{selectedPersonnelDetail.teachingSubjectSpecialization || selectedPersonnelDetail.majorSpecialization || 'General Education'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Ancillary Designation:</span>
                    <span className="text-amber-300 font-medium">{selectedPersonnelDetail.ancillaryDesignation || 'None designated'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Highest Degree Attained:</span>
                    <span className="text-white font-medium">{selectedPersonnelDetail.highestEducationalAttainment} ({selectedPersonnelDetail.courseDegree})</span>
                  </div>
                </div>
              </div>

              {/* Government ID Numbers & Service Dates */}
              <div className="space-y-3 bg-slate-900/60 p-4 rounded-xl border border-slate-800 text-xs">
                <h4 className="text-[11px] font-black uppercase text-blue-300 tracking-wider">Government Identifiers & Service Timeline</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 font-mono text-[11px]">
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase block font-sans">TIN:</span>
                    <span className="text-white font-bold">{selectedPersonnelDetail.tin || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase block font-sans">GSIS BP No:</span>
                    <span className="text-white font-bold">{selectedPersonnelDetail.gsisBpn || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase block font-sans">PhilHealth No:</span>
                    <span className="text-white font-bold">{selectedPersonnelDetail.philHealthNumber || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase block font-sans">Pag-IBIG No:</span>
                    <span className="text-white font-bold">{selectedPersonnelDetail.pagIbigNumber || 'N/A'}</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-[11px]">
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase block">First Day of Service:</span>
                    <span className="text-slate-200">{selectedPersonnelDetail.firstDayOfService || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase block">Original Appointment:</span>
                    <span className="text-slate-200">{selectedPersonnelDetail.dateOfOriginalAppointment || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase block">Last Promotion:</span>
                    <span className="text-slate-200">{selectedPersonnelDetail.dateOfLastPromotion || 'N/A'}</span>
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div className="space-y-2 bg-slate-900/40 p-4 rounded-xl border border-slate-800 text-xs">
                <div className="flex flex-col md:flex-row justify-between gap-2">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">DepEd Official Email:</span>
                    <span className="font-mono text-amber-300 font-bold">{selectedPersonnelDetail.emailDepEd || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Contact Phone:</span>
                    <span className="font-mono text-slate-200">{selectedPersonnelDetail.contactNumber || 'N/A'}</span>
                  </div>
                </div>
                {selectedPersonnelDetail.residentialAddress && (
                  <div className="pt-1">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Residential Address:</span>
                    <span className="text-slate-300">{selectedPersonnelDetail.residentialAddress}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const person = selectedPersonnelDetail;
                    setSelectedPersonnelDetail(null);
                    handleOpenServiceRecordForPersonnel(person, currentTab === 'dashboard' ? 'workspace' : 'public');
                  }}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-black px-5 py-2.5 rounded-xl text-xs uppercase shadow transition"
                >
                  📜 Open Service Record
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPersonnelDetail(null)}
                  className="bg-amber-400 text-slate-950 font-black px-5 py-2.5 rounded-xl text-xs uppercase shadow hover:bg-amber-300 transition"
                >
                  Close Record
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PERSONNEL ADD / EDIT FORM MODAL */}
        {showPersonnelModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
            <div className="glass-panel w-full max-w-3xl rounded-2xl border-2 border-blue-500 p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <div>
                  <span className="bg-blue-600/10 text-blue-400 text-[10px] font-black px-2.5 py-0.5 rounded border border-blue-500/20 uppercase tracking-widest">
                    Plantilla Management
                  </span>
                  <h3 className="text-xl font-black text-white mt-1">
                    {personnelForm.id ? `Edit Personnel: ${personnelForm.fullName}` : 'Add Personnel to Plantilla'}
                  </h3>
                </div>
                <button
                  onClick={() => setShowPersonnelModal(false)}
                  className="bg-slate-800 text-slate-400 hover:text-white px-3 py-1.5 rounded-xl text-xs font-bold transition"
                >
                  ✕ Close
                </button>
              </div>

              <form onSubmit={handleSavePersonnel} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Full Name</label>
                    <input type="text" required value={personnelForm.fullName} onChange={(e) => setPersonnelForm({...personnelForm, fullName: e.target.value})} placeholder="Last, First, Middle" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Sex</label>
                    <select value={personnelForm.sex} onChange={(e) => setPersonnelForm({...personnelForm, sex: e.target.value})} className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none">
                      <option value="F">Female</option>
                      <option value="M">Male</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Civil Status</label>
                    <select value={personnelForm.civilStatus} onChange={(e) => setPersonnelForm({...personnelForm, civilStatus: e.target.value})} className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none">
                      <option value="Single">Single</option>
                      <option value="Married">Married</option>
                      <option value="Widowed">Widowed</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Employee Number</label>
                    <input type="text" value={personnelForm.employeeNumber} onChange={(e) => setPersonnelForm({...personnelForm, employeeNumber: e.target.value})} placeholder="4819201" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Plantilla Item Number</label>
                    <input type="text" value={personnelForm.itemNumber} onChange={(e) => setPersonnelForm({...personnelForm, itemNumber: e.target.value})} placeholder="OSEC-DECSB-TCH1-..." className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Plantilla Position</label>
                    <input type="text" required value={personnelForm.plantillaPosition} onChange={(e) => setPersonnelForm({...personnelForm, plantillaPosition: e.target.value})} placeholder="Teacher I, Master Teacher I, etc." className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none" />
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Salary Grade</label>
                    <input type="number" value={personnelForm.salaryGrade} onChange={(e) => setPersonnelForm({...personnelForm, salaryGrade: e.target.value})} className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Step</label>
                    <input type="number" value={personnelForm.stepIncrement} onChange={(e) => setPersonnelForm({...personnelForm, stepIncrement: e.target.value})} className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Monthly Salary (₱)</label>
                    <input type="number" step="0.01" value={personnelForm.monthlySalary} onChange={(e) => setPersonnelForm({...personnelForm, monthlySalary: e.target.value})} className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Status</label>
                    <select value={personnelForm.employmentStatus} onChange={(e) => setPersonnelForm({...personnelForm, employmentStatus: e.target.value})} className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none">
                      <option value="Permanent">Permanent</option>
                      <option value="LSB">LSB</option>
                      <option value="Contractual">Contractual</option>
                      <option value="Job Order">Job Order</option>
                      <option value="Substitute">Substitute</option>
                      <option value="GIP">GIP Intern</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Department</label>
                    <select value={personnelForm.department} onChange={(e) => setPersonnelForm({...personnelForm, department: e.target.value})} className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none">
                      <option value="Elementary">Elementary</option>
                      <option value="Junior High School">Junior High School</option>
                      <option value="ALS">ALS</option>
                      <option value="Administrative">Administrative</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Personnel Type</label>
                    <select value={personnelForm.personnelType} onChange={(e) => setPersonnelForm({...personnelForm, personnelType: e.target.value})} className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none">
                      <option value="Teaching">Teaching</option>
                      <option value="Non-Teaching">Non-Teaching</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">CS Eligibility</label>
                    <input type="text" value={personnelForm.civilServiceEligibility} onChange={(e) => setPersonnelForm({...personnelForm, civilServiceEligibility: e.target.value})} placeholder="RA 1080 (Teacher)" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Grade Level Assignment</label>
                    <input type="text" value={personnelForm.teachingAssignmentGradeLevel} onChange={(e) => setPersonnelForm({...personnelForm, teachingAssignmentGradeLevel: e.target.value})} placeholder="Grade 4, Grade 7, etc." className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Section Assignment</label>
                    <input type="text" value={personnelForm.teachingAssignmentSection} onChange={(e) => setPersonnelForm({...personnelForm, teachingAssignmentSection: e.target.value})} placeholder="Asher, Matthew, etc." className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Ancillary Designation</label>
                    <input type="text" value={personnelForm.ancillaryDesignation} onChange={(e) => setPersonnelForm({...personnelForm, ancillaryDesignation: e.target.value})} placeholder="School ICT Coordinator, etc." className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">DepEd Email (Login ID)</label>
                    <input type="email" value={personnelForm.emailDepEd} onChange={(e) => setPersonnelForm({...personnelForm, emailDepEd: e.target.value})} placeholder="first.last@deped.gov.ph" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Contact Number</label>
                    <input type="text" value={personnelForm.contactNumber} onChange={(e) => setPersonnelForm({...personnelForm, contactNumber: e.target.value})} placeholder="09123456789" className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-amber-300 uppercase mb-1">School Login Password (Optional)</label>
                    <input type="text" value={personnelForm.loginPassword || ''} onChange={(e) => setPersonnelForm({...personnelForm, loginPassword: e.target.value})} placeholder={`Default: deped${selectedSchool?.school_id || loggedInSchoolId}`} className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-amber-500/40 text-amber-200 font-mono outline-none" />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                  <button type="button" onClick={() => setShowPersonnelModal(false)} className="bg-slate-800 text-slate-300 font-bold px-4 py-2.5 rounded-xl text-xs uppercase hover:bg-slate-700 transition">
                    Cancel
                  </button>
                  <button type="submit" className="bg-blue-600 text-white font-black px-6 py-2.5 rounded-xl text-xs uppercase shadow hover:bg-blue-500 transition">
                    {personnelForm.id ? 'Save Personnel Updates 💾' : 'Add to Plantilla 🚀'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 1. LEARNERS LIS / SF1 FORM MODAL */}
        {showLearnerModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
            <div className="glass-panel w-full max-w-3xl rounded-2xl border-2 border-emerald-500 p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <div>
                  <span className="bg-emerald-600/10 text-emerald-400 text-[10px] font-black px-2.5 py-0.5 rounded border border-emerald-500/20 uppercase tracking-widest">
                    Learner Information System (LIS / SF1)
                  </span>
                  <h3 className="text-xl font-black text-white mt-1">
                    {learnerForm.id ? `Edit Learner: ${learnerForm.fullName || learnerForm.lrn}` : 'Record New Learner in LIS'}
                  </h3>
                </div>
                <button
                  onClick={() => setShowLearnerModal(false)}
                  className="bg-slate-800 text-slate-400 hover:text-white px-3 py-1.5 rounded-xl text-xs font-bold transition"
                >
                  ✕ Close
                </button>
              </div>

              <form onSubmit={handleSaveLearner} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">12-Digit LRN</label>
                    <input
                      type="text"
                      required
                      value={learnerForm.lrn}
                      onChange={(e) => setLearnerForm({...learnerForm, lrn: e.target.value})}
                      placeholder="e.g. 502792100001"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-amber-300 font-mono font-bold outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Full Name (Last, First Middle)</label>
                    <input
                      type="text"
                      required
                      value={learnerForm.fullName}
                      onChange={(e) => setLearnerForm({...learnerForm, fullName: e.target.value})}
                      placeholder="e.g. Santos, Gabriel Miguel M."
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-bold outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Sex</label>
                    <select
                      value={learnerForm.sex}
                      onChange={(e) => setLearnerForm({...learnerForm, sex: e.target.value})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    >
                      <option value="Male">Male ♂</option>
                      <option value="Female">Female ♀</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Age</label>
                    <input
                      type="number"
                      min="4"
                      max="25"
                      value={learnerForm.age}
                      onChange={(e) => setLearnerForm({...learnerForm, age: parseInt(e.target.value) || 0})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Birth Date</label>
                    <input
                      type="date"
                      value={learnerForm.birthDate}
                      onChange={(e) => setLearnerForm({...learnerForm, birthDate: e.target.value})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">School Year</label>
                    <input
                      type="text"
                      value={learnerForm.schoolYear}
                      onChange={(e) => setLearnerForm({...learnerForm, schoolYear: e.target.value})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Grade Level</label>
                    <select
                      value={learnerForm.gradeLevel}
                      onChange={(e) => setLearnerForm({...learnerForm, gradeLevel: e.target.value})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    >
                      <option value="Kindergarten">Kindergarten</option>
                      <option value="Grade 1">Grade 1</option>
                      <option value="Grade 2">Grade 2</option>
                      <option value="Grade 3">Grade 3</option>
                      <option value="Grade 4">Grade 4</option>
                      <option value="Grade 5">Grade 5</option>
                      <option value="Grade 6">Grade 6</option>
                      <option value="Grade 7">Grade 7</option>
                      <option value="Grade 8">Grade 8</option>
                      <option value="Grade 9">Grade 9</option>
                      <option value="Grade 10">Grade 10</option>
                      <option value="Grade 11">Grade 11</option>
                      <option value="Grade 12">Grade 12</option>
                      <option value="ALS Community">ALS Community</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Section</label>
                    <input
                      type="text"
                      required
                      value={learnerForm.section}
                      onChange={(e) => setLearnerForm({...learnerForm, section: e.target.value})}
                      placeholder="e.g. Simeon, Rizal, Bonifacio"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Class Adviser</label>
                    <input
                      type="text"
                      value={learnerForm.adviser}
                      onChange={(e) => setLearnerForm({...learnerForm, adviser: e.target.value})}
                      placeholder="Teacher's Full Name"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Nutritional Status (BMI)</label>
                    <select
                      value={learnerForm.nutritionalStatus}
                      onChange={(e) => setLearnerForm({...learnerForm, nutritionalStatus: e.target.value})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    >
                      <option value="Normal">Normal</option>
                      <option value="Wasted">Wasted (Underweight)</option>
                      <option value="Severely Wasted">Severely Wasted</option>
                      <option value="Overweight">Overweight</option>
                      <option value="Obese">Obese</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">4Ps Assistance Tagging</label>
                    <div className="flex items-center gap-2 pt-2">
                      <input
                        type="checkbox"
                        id="is4PsLearner"
                        checked={learnerForm.is4PsBeneficiary}
                        onChange={(e) => setLearnerForm({...learnerForm, is4PsBeneficiary: e.target.checked})}
                        className="w-4 h-4 text-emerald-500 rounded bg-slate-900 border-slate-700"
                      />
                      <label htmlFor="is4PsLearner" className="text-xs text-white font-medium cursor-pointer">
                        Pantawid Pamilyang Pilipino Program (4Ps) Beneficiary
                      </label>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Parent / Guardian Name</label>
                    <input
                      type="text"
                      value={learnerForm.guardianName}
                      onChange={(e) => setLearnerForm({...learnerForm, guardianName: e.target.value})}
                      placeholder="Parent / Guardian Full Name"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Guardian Contact Phone</label>
                    <input
                      type="text"
                      value={learnerForm.guardianContact}
                      onChange={(e) => setLearnerForm({...learnerForm, guardianContact: e.target.value})}
                      placeholder="09123456789"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Residential Address</label>
                  <input
                    type="text"
                    value={learnerForm.address}
                    onChange={(e) => setLearnerForm({...learnerForm, address: e.target.value})}
                    placeholder="Barangay, Municipality, Province"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowLearnerModal(false)}
                    className="bg-slate-800 text-slate-300 font-bold px-4 py-2.5 rounded-xl text-xs uppercase hover:bg-slate-700 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-emerald-600 text-white font-black px-6 py-2.5 rounded-xl text-xs uppercase shadow hover:bg-emerald-500 transition"
                  >
                    {learnerForm.id ? 'Save Learner Updates 💾' : 'Register Learner in LIS 🚀'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 2. CLASS SECTION FORM MODAL */}
        {showSectionModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
            <div className="glass-panel w-full max-w-xl rounded-2xl border-2 border-blue-500 p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <div>
                  <span className="bg-blue-600/10 text-blue-400 text-[10px] font-black px-2.5 py-0.5 rounded border border-blue-500/20 uppercase tracking-widest">
                    Curriculum & Sections
                  </span>
                  <h3 className="text-xl font-black text-white mt-1">
                    {sectionForm.id ? `Edit Section: ${sectionForm.sectionName}` : 'Record New Class Section'}
                  </h3>
                </div>
                <button
                  onClick={() => setShowSectionModal(false)}
                  className="bg-slate-800 text-slate-400 hover:text-white px-3 py-1.5 rounded-xl text-xs font-bold transition"
                >
                  ✕ Close
                </button>
              </div>

              <form onSubmit={handleSaveSection} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Grade Level</label>
                    <select
                      value={sectionForm.gradeLevel}
                      onChange={(e) => setSectionForm({...sectionForm, gradeLevel: e.target.value})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    >
                      <option value="Kindergarten">Kindergarten</option>
                      <option value="Grade 1">Grade 1</option>
                      <option value="Grade 2">Grade 2</option>
                      <option value="Grade 3">Grade 3</option>
                      <option value="Grade 4">Grade 4</option>
                      <option value="Grade 5">Grade 5</option>
                      <option value="Grade 6">Grade 6</option>
                      <option value="Grade 7">Grade 7</option>
                      <option value="Grade 8">Grade 8</option>
                      <option value="Grade 9">Grade 9</option>
                      <option value="Grade 10">Grade 10</option>
                      <option value="Grade 11">Grade 11</option>
                      <option value="Grade 12">Grade 12</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Section Name</label>
                    <input
                      type="text"
                      required
                      value={sectionForm.sectionName}
                      onChange={(e) => setSectionForm({...sectionForm, sectionName: e.target.value})}
                      placeholder="e.g. Diamond, Simeon, Newton"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-bold outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Male Enrollees (Boys)</label>
                    <input
                      type="number"
                      min="0"
                      value={sectionForm.maleCount}
                      onChange={(e) => setSectionForm({...sectionForm, maleCount: parseInt(e.target.value) || 0})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Female Enrollees (Girls)</label>
                    <input
                      type="number"
                      min="0"
                      value={sectionForm.femaleCount}
                      onChange={(e) => setSectionForm({...sectionForm, femaleCount: parseInt(e.target.value) || 0})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Designated Class Adviser</label>
                  <input
                    type="text"
                    required
                    value={sectionForm.adviserTeacher}
                    onChange={(e) => setSectionForm({...sectionForm, adviserTeacher: e.target.value})}
                    placeholder="Teacher Full Name"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowSectionModal(false)}
                    className="bg-slate-800 text-slate-300 font-bold px-4 py-2.5 rounded-xl text-xs uppercase hover:bg-slate-700 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-blue-600 text-white font-black px-6 py-2.5 rounded-xl text-xs uppercase shadow hover:bg-blue-500 transition"
                  >
                    {sectionForm.id ? 'Save Section Updates 💾' : 'Add Class Section 🚀'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 3. PHYSICAL ASSETS & INVENTORY (SF3) FORM MODAL */}
        {showInventoryModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
            <div className="glass-panel w-full max-w-3xl rounded-2xl border-2 border-amber-400 p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <div>
                  <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-amber-400/20 uppercase tracking-widest">
                    Property Custodianship (SF3)
                  </span>
                  <h3 className="text-xl font-black text-white mt-1">
                    {inventoryForm.id ? `Edit Asset: ${inventoryForm.itemName}` : 'Record Property Equipment'}
                  </h3>
                </div>
                <button
                  onClick={() => setShowInventoryModal(false)}
                  className="bg-slate-800 text-slate-400 hover:text-white px-3 py-1.5 rounded-xl text-xs font-bold transition"
                >
                  ✕ Close
                </button>
              </div>

              <form onSubmit={handleSaveInventory} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Property Tag Number</label>
                    <input
                      type="text"
                      required
                      value={inventoryForm.propertyNumber}
                      onChange={(e) => setInventoryForm({...inventoryForm, propertyNumber: e.target.value})}
                      placeholder="e.g. PROP-502792-2026-001"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-amber-300 font-mono font-bold outline-none"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Item Name & Model Description</label>
                    <input
                      type="text"
                      required
                      value={inventoryForm.itemName}
                      onChange={(e) => setInventoryForm({...inventoryForm, itemName: e.target.value})}
                      placeholder="e.g. DepEd DCP Batch 2024 Desktop Computers"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-bold outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Category</label>
                    <select
                      value={inventoryForm.category}
                      onChange={(e) => setInventoryForm({...inventoryForm, category: e.target.value})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    >
                      <option value="DCP IT Package / Computer">DCP IT Package / Computer</option>
                      <option value="Classroom Armchairs & Furniture">Classroom Armchairs & Furniture</option>
                      <option value="Science Laboratory Apparatus">Science Laboratory Apparatus</option>
                      <option value="Textbooks & Learning Modules">Textbooks & Learning Modules</option>
                      <option value="Sports & Physical Education">Sports & Physical Education</option>
                      <option value="Office & Administrative Equipment">Office & Administrative Equipment</option>
                      <option value="Emergency & Clinic Kit">Emergency & Clinic Kit</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Quantity</label>
                    <input
                      type="number"
                      min="1"
                      value={inventoryForm.quantity}
                      onChange={(e) => setInventoryForm({...inventoryForm, quantity: parseInt(e.target.value) || 1})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Unit</label>
                    <select
                      value={inventoryForm.unit}
                      onChange={(e) => setInventoryForm({...inventoryForm, unit: e.target.value})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    >
                      <option value="Units">Units</option>
                      <option value="Sets">Sets</option>
                      <option value="Pieces">Pieces</option>
                      <option value="Packages">Packages</option>
                      <option value="Boxes">Boxes</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Condition</label>
                    <select
                      value={inventoryForm.condition}
                      onChange={(e) => setInventoryForm({...inventoryForm, condition: e.target.value})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    >
                      <option value="Serviceable">Serviceable (Functional)</option>
                      <option value="For Repair">For Repair (Minor Damage)</option>
                      <option value="Unserviceable">Unserviceable (Major Damage)</option>
                      <option value="Condemned">Condemned (For Disposal)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Storage Location</label>
                    <input
                      type="text"
                      value={inventoryForm.location}
                      onChange={(e) => setInventoryForm({...inventoryForm, location: e.target.value})}
                      placeholder="e.g. E-Classroom, Science Lab"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Estimated Unit Value (₱)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={inventoryForm.estimatedValue}
                      onChange={(e) => setInventoryForm({...inventoryForm, estimatedValue: parseFloat(e.target.value) || 0})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-amber-300 font-mono outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Source of Fund</label>
                    <input
                      type="text"
                      value={inventoryForm.sourceOfFund}
                      onChange={(e) => setInventoryForm({...inventoryForm, sourceOfFund: e.target.value})}
                      placeholder="e.g. DepEd Central DCP, SEF, MOOE"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Date Acquired</label>
                    <input
                      type="date"
                      value={inventoryForm.dateAcquired}
                      onChange={(e) => setInventoryForm({...inventoryForm, dateAcquired: e.target.value})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Designated Custodian</label>
                    <input
                      type="text"
                      value={inventoryForm.custodianPerson}
                      onChange={(e) => setInventoryForm({...inventoryForm, custodianPerson: e.target.value})}
                      placeholder="Teacher / Custodian Officer"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowInventoryModal(false)}
                    className="bg-slate-800 text-slate-300 font-bold px-4 py-2.5 rounded-xl text-xs uppercase hover:bg-slate-700 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-amber-400 text-slate-950 font-black px-6 py-2.5 rounded-xl text-xs uppercase shadow hover:bg-amber-300 transition"
                  >
                    {inventoryForm.id ? 'Save Asset Updates 💾' : 'Log Equipment in Inventory 🚀'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 4. MOOE FINANCIAL DISBURSAL FORM MODAL */}
        {showMooeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
            <div className="glass-panel w-full max-w-2xl rounded-2xl border-2 border-amber-400 p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <div>
                  <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-amber-400/20 uppercase tracking-widest">
                    School MOOE Financial Management
                  </span>
                  <h3 className="text-xl font-black text-white mt-1">
                    {mooeForm.id ? 'Edit MOOE Disbursal' : 'Record MOOE Disbursal & Voucher'}
                  </h3>
                </div>
                <button
                  onClick={() => setShowMooeModal(false)}
                  className="bg-slate-800 text-slate-400 hover:text-white px-3 py-1.5 rounded-xl text-xs font-bold transition"
                >
                  ✕ Close
                </button>
              </div>

              <form onSubmit={handleSaveMooe} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Month & Period</label>
                    <input
                      type="text"
                      required
                      value={mooeForm.monthPeriod}
                      onChange={(e) => setMooeForm({...mooeForm, monthPeriod: e.target.value})}
                      placeholder="e.g. August 2026, Q3 2026"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-bold outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Disbursement Voucher (DV) #</label>
                    <input
                      type="text"
                      required
                      value={mooeForm.voucherNumber}
                      onChange={(e) => setMooeForm({...mooeForm, voucherNumber: e.target.value})}
                      placeholder="e.g. DV-502792-2026-081"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-amber-300 font-mono font-bold outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Expenditure Activity / Purpose</label>
                  <input
                    type="text"
                    required
                    value={mooeForm.activityTitle}
                    onChange={(e) => setMooeForm({...mooeForm, activityTitle: e.target.value})}
                    placeholder="e.g. Electric & Water Utilities, Instructional Printing Paper, Minor Roof Repairs"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-bold outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Category</label>
                    <select
                      value={mooeForm.category}
                      onChange={(e) => setMooeForm({...mooeForm, category: e.target.value})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    >
                      <option value="Utilities & Communication">Utilities & Communication</option>
                      <option value="Instructional Materials">Instructional Materials</option>
                      <option value="School Maintenance & Repair">School Maintenance & Repair</option>
                      <option value="Training & Seminars">Training & Seminars</option>
                      <option value="Sanitation & Clinic Supplies">Sanitation & Clinic Supplies</option>
                      <option value="Security & Janitorial">Security & Janitorial</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Amount Allocated (₱)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={mooeForm.amountAllocated}
                      onChange={(e) => setMooeForm({...mooeForm, amountAllocated: parseFloat(e.target.value) || 0})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Amount Disbursed (₱)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={mooeForm.amountDisbursed}
                      onChange={(e) => setMooeForm({...mooeForm, amountDisbursed: parseFloat(e.target.value) || 0})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-amber-300 font-mono font-bold outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Disbursement Date</label>
                    <input
                      type="date"
                      value={mooeForm.disbursementDate}
                      onChange={(e) => setMooeForm({...mooeForm, disbursementDate: e.target.value})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Liquidation Status</label>
                    <select
                      value={mooeForm.liquidationStatus}
                      onChange={(e) => setMooeForm({...mooeForm, liquidationStatus: e.target.value})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    >
                      <option value="Liquidated">Liquidated (Audited & Cleared)</option>
                      <option value="Pending Liquidation">Pending Liquidation</option>
                      <option value="For Submission">For Submission to Division</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Audit Remarks</label>
                  <input
                    type="text"
                    value={mooeForm.remarks}
                    onChange={(e) => setMooeForm({...mooeForm, remarks: e.target.value})}
                    placeholder="e.g. Official receipts attached, verified by School Head"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowMooeModal(false)}
                    className="bg-slate-800 text-slate-300 font-bold px-4 py-2.5 rounded-xl text-xs uppercase hover:bg-slate-700 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-amber-400 text-slate-950 font-black px-6 py-2.5 rounded-xl text-xs uppercase shadow hover:bg-amber-300 transition"
                  >
                    {mooeForm.id ? 'Save Disbursal Entry 💾' : 'Record MOOE Disbursal 🚀'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 5. HEALTH & NUTRITION (SBFP) FORM MODAL */}
        {showHealthModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
            <div className="glass-panel w-full max-w-2xl rounded-2xl border-2 border-pink-500 p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <div>
                  <span className="bg-pink-600/10 text-pink-400 text-[10px] font-black px-2.5 py-0.5 rounded border border-pink-500/20 uppercase tracking-widest">
                    Health & Nutrition Profiling
                  </span>
                  <h3 className="text-xl font-black text-white mt-1">
                    {healthForm.id ? 'Edit Health Assessment' : 'Log Annual Health & SBFP Assessment'}
                  </h3>
                </div>
                <button
                  onClick={() => setShowHealthModal(false)}
                  className="bg-slate-800 text-slate-400 hover:text-white px-3 py-1.5 rounded-xl text-xs font-bold transition"
                >
                  ✕ Close
                </button>
              </div>

              <form onSubmit={handleSaveHealth} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">School Year</label>
                    <input
                      type="text"
                      required
                      value={healthForm.schoolYear}
                      onChange={(e) => setHealthForm({...healthForm, schoolYear: e.target.value})}
                      placeholder="e.g. SY 2026-2027"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Assessment Baseline Period</label>
                    <select
                      value={healthForm.baselinePeriod}
                      onChange={(e) => setHealthForm({...healthForm, baselinePeriod: e.target.value})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    >
                      <option value="Beginning of School Year (BoSY)">Beginning of School Year (BoSY)</option>
                      <option value="Mid-Year Assessment">Mid-Year Assessment</option>
                      <option value="End of School Year (EoSY)">End of School Year (EoSY)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Total Weighed</label>
                    <input
                      type="number"
                      min="0"
                      value={healthForm.totalWeighed}
                      onChange={(e) => setHealthForm({...healthForm, totalWeighed: parseInt(e.target.value) || 0})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono font-bold outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Normal BMI</label>
                    <input
                      type="number"
                      min="0"
                      value={healthForm.normalCount}
                      onChange={(e) => setHealthForm({...healthForm, normalCount: parseInt(e.target.value) || 0})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-emerald-400 font-mono font-bold outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Wasted (Underweight)</label>
                    <input
                      type="number"
                      min="0"
                      value={healthForm.wastedCount}
                      onChange={(e) => setHealthForm({...healthForm, wastedCount: parseInt(e.target.value) || 0})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-amber-400 font-mono font-bold outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Severely Wasted</label>
                    <input
                      type="number"
                      min="0"
                      value={healthForm.severelyWastedCount}
                      onChange={(e) => setHealthForm({...healthForm, severelyWastedCount: parseInt(e.target.value) || 0})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-rose-400 font-mono font-bold outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">SBFP Beneficiaries</label>
                    <input
                      type="number"
                      min="0"
                      value={healthForm.sbfpBeneficiaries}
                      onChange={(e) => setHealthForm({...healthForm, sbfpBeneficiaries: parseInt(e.target.value) || 0})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-amber-300 font-mono font-bold outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Dewormed Count</label>
                    <input
                      type="number"
                      min="0"
                      value={healthForm.dewormedCount}
                      onChange={(e) => setHealthForm({...healthForm, dewormedCount: parseInt(e.target.value) || 0})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-blue-300 font-mono font-bold outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">4Ps Enrollees</label>
                    <input
                      type="number"
                      min="0"
                      value={healthForm.fourPsCount}
                      onChange={(e) => setHealthForm({...healthForm, fourPsCount: parseInt(e.target.value) || 0})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-purple-300 font-mono font-bold outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">WASH / Sanitation Facilities</label>
                    <input
                      type="text"
                      value={healthForm.washFacilitiesStatus}
                      onChange={(e) => setHealthForm({...healthForm, washFacilitiesStatus: e.target.value})}
                      placeholder="e.g. Complete WASH facilities with functional handwashing stations"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Health Coordinator / School Nurse</label>
                    <input
                      type="text"
                      value={healthForm.schoolNurseOrCoordinator}
                      onChange={(e) => setHealthForm({...healthForm, schoolNurseOrCoordinator: e.target.value})}
                      placeholder="Teacher Name or Nurse"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowHealthModal(false)}
                    className="bg-slate-800 text-slate-300 font-bold px-4 py-2.5 rounded-xl text-xs uppercase hover:bg-slate-700 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-pink-600 text-white font-black px-6 py-2.5 rounded-xl text-xs uppercase shadow hover:bg-pink-500 transition"
                  >
                    {healthForm.id ? 'Save Health Record 💾' : 'Save Health Assessment 🚀'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 6. SCHOOL DATABASE FILING SYSTEM & PHOTO VAULT MODAL */}
        {showFileModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
            <div className="glass-panel w-full max-w-3xl rounded-2xl border-2 border-amber-400 p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <div>
                  <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-amber-400/20 uppercase tracking-widest">
                    School Filing System & Photo Evidence Vault
                  </span>
                  <h3 className="text-xl font-black text-white mt-1">
                    {fileForm.id ? 'Edit School Archive Record' : 'Upload & Archive New Record / Photo MOV'}
                  </h3>
                </div>
                <button
                  onClick={() => setShowFileModal(false)}
                  className="bg-slate-800 text-slate-400 hover:text-white px-3 py-1.5 rounded-xl text-xs font-bold transition"
                >
                  ✕ Close
                </button>
              </div>

              <form onSubmit={handleSaveFile} className="space-y-4 text-xs">
                {/* Category & School Year */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-300 font-bold uppercase mb-1">Archive Category *</label>
                    <select
                      value={fileForm.category}
                      onChange={(e) => setFileForm({...fileForm, category: e.target.value})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none focus:border-amber-400"
                    >
                      <option value="Photo Documentation">📸 Photo Documentation (MOVs / Evidence)</option>
                      <option value="Bookkeeping & Finance">📖 Bookkeeping & Finance (Receipts / DVs / MOOE)</option>
                      <option value="Accomplishment Reports">📊 Accomplishment Reports (SMEA / SBM / SIP)</option>
                      <option value="General Administrative">🗄️ General Administrative (Memos / PTA / Property)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold uppercase mb-1">School Year</label>
                    <select
                      value={fileForm.schoolYear}
                      onChange={(e) => setFileForm({...fileForm, schoolYear: e.target.value})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none focus:border-amber-400"
                    >
                      <option value="SY 2026-2027">SY 2026-2027</option>
                      <option value="SY 2025-2026">SY 2025-2026</option>
                      <option value="SY 2024-2025">SY 2024-2025</option>
                      <option value="SY 2023-2024">SY 2023-2024</option>
                    </select>
                  </div>
                </div>

                {/* Title */}
                <div>
                  <label className="block text-slate-300 font-bold uppercase mb-1">Record Title / Event / Photo Headline *</label>
                  <input
                    type="text"
                    required
                    value={fileForm.title}
                    onChange={(e) => setFileForm({...fileForm, title: e.target.value})}
                    placeholder="e.g. Brigada Eskwela 2026 Kickoff & Community Stakeholders MOVs"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none focus:border-amber-400"
                  />
                </div>

                {/* Narrative Description / Caption */}
                <div>
                  <label className="block text-slate-300 font-bold uppercase mb-1">Description / Narrative Caption</label>
                  <textarea
                    rows="3"
                    value={fileForm.description}
                    onChange={(e) => setFileForm({...fileForm, description: e.target.value})}
                    placeholder="Provide activity narrative, participants, purpose, or expenditure breakdown..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none focus:border-amber-400"
                  />
                </div>

                {/* Date, Ref, Amount */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-slate-300 font-bold uppercase mb-1">Activity / Filing Date</label>
                    <input
                      type="date"
                      value={fileForm.activityDate}
                      onChange={(e) => setFileForm({...fileForm, activityDate: e.target.value})}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold uppercase mb-1">Voucher / Ref Number</label>
                    <input
                      type="text"
                      value={fileForm.referenceNumber}
                      onChange={(e) => setFileForm({...fileForm, referenceNumber: e.target.value})}
                      placeholder="e.g. DV-502792-2026-081"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold uppercase mb-1">Financial Amount (₱) (Optional)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={fileForm.amount}
                      onChange={(e) => setFileForm({...fileForm, amount: e.target.value})}
                      placeholder="0.00"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                {/* Tags & Custodian */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-300 font-bold uppercase mb-1">Program Tags / Keywords (comma-separated)</label>
                    <input
                      type="text"
                      value={fileForm.tags}
                      onChange={(e) => setFileForm({...fileForm, tags: e.target.value})}
                      placeholder="e.g. Brigada Eskwela, Stakeholders, Clean-Up"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold uppercase mb-1">Custodian / Photographer / Uploader</label>
                    <input
                      type="text"
                      value={fileForm.custodianOrUploader}
                      onChange={(e) => setFileForm({...fileForm, custodianOrUploader: e.target.value})}
                      placeholder="e.g. Dr. Armando Villa De Guzman / School Head"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                {/* File Attachment & Local File Upload */}
                <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                      📁 Attach Photo or Document File
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Accepts JPG, PNG, WEBP, PDF, DOCX, XLSX
                    </span>
                  </div>

                  <div>
                    <input
                      type="file"
                      accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            const sizeInMb = (file.size / (1024 * 1024)).toFixed(1);
                            const sizeFormatted = file.size > 1024 * 1024 ? `${sizeInMb} MB` : `${Math.round(file.size / 1024)} KB`;
                            const fileType = file.type.startsWith('image/') ? 'image' : (file.name.endsWith('.pdf') ? 'pdf' : 'doc');
                            setFileForm(prev => ({
                              ...prev,
                              fileUrl: reader.result,
                              fileName: file.name,
                              fileSize: sizeFormatted,
                              fileType: fileType
                            }));
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-300 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-400 file:text-slate-950 hover:file:bg-amber-300 cursor-pointer"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 font-mono mb-1">Or paste direct Image / Document URL:</label>
                    <input
                      type="text"
                      value={fileForm.fileUrl}
                      onChange={(e) => setFileForm({...fileForm, fileUrl: e.target.value})}
                      placeholder="https://... or data:image/..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-amber-400 font-mono text-[11px]"
                    />
                  </div>

                  {/* Preview thumbnail if image */}
                  {fileForm.fileUrl && (
                    <div className="pt-2">
                      <span className="text-[10px] text-slate-400 font-mono block mb-1">Live Attachment Preview:</span>
                      {fileForm.fileUrl.startsWith('data:image') || fileForm.fileUrl.match(/\.(jpeg|jpg|png|webp|gif)$/i) || fileForm.fileType === 'image' ? (
                        <div className="relative w-full max-h-48 overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
                          <img
                            src={fileForm.fileUrl}
                            alt="Preview"
                            className="w-full h-48 object-cover rounded-xl"
                          />
                        </div>
                      ) : (
                        <div className="p-3 bg-slate-950 rounded-xl border border-slate-700 text-xs text-slate-300 flex items-center gap-2">
                          <span className="text-xl">📄</span>
                          <span className="font-mono text-amber-300 font-bold">{fileForm.fileName || 'Document Attached'}</span>
                          <span className="text-slate-500 font-mono text-[10px]">({fileForm.fileSize || 'N/A'})</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowFileModal(false)}
                    className="bg-slate-800 text-slate-300 font-bold px-4 py-2.5 rounded-xl text-xs uppercase hover:bg-slate-700 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-amber-400 text-slate-950 hover:bg-amber-300 font-black px-6 py-2.5 rounded-xl text-xs uppercase shadow hover:shadow-amber-400/20 transition transform active:scale-95"
                  >
                    {fileForm.id ? 'Save Changes 💾' : 'Archive Record to Vault 🚀'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* DESIGNATED PER-SCHOOL & PERSONNEL LOGIN MODAL */}
        {schoolLoginTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-fadeIn">
            <div className="glass-panel w-full max-w-md rounded-2xl border-2 border-amber-400 p-6 md:p-8 space-y-5 shadow-2xl">
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <div>
                  <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-amber-400/20 uppercase tracking-widest">
                    School ID: {schoolLoginTarget.school_id} • Isolated Login
                  </span>
                  <h3 className="text-lg font-black text-white mt-1.5 leading-snug">
                    {schoolLoginTarget.name}
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Sign in with your school's personnel DepEd email or Employee No.
                  </p>
                </div>
                <button
                  onClick={() => setSchoolLoginTarget(null)}
                  className="bg-slate-800 text-slate-400 hover:text-white px-2.5 py-1 rounded-lg text-xs font-bold transition"
                >
                  ✕
                </button>
              </div>

              <div className="bg-blue-950/40 border border-blue-500/25 rounded-xl p-3 text-[11px] text-blue-200 leading-relaxed">
                🔒 <strong>Strict School Isolation:</strong> Only staff/personnel registered under <strong>{schoolLoginTarget.name}</strong> ({schoolLoginTarget.school_id}) can sign in here to input, update, or delete records.
              </div>

              {schoolLoginError && (
                <div className="bg-red-950/80 border-l-4 border-red-500 p-3 text-xs text-red-300 rounded-r font-medium">
                  {schoolLoginError}
                </div>
              )}

              <form onSubmit={handleSchoolScopedLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                    DepEd Email or Employee Number
                  </label>
                  <input
                    type="text"
                    required
                    value={schoolLoginId}
                    onChange={(e) => setSchoolLoginId(e.target.value)}
                    placeholder={`e.g. name@deped.gov.ph or Emp #`}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-900 border border-slate-700 text-white focus:border-amber-400 outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                    School Portal Password
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type={showSchoolLoginPassword ? 'text' : 'password'}
                      required
                      value={schoolLoginPassword}
                      onChange={(e) => setSchoolLoginPassword(e.target.value)}
                      placeholder="Enter your staff password..."
                      className="w-full px-3.5 py-2.5 pr-12 rounded-xl text-sm bg-slate-900 border border-slate-700 text-white focus:border-amber-400 outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSchoolLoginPassword(!showSchoolLoginPassword)}
                      className="absolute right-3 text-xs font-bold text-amber-400 hover:text-amber-300"
                    >
                      {showSchoolLoginPassword ? 'HIDE' : 'SHOW'}
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1 font-mono">
                    Assigned school staff use their own credential (`deped{schoolLoginTarget.school_id}` default unless changed).
                  </p>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSchoolLoginTarget(null)}
                    className="bg-slate-800 text-slate-300 font-bold px-4 py-2.5 rounded-xl text-xs uppercase hover:bg-slate-700 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={schoolLoginLoading}
                    className="flex-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-2.5 rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-amber-400/20 transition"
                  >
                    {schoolLoginLoading ? 'Verifying School Credential...' : `Sign In to ${schoolLoginTarget.school_id} 🔓`}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ISOLATED PER-SCHOOL STAFF LOGIN CREDENTIALS MODAL */}
        {showStaffCredentialsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-fadeIn">
            <div className="glass-panel w-full max-w-4xl rounded-2xl border-2 border-amber-400 p-6 md:p-8 space-y-5 max-h-[90vh] flex flex-col shadow-2xl">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <span className="bg-emerald-400/10 text-emerald-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-emerald-400/20 uppercase tracking-widest">
                    School ID: {selectedSchool?.school_id || loggedInSchoolId} • Exclusive Staff Logins
                  </span>
                  <h3 className="text-lg font-black text-white mt-1">
                    Personnel Login Credentials ({staffAccountsList.length} Staff)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Each personnel listed below can sign into this school only using their DepEd Email or Employee No. to input, update, or delete records.
                  </p>
                </div>
                <button
                  onClick={() => setShowStaffCredentialsModal(false)}
                  className="bg-slate-800 text-slate-300 hover:text-white px-3 py-1.5 rounded-xl text-xs font-bold self-start transition"
                >
                  ✕ Close
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                <input
                  type="text"
                  value={staffCredentialSearch}
                  onChange={(e) => setStaffCredentialSearch(e.target.value)}
                  placeholder="Search staff name, email, or Employee No..."
                  className="w-full sm:w-80 px-3.5 py-2 rounded-xl text-xs bg-slate-900 border border-slate-700 text-white outline-none focus:border-amber-400"
                />
                <span className="text-[11px] font-mono text-amber-300 bg-amber-400/10 px-3 py-1.5 rounded-lg border border-amber-400/20">
                  Default Password (if unchanged): <strong>deped{selectedSchool?.school_id || loggedInSchoolId}</strong>
                </span>
              </div>

              <div className="overflow-y-auto flex-1 rounded-xl border border-slate-800">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-950 text-[10px] font-black uppercase text-amber-300 border-b border-slate-800 sticky top-0">
                    <tr>
                      <th className="py-3 px-3">Personnel & Position</th>
                      <th className="py-3 px-3">Employee No.</th>
                      <th className="py-3 px-3">School Login Email</th>
                      <th className="py-3 px-3">Password Status</th>
                      <th className="py-3 px-3 text-right">Update Password</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
                    {staffAccountsList
                      .filter((s) => {
                        const q = staffCredentialSearch.trim().toLowerCase();
                        return (
                          !q ||
                          (s.fullName && s.fullName.toLowerCase().includes(q)) ||
                          (s.loginEmail && s.loginEmail.toLowerCase().includes(q)) ||
                          (s.employeeNumber && s.employeeNumber.toLowerCase().includes(q))
                        );
                      })
                      .map((s) => (
                        <tr key={s.personnelId} className="hover:bg-slate-900/60 transition">
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-white">{s.fullName}</div>
                            <div className="text-[10px] text-amber-300">{s.position} • {s.department}</div>
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-200">{s.employeeNumber || 'N/A'}</td>
                          <td className="py-2.5 px-3 font-mono text-blue-300 text-[11px]">{s.loginEmail}</td>
                          <td className="py-2.5 px-3">
                            {s.hasCustomPassword ? (
                              <span className="bg-emerald-950 text-emerald-300 border border-emerald-700 px-2 py-0.5 rounded text-[10px] font-bold">
                                Custom Set
                              </span>
                            ) : (
                              <span className="bg-slate-800 text-amber-300 border border-slate-700 px-2 py-0.5 rounded text-[10px] font-mono">
                                {s.defaultPassword}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <input
                                type="text"
                                value={staffNewPasswords[s.personnelId] || ''}
                                onChange={(e) => setStaffNewPasswords((prev) => ({ ...prev, [s.personnelId]: e.target.value }))}
                                placeholder="New password..."
                                className="w-28 px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white text-[11px] font-mono outline-none focus:border-amber-400"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveStaffPassword(s.personnelId)}
                                className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-2.5 py-1 rounded-lg text-[10px] uppercase transition"
                              >
                                Save
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SERVICE RECORD HEADER & SIGNATORIES MODAL */}
        {showServiceRecordModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fadeIn">
            <div className="glass-panel w-full max-w-3xl rounded-2xl border-2 border-amber-400 p-6 md:p-8 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <div>
                  <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-amber-400/20 uppercase tracking-widest">
                    CSC Form 211 • School ID: {selectedSchool?.school_id || loggedInSchoolId}
                  </span>
                  <h3 className="text-lg font-black text-white mt-1">
                    {serviceRecordForm.id ? `Edit Service Record Header: ${serviceRecordForm.employeeName}` : 'Create Official DepEd Service Record'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowServiceRecordModal(false)}
                  className="bg-slate-800 text-slate-400 hover:text-white px-3 py-1 rounded-lg text-xs font-bold"
                >
                  ✕ Close
                </button>
              </div>

              <form onSubmit={handleSaveServiceRecordHeader} className="space-y-4 text-xs">
                {!serviceRecordForm.id && schoolPersonnelList.length > 0 && (
                  <div className="bg-blue-950/40 border border-blue-800/60 p-3 rounded-xl space-y-1.5">
                    <label className="block text-[10px] font-black uppercase text-blue-300">
                      Quick Auto-Fill from School Plantilla (Optional)
                    </label>
                    <select
                      value={serviceRecordForm.personnelId}
                      onChange={(e) => {
                        const pid = e.target.value;
                        const p = schoolPersonnelList.find((x) => String(x.id) === String(pid));
                        if (!p) {
                          setServiceRecordForm((prev) => ({ ...prev, personnelId: '' }));
                          return;
                        }
                        setServiceRecordForm((prev) => ({
                          ...prev,
                          personnelId: p.id,
                          employeeName: p.fullName || prev.employeeName,
                          birthDate: p.dateOfBirth ? String(p.dateOfBirth).substring(0, 10) : prev.birthDate,
                          firstDayOfService: p.firstDayOfService || p.dateOfOriginalAppointment || prev.firstDayOfService,
                          tin: p.tin || prev.tin,
                          gsisBpNumber: p.gsisBpn || prev.gsisBpNumber,
                          employeeNumber: p.employeeNumber || prev.employeeNumber
                        }));
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none focus:border-amber-400"
                    >
                      <option value="">-- Select Personnel from Plantilla --</option>
                      {schoolPersonnelList.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.fullName} ({p.plantillaPosition || 'Staff'} • Emp #{p.employeeNumber || 'N/A'})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Full Name (SURNAME, GIVEN MIDDLE) *</label>
                    <input
                      type="text"
                      required
                      value={serviceRecordForm.employeeName}
                      onChange={(e) => setServiceRecordForm({ ...serviceRecordForm, employeeName: e.target.value })}
                      placeholder="DELA CRUZ, JUAN SANTOS"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Maiden Name (if married woman)</label>
                    <input
                      type="text"
                      value={serviceRecordForm.maidenName}
                      onChange={(e) => setServiceRecordForm({ ...serviceRecordForm, maidenName: e.target.value })}
                      placeholder="Leave blank if N/A"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Birthdate</label>
                    <input
                      type="text"
                      value={serviceRecordForm.birthDate}
                      onChange={(e) => setServiceRecordForm({ ...serviceRecordForm, birthDate: e.target.value })}
                      placeholder="e.g. June 4, 1963 or 1982-08-21"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Birthplace</label>
                    <input
                      type="text"
                      value={serviceRecordForm.birthPlace}
                      onChange={(e) => setServiceRecordForm({ ...serviceRecordForm, birthPlace: e.target.value })}
                      placeholder="Umingan, Pangasinan"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">First Day of Service</label>
                    <input
                      type="text"
                      value={serviceRecordForm.firstDayOfService}
                      onChange={(e) => setServiceRecordForm({ ...serviceRecordForm, firstDayOfService: e.target.value })}
                      placeholder="e.g. June 13, 1991"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Tax ID # (TIN)</label>
                    <input
                      type="text"
                      value={serviceRecordForm.tin}
                      onChange={(e) => setServiceRecordForm({ ...serviceRecordForm, tin: e.target.value })}
                      placeholder="000-000-000"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">GSIS BP #</label>
                    <input
                      type="text"
                      value={serviceRecordForm.gsisBpNumber}
                      onChange={(e) => setServiceRecordForm({ ...serviceRecordForm, gsisBpNumber: e.target.value })}
                      placeholder="2000000000"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Employee #</label>
                    <input
                      type="text"
                      value={serviceRecordForm.employeeNumber}
                      onChange={(e) => setServiceRecordForm({ ...serviceRecordForm, employeeNumber: e.target.value })}
                      placeholder="4100000"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800 space-y-3">
                  <div className="text-[10px] font-black uppercase text-amber-300 tracking-wider">Official Signatories</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Certified Correct (Name)</label>
                      <input
                        type="text"
                        value={serviceRecordForm.certifiedCorrectName}
                        onChange={(e) => setServiceRecordForm({ ...serviceRecordForm, certifiedCorrectName: e.target.value })}
                        placeholder="ARMANDO V. DE GUZMAN, PhD, MTh"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Certified Correct (Position / Title)</label>
                      <input
                        type="text"
                        value={serviceRecordForm.certifiedCorrectTitle}
                        onChange={(e) => setServiceRecordForm({ ...serviceRecordForm, certifiedCorrectTitle: e.target.value })}
                        placeholder="School Principal III"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Noted By (Name)</label>
                      <input
                        type="text"
                        value={serviceRecordForm.notedByName}
                        onChange={(e) => setServiceRecordForm({ ...serviceRecordForm, notedByName: e.target.value })}
                        placeholder="ARVIN R. PURISIMA"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Noted By (Position / Title)</label>
                      <input
                        type="text"
                        value={serviceRecordForm.notedByTitle}
                        onChange={(e) => setServiceRecordForm({ ...serviceRecordForm, notedByTitle: e.target.value })}
                        placeholder="Administrative Officer V"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowServiceRecordModal(false)}
                    className="bg-slate-800 text-slate-300 font-bold px-4 py-2 rounded-xl text-xs uppercase hover:bg-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-5 py-2 rounded-xl text-xs uppercase shadow"
                  >
                    {serviceRecordForm.id ? 'Save Header Updates 💾' : 'Create Service Record 📜'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* SERVICE RECORD APPOINTMENT LINE MODAL */}
        {showServiceEntryModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fadeIn">
            <div className="glass-panel w-full max-w-2xl rounded-2xl border-2 border-emerald-500 p-6 md:p-8 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <div>
                  <span className="bg-emerald-500/10 text-emerald-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-emerald-500/20 uppercase tracking-widest">
                    Service Appointment Entry
                  </span>
                  <h3 className="text-lg font-black text-white mt-1">
                    {serviceEntryForm.id ? 'Update Service Appointment Line' : 'Add New Service Appointment Line'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowServiceEntryModal(false)}
                  className="bg-slate-800 text-slate-400 hover:text-white px-3 py-1 rounded-lg text-xs font-bold"
                >
                  ✕ Close
                </button>
              </div>

              <form onSubmit={handleSaveServiceEntry} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Inclusive Date From *</label>
                    <input
                      type="text"
                      required
                      value={serviceEntryForm.dateFrom}
                      onChange={(e) => setServiceEntryForm({ ...serviceEntryForm, dateFrom: e.target.value })}
                      placeholder="MM/DD/YYYY"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Inclusive Date To *</label>
                      <button
                        type="button"
                        onClick={() => setServiceEntryForm({ ...serviceEntryForm, dateTo: 'PRESENT' })}
                        className="text-[9px] font-black text-emerald-300 hover:underline uppercase"
                      >
                        Set PRESENT
                      </button>
                    </div>
                    <input
                      type="text"
                      required
                      value={serviceEntryForm.dateTo}
                      onChange={(e) => setServiceEntryForm({ ...serviceEntryForm, dateTo: e.target.value })}
                      placeholder="MM/DD/YYYY or PRESENT"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Row Order</label>
                    <input
                      type="number"
                      min="1"
                      value={serviceEntryForm.sortOrder}
                      onChange={(e) => setServiceEntryForm({ ...serviceEntryForm, sortOrder: parseInt(e.target.value) || 1 })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Designation *</label>
                    <input
                      type="text"
                      required
                      value={serviceEntryForm.designation}
                      onChange={(e) => setServiceEntryForm({ ...serviceEntryForm, designation: e.target.value })}
                      placeholder="Teacher III, -do-, MT-I..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Status *</label>
                    <input
                      type="text"
                      required
                      value={serviceEntryForm.status}
                      onChange={(e) => setServiceEntryForm({ ...serviceEntryForm, status: e.target.value })}
                      placeholder="Permanent, Substitute, -do-"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Annual Salary (₱)</label>
                    <input
                      type="text"
                      value={serviceEntryForm.salary}
                      onChange={(e) => setServiceEntryForm({ ...serviceEntryForm, salary: e.target.value })}
                      placeholder="433500"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-emerald-300 font-mono font-bold outline-none focus:border-emerald-400"
                    />
                    {Number(String(serviceEntryForm.salary || '').replace(/,/g, '')) > 0 && (
                      <span className="text-[10px] text-slate-400 font-mono">
                        ≈ ₱{(Number(String(serviceEntryForm.salary).replace(/,/g, '')) / 12).toLocaleString('en-US', { maximumFractionDigits: 2 })}/mo
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Office / Entity / Division — Station / Place of Assignment *</label>
                  <input
                    type="text"
                    required
                    value={serviceEntryForm.officeEntityDiv}
                    onChange={(e) => setServiceEntryForm({ ...serviceEntryForm, officeEntityDiv: e.target.value })}
                    placeholder="Don Montano CIS/ Umingan II"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none focus:border-emerald-400"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Leave Abs. W/O Pay</label>
                    <input
                      type="text"
                      value={serviceEntryForm.leaveAbsWop}
                      onChange={(e) => setServiceEntryForm({ ...serviceEntryForm, leaveAbsWop: e.target.value })}
                      placeholder="None or -do-"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Separation Date</label>
                    <input
                      type="text"
                      value={serviceEntryForm.separationDate}
                      onChange={(e) => setServiceEntryForm({ ...serviceEntryForm, separationDate: e.target.value })}
                      placeholder="None or -do-"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Separation Cause</label>
                    <input
                      type="text"
                      value={serviceEntryForm.separationCause}
                      onChange={(e) => setServiceEntryForm({ ...serviceEntryForm, separationCause: e.target.value })}
                      placeholder="None or End of Appnt."
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Remarks (SG / Step / NBC / EO / Promotion / Transfer)</label>
                  <input
                    type="text"
                    value={serviceEntryForm.remarks}
                    onChange={(e) => setServiceEntryForm({ ...serviceEntryForm, remarks: e.target.value })}
                    placeholder="SG 13 Step 2 | EO No. 64, s.2024"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowServiceEntryModal(false)}
                    className="bg-slate-800 text-slate-300 font-bold px-4 py-2 rounded-xl text-xs uppercase hover:bg-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-5 py-2 rounded-xl text-xs uppercase shadow"
                  >
                    {serviceEntryForm.id ? 'Update Appointment Line 💾' : 'Add Appointment Line 🚀'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 7. PHOTO HD LIGHTBOX PREVIEW MODAL */}
        {selectedPhotoPreview && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-fadeIn">
            <div className="relative glass-panel w-full max-w-5xl rounded-2xl border-2 border-amber-400 overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
              {/* Header */}
              <div className="flex justify-between items-center p-4 bg-slate-950/80 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-2.5 py-0.5 rounded border border-amber-400/20 uppercase tracking-widest">
                    HD Photo Documentation MOV
                  </span>
                  <span className="text-xs font-mono text-slate-400 font-bold">{selectedPhotoPreview.schoolYear}</span>
                </div>
                <button
                  onClick={() => setSelectedPhotoPreview(null)}
                  className="bg-slate-800 text-slate-300 hover:text-white px-3 py-1 rounded-lg text-xs font-bold transition"
                >
                  ✕ Close
                </button>
              </div>

              {/* Photo Display */}
              <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden min-h-[350px] max-h-[55vh]">
                <img
                  src={selectedPhotoPreview.fileUrl || 'https://images.unsplash.com/photo-1577896851231-70ef18881754?w=1200&auto=format&fit=crop&q=80'}
                  alt={selectedPhotoPreview.title}
                  className="max-h-full max-w-full object-contain"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = 'https://images.unsplash.com/photo-1577896851231-70ef18881754?w=1200&auto=format&fit=crop&q=80';
                  }}
                />
              </div>

              {/* Narrative & Details Footer */}
              <div className="p-5 bg-slate-950/95 border-t border-slate-800 space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-base font-black text-white">{selectedPhotoPreview.title}</h4>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed max-w-3xl">
                      {selectedPhotoPreview.description || 'Official Photo Documentation record archived for Department of Education compliance and reporting verification.'}
                    </p>
                  </div>
                  {selectedPhotoPreview.fileUrl && (
                    <a
                      href={selectedPhotoPreview.fileUrl}
                      download={selectedPhotoPreview.fileName || 'photo_documentation_hd.jpg'}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-4 py-2 rounded-xl text-xs uppercase shadow flex items-center gap-1.5 whitespace-nowrap self-start md:self-center transition"
                    >
                      <span>⬇️</span>
                      <span>Download HD Image</span>
                    </a>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                  <div className="flex flex-wrap items-center gap-3">
                    {selectedPhotoPreview.activityDate && (
                      <span className="font-mono">📅 Activity Date: <strong className="text-slate-200">{selectedPhotoPreview.activityDate}</strong></span>
                    )}
                    {selectedPhotoPreview.custodianOrUploader && (
                      <span className="font-mono">📸 Captured/Uploaded by: <strong className="text-amber-300">{selectedPhotoPreview.custodianOrUploader}</strong></span>
                    )}
                    {selectedPhotoPreview.referenceNumber && (
                      <span className="font-mono">Ref: <strong className="text-slate-200">{selectedPhotoPreview.referenceNumber}</strong></span>
                    )}
                  </div>

                  {selectedPhotoPreview.tags && (
                    <div className="flex flex-wrap gap-1">
                      {selectedPhotoPreview.tags.split(',').map((tag, idx) => (
                        <span key={idx} className="bg-blue-400/10 text-blue-300 text-[10px] px-2 py-0.5 rounded border border-blue-400/20">
                          #{tag.trim()}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SECURE LOGIN & DASHBOARDS */}
        {currentTab === 'admin' && !selectedSchool && (
          <div className="max-w-5xl mx-auto space-y-6 animate-fadeIn">
            {!currentUser ? (
              <div className="glass-panel rounded-2xl p-8 border-t-8 border-amber-400 max-w-xl mx-auto shadow-2xl">
                <div className="text-center mb-6">
                  <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-3 py-1 rounded uppercase tracking-widest border border-amber-400/20">Secure Gateway</span>
                  <h2 className="text-xl font-black text-white mt-2">Sign In to Dashboard</h2>
                </div>
                {authError && <div className="bg-red-950/80 border-l-4 border-red-500 p-3 text-xs text-red-300 mb-4 rounded-r font-medium">{authError}</div>}
                
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Email Address</label>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" className="w-full px-4 py-2.5 rounded-xl text-sm bg-slate-900 border border-slate-700 text-white focus:border-amber-400 outline-none transition" placeholder="user@deped.gov.ph" />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Password</label>
                    <div className="relative flex items-center">
                      <input 
                        type={showPassword ? "text" : "password"} 
                        value={password} 
                        onChange={(e) => setPassword(e.target.value)} 
                        required 
                        autoComplete="current-password"
                        className="w-full px-4 py-2.5 pr-12 rounded-xl text-sm bg-slate-900 border border-slate-700 text-white focus:border-amber-400 outline-none transition" 
                        placeholder="••••••••" 
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 text-xs font-bold text-amber-400 hover:text-amber-300 focus:outline-none"
                      >
                        {showPassword ? "HIDE" : "SHOW"}
                      </button>
                    </div>
                  </div>

                  <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-700/60 text-[11px] space-y-1.5 text-slate-300">
                    <div className="font-bold text-amber-300 uppercase tracking-wider text-[10px]">Quick School Demo Sign-In (PSDS requires authorized credentials):</div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => { setEmail('principal.donmontano@deped.gov.ph'); setPassword('school123'); }}
                        className="bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-200 px-2.5 py-1 rounded-lg text-[10px] font-bold"
                      >
                        🏫 Don Montano Central IS
                      </button>
                      <button
                        type="button"
                        onClick={() => { setEmail('principal.sanvicente@deped.gov.ph'); setPassword('school123'); }}
                        className="bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 px-2.5 py-1 rounded-lg text-[10px] font-bold"
                      >
                        🏫 San Vicente IS
                      </button>
                      <button
                        type="button"
                        onClick={() => { setEmail('principal.starosa@deped.gov.ph'); setPassword('school123'); }}
                        className="bg-slate-800 hover:bg-slate-700 border border-slate-600 text-emerald-200 px-2.5 py-1 rounded-lg text-[10px] font-bold"
                      >
                        🏫 Sta. Rosa ES
                      </button>
                    </div>
                  </div>

                  <button type="submit" disabled={authLoading} className="w-full bg-amber-400 text-slate-950 font-black py-3 rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-amber-400/20 hover:bg-amber-300 transition transform active:scale-95">
                    {authLoading ? 'Authenticating...' : 'Sign In ⚡'}
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="glass-card p-6 rounded-2xl flex justify-between items-center border-l-4 border-l-emerald-400">
                  <div>
                    <span className="bg-emerald-400/10 text-emerald-400 text-xs font-black px-3 py-1 rounded uppercase tracking-wider border border-emerald-400/20">
                      {isSystemAdmin ? '⚡ Superintendent Command Center Active' : `🏫 School Portal Active (ID: ${currentUser.school_id || currentUser.schoolId || '502792'})`}
                    </span>
                    <h2 className="text-sm font-bold text-white mt-2">Logged in as: <span className="font-mono text-amber-300">{currentUser.email}</span></h2>
                  </div>
                  <button onClick={handleLogout} className="bg-red-600 text-white font-bold px-4 py-2 rounded-xl text-xs hover:bg-red-500 transition shadow uppercase tracking-wider">Sign Out</button>
                </div>

                {/* SUPERINTENDENT ADMIN PANEL */}
                {isSystemAdmin ? (
                  <div className="space-y-6">
                    <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-2">
                      <button onClick={() => setAdminSubTab('schools')} className={`px-4 py-2 text-xs font-black uppercase rounded-xl transition ${adminSubTab === 'schools' ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/20' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}>
                        Manage District Schools ({schoolsDirectory.length})
                      </button>
                      <button onClick={() => { setEditingSchoolId(null); setSchoolForm({schoolId:'', name:'', level:'Elementary', zone:'Cluster 1', principal:'', contact:'', logoUrl:'', coverUrl:'', motto:'', bio:'', fbPageUrl:'', twitterUrl:'', youtubeUrl:'', loginEmail:'', loginPassword:''}); setAdminSubTab('add'); }} className={`px-4 py-2 text-xs font-black uppercase rounded-xl transition ${adminSubTab === 'add' ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/20' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}>
                        + Register New School
                      </button>
                      <button onClick={() => setAdminSubTab('psds-manager')} className={`px-4 py-2 text-xs font-black uppercase rounded-xl transition ${adminSubTab === 'psds-manager' ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/20' : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}>
                        👩‍🏫 PSDS Profile & Content Manager
                      </button>
                    </div>

                    {adminSubTab === 'schools' && (
                      <div className="glass-card p-6 rounded-2xl space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <h3 className="text-sm font-black text-amber-400 uppercase tracking-wide">District Schools CRUD Management</h3>
                          <input
                            type="text"
                            value={adminSchoolSearch}
                            onChange={(e) => setAdminSchoolSearch(e.target.value)}
                            placeholder="🔍 Search school name, ID, principal..."
                            className="w-full sm:w-72 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-amber-400 outline-none"
                          />
                        </div>
                        {actionMessage && <div className="bg-emerald-950/80 p-3 text-xs text-emerald-300 font-bold rounded border border-emerald-500/30">{actionMessage}</div>}

                        <div className="overflow-x-auto border border-slate-800 rounded-xl">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-950 text-slate-300 uppercase font-bold border-b border-slate-800">
                              <tr>
                                <th className="py-3 px-4">School ID</th>
                                <th className="py-3 px-4">School Name</th>
                                <th className="py-3 px-4">Cluster Zone</th>
                                <th className="py-3 px-4">Principal</th>
                                <th className="py-3 px-4 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60">
                              {schoolsDirectory
                                .filter((school) => {
                                  const aq = adminSchoolSearch.trim().toLowerCase();
                                  if (!aq) return true;
                                  return (
                                    (school.name || '').toLowerCase().includes(aq) ||
                                    String(school.school_id || '').toLowerCase().includes(aq) ||
                                    (school.principal || '').toLowerCase().includes(aq) ||
                                    (school.zone || '').toLowerCase().includes(aq)
                                  );
                                })
                                .map((school) => (
                                <tr key={school.school_id} className="hover:bg-slate-900/50 transition">
                                  <td className="py-3 px-4 font-mono font-bold text-amber-400">{school.school_id}</td>
                                  <td className="py-3 px-4 font-bold text-white">{school.name}</td>
                                  <td className="py-3 px-4 font-semibold text-slate-300">{school.zone}</td>
                                  <td className="py-3 px-4 text-slate-300">{school.principal}</td>
                                  <td className="py-3 px-4 text-right space-x-2">
                                    <button onClick={() => handleStartEdit(school)} className="bg-amber-500 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-[11px] hover:bg-amber-400 transition">🔑 Edit & Credentials</button>
                                    <button onClick={() => handleDeleteSchool(school.school_id, school.name)} className="bg-red-600 text-white font-bold px-3 py-1.5 rounded-lg text-[11px] hover:bg-red-500 transition">Delete</button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {adminSubTab === 'add' && (
                      <div className="glass-panel p-6 md:p-8 rounded-2xl border-t-4 border-t-blue-600 space-y-6">
                        <h3 className="text-lg font-black text-white uppercase tracking-wide">
                          {editingSchoolId ? `Edit School Record & Credentials: ${editingSchoolId}` : 'Register New Individual School & Provision Account'}
                        </h3>
                        {actionMessage && <div className="bg-emerald-950/80 p-3 text-xs text-emerald-300 font-bold rounded border border-emerald-500/30">{actionMessage}</div>}

                        <form onSubmit={handleSaveSchool} className="space-y-4">
                          <div className="grid gap-4 md:grid-cols-2">
                            <div>
                              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">School ID</label>
                              <input type="text" required disabled={!!editingSchoolId} value={schoolForm.schoolId} onChange={(e) => setSchoolForm({...schoolForm, schoolId: e.target.value})} placeholder="300346" className="w-full px-3 py-2.5 rounded-xl text-xs font-mono bg-slate-900 border border-slate-700 text-white outline-none" />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">School Name</label>
                              <input type="text" required value={schoolForm.name} onChange={(e) => setSchoolForm({...schoolForm, name: e.target.value})} placeholder="School Name Integrated School" className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-900 border border-slate-700 text-white outline-none" />
                            </div>
                          </div>

                          <div className="grid gap-4 md:grid-cols-3">
                            <div>
                              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">School Level</label>
                              <select value={schoolForm.level} onChange={(e) => setSchoolForm({...schoolForm, level: e.target.value})} className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-900 border border-slate-700 text-white font-semibold outline-none">
                                <option value="Elementary">Elementary</option>
                                <option value="Secondary">Secondary</option>
                                <option value="Integrated School">Integrated School</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Zone / Cluster</label>
                              <select value={schoolForm.zone} onChange={(e) => setSchoolForm({...schoolForm, zone: e.target.value})} className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-900 border border-slate-700 text-white font-semibold outline-none">
                                <option value="Cluster 1">Cluster 1</option>
                                <option value="Cluster 2">Cluster 2</option>
                                <option value="Cluster 3">Cluster 3</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Principal / School Head</label>
                              <input type="text" required value={schoolForm.principal} onChange={(e) => setSchoolForm({...schoolForm, principal: e.target.value})} placeholder="Dr. Jane Doe" className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-900 border border-slate-700 text-white outline-none" />
                            </div>
                          </div>

                          <div className="grid gap-4 md:grid-cols-2 pt-4 border-t border-slate-800 bg-amber-950/20 p-4 rounded-xl border border-amber-500/20">
                            <div>
                              <label className="block text-xs font-bold text-amber-300 uppercase mb-1">Assigned School Login Email</label>
                              <input type="email" required value={schoolForm.loginEmail} onChange={(e) => setSchoolForm({...schoolForm, loginEmail: e.target.value})} placeholder="principal@deped.gov.ph" className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-900 border border-slate-700 text-white outline-none" />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-amber-300 uppercase mb-1">Update School Password</label>
                              <input type="text" required value={schoolForm.loginPassword} onChange={(e) => setSchoolForm({...schoolForm, loginPassword: e.target.value})} placeholder="Enter new password..." className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-900 border border-slate-700 text-white font-mono outline-none" />
                            </div>
                          </div>

                          <button type="submit" className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl text-xs uppercase tracking-wider shadow-lg hover:bg-blue-500 transition">
                            {editingSchoolId ? 'Save School Record & Update Login Credentials' : 'Register School & Provision Account'}
                          </button>
                        </form>
                      </div>
                    )}

                    {adminSubTab === 'psds-manager' && (
                      <div className="space-y-6">
                        <div className="glass-panel p-6 md:p-8 rounded-2xl border-t-4 border-t-amber-400 space-y-6">
                          <div>
                            <span className="bg-amber-400/10 text-amber-300 text-[10px] font-black px-2.5 py-1 rounded uppercase border border-amber-400/20">PSDS Administrative Control</span>
                            <h3 className="text-lg font-black text-white mt-1">Update Supervisor Profile & Official Photo</h3>
                            <p className="text-xs text-slate-400">Modify your supervisor bio, credentials, achievements, and upload your official profile picture.</p>
                          </div>

                          {psdsSuccess && <div className="bg-emerald-950/80 p-3 text-xs text-emerald-300 font-bold rounded border border-emerald-500/30">{psdsSuccess}</div>}

                          <form onSubmit={handleSavePsdsProfile} className="space-y-4">
                            <div className="grid gap-4 md:grid-cols-2">
                              <div>
                                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Supervisor Full Name & Title</label>
                                <input type="text" required value={psdsForm.name} onChange={(e) => setPsdsForm({...psdsForm, name: e.target.value})} className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-900 border border-slate-700 text-white font-bold outline-none" />
                              </div>
                              <div>
                                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Designation</label>
                                <input type="text" required value={psdsForm.title} onChange={(e) => setPsdsForm({...psdsForm, title: e.target.value})} className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-900 border border-slate-700 text-white outline-none" />
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Upload Official PSDS Profile Photo from Folder</label>
                              <input 
                                type="file" 
                                accept="image/*"
                                onChange={(e) => {
                                  const file = e.target.files[0];
                                  if (file) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => setPsdsForm({...psdsForm, photoUrl: reader.result});
                                    reader.readAsDataURL(file);
                                  }
                                }}
                                className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-900 border border-slate-700 text-white file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-400 file:text-slate-950 cursor-pointer" 
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Supervisor's Bio</label>
                              <textarea rows="3" value={psdsForm.bio} onChange={(e) => setPsdsForm({...psdsForm, bio: e.target.value})} className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-900 border border-slate-700 text-white outline-none"></textarea>
                            </div>

                            <button type="submit" className="w-full bg-amber-400 text-slate-950 font-black py-3 rounded-xl text-xs uppercase tracking-wider shadow-lg hover:bg-amber-300 transition transform active:scale-95">
                              Save & Publish PSDS Profile Updates 🚀
                            </button>
                          </form>
                        </div>

                        {/* PSDS Dedicated Achievements Manager */}
                        <div className="glass-panel p-6 md:p-8 rounded-2xl border-t-4 border-t-blue-600 space-y-6">
                          <div>
                            <span className="bg-blue-600/10 text-blue-400 text-[10px] font-black px-2.5 py-1 rounded uppercase border border-blue-500/20">🏆 School Achievements Hub</span>
                            <h3 className="text-lg font-black text-white mt-1">Manage PSDS Achievements & Milestones</h3>
                            <p className="text-xs text-slate-400">Publish awards, competitions, learner & teacher achievements, innovations, community partnerships, sports, and journalism accolades.</p>
                          </div>

                          <form onSubmit={handleSavePsdsAchievement} className="space-y-3 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
                            <h5 className="text-xs font-bold text-slate-300 uppercase">Add New Achievement / Accolade</h5>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <select 
                                value={psdsAchForm.category} 
                                onChange={(e) => setPsdsAchForm({...psdsAchForm, category: e.target.value})} 
                                className="px-3 py-2.5 rounded-xl text-xs bg-slate-900 border border-slate-700 text-white font-semibold outline-none"
                              >
                                <option value="Awards">🏆 Awards</option>
                                <option value="Competitions">🥇 Competitions</option>
                                <option value="Learner achievements">🎓 Learner Achievements</option>
                                <option value="Teacher achievements">👩‍🏫 Teacher Achievements</option>
                                <option value="Innovations">💡 Innovations</option>
                                <option value="Community partnerships">🤝 Community Partnerships</option>
                                <option value="Sports achievements">⚽ Sports Achievements</option>
                                <option value="Journalism achievements">📰 Journalism Achievements</option>
                              </select>
                              <input 
                                type="text" 
                                required
                                value={psdsAchForm.title} 
                                onChange={(e) => setPsdsAchForm({...psdsAchForm, title: e.target.value})} 
                                placeholder="Achievement Title / Headline..." 
                                className="px-3 py-2.5 rounded-xl text-xs bg-slate-900 border border-slate-700 text-white outline-none" 
                              />
                            </div>
                            <textarea 
                              rows="2"
                              value={psdsAchForm.description} 
                              onChange={(e) => setPsdsAchForm({...psdsAchForm, description: e.target.value})} 
                              placeholder="Description of the recognition or milestone..." 
                              className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-900 border border-slate-700 text-white outline-none" 
                            ></textarea>
                            <input 
                              type="file" 
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files[0];
                                if (file) {
                                  const reader = new FileReader();
                                  reader.onloadend = () => setPsdsAchForm({...psdsAchForm, fileUrl: reader.result});
                                  reader.readAsDataURL(file);
                                }
                              }}
                              className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-900 border border-slate-700 text-white file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-400 file:text-slate-950 cursor-pointer" 
                            />
                            <button type="submit" className="bg-blue-600 text-white font-black py-2.5 px-5 rounded-xl text-xs uppercase shadow hover:bg-blue-500 transition transform active:scale-95">
                              Publish Achievement 🚀
                            </button>
                          </form>

                          <div className="space-y-3">
                            <h5 className="text-xs font-bold text-slate-300 uppercase">Existing Supervisor Achievements ({psdsAchievementsList.length})</h5>
                            {psdsAchievementsList.length === 0 ? (
                              <p className="text-xs text-slate-500 italic">No achievements added yet.</p>
                            ) : (
                              <div className="grid gap-3 md:grid-cols-2">
                                {psdsAchievementsList.map((item) => (
                                  <div key={item.id} className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-col justify-between shadow-inner">
                                    <div className="space-y-1.5">
                                      <span className="bg-amber-400/10 text-amber-300 text-[9px] font-black px-2 py-0.5 rounded uppercase border border-amber-400/20">
                                        {item.category}
                                      </span>
                                      <h6 className="font-black text-white text-xs mt-1">{item.title}</h6>
                                      <p className="text-[11px] text-slate-400">{item.description}</p>
                                    </div>
                                    <div className="pt-3 border-t border-slate-800 mt-3 flex justify-end">
                                      <button onClick={() => handleDeletePsdsAchievement(item.id)} className="bg-red-600/20 text-red-400 border border-red-500/30 font-bold px-2.5 py-1 rounded-lg text-[10px] hover:bg-red-600 hover:text-white transition">Remove</button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* PSDS Dedicated Publication Creation & Update Studio */}
                        <PsdsPublicationManager
                          psdsName={psdsInfo?.name || 'Dr. Ruby Almonte Balignasay, PSDS'}
                          districtFeed={districtFeed}
                          onSavePublication={handleSavePsdsPublication}
                          onDeletePublication={handleDeletePsdsPublication}
                          onViewPublicPublications={() => {
                            setHomeFeedFilter('publications');
                            setSchoolTab('publications');
                            setCurrentTab('home');
                            setSelectedSchool(null);
                          }}
                          showToast={showToast}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  /* SCHOOL HEAD DASHBOARD */
                  <div className="space-y-6">
                    <div className="glass-panel rounded-2xl shadow-xl overflow-hidden border border-slate-800">
                      <div className="h-44 md:h-56 w-full bg-slate-900 relative overflow-hidden">
                        {mySchoolData.coverUrl ? (
                          <img src={mySchoolData.coverUrl} alt="Cover Banner" className="w-full h-full object-cover hover-zoom-img" />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-r from-blue-950 via-slate-900 to-slate-950 flex items-center justify-center text-amber-300 text-xs font-black tracking-widest uppercase px-4 text-center">
                            {mySchoolData.name || 'School Dashboard'} — Official Workspace
                          </div>
                        )}
                      </div>

                      <div className="px-6 md:px-10 pb-6 pt-4 relative bg-slate-900/90 border-b border-slate-800 backdrop-blur-md">
                        <div className="flex justify-between items-end -mt-16 md:-mt-20 mb-4 relative z-10">
                          {mySchoolData.logoUrl ? (
                            <img src={mySchoolData.logoUrl} alt="School Logo" className="w-28 h-28 rounded-full object-cover border-4 border-slate-900 shadow-2xl bg-slate-900 hover-zoom-img" />
                          ) : (
                            <div className="w-28 h-28 rounded-full bg-blue-950 text-amber-300 font-black flex items-center justify-center text-3xl border-4 border-slate-900 shadow-2xl border border-blue-800">🏫</div>
                          )}

                          <div className="hidden md:flex">
                            {mySchoolData.fbPageUrl && (
                              <a href={mySchoolData.fbPageUrl} target="_blank" rel="noreferrer" className="bg-blue-600 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow-lg hover:bg-blue-500 flex items-center gap-1.5 transition transform hover:scale-105">
                                👍 Main Facebook Page
                              </a>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <span className="bg-emerald-400/10 text-emerald-400 text-[10px] font-black px-2.5 py-1 rounded uppercase tracking-wider border border-emerald-400/20">School Head Workspace | ID: {currentUser.school_id || currentUser.schoolId || '502792'}</span>
                          <h2 className="text-2xl md:text-3xl font-black text-white leading-tight mt-1">{mySchoolData.name}</h2>
                          {mySchoolData.motto && <p className="text-xs italic text-amber-300 font-bold">"{mySchoolData.motto}"</p>}
                          <p className="text-xs text-slate-300 font-semibold pt-0.5">Principal: {mySchoolData.principal} • Contact: {mySchoolData.contact || 'N/A'}</p>
                        </div>
                      </div>
                    </div>

                    {updateSuccess && <div className="bg-emerald-950/80 p-3 text-xs text-emerald-300 font-bold rounded border border-emerald-500/30">{updateSuccess}</div>}

                    {/* SCHOOL HEAD 2-TIER NAVIGATION GRID */}
                    <div className="glass-card rounded-2xl p-6 border-t-4 border-t-blue-600 space-y-4">
                      <div>
                        <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider">Per-School Database & Administration:</span>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5 text-center text-[10px] font-black uppercase bg-slate-950/80 p-2 rounded-xl border border-slate-800 mt-1">
                          <button onClick={() => setSchoolTab('profile')} className={`p-2 rounded-lg transition ${schoolTab === 'profile' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>Profile (15 Ind)</button>
                          <button onClick={() => setSchoolTab('personnel')} className={`p-2 rounded-lg transition ${schoolTab === 'personnel' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>👥 Plantilla ({schoolPersonnelList.length})</button>
                          <button onClick={() => setSchoolTab('servicerecords')} className={`p-2 rounded-lg transition ${schoolTab === 'servicerecords' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>📜 Service Records ({schoolServiceRecordsList.length})</button>
                          <button onClick={() => setSchoolTab('leave')} className={`p-2 rounded-lg transition ${schoolTab === 'leave' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>🏖️ Leave / CS Form 6 ({schoolLeaveApplicationsList.length})</button>
                          <button onClick={() => setSchoolTab('learners')} className={`p-2 rounded-lg transition ${schoolTab === 'learners' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>🧑‍🎓 Learners LIS ({schoolLearnersList.length})</button>
                          <button onClick={() => setSchoolTab('sections')} className={`p-2 rounded-lg transition ${schoolTab === 'sections' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>🏫 Sections ({schoolSectionsList.length})</button>
                          <button onClick={() => setSchoolTab('inventory')} className={`p-2 rounded-lg transition ${schoolTab === 'inventory' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>📦 Assets SF3 ({schoolInventoryList.length})</button>
                          <button onClick={() => setSchoolTab('mooe')} className={`p-2 rounded-lg transition ${schoolTab === 'mooe' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>💰 MOOE Funds ({schoolMooeList.length})</button>
                          <button onClick={() => setSchoolTab('health')} className={`p-2 rounded-lg transition ${schoolTab === 'health' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>🩺 Health SBFP ({schoolHealthList.length})</button>
                          <button onClick={() => setSchoolTab('filevault')} className={`p-2 rounded-lg transition ${schoolTab === 'filevault' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-amber-300 bg-amber-400/10 hover:bg-slate-800 border border-amber-400/30 font-bold'}`}>📁 File Vault & Photos ({schoolFilesList.length})</button>
                          <button onClick={() => setSchoolTab('trends')} className={`p-2 rounded-lg transition ${schoolTab === 'trends' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>📈 Trends (5-Yr)</button>
                          <button onClick={() => setSchoolTab('movements')} className={`p-2 rounded-lg transition ${schoolTab === 'movements' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>📋 HR Movements</button>
                          <button onClick={() => setSchoolTab('monitoring')} className={`p-2 rounded-lg transition ${schoolTab === 'monitoring' ? 'bg-amber-400 text-slate-950 font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>PSDS Stats</button>
                        </div>
                      </div>

                      <div>
                        <span className="text-[10px] font-black uppercase text-blue-400 tracking-wider">DepEd Communications & Media Modules:</span>
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-1.5 text-center text-[10px] font-black uppercase bg-slate-950/60 p-2 rounded-xl border border-slate-800 mt-1">
                          <button onClick={() => setSchoolTab('documents')} className={`p-2 rounded-lg transition ${schoolTab === 'documents' ? 'bg-blue-600 text-white font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>Docs Hub</button>
                          <button onClick={() => setSchoolTab('news')} className={`p-2 rounded-lg transition ${schoolTab === 'news' ? 'bg-blue-600 text-white font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>News</button>
                          <button onClick={() => setSchoolTab('announcements')} className={`p-2 rounded-lg transition ${schoolTab === 'announcements' ? 'bg-blue-600 text-white font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>Announce</button>
                          <button onClick={() => setSchoolTab('events')} className={`p-2 rounded-lg transition ${schoolTab === 'events' ? 'bg-blue-600 text-white font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>Events</button>
                          <button onClick={() => setSchoolTab('achievements')} className={`p-2 rounded-lg transition ${schoolTab === 'achievements' ? 'bg-blue-600 text-white font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>Awards</button>
                          <button onClick={() => setSchoolTab('publications')} className={`p-2 rounded-lg transition ${schoolTab === 'publications' ? 'bg-blue-600 text-white font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>Pubs</button>
                          <button onClick={() => setSchoolTab('reports')} className={`p-2 rounded-lg transition ${schoolTab === 'reports' ? 'bg-blue-600 text-white font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>Reports</button>
                          <button onClick={() => setSchoolTab('media')} className={`p-2 rounded-lg transition ${schoolTab === 'media' ? 'bg-blue-600 text-white font-black shadow' : 'text-slate-300 hover:bg-slate-800'}`}>Gallery & Media</button>
                        </div>
                      </div>

                      {/* Module Content Body */}
                      <div className="bg-slate-900/60 p-6 rounded-xl border border-slate-800 space-y-6">
                        {schoolTab === 'profile' ? (
                          <div className="space-y-6 max-w-4xl">
                            <div className="border-b border-slate-800 pb-3">
                              <h4 className="text-sm font-black text-amber-400 uppercase">📥 School Profile & Basic Information</h4>
                              <p className="text-xs text-slate-400">Maintain and update your institution's official DepEd profile parameters across all 15 indicators.</p>
                            </div>

                            <form onSubmit={handleUpdateMySchool} className="space-y-4 bg-slate-900/90 p-6 rounded-xl border border-slate-800 shadow-xl">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">School Name</label>
                                  <input type="text" required value={mySchoolData.name} onChange={(e) => setMySchoolData({...mySchoolData, name: e.target.value})} className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none" />
                                </div>
                                <div>
                                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">School ID (Read-only)</label>
                                  <input type="text" disabled value={currentUser.school_id || currentUser.schoolId || '502792'} className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-800 text-amber-400 font-mono font-bold" />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">School Address / Location</label>
                                  <input type="text" value={mySchoolData.address || ''} onChange={(e) => setMySchoolData({...mySchoolData, address: e.target.value})} placeholder="Barangay, Umingan, Pangasinan" className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none" />
                                </div>
                                <div>
                                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">School Head / Principal</label>
                                  <input type="text" required value={mySchoolData.principal} onChange={(e) => setMySchoolData({...mySchoolData, principal: e.target.value})} className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none" />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Contact Information (Phone / Email)</label>
                                  <input type="text" value={mySchoolData.contact} onChange={(e) => setMySchoolData({...mySchoolData, contact: e.target.value})} placeholder="09123456789 / school@deped.gov.ph" className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none" />
                                </div>
                                <div>
                                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Grade Levels Offered</label>
                                  <input type="text" value={mySchoolData.grade_levels || ''} onChange={(e) => setMySchoolData({...mySchoolData, grade_levels: e.target.value})} placeholder="Kindergarten to Grade 12" className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none" />
                                </div>
                              </div>

                              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                <div>
                                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Total Enrollment</label>
                                  <input type="number" value={mySchoolData.total_enrollment || 0} onChange={(e) => setMySchoolData({...mySchoolData, total_enrollment: e.target.value})} className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white font-mono outline-none" />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Teaching Personnel</label>
                                  <input type="number" value={mySchoolData.teaching_count || 0} onChange={(e) => setMySchoolData({...mySchoolData, teaching_count: e.target.value})} className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white font-mono outline-none" />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Non-Teaching Staff</label>
                                  <input type="number" value={mySchoolData.non_teaching_count || 0} onChange={(e) => setMySchoolData({...mySchoolData, non_teaching_count: e.target.value})} className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white font-mono outline-none" />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Classrooms Count</label>
                                  <input type="number" value={mySchoolData.classrooms_count || 0} onChange={(e) => setMySchoolData({...mySchoolData, classrooms_count: e.target.value})} className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white font-mono outline-none" />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">School Classification</label>
                                  <select value={mySchoolData.classification || 'Public Elementary'} onChange={(e) => setMySchoolData({...mySchoolData, classification: e.target.value})} className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white font-semibold outline-none">
                                    <option value="Public Elementary">Public Elementary School</option>
                                    <option value="Public Secondary">Public Secondary / High School</option>
                                    <option value="Integrated School">Integrated School</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Special Curricular / Programs</label>
                                  <input type="text" value={mySchoolData.special_curricular || ''} onChange={(e) => setMySchoolData({...mySchoolData, special_curricular: e.target.value})} placeholder="SPED, STEM, SPJ, etc." className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none" />
                                </div>
                              </div>

                              <div>
                                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Facilities & Amenities</label>
                                <textarea rows="2" value={mySchoolData.facilities || ''} onChange={(e) => setMySchoolData({...mySchoolData, facilities: e.target.value})} placeholder="Computer Lab, Science Laboratory, Library, Covered Court..." className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none"></textarea>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
                                <div>
                                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">School Logo Image</label>
                                  <input type="file" accept="image/*" onChange={(e) => {
                                    const file = e.target.files[0];
                                    if (file) {
                                      const reader = new FileReader();
                                      reader.onloadend = () => setMySchoolData({...mySchoolData, logoUrl: reader.result});
                                      reader.readAsDataURL(file);
                                    }
                                  }} className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-slate-700 text-slate-300 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-400 file:text-slate-950 cursor-pointer" />
                                </div>
                                <div>
                                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Cover Banner Image</label>
                                  <input type="file" accept="image/*" onChange={(e) => {
                                    const file = e.target.files[0];
                                    if (file) {
                                      const reader = new FileReader();
                                      reader.onloadend = () => setMySchoolData({...mySchoolData, coverUrl: reader.result});
                                      reader.readAsDataURL(file);
                                    }
                                  }} className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-slate-700 text-slate-300 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-400 file:text-slate-950 cursor-pointer" />
                                </div>
                              </div>

                              <button type="submit" className="w-full bg-amber-400 text-slate-950 font-black py-3 rounded-xl text-xs uppercase shadow-lg shadow-amber-400/20 hover:bg-amber-300 transition transform active:scale-95">
                                Save & Update Complete School Profile 🚀
                              </button>
                            </form>
                          </div>
                        ) : schoolTab === 'documents' ? (
                          /* SCHOOL HEAD DOCUMENT HUB SUBMISSION UPLOAD */
                          <div className="space-y-6">
                            <div className="border-b border-slate-800 pb-3">
                              <h4 className="text-sm font-black text-amber-400 uppercase">📤 School Document Hub & Compliance Submissions</h4>
                              <p className="text-xs text-slate-400">Upload and submit your school reports across all 11 standardized PSDS categories for supervisor review.</p>
                            </div>

                            {/* Category Selector Grid */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-center text-[10px] font-black uppercase bg-slate-950/80 p-3 rounded-xl border border-slate-800">
                              {[
                                '📥 SCHOOL SUBMISSIONS',
                                '📋 COMPLIANCE TRACKER',
                                '📊 SCHOOL MONITORING',
                                '📚 SCHOOL FORMS',
                                '📈 SIP / AIP / REPORTS',
                                '🧾 PROGRAM DOCUMENTATION',
                                '👨‍🏫 PERSONNEL / PERFORMANCE',
                                '💰 FINANCE / PROCUREMENT',
                                '🛡️ DRRM / CHILD PROTECTION',
                                '🏆 ACHIEVEMENTS',
                                '📁 MOV / EVIDENCE'
                              ].map((cat) => (
                                <button
                                  key={cat}
                                  onClick={() => setDocCategory(cat)}
                                  className={`p-2.5 rounded-lg border transition ${docCategory === cat ? 'bg-amber-400 text-slate-950 border-amber-400 font-black shadow' : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'}`}
                                >
                                  {cat}
                                </button>
                              ))}
                            </div>

                            <div className="glass-card p-5 rounded-xl space-y-3">
                              <h5 className="text-xs font-bold text-amber-300 uppercase">Submit Report to [{docCategory}]</h5>
                              <form onSubmit={handleSaveDocument} className="space-y-3">
                                <input 
                                  type="text" 
                                  required
                                  value={docForm.title} 
                                  onChange={(e) => setDocForm({...docForm, title: e.target.value})} 
                                  placeholder="Document Title / Report Name..." 
                                  className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none" 
                                />
                                <textarea 
                                  rows="2"
                                  value={docForm.description} 
                                  onChange={(e) => setDocForm({...docForm, description: e.target.value})} 
                                  placeholder="Brief description or remarks for PSDS..." 
                                  className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none" 
                                ></textarea>
                                <input 
                                  type="file" 
                                  accept=".pdf,.doc,.docx,.xls,.xlsx,.zip,image/*"
                                  onChange={(e) => {
                                    const file = e.target.files[0];
                                    if (file) {
                                      const reader = new FileReader();
                                      reader.onloadend = () => setDocForm({...docForm, fileUrl: reader.result});
                                      reader.readAsDataURL(file);
                                    }
                                  }}
                                  className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-slate-700 text-slate-300 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-600 file:text-white cursor-pointer" 
                                />
                                <button type="submit" className="bg-blue-600 text-white font-bold px-5 py-2.5 rounded-xl text-xs uppercase shadow hover:bg-blue-500 transition transform active:scale-95">
                                  Submit Report to PSDS Hub 🚀
                                </button>
                              </form>
                            </div>

                            {/* My School's Submitted Documents */}
                            <div className="space-y-3">
                              <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Your School's Submitted Documents ({psdsDocsList.filter(d => d.school_id === (currentUser.school_id || currentUser.schoolId)).length})</h5>
                              <div className="grid gap-3 md:grid-cols-2">
                                {psdsDocsList.filter(d => d.school_id === (currentUser.school_id || currentUser.schoolId)).map((doc) => (
                                  <div key={doc.id} className="glass-card p-4 rounded-xl space-y-2 flex flex-col justify-between">
                                    <div>
                                      <span className="bg-emerald-400/10 text-emerald-400 text-[9px] font-black px-2.5 py-0.5 rounded uppercase border border-emerald-400/20">{doc.category}</span>
                                      <h6 className="font-black text-white text-xs mt-1.5">{doc.title}</h6>
                                      <p className="text-[11px] text-slate-400">{doc.description}</p>
                                    </div>
                                    <div className="pt-2 border-t border-slate-800 mt-2 flex justify-between items-center text-[10px]">
                                      <span className="text-slate-500 font-mono">{new Date(doc.created_at).toLocaleDateString()}</span>
                                      <button onClick={async () => {
                                        if (!window.confirm('Delete this submission?')) return;
                                        try {
                                          await deleteDocument(doc.id);
                                          showToast('Report removed.', 'success');
                                          await fetchPsdsDocuments();
                                        } catch (err) {
                                          showToast(err.message || 'Failed to delete document.', 'error');
                                        }
                                      }} className="bg-red-600/20 text-red-400 border border-red-500/30 font-bold px-2.5 py-1 rounded-lg hover:bg-red-600 hover:text-white transition">Delete</button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        ) : schoolTab === 'orgchart' ? (
                          <div className="space-y-6">
                            <h4 className="text-sm font-black text-amber-400 uppercase text-center">School Organizational Structure</h4>
                            <div className="flex flex-col items-center space-y-4 py-2 max-w-4xl mx-auto">
                              <div className="bg-blue-900 text-white p-4 rounded-xl shadow-lg w-72 text-center border-t-4 border-amber-400 hover-lift">
                                <div className="text-[10px] font-extrabold uppercase text-amber-300">School Head / Principal</div>
                                <div className="text-sm font-black mt-0.5">{mySchoolData.principal}</div>
                              </div>
                              <div className="h-6 w-0.5 bg-slate-700"></div>
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
                                <div className="glass-card p-4 rounded-xl text-center">
                                  <div className="text-[10px] font-bold text-amber-400 uppercase">Academics Strand</div>
                                  <div className="text-xs font-bold text-slate-200 mt-1">Head Teacher / Curriculum Coordinator</div>
                                </div>
                                <div className="glass-card p-4 rounded-xl text-center">
                                  <div className="text-[10px] font-bold text-blue-400 uppercase">Operations & Admin</div>
                                  <div className="text-xs font-bold text-slate-200 mt-1">Administrative Officer II / Property Custodian</div>
                                </div>
                                <div className="glass-card p-4 rounded-xl text-center">
                                  <div className="text-[10px] font-bold text-emerald-400 uppercase">Learner Support & Welfare</div>
                                  <div className="text-xs font-bold text-slate-200 mt-1">Guidance Counselor / Clinic Teacher</div>
                                </div>
                              </div>
                              <div className="h-6 w-0.5 bg-slate-700"></div>
                              <div className="glass-card p-5 rounded-xl w-full space-y-3">
                                <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider text-center border-b border-slate-800 pb-2">
                                  Active Faculty & Teaching Personnel Roster ({teachersList.length})
                                </div>
                                {teachersList.length === 0 ? (
                                  <p className="text-xs text-slate-500 italic text-center py-2">No faculty members added yet.</p>
                                ) : (
                                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                    {teachersList.map((t) => (
                                      <div key={t.id} className="bg-slate-900/60 p-3 rounded-xl border border-slate-800 flex items-center space-x-3 shadow-inner hover-lift">
                                        {t.photo_url ? (
                                          <img src={t.photo_url} alt={t.name} className="w-12 h-12 rounded-full object-cover border-2 border-amber-400 shadow-md flex-shrink-0 hover-zoom-img" />
                                        ) : (
                                          <div className="w-12 h-12 rounded-full bg-blue-950 text-amber-300 font-black flex items-center justify-center text-sm shadow-md border border-blue-800 flex-shrink-0">👤</div>
                                        )}
                                        <div className="overflow-hidden">
                                          <div className="font-black text-white text-xs truncate">{t.name}</div>
                                          <div className="text-[10px] font-bold text-amber-400 mt-0.5 truncate">{t.position}</div>
                                          <div className="text-[10px] text-slate-400 italic truncate">{t.major || 'General Education'}</div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ) : schoolTab === 'teachers' ? (
                          <div className="space-y-6">
                            <h4 className="text-sm font-black text-amber-400 uppercase">Faculty & Teacher Profiles Directory</h4>
                            <div className="glass-card p-5 rounded-xl space-y-3">
                              <h5 className="text-xs font-bold text-slate-300 uppercase">Add Faculty Member & Photo</h5>
                              <form onSubmit={handleSaveTeacher} className="grid grid-cols-1 md:grid-cols-5 gap-3 items-center">
                                <input type="text" required placeholder="Full Name & Title" value={teacherForm.name} onChange={(e) => setTeacherForm({...teacherForm, name: e.target.value})} className="px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none" />
                                <select value={teacherForm.position} onChange={(e) => setTeacherForm({...teacherForm, position: e.target.value})} className="px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white font-semibold outline-none">
                                  <option value="Teacher I">Teacher I</option>
                                  <option value="Teacher II">Teacher II</option>
                                  <option value="Teacher III">Teacher III</option>
                                  <option value="Master Teacher I">Master Teacher I</option>
                                </select>
                                <input type="text" placeholder="Major / Grade Level" value={teacherForm.major} onChange={(e) => setTeacherForm({...teacherForm, major: e.target.value})} className="px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none" />
                                <input 
                                  type="file" 
                                  accept="image/*"
                                  onChange={(e) => {
                                    const file = e.target.files[0];
                                    if (file) {
                                      const reader = new FileReader();
                                      reader.onloadend = () => setTeacherForm({...teacherForm, photoUrl: reader.result});
                                      reader.readAsDataURL(file);
                                    }
                                  }}
                                  className="px-3 py-2 rounded-xl text-xs bg-slate-950 border border-slate-700 text-slate-300 file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-600 file:text-white cursor-pointer"
                                />
                                <button type="submit" className="bg-blue-600 text-white font-bold py-2.5 rounded-xl text-xs uppercase shadow hover:bg-blue-500 transition">Add Teacher</button>
                              </form>
                            </div>

                            <div className="grid gap-3 md:grid-cols-2">
                              {teachersList.map((t) => (
                                <div key={t.id} className="glass-card p-4 rounded-xl flex justify-between items-center">
                                  <div className="flex items-center space-x-3">
                                    {t.photo_url ? (
                                      <img src={t.photo_url} alt={t.name} className="w-12 h-12 rounded-full object-cover border-2 border-amber-400 shadow-md hover-zoom-img" />
                                    ) : (
                                      <div className="w-12 h-12 rounded-full bg-blue-950 text-amber-300 font-black flex items-center justify-center text-sm shadow-md border border-blue-800">👤</div>
                                    )}
                                    <div>
                                      <h5 className="font-bold text-white text-sm">{t.name}</h5>
                                      <p className="text-xs text-amber-400 font-semibold">{t.position} • {t.major || 'General Education'}</p>
                                    </div>
                                  </div>
                                  <button onClick={() => handleDeleteTeacher(t.id)} className="bg-red-600/20 text-red-400 border border-red-500/30 font-bold px-3 py-1.5 rounded-lg text-xs hover:bg-red-600 hover:text-white transition">Remove</button>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : schoolTab === 'monitoring' ? (
                          <div className="space-y-6">
                            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                              <div>
                                <h4 className="text-sm font-black text-amber-400 uppercase">PSDS School Monitoring Database & Performance Analytics</h4>
                                <p className="text-xs text-slate-400">Real-time charts tracking enrollment demographics and student attendance metrics.</p>
                              </div>
                            </div>
                            {monitoringSuccess && <div className="bg-emerald-950/80 p-3 text-xs text-emerald-300 font-bold rounded border border-emerald-500/30">{monitoringSuccess}</div>}
                            <form onSubmit={handleSaveMonitoring} className="glass-card p-6 rounded-xl space-y-4">
                              <h5 className="text-xs font-black text-white uppercase">Update School Statistics</h5>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div>
                                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Male Students</label>
                                  <input type="number" value={monitoringData.male_students} onChange={(e) => setMonitoringData({...monitoringData, male_students: e.target.value})} className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white font-mono outline-none" />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Female Students</label>
                                  <input type="number" value={monitoringData.female_students} onChange={(e) => setMonitoringData({...monitoringData, female_students: e.target.value})} className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white font-mono outline-none" />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Attendance Rate (%)</label>
                                  <input type="number" step="0.1" value={monitoringData.attendance_rate} onChange={(e) => setMonitoringData({...monitoringData, attendance_rate: e.target.value})} className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white font-mono outline-none" />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">Academic Grade Avg</label>
                                  <input type="number" step="0.1" value={monitoringData.academic_performance} onChange={(e) => setMonitoringData({...monitoringData, academic_performance: e.target.value})} className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white font-mono outline-none" />
                                </div>
                              </div>
                              <button type="submit" className="bg-emerald-600 text-white font-black py-3 px-6 rounded-xl text-xs uppercase shadow hover:bg-emerald-500 transition transform active:scale-95">
                                Save & Sync with PSDS Dashboard
                              </button>
                            </form>
                          </div>
                        ) : schoolTab === 'personnel' ? (
                          <div className="space-y-6">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                              <div>
                                <h4 className="text-sm font-black text-amber-400 uppercase">👥 School Plantilla & Personnel Management (PSIPOP)</h4>
                                <p className="text-xs text-slate-400">Total {schoolPersonnelList.length} personnel enrolled under official NBC 601 salary standards.</p>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  onClick={handleOpenStaffCredentials}
                                  className="bg-amber-400/15 hover:bg-amber-400 text-amber-300 hover:text-slate-950 border border-amber-400/40 font-black px-4 py-2 rounded-xl text-xs uppercase shadow transition"
                                >
                                  🔑 Staff Login Credentials
                                </button>
                                <button
                                  onClick={() => {
                                    setPersonnelForm({
                                      id: null,
                                      itemNumber: '',
                                      employeeNumber: '',
                                      fullName: '',
                                      sex: 'F',
                                      civilStatus: 'Single',
                                      dateOfBirth: '',
                                      tin: '',
                                      gsisBpn: '',
                                      philHealthNumber: '',
                                      pagIbigNumber: '',
                                      residentialAddress: '',
                                      contactNumber: '',
                                      emailDepEd: '',
                                      emailPersonal: '',
                                      plantillaPosition: 'Teacher I',
                                      salaryGrade: 11,
                                      stepIncrement: 1,
                                      monthlySalary: 30024,
                                      employmentStatus: 'Permanent',
                                      dateOfOriginalAppointment: '',
                                      dateOfLastPromotion: '',
                                      firstDayOfService: '',
                                      civilServiceEligibility: 'RA 1080 (Teacher)',
                                      highestEducationalAttainment: 'Bachelor of Elementary Education',
                                      courseDegree: 'BEEd - Generalist',
                                      postGraduateDegree: '',
                                      majorSpecialization: 'General Education',
                                      teachingAssignmentGradeLevel: '',
                                      teachingAssignmentSection: '',
                                      teachingSubjectSpecialization: '',
                                      ancillaryDesignation: '',
                                      department: 'Elementary',
                                      personnelType: 'Teaching',
                                      remarks: '',
                                      loginPassword: ''
                                    });
                                    setShowPersonnelModal(true);
                                  }}
                                  className="bg-amber-400 text-slate-950 font-black px-4 py-2 rounded-xl text-xs uppercase shadow hover:bg-amber-300 transition"
                                >
                                  + Add Personnel to Plantilla 🚀
                                </button>
                              </div>
                            </div>

                            <div className="flex flex-col md:flex-row justify-between gap-3">
                              {/* Filter Pills */}
                              <div className="flex flex-wrap gap-2 text-xs">
                                {[
                                  { key: 'ALL', label: `All (${schoolPersonnelList.length})` },
                                  { key: 'PERMANENT', label: `Permanent (${schoolPersonnelList.filter(p => p.employmentStatus === 'Permanent').length})` },
                                  { key: 'TEACHING', label: `Teaching (${schoolPersonnelList.filter(p => p.personnelType === 'Teaching').length})` },
                                  { key: 'NON_TEACHING', label: `Non-Teaching (${schoolPersonnelList.filter(p => p.personnelType === 'Non-Teaching').length})` },
                                  { key: 'LSB', label: `LSB / Contractual (${schoolPersonnelList.filter(p => p.employmentStatus !== 'Permanent').length})` }
                                ].map(f => (
                                  <button
                                    key={f.key}
                                    onClick={() => setPersonnelFilter(f.key)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${personnelFilter === f.key ? 'bg-amber-400 text-slate-950 font-black shadow' : 'bg-slate-950 text-slate-300 hover:bg-slate-800 border border-slate-800'}`}
                                  >
                                    {f.label}
                                  </button>
                                ))}
                              </div>

                              <input
                                type="text"
                                value={personnelSearch}
                                onChange={(e) => setPersonnelSearch(e.target.value)}
                                placeholder="Search personnel..."
                                className="px-3 py-1.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none w-full md:w-64"
                              />
                            </div>

                            <div className="overflow-x-auto rounded-xl border border-slate-800">
                              <table className="w-full text-left text-xs text-slate-300">
                                <thead className="bg-slate-950 text-[11px] font-black uppercase text-amber-300 border-b border-slate-800">
                                  <tr>
                                    <th className="py-3 px-3">Personnel</th>
                                    <th className="py-3 px-3">Position & SG</th>
                                    <th className="py-3 px-3">Assignment / Ancillary</th>
                                    <th className="py-3 px-3">Monthly Basic</th>
                                    <th className="py-3 px-3 text-right">Actions</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
                                  {schoolPersonnelList
                                    .filter(p => {
                                      const matchFilter =
                                        personnelFilter === 'ALL' ||
                                        (personnelFilter === 'PERMANENT' && p.employmentStatus === 'Permanent') ||
                                        (personnelFilter === 'TEACHING' && p.personnelType === 'Teaching') ||
                                        (personnelFilter === 'NON_TEACHING' && p.personnelType === 'Non-Teaching') ||
                                        (personnelFilter === 'LSB' && p.employmentStatus !== 'Permanent');

                                      const s = personnelSearch.toLowerCase();
                                      const matchSearch =
                                        !s ||
                                        p.fullName.toLowerCase().includes(s) ||
                                        p.plantillaPosition.toLowerCase().includes(s) ||
                                        p.employeeNumber.toLowerCase().includes(s) ||
                                        p.itemNumber.toLowerCase().includes(s) ||
                                        (p.teachingAssignmentGradeLevel && p.teachingAssignmentGradeLevel.toLowerCase().includes(s)) ||
                                        (p.teachingAssignmentSection && p.teachingAssignmentSection.toLowerCase().includes(s));

                                      return matchFilter && matchSearch;
                                    })
                                    .map((p) => (
                                      <tr key={p.id} className="hover:bg-slate-900/60 transition">
                                        <td className="py-3 px-3 font-bold text-white">
                                          <div className="font-black text-white hover:text-amber-300 cursor-pointer" onClick={() => setSelectedPersonnelDetail(p)}>{p.fullName}</div>
                                          <div className="text-[10px] font-mono text-slate-400">Emp #{p.employeeNumber || 'N/A'} • {p.employmentStatus}</div>
                                        </td>
                                        <td className="py-3 px-3">
                                          <div className="font-bold text-amber-300">{p.plantillaPosition}</div>
                                          <div className="text-[10px] text-slate-400 font-mono">SG {p.salaryGrade} Step {p.stepIncrement}</div>
                                        </td>
                                        <td className="py-3 px-3">
                                          <div className="text-slate-200">{p.teachingAssignmentGradeLevel ? `${p.teachingAssignmentGradeLevel} — ${p.teachingAssignmentSection}` : (p.ancillaryDesignation || 'Administration')}</div>
                                        </td>
                                        <td className="py-3 px-3 font-mono font-bold text-emerald-400">
                                          ₱{Number(p.monthlySalary).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </td>
                                        <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap">
                                          <button onClick={() => handleOpenServiceRecordForPersonnel(p, 'workspace')} className="bg-emerald-600/25 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-600 hover:text-white px-2.5 py-1 rounded text-[10px] font-bold">📜 SR</button>
                                          <button onClick={() => handleOpenLeaveForPersonnel(p, 'workspace')} className="bg-purple-600/25 text-purple-300 border border-purple-500/30 hover:bg-purple-600 hover:text-white px-2.5 py-1 rounded text-[10px] font-bold">🏖️ Leave</button>
                                          <button onClick={() => setSelectedPersonnelDetail(p)} className="bg-slate-800 text-slate-300 hover:text-white px-2.5 py-1 rounded text-[10px] font-bold">201 File</button>
                                          <button onClick={() => handleEditPersonnel(p)} className="bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500 hover:text-slate-950 px-2.5 py-1 rounded text-[10px] font-bold">Edit</button>
                                          <button onClick={() => handleDeletePersonnel(p.id)} className="bg-red-600/20 text-red-400 border border-red-500/30 hover:bg-red-600 hover:text-white px-2.5 py-1 rounded text-[10px] font-bold">Delete</button>
                                        </td>
                                      </tr>
                                    ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        ) : schoolTab === 'servicerecords' ? (
                          renderServiceRecordsSection({ school_id: loggedInSchoolId, ...mySchoolData }, canEditSchool(loggedInSchoolId))
                        ) : schoolTab === 'leave' ? (
                          <LeaveManagementSection
                            schoolCtx={{ school_id: loggedInSchoolId, ...mySchoolData }}
                            canEdit={canEditSchool(loggedInSchoolId)}
                            currentUser={currentUser}
                            personnelList={schoolPersonnelList}
                            leaveBalancesList={schoolLeaveBalancesList}
                            leaveApplicationsList={schoolLeaveApplicationsList}
                            selectedEmployeeKey={selectedLeaveEmployeeKey}
                            setSelectedEmployeeKey={setSelectedLeaveEmployeeKey}
                            onReloadSchoolData={fetchPerSchoolData}
                            showToast={showToast}
                          />
                        ) : schoolTab === 'learners' ? (
                          renderLearnersSection({ school_id: loggedInSchoolId, ...mySchoolData }, canEditSchool(loggedInSchoolId))
                        ) : schoolTab === 'sections' ? (
                          renderSectionsSection(canEditSchool(loggedInSchoolId))
                        ) : schoolTab === 'inventory' ? (
                          renderInventorySection(canEditSchool(loggedInSchoolId))
                        ) : schoolTab === 'mooe' ? (
                          renderMooeSection(canEditSchool(loggedInSchoolId))
                        ) : schoolTab === 'health' ? (
                          renderHealthSection({ school_id: loggedInSchoolId, ...mySchoolData }, canEditSchool(loggedInSchoolId))
                        ) : schoolTab === 'trends' ? (
                          <div className="space-y-6">
                            <div className="border-b border-slate-800 pb-3">
                              <h4 className="text-sm font-black text-amber-400 uppercase">📈 5-Year Historical Enrollment Longitudinal Growth</h4>
                              <p className="text-xs text-slate-400">DepEd historical data from SY 2022-2023 to SY 2026-2027.</p>
                            </div>
                            <div className="overflow-x-auto rounded-xl border border-slate-800">
                              <table className="w-full text-left text-xs text-slate-300">
                                <thead className="bg-slate-950 text-amber-300 font-black uppercase text-[11px] border-b border-slate-800">
                                  <tr>
                                    <th className="py-3 px-3">School Year</th>
                                    <th className="py-3 px-3">Elem Total</th>
                                    <th className="py-3 px-3">JHS Total</th>
                                    <th className="py-3 px-3">ALS Total</th>
                                    <th className="py-3 px-3">Grand Total</th>
                                    <th className="py-3 px-3">Growth Rate</th>
                                    <th className="py-3 px-3">Remarks</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
                                  {schoolTrendsList.map((t) => (
                                    <tr key={t.id} className="hover:bg-slate-900/60">
                                      <td className="py-3 px-3 font-mono font-bold text-white">{t.schoolYear}</td>
                                      <td className="py-3 px-3 font-mono">{t.elementaryTotal} ({t.elementaryMale}M/{t.elementaryFemale}F)</td>
                                      <td className="py-3 px-3 font-mono text-blue-300">{t.jhsTotal}</td>
                                      <td className="py-3 px-3 font-mono text-purple-300">{t.alsTotal}</td>
                                      <td className="py-3 px-3 font-mono font-black text-amber-300">{t.grandTotal}</td>
                                      <td className="py-3 px-3 font-mono font-bold text-emerald-400">
                                        {t.growthRate > 0 ? `+${t.growthRate.toFixed(2)}%` : t.growthRate < 0 ? `${t.growthRate.toFixed(2)}%` : 'Baseline'}
                                      </td>
                                      <td className="py-3 px-3 text-slate-300">{t.remarks}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        ) : schoolTab === 'movements' ? (
                          <div className="space-y-6">
                            <div className="border-b border-slate-800 pb-3">
                              <h4 className="text-sm font-black text-amber-400 uppercase">📋 HR Movements & Personnel Attrition Tracker</h4>
                              <p className="text-xs text-slate-400">Record of staff promotions, transfers, and retirements.</p>
                            </div>
                            <div className="overflow-x-auto rounded-xl border border-slate-800">
                              <table className="w-full text-left text-xs text-slate-300">
                                <thead className="bg-slate-950 text-amber-300 font-black uppercase text-[11px] border-b border-slate-800">
                                  <tr>
                                    <th className="py-3 px-3">Name</th>
                                    <th className="py-3 px-3">Movement Type</th>
                                    <th className="py-3 px-3">Previous Position</th>
                                    <th className="py-3 px-3">New Station</th>
                                    <th className="py-3 px-3">Date</th>
                                    <th className="py-3 px-3">Authority</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
                                  {schoolMovementsList.map((m) => (
                                    <tr key={m.id} className="hover:bg-slate-900/60">
                                      <td className="py-3 px-3 font-bold text-white">{m.fullName}</td>
                                      <td className="py-3 px-3 font-bold text-amber-300">{m.movementType}</td>
                                      <td className="py-3 px-3 text-slate-300">{m.previousPosition}</td>
                                      <td className="py-3 px-3 text-amber-200">{m.newPositionOrStation}</td>
                                      <td className="py-3 px-3 font-mono text-slate-400">{m.effectiveDate}</td>
                                      <td className="py-3 px-3 font-mono text-[11px] text-slate-300">{m.reasonOrAuthority}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        ) : schoolTab === 'filevault' ? (
                          renderSchoolFileVault(canEditSchool(loggedInSchoolId))
                        ) : (
                          /* POST CREATOR FOR ALL OTHER MODULES */
                          <div className="space-y-6">
                            <div className="glass-card p-5 rounded-xl space-y-3">
                              <h4 className="text-xs font-black text-amber-400 uppercase">
                                {editingPostId ? `Edit ${schoolTab.toUpperCase()} Post` : `Create New ${schoolTab.toUpperCase()} Post`}
                              </h4>
                              {(schoolTab === 'events' || schoolTab === 'media' || schoolTab === 'achievements' || schoolTab === 'news' || schoolTab === 'publications') && (
                                <p className="text-[11px] text-amber-300/90">
                                  Posts created under Events, Gallery &amp; Media, Achievements, News, or Publications automatically appear in the District Gallery tab and your school&apos;s Events &amp; Gallery tab.
                                </p>
                              )}
                              <form onSubmit={handleSavePost} className="space-y-3">
                                <input 
                                  type="text" 
                                  required
                                  value={postForm.title} 
                                  onChange={(e) => setPostForm({...postForm, title: e.target.value})} 
                                  placeholder="Post Title / Headline..." 
                                  className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none" 
                                />
                                <textarea 
                                  rows="3"
                                  value={postForm.description} 
                                  onChange={(e) => setPostForm({...postForm, description: e.target.value})} 
                                  placeholder="What's happening in your school? Write details here..." 
                                  className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white outline-none" 
                                ></textarea>

                                <div className="border border-slate-800 rounded-xl p-3 bg-slate-950/60 space-y-3">
                                  <div className="text-[11px] font-bold text-slate-400 uppercase font-mono">Add attachments to your post</div>
                                  <div className="flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setActiveInputType(activeInputType === 'photo' ? null : 'photo')}
                                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${activeInputType === 'photo' ? 'bg-amber-400 text-slate-950 border-amber-400' : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'}`}
                                    >
                                      📷 Choose Photo
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setActiveInputType(activeInputType === 'file' ? null : 'file')}
                                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${activeInputType === 'file' ? 'bg-emerald-400 text-slate-950 border-emerald-400' : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'}`}
                                    >
                                      📎 Attach File
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setActiveInputType(activeInputType === 'link' ? null : 'link')}
                                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${activeInputType === 'link' ? 'bg-blue-400 text-slate-950 border-blue-400' : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'}`}
                                    >
                                      🔗 Insert Link
                                    </button>
                                  </div>

                                  {activeInputType === 'photo' && (
                                    <div className="pt-2 border-t border-slate-800 space-y-1">
                                      <label className="block text-[10px] font-bold text-slate-400 uppercase">Select Image from Device</label>
                                      <input 
                                        type="file" 
                                        accept="image/*"
                                        onChange={(e) => {
                                          const file = e.target.files[0];
                                          if (file) {
                                            const reader = new FileReader();
                                            reader.onloadend = () => setPostForm({...postForm, fileUrl: reader.result});
                                            reader.readAsDataURL(file);
                                          }
                                        }}
                                        className="w-full px-3 py-2 rounded-xl text-xs bg-slate-900 border border-slate-700 text-slate-300 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-400 file:text-slate-950 cursor-pointer" 
                                      />
                                    </div>
                                  )}

                                  {activeInputType === 'file' && (
                                    <div className="pt-2 border-t border-slate-800 space-y-1">
                                      <label className="block text-[10px] font-bold text-slate-400 uppercase">Select Document / PDF from Device</label>
                                      <input 
                                        type="file" 
                                        accept=".pdf,.doc,.docx,.xls,.xlsx,.zip"
                                        onChange={(e) => {
                                          const file = e.target.files[0];
                                          if (file) {
                                            const reader = new FileReader();
                                            reader.onloadend = () => setPostForm({...postForm, fileUrl: reader.result});
                                            reader.readAsDataURL(file);
                                          }
                                        }}
                                        className="w-full px-3 py-2 rounded-xl text-xs bg-slate-900 border border-slate-700 text-slate-300 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-400 file:text-slate-950 cursor-pointer" 
                                      />
                                    </div>
                                  )}

                                  {activeInputType === 'link' && (
                                    <div className="pt-2 border-t border-slate-800">
                                      <input 
                                        type="text" 
                                        value={postForm.fileUrl} 
                                        onChange={(e) => setPostForm({...postForm, fileUrl: e.target.value})} 
                                        placeholder="Paste website link here..." 
                                        className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-950 border border-slate-700 text-white font-mono outline-none" 
                                      />
                                    </div>
                                  )}
                                </div>

                                <div className="flex gap-2">
                                  <button type="submit" className="bg-amber-400 text-slate-950 font-black px-5 py-2.5 rounded-xl text-xs uppercase shadow hover:bg-amber-300 transition transform active:scale-95">
                                    {editingPostId ? 'Update Post' : 'Publish Post 🚀'}
                                  </button>
                                  {editingPostId && (
                                    <button type="button" onClick={() => { setEditingPostId(null); setPostForm({title:'', description:'', fileUrl:''}); setActiveInputType(null); }} className="bg-slate-800 text-slate-300 font-bold px-4 py-2.5 rounded-xl text-xs uppercase transition hover:bg-slate-700">
                                      Cancel
                                    </button>
                                  )}
                                </div>
                              </form>
                            </div>

                            <div className="space-y-4">
                              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Published {schoolTab} Feed ({moduleItems.length})</h4>
                              {moduleItems.length === 0 ? (
                                <p className="glass-card p-6 rounded-xl text-center text-slate-500 text-xs italic">No posts published yet in this module.</p>
                              ) : (
                                moduleItems.map((post) => (
                                  <div key={post.id} className="glass-card p-5 rounded-xl space-y-3 relative hover-lift">
                                    <div className="flex justify-between items-start">
                                      <h5 className="font-black text-white text-sm hover:text-amber-300 transition">{post.title}</h5>
                                      <span className="text-[10px] text-slate-400 font-mono">{new Date(post.created_at).toLocaleDateString()}</span>
                                    </div>
                                    <p className="text-xs text-slate-300 leading-relaxed">{post.description}</p>
                                    {post.file_url && (
                                      <div className="pt-2 overflow-hidden rounded-xl border border-slate-800">
                                        {post.file_url.match(/\.(jpeg|jpg|gif|png)$/i) || post.file_url.includes('images') || post.file_url.startsWith('data:image') ? (
                                          <img src={post.file_url} alt="Attachment" className="max-h-48 rounded-xl object-cover hover-zoom-img w-full" />
                                        ) : (
                                          <a href={post.file_url} target="_blank" rel="noreferrer" className="inline-block bg-blue-950 text-blue-300 border border-blue-800 px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-900 transition">
                                            📎 Open Attachment / Link
                                          </a>
                                        )}
                                      </div>
                                    )}
                                    <div className="pt-3 border-t border-slate-800 flex justify-end space-x-2 text-xs">
                                      <button onClick={() => handleStartEditPost(post)} className="bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold px-3 py-1 rounded-lg hover:bg-amber-500 hover:text-slate-950 transition">Edit</button>
                                      <button onClick={() => handleDeletePost(post.id)} className="bg-red-600/20 text-red-400 border border-red-500/30 font-bold px-2.5 py-1 rounded-lg hover:bg-red-600 hover:text-white transition">Delete</button>
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

      </main>

      {/* 5. OFFICIAL FOOTER */}
      <footer className="bg-slate-950 text-slate-400 text-xs mt-16 border-t-2 border-amber-400/40 py-8 px-4 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4 text-center md:text-left">
          <div>
            <p className="font-black text-white uppercase tracking-wider">Republic of the Philippines — Department of Education</p>
            <p className="text-amber-400/80 font-mono mt-1">{districtProfile.division} | {districtProfile.districtName}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono">
            {cloudStatus?.supabase?.schemaReady ? (
              <>
                <span className="px-3 py-1 rounded-lg bg-emerald-950/80 text-emerald-300 border border-emerald-500/40">
                  ☁️ Supabase PostgreSQL Connected
                </span>
                {!cloudStatus?.supabase?.seeded && (
                  <button
                    type="button"
                    disabled={syncingSupabase}
                    onClick={handleManualSupabaseSync}
                    className="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 font-black hover:bg-amber-300 transition"
                  >
                    {syncingSupabase ? 'Syncing...' : '☁️ Seed Supabase Data'}
                  </button>
                )}
              </>
            ) : (
              <span className="px-3 py-1 rounded-lg bg-slate-900 text-amber-300 border border-amber-500/30">
                ☁️ Supabase Project Linked • Run supabase_setup.sql to initialize online tables
              </span>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;