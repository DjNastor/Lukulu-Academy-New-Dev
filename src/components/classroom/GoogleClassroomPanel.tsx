import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileText,
  FolderPlus,
  GraduationCap,
  Link2,
  Loader2,
  Megaphone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Unplug,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getAllAssignments } from '../../data/curriculum';
import {
  archiveCourse,
  ClassroomApiError,
  ClassroomAuthError,
  createAnnouncement,
  createCourse,
  createCourseWork,
  createCourseWorkMaterial,
  createTopic,
  deleteAnnouncement,
  deleteCourseWork,
  deleteCourseWorkMaterial,
  deleteTopic,
  formatClassroomDueDate,
  listAnnouncements,
  listCourses,
  listCourseWork,
  listCourseWorkMaterials,
  listMySubmissions,
  listStudents,
  listStudentSubmissions,
  listTeachers,
  listTopics,
  type ClassroomAnnouncement,
  type ClassroomCourse,
  type ClassroomCourseWork,
  type ClassroomCourseWorkMaterial,
  type ClassroomMaterial,
  type ClassroomStudent,
  type ClassroomStudentSubmission,
  type ClassroomTeacher,
  type ClassroomTopic,
} from '../../lib/googleClassroom';

type ClassroomSubTab = 'stream' | 'coursework' | 'materials' | 'people';

interface PendingAction {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  execute: () => Promise<void>;
}

function safeHref(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function formatSubmissionState(state?: string): string {
  switch (state) {
    case 'TURNED_IN':
      return 'Turned in';
    case 'RETURNED':
      return 'Returned / Graded';
    case 'RECLAIMED_BY_STUDENT':
      return 'Reclaimed';
    case 'CREATED':
      return 'In progress';
    case 'NEW':
      return 'Assigned';
    default:
      return state || 'Unknown';
  }
}

function formatDateInputToClassroomDate(value: string): { year: number; month: number; day: number } | undefined {
  if (!value) return undefined;
  const parts = value.split('-').map((p) => Number(p));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return undefined;
  return { year: parts[0], month: parts[1], day: parts[2] };
}

const MUSIC_BUSINESS_CLASSROOM_BRIEFS = [
  {
    id: 'biz-split-sheet',
    label: 'MB-01: Split Sheet & CMO Registration Brief',
    title: 'MB-01 · Split Sheet & SA CMO Registration Brief',
    description:
      'Complete the Lukulu Music Business Split Sheet Validator for a collaborative release.\n\nChecklist:\n1. Verify Master and Publishing percentages each total exactly 100%.\n2. Confirm SAMRO, CAPASSO, and SAMPRA membership/registration readiness for each contributor.\n3. Export or attach your completed split sheet summary.',
  },
  {
    id: 'biz-release-plan',
    label: 'MB-02: 4-Week Single Release Plan',
    title: 'MB-02 · 4-Week Single Release Plan',
    description:
      'Build a complete 4-week distribution, metadata, and rollout checklist inside the Lukulu Music Business Release Plan simulator.\n\nChecklist:\n1. Lock ISRC, UPC, artwork specs, and distributor delivery at least 3 weeks before release.\n2. Prepare DSP pitch copy, press kit, and short-form social assets.\n3. Submit your completed release readiness score.',
  },
  {
    id: 'biz-royalties',
    label: 'MB-03: SA Royalty Allocation Simulation',
    title: 'MB-03 · SA Royalty Allocation Simulation (SAMRO / CAPASSO / SAMPRA)',
    description:
      'Model streaming, radio broadcast, and sync revenue across composition, mechanical, and neighbouring rights using the Lukulu SA CMO Royalty Simulator.\n\nChecklist:\n1. Allocate composer vs. publisher shares accurately.\n2. Distinguish SAMRO performance royalties from CAPASSO mechanicals and SAMPRA needletime.\n3. Summarize your royalty flow breakdown.',
  },
] as const;

function GoogleIconSvg() {
  return (
    <svg
      version="1.1"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      xmlnsXlink="http://www.w3.org/1999/xlink"
      className="block w-5 h-5"
      aria-hidden="true"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
      <path fill="none" d="M0 0h48v48H0z" />
    </svg>
  );
}

function MaterialLinks({ materials }: { materials?: ClassroomMaterial[] }) {
  if (!materials || materials.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2 pt-2">
      {materials.map((m, idx) => {
        const href = safeHref(
          m.link?.url || m.driveFile?.driveFile.alternateLink || m.youtubeVideo?.alternateLink || m.form?.formUrl
        );
        const label =
          m.link?.title ||
          m.driveFile?.driveFile.title ||
          m.youtubeVideo?.title ||
          m.form?.title ||
          m.link?.url ||
          'Attachment';
        if (!href) return null;
        return (
          <a
            key={`${href}-${idx}`}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917] hover:border-[#8E632D] hover:text-[#8E632D] transition-colors"
          >
            <Link2 className="w-3.5 h-3.5 shrink-0" />
            <span className="max-w-[200px] truncate">{label}</span>
            <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
          </a>
        );
      })}
    </div>
  );
}

interface GoogleClassroomPanelProps {
  mode: 'student' | 'instructor';
}

export function GoogleClassroomPanel({ mode }: GoogleClassroomPanelProps) {
  const {
    classroomAccessToken,
    isSigningInClassroom,
    classroomAuthError,
    connectGoogleClassroom,
    clearClassroomToken,
  } = useAuth();

  const isInstructorView = mode === 'instructor';
  const academyAssignments = useMemo(() => getAllAssignments(), []);

  const [courses, setCourses] = useState<ClassroomCourse[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [subTab, setSubTab] = useState<ClassroomSubTab>('stream');

  const [announcements, setAnnouncements] = useState<ClassroomAnnouncement[]>([]);
  const [courseWork, setCourseWork] = useState<ClassroomCourseWork[]>([]);
  const [materials, setMaterials] = useState<ClassroomCourseWorkMaterial[]>([]);
  const [topics, setTopics] = useState<ClassroomTopic[]>([]);
  const [students, setStudents] = useState<ClassroomStudent[]>([]);
  const [teachers, setTeachers] = useState<ClassroomTeacher[]>([]);
  const [mySubmissions, setMySubmissions] = useState<Record<string, ClassroomStudentSubmission>>({});
  const [selectedWorkIdForSubs, setSelectedWorkIdForSubs] = useState<string>('');
  const [workSubmissions, setWorkSubmissions] = useState<ClassroomStudentSubmission[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(false);

  const [loadingCourses, setLoadingCourses] = useState(false);
  const [loadingCourseData, setLoadingCourseData] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [executingAction, setExecutingAction] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  // Instructor form states
  const [showCreateCourse, setShowCreateCourse] = useState(false);
  const [newCourseName, setNewCourseName] = useState('');
  const [newCourseSection, setNewCourseSection] = useState('');
  const [newCourseDesc, setNewCourseDesc] = useState('');

  const [announcementText, setAnnouncementText] = useState('');
  const [announcementLink, setAnnouncementLink] = useState('');

  const [workTitle, setWorkTitle] = useState('');
  const [workDesc, setWorkDesc] = useState('');
  const [workMaxPoints, setWorkMaxPoints] = useState('100');
  const [workDueDate, setWorkDueDate] = useState('');
  const [workTopicId, setWorkTopicId] = useState('');
  const [workLink, setWorkLink] = useState('');

  const [topicName, setTopicName] = useState('');
  const [matTitle, setMatTitle] = useState('');
  const [matDesc, setMatDesc] = useState('');
  const [matTopicId, setMatTopicId] = useState('');
  const [matLink, setMatLink] = useState('');

  // Local view filters
  const [courseSearch, setCourseSearch] = useState('');
  const [workSearch, setWorkSearch] = useState('');
  const [workTopicFilter, setWorkTopicFilter] = useState('');
  const [materialSearch, setMaterialSearch] = useState('');
  const [materialTopicFilter, setMaterialTopicFilter] = useState('');

  const handleApiError = useCallback(
    (err: unknown, fallback: string) => {
      if (err instanceof ClassroomAuthError) {
        clearClassroomToken();
        setNeedsReauth(true);
        setApiError(err.message);
        return;
      }
      if (err instanceof ClassroomApiError) {
        setApiError(err.message);
        return;
      }
      setApiError(err instanceof Error ? err.message : fallback);
    },
    [clearClassroomToken]
  );

  const loadCourses = useCallback(
    async (tokenOverride?: string) => {
      const token = tokenOverride || classroomAccessToken;
      if (!token) return;
      setLoadingCourses(true);
      setApiError(null);
      setNeedsReauth(false);
      try {
        const list = await listCourses(token);
        setCourses(list);
        setSelectedCourseId((prev) => {
          if (prev && list.some((c) => c.id === prev)) return prev;
          return list[0]?.id || '';
        });
      } catch (err) {
        handleApiError(err, 'Unable to load Google Classroom courses.');
      } finally {
        setLoadingCourses(false);
      }
    },
    [classroomAccessToken, handleApiError]
  );

  const loadCourseDetails = useCallback(
    async (courseId: string, tokenOverride?: string) => {
      const token = tokenOverride || classroomAccessToken;
      if (!token || !courseId) return;
      setLoadingCourseData(true);
      setApiError(null);
      try {
        const [annRes, cwRes, matRes, topicRes, teacherRes, studentRes] = await Promise.allSettled([
          listAnnouncements(token, courseId),
          listCourseWork(token, courseId),
          listCourseWorkMaterials(token, courseId),
          listTopics(token, courseId),
          listTeachers(token, courseId),
          listStudents(token, courseId),
        ]);

        // Surface auth error immediately if any call got 401
        const allResults = [annRes, cwRes, matRes, topicRes, teacherRes, studentRes];
        const authErr = allResults.find(
          (r) => r.status === 'rejected' && r.reason instanceof ClassroomAuthError
        );
        if (authErr && authErr.status === 'rejected') {
          throw authErr.reason;
        }

        setAnnouncements(annRes.status === 'fulfilled' ? annRes.value : []);
        const cwList = cwRes.status === 'fulfilled' ? cwRes.value : [];
        setCourseWork(cwList);
        setMaterials(matRes.status === 'fulfilled' ? matRes.value : []);
        setTopics(topicRes.status === 'fulfilled' ? topicRes.value : []);
        setTeachers(teacherRes.status === 'fulfilled' ? teacherRes.value : []);
        setStudents(studentRes.status === 'fulfilled' ? studentRes.value : []);

        if (isInstructorView) {
          setSelectedWorkIdForSubs((prev) =>
            prev && cwList.some((w) => w.id === prev) ? prev : cwList[0]?.id || ''
          );
        } else if (cwList.length > 0) {
          const pairs = await Promise.all(
            cwList.slice(0, 15).map(async (w) => {
              try {
                const subs = await listMySubmissions(token, courseId, w.id);
                return [w.id, subs[0]] as const;
              } catch {
                return [w.id, undefined] as const;
              }
            })
          );
          const map: Record<string, ClassroomStudentSubmission> = {};
          for (const [id, sub] of pairs) {
            if (sub) map[id] = sub;
          }
          setMySubmissions(map);
        } else {
          setMySubmissions({});
        }
      } catch (err) {
        handleApiError(err, 'Could not load class data from Google Classroom.');
      } finally {
        setLoadingCourseData(false);
      }
    },
    [classroomAccessToken, handleApiError, isInstructorView]
  );

  useEffect(() => {
    if (classroomAccessToken) {
      void loadCourses(classroomAccessToken);
    }
  }, [classroomAccessToken, loadCourses]);

  useEffect(() => {
    if (classroomAccessToken && selectedCourseId) {
      void loadCourseDetails(selectedCourseId, classroomAccessToken);
    }
  }, [classroomAccessToken, selectedCourseId, loadCourseDetails]);

  useEffect(() => {
    if (!isInstructorView || !classroomAccessToken || !selectedCourseId || !selectedWorkIdForSubs) {
      setWorkSubmissions([]);
      return;
    }
    let active = true;
    setLoadingSubs(true);
    listStudentSubmissions(classroomAccessToken, selectedCourseId, selectedWorkIdForSubs)
      .then((list) => {
        if (active) setWorkSubmissions(list);
      })
      .catch((err) => {
        if (active) handleApiError(err, 'Could not load student submissions.');
      })
      .finally(() => {
        if (active) setLoadingSubs(false);
      });
    return () => {
      active = false;
    };
  }, [classroomAccessToken, handleApiError, isInstructorView, selectedCourseId, selectedWorkIdForSubs]);

  const handleConnectClick = async () => {
    setApiError(null);
    setNeedsReauth(false);
    const token = await connectGoogleClassroom();
    if (token) {
      await loadCourses(token);
    }
  };

  const runConfirmedAction = async () => {
    if (!pendingAction) return;
    setExecutingAction(true);
    setApiError(null);
    setActionNotice(null);
    try {
      await pendingAction.execute();
      setPendingAction(null);
    } catch (err) {
      setPendingAction(null);
      handleApiError(err, 'Google Classroom action failed.');
    } finally {
      setExecutingAction(false);
    }
  };

  const selectedCourse = courses.find((c) => c.id === selectedCourseId) || null;
  const topicNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const t of topics) map[t.topicId] = t.name;
    return map;
  }, [topics]);

  const studentNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const s of students) {
      map[s.userId] = s.profile?.name?.fullName || s.profile?.emailAddress || s.userId;
    }
    return map;
  }, [students]);

  const filteredCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.section || '').toLowerCase().includes(q) ||
        (c.enrollmentCode || '').toLowerCase().includes(q)
    );
  }, [courseSearch, courses]);

  const filteredCourseWork = useMemo(() => {
    const q = workSearch.trim().toLowerCase();
    return courseWork.filter((w) => {
      if (workTopicFilter && w.topicId !== workTopicFilter) return false;
      if (!q) return true;
      return (
        w.title.toLowerCase().includes(q) ||
        (w.description || '').toLowerCase().includes(q)
      );
    });
  }, [courseWork, workSearch, workTopicFilter]);

  const filteredMaterials = useMemo(() => {
    const q = materialSearch.trim().toLowerCase();
    return materials.filter((m) => {
      if (materialTopicFilter && m.topicId !== materialTopicFilter) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        (m.description || '').toLowerCase().includes(q)
      );
    });
  }, [materials, materialSearch, materialTopicFilter]);

  const handlePrefillFromLab = (templateId: string) => {
    const bizBrief = MUSIC_BUSINESS_CLASSROOM_BRIEFS.find((b) => b.id === templateId);
    if (bizBrief) {
      setWorkTitle(bizBrief.title);
      setWorkDesc(bizBrief.description);
      setWorkMaxPoints('100');
      return;
    }
    const found = academyAssignments.find((a) => a.id === templateId);
    if (!found) return;
    setWorkTitle(found.title);
    setWorkDesc(`${found.objective}\n\n${found.instructions}\n\nSteps:\n${found.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`);
    setWorkMaxPoints('100');
  };

  const lukuluPortalUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/#portal` : '';

  const onCreateCourseSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!classroomAccessToken || !newCourseName.trim()) return;
    const name = newCourseName.trim();
    const section = newCourseSection.trim();
    const description = newCourseDesc.trim();
    setPendingAction({
      title: `Create Google Classroom course "${name}"?`,
      description: `This will create a new course in your Google Classroom account${section ? ` (Section: ${section})` : ''}.`,
      confirmLabel: 'Create Course',
      execute: async () => {
        const created = await createCourse(classroomAccessToken, { name, section, description });
        setActionNotice(`Created course "${created.name}".`);
        setNewCourseName('');
        setNewCourseSection('');
        setNewCourseDesc('');
        setShowCreateCourse(false);
        await loadCourses(classroomAccessToken);
        setSelectedCourseId(created.id);
      },
    });
  };

  const onCreateAnnouncementSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!classroomAccessToken || !selectedCourse || !announcementText.trim()) return;
    const text = announcementText.trim();
    const linkUrl = announcementLink.trim();
    setPendingAction({
      title: `Post announcement to "${selectedCourse.name}"?`,
      description: `This announcement will be published to everyone in "${selectedCourse.name}": "${text.slice(0, 140)}${text.length > 140 ? '…' : ''}"`,
      confirmLabel: 'Publish Announcement',
      execute: async () => {
        await createAnnouncement(classroomAccessToken, selectedCourse.id, { text, linkUrl });
        setActionNotice('Announcement published to Google Classroom.');
        setAnnouncementText('');
        setAnnouncementLink('');
        await loadCourseDetails(selectedCourse.id, classroomAccessToken);
      },
    });
  };

  const onCreateCourseWorkSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!classroomAccessToken || !selectedCourse || !workTitle.trim()) return;
    const title = workTitle.trim();
    const maxPts = workMaxPoints.trim() === '' ? undefined : Number(workMaxPoints);
    const dueDate = formatDateInputToClassroomDate(workDueDate);
    setPendingAction({
      title: `Publish assignment "${title}"?`,
      description: `This will publish a new assignment to "${selectedCourse.name}"${dueDate ? ` due ${workDueDate}` : ''}${Number.isFinite(maxPts) ? ` (${maxPts} points)` : ''}.`,
      confirmLabel: 'Publish Assignment',
      execute: async () => {
        await createCourseWork(classroomAccessToken, selectedCourse.id, {
          title,
          description: workDesc,
          maxPoints: Number.isFinite(maxPts) ? maxPts : undefined,
          dueDate,
          topicId: workTopicId || undefined,
          linkUrl: workLink || undefined,
        });
        setActionNotice(`Assignment "${title}" published.`);
        setWorkTitle('');
        setWorkDesc('');
        setWorkDueDate('');
        setWorkLink('');
        setWorkTopicId('');
        await loadCourseDetails(selectedCourse.id, classroomAccessToken);
      },
    });
  };

  const onCreateTopicSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!classroomAccessToken || !selectedCourse || !topicName.trim()) return;
    const name = topicName.trim();
    setPendingAction({
      title: `Create topic "${name}"?`,
      description: `Adds a new topic header inside "${selectedCourse.name}".`,
      confirmLabel: 'Create Topic',
      execute: async () => {
        await createTopic(classroomAccessToken, selectedCourse.id, name);
        setActionNotice(`Topic "${name}" created.`);
        setTopicName('');
        await loadCourseDetails(selectedCourse.id, classroomAccessToken);
      },
    });
  };

  const onCreateMaterialSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!classroomAccessToken || !selectedCourse || !matTitle.trim()) return;
    const title = matTitle.trim();
    setPendingAction({
      title: `Post material "${title}"?`,
      description: `Publishes reference material to "${selectedCourse.name}".`,
      confirmLabel: 'Publish Material',
      execute: async () => {
        await createCourseWorkMaterial(classroomAccessToken, selectedCourse.id, {
          title,
          description: matDesc,
          topicId: matTopicId || undefined,
          linkUrl: matLink || undefined,
        });
        setActionNotice(`Material "${title}" published.`);
        setMatTitle('');
        setMatDesc('');
        setMatLink('');
        setMatTopicId('');
        await loadCourseDetails(selectedCourse.id, classroomAccessToken);
      },
    });
  };

  // Signed-out / token-not-yet-granted state
  if (!classroomAccessToken) {
    return (
      <div className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-2xl p-8 md:p-10 max-w-2xl">
        <div className="flex items-start gap-4 mb-6">
          <div className="w-12 h-12 rounded-xl bg-[#F5ECE0] border border-[#E4DCD0] flex items-center justify-center shrink-0">
            <GraduationCap className="w-6 h-6 text-[#8E632D]" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1A1917] mb-1">
              Connect Google Classroom
            </h2>
            <p className="text-sm text-[#57524A] leading-relaxed">
              {isInstructorView
                ? 'Access your live Google Classroom classes, post announcements, publish Lukulu Studio Lab assignments, organize materials, and review rosters and submissions.'
                : 'View your live Google Classroom classes, stream announcements, study materials, assignments, and your submission status directly inside Lukulu Academy.'}
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 mb-7 text-xs text-[#57524A]">
          <div className="bg-[#FAF7F2] border border-[#E4DCD0] rounded-xl p-3.5">
            <p className="font-semibold text-[#1A1917] mb-1">Live Courses & Stream</p>
            <p>Reads real courses, announcements, topics, and attached materials directly from Google Classroom.</p>
          </div>
          <div className="bg-[#FAF7F2] border border-[#E4DCD0] rounded-xl p-3.5">
            <p className="font-semibold text-[#1A1917] mb-1">Session-Only Security</p>
            <p>Your Google access token is held in memory only for this tab and cleared immediately when you sign out.</p>
          </div>
        </div>

        {(classroomAuthError || apiError) && (
          <div className="mb-5 flex items-start gap-2.5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{classroomAuthError || apiError}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => void handleConnectClick()}
            disabled={isSigningInClassroom}
            className="gsi-material-button"
          >
            <div className="gsi-material-button-state" />
            <div className="gsi-material-button-content-wrapper">
              <div className="gsi-material-button-icon">
                {isSigningInClassroom ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#57524A]" />
                ) : (
                  <GoogleIconSvg />
                )}
              </div>
              <span className="gsi-material-button-contents">
                {isSigningInClassroom ? 'Connecting...' : 'Sign in with Google'}
              </span>
            </div>
          </button>
          <span className="text-xs text-[#7A7368]">
            You will be asked to grant Google Classroom permission.
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#F5ECE0] border border-[#E4DCD0] flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5 text-[#8E632D]" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-[#1A1917]">
              Google Classroom {isInstructorView ? 'Manager' : 'Hub'}
            </h2>
            <p className="text-xs text-[#57524A]">
              Connected live to your Google Classroom account ({courses.length} course{courses.length === 1 ? '' : 's'}).
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isInstructorView && (
            <button
              type="button"
              onClick={() => setShowCreateCourse((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Course
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              void loadCourses();
              if (selectedCourseId) void loadCourseDetails(selectedCourseId);
            }}
            disabled={loadingCourses || loadingCourseData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FAF7F2] border border-[#E4DCD0] hover:border-[#8E632D] rounded-lg text-xs font-medium text-[#1A1917] transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingCourses || loadingCourseData ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              clearClassroomToken();
              setCourses([]);
              setSelectedCourseId('');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#E4DCD0] hover:border-red-300 hover:text-red-700 rounded-lg text-xs font-medium text-[#57524A] transition-colors cursor-pointer"
            title="Clear in-memory Classroom token"
          >
            <Unplug className="w-3.5 h-3.5" />
            Disconnect
          </button>
        </div>
      </div>

      {actionNotice && (
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#F5ECE0] border border-[#B08448]/40 rounded-xl text-xs text-[#1A1917]">
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-[#8E632D]" />
            {actionNotice}
          </span>
          <button
            type="button"
            onClick={() => setActionNotice(null)}
            className="text-[#57524A] hover:text-[#1A1917] cursor-pointer"
            aria-label="Dismiss notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {apiError && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {apiError}
          </span>
          <div className="flex items-center gap-2">
            {needsReauth ? (
              <button
                type="button"
                onClick={() => void handleConnectClick()}
                className="px-3 py-1.5 bg-red-700 text-white rounded-lg font-medium hover:bg-red-800 cursor-pointer"
              >
                Reconnect Google
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void loadCourses()}
                className="px-3 py-1.5 bg-white border border-red-300 text-red-800 rounded-lg font-medium hover:bg-red-100 cursor-pointer"
              >
                Retry
              </button>
            )}
          </div>
        </div>
      )}

      {/* Instructor Create Course Form */}
      {isInstructorView && showCreateCourse && (
        <form
          onSubmit={onCreateCourseSubmit}
          className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-[#1A1917]">Create Google Classroom Course</h3>
            <button
              type="button"
              onClick={() => setShowCreateCourse(false)}
              className="text-[#57524A] hover:text-[#1A1917] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#57524A] mb-1">Course Name *</label>
              <input
                type="text"
                required
                value={newCourseName}
                onChange={(e) => setNewCourseName(e.target.value)}
                placeholder="e.g. FL Studio Production — Cohort 2026"
                className="w-full px-3.5 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57524A] mb-1">Section (Optional)</label>
              <input
                type="text"
                value={newCourseSection}
                onChange={(e) => setNewCourseSection(e.target.value)}
                placeholder="e.g. Term 1"
                className="w-full px-3.5 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57524A] mb-1">Description (Optional)</label>
            <textarea
              rows={2}
              value={newCourseDesc}
              onChange={(e) => setNewCourseDesc(e.target.value)}
              placeholder="Course summary for enrolled students..."
              className="w-full px-3.5 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917] resize-none"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] rounded-lg text-xs font-semibold transition-colors cursor-pointer"
          >
            Review & Create Course
          </button>
        </form>
      )}

      {/* Course Selector + Content */}
      {loadingCourses ? (
        <div className="grid md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-[#F3EDE2] animate-pulse border border-[#E4DCD0]" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-10 text-center">
          <BookOpen className="w-8 h-8 text-[#8E632D] mx-auto mb-3 opacity-80" />
          <h3 className="font-display text-lg font-semibold text-[#1A1917] mb-1">No Courses Found</h3>
          <p className="text-sm text-[#57524A] max-w-md mx-auto mb-5">
            {isInstructorView
              ? 'This Google account does not have any Google Classroom courses yet. Create a new course above to get started.'
              : 'You are not currently enrolled in any Google Classroom courses on this Google account.'}
          </p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-5">
          {/* Course List */}
          <div className="lg:col-span-4 space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7A7368]">
                Your Classes ({filteredCourses.length})
              </p>
              {courseSearch && (
                <button
                  type="button"
                  onClick={() => setCourseSearch('')}
                  className="text-[11px] text-[#8E632D] hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            {courses.length > 2 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#7A7368] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={courseSearch}
                  onChange={(e) => setCourseSearch(e.target.value)}
                  placeholder="Filter classes..."
                  aria-label="Filter Google Classroom courses"
                  className="w-full pl-8 pr-3 py-2 bg-[#FFFFFF] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                />
              </div>
            )}
            {filteredCourses.length === 0 ? (
              <div className="bg-[#FAF7F2] border border-[#E4DCD0] rounded-xl p-4 text-xs text-[#57524A]">
                No classes match "{courseSearch}".
              </div>
            ) : (
              filteredCourses.map((course) => {
                const active = course.id === selectedCourseId;
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => {
                      setSelectedCourseId(course.id);
                      setWorkSearch('');
                      setWorkTopicFilter('');
                      setMaterialSearch('');
                      setMaterialTopicFilter('');
                    }}
                    className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FFFFFF] border-[#8E632D] shadow-xs'
                        : 'bg-[#FAF7F2] border-[#E4DCD0] hover:bg-[#FFFFFF]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-display text-sm font-semibold text-[#1A1917]">{course.name}</p>
                      <span className="text-[10px] font-medium uppercase tracking-wider text-[#7A7368] shrink-0">
                        {course.courseState || 'ACTIVE'}
                      </span>
                    </div>
                    {course.section && <p className="text-xs text-[#57524A] mt-0.5">{course.section}</p>}
                    {isInstructorView && course.enrollmentCode && (
                      <p className="text-[11px] font-mono text-[#8E632D] mt-2">
                        Code: {course.enrollmentCode}
                      </p>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Selected Course Workspace */}
          <div className="lg:col-span-8 space-y-4">
            {selectedCourse && (
              <>
                <div className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-xl font-semibold text-[#1A1917]">
                        {selectedCourse.name}
                      </h3>
                      {selectedCourse.section && (
                        <p className="text-xs text-[#57524A] mt-0.5">{selectedCourse.section}</p>
                      )}
                      {selectedCourse.description && (
                        <p className="text-xs text-[#57524A] mt-2 max-w-2xl leading-relaxed">
                          {selectedCourse.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {safeHref(selectedCourse.alternateLink) && (
                        <a
                          href={safeHref(selectedCourse.alternateLink)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF7F2] border border-[#E4DCD0] hover:border-[#8E632D] rounded-lg text-xs font-medium text-[#1A1917]"
                        >
                          Open in Classroom
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {isInstructorView && selectedCourse.courseState !== 'ARCHIVED' && (
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({
                              title: `Archive "${selectedCourse.name}"?`,
                              description:
                                'Archiving moves this course to read-only status in Google Classroom for teachers and students.',
                              confirmLabel: 'Archive Course',
                              destructive: true,
                              execute: async () => {
                                await archiveCourse(classroomAccessToken, selectedCourse.id);
                                setActionNotice(`Archived course "${selectedCourse.name}".`);
                                await loadCourses(classroomAccessToken);
                              },
                            })
                          }
                          className="px-3 py-1.5 border border-[#E4DCD0] hover:border-red-300 hover:text-red-700 rounded-lg text-xs font-medium text-[#57524A] cursor-pointer"
                        >
                          Archive
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Sub Tabs */}
                  <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-[#E4DCD0]">
                    {(
                      [
                        { id: 'stream', label: `Stream (${announcements.length})`, icon: Megaphone },
                        { id: 'coursework', label: `Assignments (${courseWork.length})`, icon: ClipboardList },
                        { id: 'materials', label: `Materials (${materials.length})`, icon: FileText },
                        { id: 'people', label: `People (${teachers.length + students.length})`, icon: Users },
                      ] as const
                    ).map((t) => {
                      const Icon = t.icon;
                      const active = subTab === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setSubTab(t.id)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1A1917] text-[#FAF7F2]'
                              : 'bg-[#FAF7F2] text-[#57524A] border border-[#E4DCD0] hover:text-[#1A1917]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {t.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {loadingCourseData ? (
                  <div className="space-y-3">
                    {[1, 2].map((i) => (
                      <div key={i} className="h-24 rounded-xl bg-[#F3EDE2] animate-pulse border border-[#E4DCD0]" />
                    ))}
                  </div>
                ) : (
                  <>
                    {/* STREAM TAB */}
                    {subTab === 'stream' && (
                      <div className="space-y-4">
                        {isInstructorView && (
                          <form
                            onSubmit={onCreateAnnouncementSubmit}
                            className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-5 space-y-3"
                          >
                            <h4 className="font-display text-sm font-semibold text-[#1A1917]">
                              Post Class Announcement
                            </h4>
                            <textarea
                              rows={3}
                              required
                              value={announcementText}
                              onChange={(e) => setAnnouncementText(e.target.value)}
                              placeholder="Share a class update, session reminder, or studio tip..."
                              className="w-full px-3.5 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917] resize-none"
                            />
                            <div className="flex flex-wrap items-center gap-2.5">
                              <input
                                type="url"
                                value={announcementLink}
                                onChange={(e) => setAnnouncementLink(e.target.value)}
                                placeholder="Optional link (https://...)"
                                className="flex-1 min-w-[200px] px-3.5 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                              />
                              {lukuluPortalUrl && (
                                <button
                                  type="button"
                                  onClick={() => setAnnouncementLink(lukuluPortalUrl)}
                                  className="px-3 py-2 bg-[#FAF7F2] border border-[#E4DCD0] hover:border-[#8E632D] rounded-lg text-[11px] font-medium text-[#57524A] hover:text-[#1A1917] cursor-pointer whitespace-nowrap"
                                >
                                  Attach Student Hub
                                </button>
                              )}
                              <button
                                type="submit"
                                className="px-4 py-2 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                              >
                                Post Announcement
                              </button>
                            </div>
                          </form>
                        )}

                        {announcements.length === 0 ? (
                          <div className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-8 text-center text-sm text-[#57524A]">
                            No announcements posted in this class yet.
                          </div>
                        ) : (
                          announcements.map((a) => (
                            <div key={a.id} className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-5 space-y-2">
                              <div className="flex items-start justify-between gap-3">
                                <p className="text-sm text-[#1A1917] whitespace-pre-wrap leading-relaxed">{a.text}</p>
                                {isInstructorView && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPendingAction({
                                        title: 'Delete this announcement?',
                                        description: `This permanently removes the announcement "${a.text.slice(0, 80)}${a.text.length > 80 ? '…' : ''}" from Google Classroom.`,
                                        confirmLabel: 'Delete Announcement',
                                        destructive: true,
                                        execute: async () => {
                                          await deleteAnnouncement(classroomAccessToken, selectedCourse.id, a.id);
                                          setActionNotice('Announcement deleted.');
                                          await loadCourseDetails(selectedCourse.id, classroomAccessToken);
                                        },
                                      })
                                    }
                                    className="p-1.5 text-[#7A7368] hover:text-red-700 cursor-pointer shrink-0"
                                    aria-label="Delete announcement"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                              <MaterialLinks materials={a.materials} />
                              <div className="flex items-center justify-between pt-1 text-[11px] text-[#7A7368]">
                                <span>
                                  {a.creationTime ? new Date(a.creationTime).toLocaleDateString() : ''}
                                </span>
                                {safeHref(a.alternateLink) && (
                                  <a
                                    href={safeHref(a.alternateLink)!}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[#8E632D] hover:underline inline-flex items-center gap-1"
                                  >
                                    View in Classroom <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {/* COURSEWORK TAB */}
                    {subTab === 'coursework' && (
                      <div className="space-y-4">
                        {isInstructorView && (
                          <form
                            onSubmit={onCreateCourseWorkSubmit}
                            className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-5 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h4 className="font-display text-sm font-semibold text-[#1A1917]">
                                Create Assignment
                              </h4>
                              <select
                                defaultValue=""
                                onChange={(e) => {
                                  if (e.target.value) handlePrefillFromLab(e.target.value);
                                  e.target.value = '';
                                }}
                                aria-label="Prefill assignment from Lukulu curriculum"
                                className="px-2.5 py-1.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-[11px] text-[#57524A]"
                              >
                                <option value="">Prefill from Lukulu Curriculum…</option>
                                <optgroup label="FL Studio Studio Labs (M01–M08)">
                                  {academyAssignments.map((lab) => (
                                    <option key={lab.id} value={lab.id}>
                                      {lab.moduleCode ? `${lab.moduleCode}: ` : ''}
                                      {lab.title}
                                    </option>
                                  ))}
                                </optgroup>
                                <optgroup label="Music Business Briefs">
                                  {MUSIC_BUSINESS_CLASSROOM_BRIEFS.map((brief) => (
                                    <option key={brief.id} value={brief.id}>
                                      {brief.label}
                                    </option>
                                  ))}
                                </optgroup>
                              </select>
                            </div>
                            <input
                              type="text"
                              required
                              value={workTitle}
                              onChange={(e) => setWorkTitle(e.target.value)}
                              placeholder="Assignment title"
                              className="w-full px-3.5 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                            />
                            <textarea
                              rows={3}
                              value={workDesc}
                              onChange={(e) => setWorkDesc(e.target.value)}
                              placeholder="Instructions and checklist..."
                              className="w-full px-3.5 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917] resize-none"
                            />
                            <div className="grid sm:grid-cols-3 gap-3">
                              <div>
                                <label className="block text-[11px] text-[#57524A] mb-1">Max Points</label>
                                <input
                                  type="number"
                                  min="0"
                                  value={workMaxPoints}
                                  onChange={(e) => setWorkMaxPoints(e.target.value)}
                                  className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-[#57524A] mb-1">Due Date</label>
                                <input
                                  type="date"
                                  value={workDueDate}
                                  onChange={(e) => setWorkDueDate(e.target.value)}
                                  className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-[#57524A] mb-1">Topic</label>
                                <select
                                  value={workTopicId}
                                  onChange={(e) => setWorkTopicId(e.target.value)}
                                  className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                                >
                                  <option value="">No topic</option>
                                  {topics.map((t) => (
                                    <option key={t.topicId} value={t.topicId}>
                                      {t.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <input
                                type="url"
                                value={workLink}
                                onChange={(e) => setWorkLink(e.target.value)}
                                placeholder="Optional resource link (https://...)"
                                className="flex-1 min-w-[200px] px-3.5 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                              />
                              {lukuluPortalUrl && (
                                <button
                                  type="button"
                                  onClick={() => setWorkLink(lukuluPortalUrl)}
                                  className="px-3 py-2 bg-[#FAF7F2] border border-[#E4DCD0] hover:border-[#8E632D] rounded-lg text-[11px] font-medium text-[#57524A] hover:text-[#1A1917] cursor-pointer whitespace-nowrap"
                                >
                                  Attach Student Hub
                                </button>
                              )}
                              <button
                                type="submit"
                                className="px-4 py-2 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                              >
                                Publish Assignment
                              </button>
                            </div>
                          </form>
                        )}

                        {courseWork.length > 0 && (
                          <div className="flex flex-wrap items-center gap-3">
                            <div className="relative flex-1 min-w-[200px]">
                              <Search className="w-3.5 h-3.5 text-[#7A7368] absolute left-3 top-1/2 -translate-y-1/2" />
                              <input
                                type="search"
                                value={workSearch}
                                onChange={(e) => setWorkSearch(e.target.value)}
                                placeholder="Search assignments..."
                                aria-label="Search assignments"
                                className="w-full pl-8 pr-3 py-2 bg-[#FFFFFF] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                              />
                            </div>
                            {topics.length > 0 && (
                              <select
                                value={workTopicFilter}
                                onChange={(e) => setWorkTopicFilter(e.target.value)}
                                aria-label="Filter assignments by topic"
                                className="px-3 py-2 bg-[#FFFFFF] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                              >
                                <option value="">All Topics</option>
                                {topics.map((t) => (
                                  <option key={t.topicId} value={t.topicId}>
                                    {t.name}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        )}

                        {courseWork.length === 0 ? (
                          <div className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-8 text-center text-sm text-[#57524A]">
                            No assignments published in this class yet.
                          </div>
                        ) : filteredCourseWork.length === 0 ? (
                          <div className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-8 text-center text-sm text-[#57524A]">
                            No assignments match your current filter.
                          </div>
                        ) : (
                          filteredCourseWork.map((w) => {
                            const mySub = mySubmissions[w.id];
                            return (
                              <div key={w.id} className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-5 space-y-2">
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <h4 className="font-display text-base font-semibold text-[#1A1917]">{w.title}</h4>
                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#7A7368] mt-1 tabular-nums">
                                      <span className="inline-flex items-center gap-1">
                                        <Calendar className="w-3.5 h-3.5" />
                                        {formatClassroomDueDate(w.dueDate, w.dueTime)}
                                      </span>
                                      {typeof w.maxPoints === 'number' && <span>· {w.maxPoints} pts</span>}
                                      {w.topicId && topicNameById[w.topicId] && (
                                        <span className="text-[#8E632D] font-medium">· {topicNameById[w.topicId]}</span>
                                      )}
                                      {!isInstructorView && mySub && (
                                        <span className="font-semibold text-[#8E632D]">
                                          · {formatSubmissionState(mySub.state)}
                                          {typeof mySub.assignedGrade === 'number' ? ` (${mySub.assignedGrade}/${w.maxPoints ?? '—'})` : ''}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  {isInstructorView && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPendingAction({
                                          title: `Delete assignment "${w.title}"?`,
                                          description:
                                            'This permanently removes this assignment and its metadata from Google Classroom.',
                                          confirmLabel: 'Delete Assignment',
                                          destructive: true,
                                          execute: async () => {
                                            await deleteCourseWork(classroomAccessToken, selectedCourse.id, w.id);
                                            setActionNotice(`Deleted assignment "${w.title}".`);
                                            await loadCourseDetails(selectedCourse.id, classroomAccessToken);
                                          },
                                        })
                                      }
                                      className="p-1.5 text-[#7A7368] hover:text-red-700 cursor-pointer shrink-0"
                                      aria-label="Delete assignment"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                                {w.description && (
                                  <p className="text-xs text-[#57524A] whitespace-pre-wrap leading-relaxed">
                                    {w.description}
                                  </p>
                                )}
                                <MaterialLinks materials={w.materials} />
                                {safeHref(w.alternateLink) && (
                                  <div className="pt-1">
                                    <a
                                      href={safeHref(w.alternateLink)!}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-xs font-medium text-[#8E632D] hover:underline inline-flex items-center gap-1"
                                    >
                                      Open in Google Classroom <ExternalLink className="w-3 h-3" />
                                    </a>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}

                    {/* MATERIALS & TOPICS TAB */}
                    {subTab === 'materials' && (
                      <div className="space-y-4">
                        {isInstructorView && (
                          <div className="grid md:grid-cols-2 gap-4">
                            <form
                              onSubmit={onCreateTopicSubmit}
                              className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-5 space-y-3"
                            >
                              <h4 className="font-display text-sm font-semibold text-[#1A1917] inline-flex items-center gap-1.5">
                                <FolderPlus className="w-4 h-4 text-[#8E632D]" />
                                Add Topic
                              </h4>
                              <input
                                type="text"
                                required
                                value={topicName}
                                onChange={(e) => setTopicName(e.target.value)}
                                placeholder="e.g. Module 02 — Drum Programming"
                                className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                              />
                              <button
                                type="submit"
                                className="px-4 py-2 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] rounded-lg text-xs font-semibold cursor-pointer"
                              >
                                Create Topic
                              </button>
                            </form>

                            <form
                              onSubmit={onCreateMaterialSubmit}
                              className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-5 space-y-3"
                            >
                              <h4 className="font-display text-sm font-semibold text-[#1A1917]">
                                Post Study Material
                              </h4>
                              <input
                                type="text"
                                required
                                value={matTitle}
                                onChange={(e) => setMatTitle(e.target.value)}
                                placeholder="Material title"
                                className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                              />
                              <input
                                type="text"
                                value={matDesc}
                                onChange={(e) => setMatDesc(e.target.value)}
                                placeholder="Short description (optional)"
                                className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                              />
                              <div className="grid grid-cols-2 gap-2">
                                <select
                                  value={matTopicId}
                                  onChange={(e) => setMatTopicId(e.target.value)}
                                  className="px-2.5 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                                >
                                  <option value="">No topic</option>
                                  {topics.map((t) => (
                                    <option key={t.topicId} value={t.topicId}>
                                      {t.name}
                                    </option>
                                  ))}
                                </select>
                                <input
                                  type="url"
                                  value={matLink}
                                  onChange={(e) => setMatLink(e.target.value)}
                                  placeholder="Link (https://...)"
                                  className="px-2.5 py-2 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                                />
                              </div>
                              <button
                                type="submit"
                                className="px-4 py-2 bg-[#1A1917] text-[#FAF7F2] hover:bg-[#8E632D] rounded-lg text-xs font-semibold cursor-pointer"
                              >
                                Publish Material
                              </button>
                            </form>
                          </div>
                        )}

                        {topics.length > 0 && (
                          <div className="bg-[#FAF7F2] border border-[#E4DCD0] rounded-xl p-4">
                            <p className="text-xs font-semibold text-[#1A1917] mb-2">Topics</p>
                            <div className="flex flex-wrap gap-2">
                              {topics.map((t) => (
                                <span
                                  key={t.topicId}
                                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FFFFFF] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                                >
                                  {t.name}
                                  {isInstructorView && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPendingAction({
                                          title: `Delete topic "${t.name}"?`,
                                          description: 'Removes this topic header from the Google Classroom course.',
                                          confirmLabel: 'Delete Topic',
                                          destructive: true,
                                          execute: async () => {
                                            await deleteTopic(classroomAccessToken, selectedCourse.id, t.topicId);
                                            setActionNotice(`Deleted topic "${t.name}".`);
                                            await loadCourseDetails(selectedCourse.id, classroomAccessToken);
                                          },
                                        })
                                      }
                                      className="text-[#7A7368] hover:text-red-700 cursor-pointer"
                                      aria-label={`Delete topic ${t.name}`}
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  )}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {materials.length > 0 && (
                          <div className="flex flex-wrap items-center gap-3">
                            <div className="relative flex-1 min-w-[200px]">
                              <Search className="w-3.5 h-3.5 text-[#7A7368] absolute left-3 top-1/2 -translate-y-1/2" />
                              <input
                                type="search"
                                value={materialSearch}
                                onChange={(e) => setMaterialSearch(e.target.value)}
                                placeholder="Search study materials..."
                                aria-label="Search study materials"
                                className="w-full pl-8 pr-3 py-2 bg-[#FFFFFF] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                              />
                            </div>
                            {topics.length > 0 && (
                              <select
                                value={materialTopicFilter}
                                onChange={(e) => setMaterialTopicFilter(e.target.value)}
                                aria-label="Filter materials by topic"
                                className="px-3 py-2 bg-[#FFFFFF] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                              >
                                <option value="">All Topics</option>
                                {topics.map((t) => (
                                  <option key={t.topicId} value={t.topicId}>
                                    {t.name}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        )}

                        {materials.length === 0 ? (
                          <div className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-8 text-center text-sm text-[#57524A]">
                            No study materials posted in this class yet.
                          </div>
                        ) : filteredMaterials.length === 0 ? (
                          <div className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-8 text-center text-sm text-[#57524A]">
                            No materials match your current filter.
                          </div>
                        ) : (
                          filteredMaterials.map((m) => (
                            <div key={m.id} className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-5 space-y-2">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <h4 className="font-display text-base font-semibold text-[#1A1917]">{m.title}</h4>
                                  {m.topicId && topicNameById[m.topicId] && (
                                    <p className="text-[11px] font-medium text-[#8E632D] mt-0.5">
                                      {topicNameById[m.topicId]}
                                    </p>
                                  )}
                                </div>
                                {isInstructorView && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPendingAction({
                                        title: `Delete material "${m.title}"?`,
                                        description: 'Removes this reference material from Google Classroom.',
                                        confirmLabel: 'Delete Material',
                                        destructive: true,
                                        execute: async () => {
                                          await deleteCourseWorkMaterial(
                                            classroomAccessToken,
                                            selectedCourse.id,
                                            m.id
                                          );
                                          setActionNotice(`Deleted material "${m.title}".`);
                                          await loadCourseDetails(selectedCourse.id, classroomAccessToken);
                                        },
                                      })
                                    }
                                    className="p-1.5 text-[#7A7368] hover:text-red-700 cursor-pointer shrink-0"
                                    aria-label="Delete material"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                              {m.description && <p className="text-xs text-[#57524A]">{m.description}</p>}
                              <MaterialLinks materials={m.materials} />
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {/* PEOPLE & SUBMISSIONS TAB */}
                    {subTab === 'people' && (
                      <div className="space-y-4">
                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-5 space-y-3">
                            <h4 className="font-display text-sm font-semibold text-[#1A1917]">
                              Teachers ({teachers.length})
                            </h4>
                            {teachers.length === 0 ? (
                              <p className="text-xs text-[#57524A]">No teacher records returned.</p>
                            ) : (
                              <ul className="space-y-2.5">
                                {teachers.map((t) => (
                                  <li key={t.userId} className="flex items-center gap-3 text-xs">
                                    {safeHref(t.profile?.photoUrl) ? (
                                      <img
                                        src={safeHref(t.profile?.photoUrl)!}
                                        alt=""
                                        className="w-7 h-7 rounded-full object-cover border border-[#E4DCD0]"
                                      />
                                    ) : (
                                      <div className="w-7 h-7 rounded-full bg-[#F3EDE2] flex items-center justify-center text-[11px] font-semibold text-[#8E632D]">
                                        {(t.profile?.name?.fullName || 'T').slice(0, 1).toUpperCase()}
                                      </div>
                                    )}
                                    <div className="min-w-0">
                                      <p className="font-medium text-[#1A1917] truncate">
                                        {t.profile?.name?.fullName || t.userId}
                                      </p>
                                      {t.profile?.emailAddress && (
                                        <p className="text-[11px] text-[#7A7368] truncate">{t.profile.emailAddress}</p>
                                      )}
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>

                          <div className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-5 space-y-3">
                            <h4 className="font-display text-sm font-semibold text-[#1A1917]">
                              Students ({students.length})
                            </h4>
                            {students.length === 0 ? (
                              <p className="text-xs text-[#57524A]">No students enrolled or roster unavailable.</p>
                            ) : (
                              <ul className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                                {students.map((s) => (
                                  <li key={s.userId} className="flex items-center gap-3 text-xs">
                                    {safeHref(s.profile?.photoUrl) ? (
                                      <img
                                        src={safeHref(s.profile?.photoUrl)!}
                                        alt=""
                                        className="w-7 h-7 rounded-full object-cover border border-[#E4DCD0]"
                                      />
                                    ) : (
                                      <div className="w-7 h-7 rounded-full bg-[#F3EDE2] flex items-center justify-center text-[11px] font-semibold text-[#8E632D]">
                                        {(s.profile?.name?.fullName || 'S').slice(0, 1).toUpperCase()}
                                      </div>
                                    )}
                                    <div className="min-w-0">
                                      <p className="font-medium text-[#1A1917] truncate">
                                        {s.profile?.name?.fullName || s.userId}
                                      </p>
                                      {s.profile?.emailAddress && (
                                        <p className="text-[11px] text-[#7A7368] truncate">{s.profile.emailAddress}</p>
                                      )}
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>

                        {isInstructorView && (
                          <div className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-xl p-5 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <h4 className="font-display text-sm font-semibold text-[#1A1917]">
                                Student Submissions
                              </h4>
                              <select
                                value={selectedWorkIdForSubs}
                                onChange={(e) => setSelectedWorkIdForSubs(e.target.value)}
                                className="px-3 py-1.5 bg-[#FAF7F2] border border-[#E4DCD0] rounded-lg text-xs text-[#1A1917]"
                              >
                                {courseWork.length === 0 && <option value="">No assignments yet</option>}
                                {courseWork.map((w) => (
                                  <option key={w.id} value={w.id}>
                                    {w.title}
                                  </option>
                                ))}
                              </select>
                            </div>
                            {loadingSubs ? (
                              <p className="text-xs text-[#57524A]">Loading submissions...</p>
                            ) : workSubmissions.length === 0 ? (
                              <p className="text-xs text-[#57524A]">No submission records found for this assignment.</p>
                            ) : (
                              <div className="overflow-x-auto">
                                <table className="w-full text-xs">
                                  <thead>
                                    <tr className="text-left text-[#7A7368] border-b border-[#E4DCD0]">
                                      <th className="py-2 pr-3 font-medium">Student</th>
                                      <th className="py-2 pr-3 font-medium">Status</th>
                                      <th className="py-2 pr-3 font-medium">Grade</th>
                                      <th className="py-2 font-medium">Link</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#E4DCD0]/60">
                                    {workSubmissions.map((sub) => (
                                      <tr key={sub.id}>
                                        <td className="py-2.5 pr-3 text-[#1A1917]">
                                          {studentNameById[sub.userId] || sub.userId}
                                        </td>
                                        <td className="py-2.5 pr-3">
                                          <span className="font-medium text-[#8E632D]">
                                            {formatSubmissionState(sub.state)}
                                          </span>
                                          {sub.late && <span className="ml-1.5 text-red-700">(Late)</span>}
                                        </td>
                                        <td className="py-2.5 pr-3 text-[#57524A] tabular-nums">
                                          {typeof sub.assignedGrade === 'number'
                                            ? sub.assignedGrade
                                            : typeof sub.draftGrade === 'number'
                                            ? `${sub.draftGrade} (draft)`
                                            : '—'}
                                        </td>
                                        <td className="py-2.5">
                                          {safeHref(sub.alternateLink) ? (
                                            <a
                                              href={safeHref(sub.alternateLink)!}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="text-[#8E632D] hover:underline"
                                            >
                                              Open
                                            </a>
                                          ) : (
                                            '—'
                                          )}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Mandatory Custom Confirmation Modal before any Classroom mutation */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1A1917]/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="classroom-confirm-title"
        >
          <div className="bg-[#FFFFFF] border border-[#E4DCD0] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 id="classroom-confirm-title" className="font-display text-lg font-semibold text-[#1A1917]">
              {pendingAction.title}
            </h3>
            <p className="text-sm text-[#57524A] leading-relaxed">{pendingAction.description}</p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={executingAction}
                onClick={() => setPendingAction(null)}
                className="px-4 py-2 border border-[#E4DCD0] rounded-lg text-xs font-semibold text-[#57524A] hover:text-[#1A1917] cursor-pointer disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={executingAction}
                onClick={() => void runConfirmedAction()}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-60 ${
                  pendingAction.destructive
                    ? 'bg-red-700 hover:bg-red-800'
                    : 'bg-[#1A1917] hover:bg-[#8E632D]'
                }`}
              >
                {executingAction && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {pendingAction.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
