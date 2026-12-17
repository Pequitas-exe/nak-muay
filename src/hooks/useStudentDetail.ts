import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import type { StudentFormValues } from '@/schemas/student';
import {
  archiveStudent,
  fetchStudentDetail,
  restoreStudent,
  updateStudent,
  type StudentDetailDataset,
} from '@/services/studentsService';

export function useStudentDetail(studentId: string | undefined) {
  const { organization, user } = useAuth();
  const organizationId = organization?.id ?? null;

  const [detail, setDetail] = useState<StudentDetailDataset | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!organizationId || !studentId) {
      setDetail(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await fetchStudentDetail(organizationId, studentId);
      setDetail(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo cargar la ficha del alumno.',
      );
    } finally {
      setLoading(false);
    }
  }, [organizationId, studentId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleUpdate = useCallback(
    async (values: StudentFormValues) => {
      if (!organizationId || !studentId) throw new Error('Alumno no válido');
      await updateStudent(organizationId, studentId, values);
      await refresh();
    },
    [organizationId, refresh, studentId],
  );

  const handleArchive = useCallback(async () => {
    if (!organizationId || !studentId) throw new Error('Alumno no válido');
    await archiveStudent(organizationId, studentId, user?.id ?? null);
    await refresh();
  }, [organizationId, refresh, studentId, user?.id]);

  const handleRestore = useCallback(async () => {
    if (!organizationId || !studentId) throw new Error('Alumno no válido');
    await restoreStudent(organizationId, studentId, user?.id ?? null);
    await refresh();
  }, [organizationId, refresh, studentId, user?.id]);

  return {
    detail,
    loading,
    error,
    refresh,
    updateStudent: handleUpdate,
    archiveStudent: handleArchive,
    restoreStudent: handleRestore,
  };
}
