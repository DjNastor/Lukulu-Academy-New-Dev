const CLASSROOM_BASE = 'https://classroom.googleapis.com/v1';

export class ClassroomAuthError extends Error {
  constructor(message = 'Your Google Classroom session expired. Please sign in again.') {
    super(message);
    this.name = 'ClassroomAuthError';
  }
}

export class ClassroomApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ClassroomApiError';
    this.status = status;
  }
}

export interface ClassroomDate {
  year: number;
  month: number;
  day: number;
}

export interface ClassroomTimeOfDay {
  hours?: number;
  minutes?: number;
}

export interface ClassroomMaterial {
  driveFile?: {
    driveFile: { id: string; title?: string; alternateLink?: string };
    shareMode?: string;
  };
  youtubeVideo?: {
    id: string;
    title?: string;
    alternateLink?: string;
  };
  link?: {
    url: string;
    title?: string;
    thumbnailUrl?: string;
  };
  form?: {
    formUrl: string;
    title?: string;
  };
}

export interface ClassroomCourse {
  id: string;
  name: string;
  section?: string;
  descriptionHeading?: string;
  description?: string;
  room?: string;
  ownerId?: string;
  courseState?: 'ACTIVE' | 'ARCHIVED' | 'PROVISIONED' | 'DECLINED' | 'SUSPENDED';
  alternateLink?: string;
  enrollmentCode?: string;
  creationTime?: string;
  updateTime?: string;
}

export interface ClassroomCourseWork {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  materials?: ClassroomMaterial[];
  state?: 'PUBLISHED' | 'DRAFT' | 'DELETED';
  alternateLink?: string;
  creationTime?: string;
  updateTime?: string;
  dueDate?: ClassroomDate;
  dueTime?: ClassroomTimeOfDay;
  maxPoints?: number;
  workType?: 'ASSIGNMENT' | 'SHORT_ANSWER_QUESTION' | 'MULTIPLE_CHOICE_QUESTION';
  topicId?: string;
}

export interface ClassroomCourseWorkMaterial {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  materials?: ClassroomMaterial[];
  state?: 'PUBLISHED' | 'DRAFT' | 'DELETED';
  alternateLink?: string;
  creationTime?: string;
  updateTime?: string;
  topicId?: string;
}

export interface ClassroomAnnouncement {
  id: string;
  courseId: string;
  text: string;
  materials?: ClassroomMaterial[];
  state?: 'PUBLISHED' | 'DRAFT' | 'DELETED';
  alternateLink?: string;
  creationTime?: string;
  updateTime?: string;
  creatorUserId?: string;
}

export interface ClassroomTopic {
  courseId: string;
  topicId: string;
  name: string;
  updateTime?: string;
}

export interface ClassroomUserProfile {
  id: string;
  name?: {
    givenName?: string;
    familyName?: string;
    fullName?: string;
  };
  emailAddress?: string;
  photoUrl?: string;
}

export interface ClassroomStudent {
  courseId: string;
  userId: string;
  profile?: ClassroomUserProfile;
}

export interface ClassroomTeacher {
  courseId: string;
  userId: string;
  profile?: ClassroomUserProfile;
}

export interface ClassroomStudentSubmission {
  id: string;
  courseId: string;
  courseWorkId: string;
  userId: string;
  state: 'NEW' | 'CREATED' | 'TURNED_IN' | 'RETURNED' | 'RECLAIMED_BY_STUDENT';
  late?: boolean;
  draftGrade?: number;
  assignedGrade?: number;
  alternateLink?: string;
  updateTime?: string;
}

async function classroomFetch<T>(
  accessToken: string,
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
    ...(init.headers as Record<string, string> | undefined),
  };
  if (init.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${CLASSROOM_BASE}${path}`, {
    ...init,
    headers,
  });

  if (res.status === 401) {
    throw new ClassroomAuthError();
  }

  if (res.status === 204) {
    return {} as T;
  }

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const apiErr = (data as { error?: { message?: string; status?: string } } | null)?.error;
    const message = apiErr?.message || `Google Classroom request failed (${res.status}).`;
    throw new ClassroomApiError(res.status, message);
  }

  return (data ?? {}) as T;
}

export async function listCourses(accessToken: string): Promise<ClassroomCourse[]> {
  const data = await classroomFetch<{ courses?: ClassroomCourse[] }>(
    accessToken,
    '/courses?pageSize=50'
  );
  return data.courses || [];
}

export async function listCourseWork(
  accessToken: string,
  courseId: string
): Promise<ClassroomCourseWork[]> {
  const data = await classroomFetch<{ courseWork?: ClassroomCourseWork[] }>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/courseWork?pageSize=50&orderBy=updateTime desc`
  );
  return data.courseWork || [];
}

export async function listCourseWorkMaterials(
  accessToken: string,
  courseId: string
): Promise<ClassroomCourseWorkMaterial[]> {
  const data = await classroomFetch<{ courseWorkMaterial?: ClassroomCourseWorkMaterial[] }>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/courseWorkMaterials?pageSize=50&orderBy=updateTime desc`
  );
  return data.courseWorkMaterial || [];
}

export async function listAnnouncements(
  accessToken: string,
  courseId: string
): Promise<ClassroomAnnouncement[]> {
  const data = await classroomFetch<{ announcements?: ClassroomAnnouncement[] }>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/announcements?pageSize=50&orderBy=updateTime desc`
  );
  return data.announcements || [];
}

export async function listTopics(
  accessToken: string,
  courseId: string
): Promise<ClassroomTopic[]> {
  const data = await classroomFetch<{ topic?: ClassroomTopic[] }>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/topics?pageSize=50`
  );
  return data.topic || [];
}

export async function listStudents(
  accessToken: string,
  courseId: string
): Promise<ClassroomStudent[]> {
  const data = await classroomFetch<{ students?: ClassroomStudent[] }>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/students?pageSize=50`
  );
  return data.students || [];
}

export async function listTeachers(
  accessToken: string,
  courseId: string
): Promise<ClassroomTeacher[]> {
  const data = await classroomFetch<{ teachers?: ClassroomTeacher[] }>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/teachers?pageSize=50`
  );
  return data.teachers || [];
}

export async function listStudentSubmissions(
  accessToken: string,
  courseId: string,
  courseWorkId: string
): Promise<ClassroomStudentSubmission[]> {
  const data = await classroomFetch<{ studentSubmissions?: ClassroomStudentSubmission[] }>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/courseWork/${encodeURIComponent(courseWorkId)}/studentSubmissions?pageSize=50`
  );
  return data.studentSubmissions || [];
}

export async function listMySubmissions(
  accessToken: string,
  courseId: string,
  courseWorkId: string
): Promise<ClassroomStudentSubmission[]> {
  const data = await classroomFetch<{ studentSubmissions?: ClassroomStudentSubmission[] }>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/courseWork/${encodeURIComponent(courseWorkId)}/studentSubmissions?userId=me&pageSize=20`
  );
  return data.studentSubmissions || [];
}

// --- Mutating API calls (call ONLY after explicit user confirmation in UI) ---

export async function createCourse(
  accessToken: string,
  input: { name: string; section?: string; descriptionHeading?: string; description?: string }
): Promise<ClassroomCourse> {
  return classroomFetch<ClassroomCourse>(accessToken, '/courses', {
    method: 'POST',
    body: JSON.stringify({
      name: input.name.trim(),
      section: input.section?.trim() || undefined,
      descriptionHeading: input.descriptionHeading?.trim() || undefined,
      description: input.description?.trim() || undefined,
      ownerId: 'me',
      courseState: 'PROVISIONED',
    }),
  });
}

export async function archiveCourse(
  accessToken: string,
  courseId: string
): Promise<ClassroomCourse> {
  return classroomFetch<ClassroomCourse>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}?updateMask=courseState`,
    {
      method: 'PATCH',
      body: JSON.stringify({ courseState: 'ARCHIVED' }),
    }
  );
}

export async function createAnnouncement(
  accessToken: string,
  courseId: string,
  input: { text: string; linkUrl?: string }
): Promise<ClassroomAnnouncement> {
  const materials: ClassroomMaterial[] | undefined = input.linkUrl?.trim()
    ? [{ link: { url: input.linkUrl.trim() } }]
    : undefined;

  return classroomFetch<ClassroomAnnouncement>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/announcements`,
    {
      method: 'POST',
      body: JSON.stringify({
        text: input.text.trim(),
        state: 'PUBLISHED',
        ...(materials ? { materials } : {}),
      }),
    }
  );
}

export async function deleteAnnouncement(
  accessToken: string,
  courseId: string,
  announcementId: string
): Promise<void> {
  await classroomFetch<void>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/announcements/${encodeURIComponent(announcementId)}`,
    { method: 'DELETE' }
  );
}

export async function createTopic(
  accessToken: string,
  courseId: string,
  name: string
): Promise<ClassroomTopic> {
  return classroomFetch<ClassroomTopic>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/topics`,
    {
      method: 'POST',
      body: JSON.stringify({ name: name.trim() }),
    }
  );
}

export async function deleteTopic(
  accessToken: string,
  courseId: string,
  topicId: string
): Promise<void> {
  await classroomFetch<void>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/topics/${encodeURIComponent(topicId)}`,
    { method: 'DELETE' }
  );
}

export async function createCourseWork(
  accessToken: string,
  courseId: string,
  input: {
    title: string;
    description?: string;
    maxPoints?: number;
    topicId?: string;
    dueDate?: ClassroomDate;
    linkUrl?: string;
  }
): Promise<ClassroomCourseWork> {
  const materials: ClassroomMaterial[] | undefined = input.linkUrl?.trim()
    ? [{ link: { url: input.linkUrl.trim() } }]
    : undefined;

  return classroomFetch<ClassroomCourseWork>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/courseWork`,
    {
      method: 'POST',
      body: JSON.stringify({
        title: input.title.trim(),
        description: input.description?.trim() || undefined,
        workType: 'ASSIGNMENT',
        state: 'PUBLISHED',
        maxPoints: typeof input.maxPoints === 'number' ? input.maxPoints : undefined,
        topicId: input.topicId || undefined,
        dueDate: input.dueDate || undefined,
        ...(materials ? { materials } : {}),
      }),
    }
  );
}

export async function deleteCourseWork(
  accessToken: string,
  courseId: string,
  courseWorkId: string
): Promise<void> {
  await classroomFetch<void>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/courseWork/${encodeURIComponent(courseWorkId)}`,
    { method: 'DELETE' }
  );
}

export async function createCourseWorkMaterial(
  accessToken: string,
  courseId: string,
  input: { title: string; description?: string; topicId?: string; linkUrl?: string }
): Promise<ClassroomCourseWorkMaterial> {
  const materials: ClassroomMaterial[] | undefined = input.linkUrl?.trim()
    ? [{ link: { url: input.linkUrl.trim() } }]
    : undefined;

  return classroomFetch<ClassroomCourseWorkMaterial>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/courseWorkMaterials`,
    {
      method: 'POST',
      body: JSON.stringify({
        title: input.title.trim(),
        description: input.description?.trim() || undefined,
        state: 'PUBLISHED',
        topicId: input.topicId || undefined,
        ...(materials ? { materials } : {}),
      }),
    }
  );
}

export async function deleteCourseWorkMaterial(
  accessToken: string,
  courseId: string,
  materialId: string
): Promise<void> {
  await classroomFetch<void>(
    accessToken,
    `/courses/${encodeURIComponent(courseId)}/courseWorkMaterials/${encodeURIComponent(materialId)}`,
    { method: 'DELETE' }
  );
}

export function formatClassroomDueDate(dueDate?: ClassroomDate, dueTime?: ClassroomTimeOfDay): string {
  if (!dueDate) return 'No due date';
  const y = dueDate.year;
  const m = String(dueDate.month).padStart(2, '0');
  const d = String(dueDate.day).padStart(2, '0');
  if (!dueTime || dueTime.hours === undefined) {
    return `${y}-${m}-${d}`;
  }
  const hh = String(dueTime.hours).padStart(2, '0');
  const mm = String(dueTime.minutes ?? 0).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm} UTC`;
}
