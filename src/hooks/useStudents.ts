import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import type { StudentFormValues } from '@/schemas/student';
import {
  archiveStudent,
  createStudent,
  fetchStudentsDataset,
  restoreStudent,
  updateStudent,
} from '@/services/studentsService';
import type { Discipline, Student } from '@/types/domain';
import { getTodayInLima } from '@/utils/date';
import {
  buildStudentsWithDisciplines,
  type StudentWithDisciplines,
} from '@/utils/studentFilters';

export function useStudents() {
  const { organization, user } = useAuth();
  const organizationId = organization?.id ?? null;

  const [students, setStudents] = useState<StudentWithDisciplines[]>([]);
  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!organizationId) {
      setStudents([]);
      setDisciplines([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const dataset = await fetchStudentsDataset(organizationId);
      const enriched = buildStudentsWithDisciplines({
        students: dataset.students,
        disciplines: dataset.disciplines,
        memberships: dataset.memberships,
        todayLima: getTodayInLima(),
      });
      setStudents(enriched);
      setDisciplines(dataset.disciplines.filter((d) => d.is_active));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo cargar la lista de alumnos.',
      );
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleCreate = useCallback(
    async (values: StudentFormValues): Promise<Student> => {
      if (!organizationId) throw new Error('Academia no seleccionada');
      const created = await createStudent(organizationId, values);
      await refresh();
      return created;
    },
    [organizationId, refresh],
  );

  const handleUpdate = useCallback(
    async (studentId: string, values: StudentFormValues): Promise<Student> => {
      if (!organizationId) throw new Error('Academia no seleccionada');
      const updated = await updateStudent(organizationId, studentId, values);
      await refresh();
      return updated;
    },
    [organizationId, refresh],
  );

  const handleArchive = useCallback(
    async (studentId: string): Promise<void> => {
      if (!organizationId) throw new Error('Academia no seleccionada');
      await archiveStudent(organizationId, studentId, user?.id ?? null);
      await refresh();
    },
    [organizationId, refresh, user?.id],
  );

  const handleRestore = useCallback(
    async (studentId: string): Promise<void> => {
      if (!organizationId) throw new Error('Academia no seleccionada');
      await restoreStudent(organizationId, studentId, user?.id ?? null);
      await refresh();
    },
    [organizationId, refresh, user?.id],
  );

  return {
    students,
    disciplines,
    loading,
    error,
    refresh,
    createStudent: handleCreate,
    updateStudent: handleUpdate,
    archiveStudent: handleArchive,
    restoreStudent: handleRestore,
  };
}
