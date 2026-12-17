import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { MembershipFormModal } from '@/components/memberships/MembershipFormModal';
import { PaymentFormModal } from '@/components/payments/PaymentFormModal';
import type { Discipline, Student } from '@/types/domain';
import { generateUuid } from '@/utils/uuid';

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const ORG_ID = '11111111-1111-4111-8111-111111111111';

const sampleStudents: Student[] = [
  {
    id: '22222222-2222-4222-8222-222222222222',
    organization_id: ORG_ID,
    student_code: 'NM-0001',
    first_name: 'Carlos',
    last_name: 'Mendoza',
    phone_country_code: '+51',
    phone_number: '987654321',
    phone_e164: '+51987654321',
    email: null,
    birth_date: null,
    registered_at: '2026-12-17',
    notes: null,
    status: 'active',
    archived_at: null,
    created_at: '2026-12-17T00:00:00Z',
    updated_at: '2026-12-17T00:00:00Z',
  },
];

const sampleDisciplines: Discipline[] = [
  {
    id: '33333333-3333-4333-8333-333333333333',
    organization_id: ORG_ID,
    name: 'Muay Thai',
    slug: 'muay-thai',
    description: null,
    color_hex: '#F59E0B',
    is_active: true,
    sort_order: 1,
    created_at: '2026-12-17T00:00:00Z',
    updated_at: '2026-12-17T00:00:00Z',
  },
];

describe('generateUuid y renderizado seguro de modales en HTTP sin randomUUID', () => {
  it('genera UUID v4 válido incluso cuando crypto.randomUUID no existe', () => {
    expect(generateUuid()).toMatch(UUID_V4_REGEX);

    const originalCrypto = globalThis.crypto;
    vi.stubGlobal('crypto', {
      getRandomValues: originalCrypto.getRandomValues.bind(originalCrypto),
    });

    try {
      const fallbackUuid = generateUuid();
      expect(fallbackUuid).toMatch(UUID_V4_REGEX);
    } finally {
      vi.stubGlobal('crypto', originalCrypto);
    }
  });

  it('renderiza MembershipFormModal y PaymentFormModal sin fallar aunque falte crypto.randomUUID', () => {
    const originalCrypto = globalThis.crypto;
    vi.stubGlobal('crypto', {
      getRandomValues: originalCrypto.getRandomValues.bind(originalCrypto),
    });

    try {
      const membershipHtmlClosed = renderToString(
        createElement(MembershipFormModal, {
          open: false,
          onClose: () => {},
          onSubmit: async () => {},
          students: sampleStudents,
          disciplines: sampleDisciplines,
          existingMemberships: [],
        }),
      );
      expect(membershipHtmlClosed).toBe('');

      const membershipHtmlOpen = renderToString(
        createElement(MembershipFormModal, {
          open: true,
          onClose: () => {},
          onSubmit: async () => {},
          students: sampleStudents,
          disciplines: sampleDisciplines,
          existingMemberships: [],
        }),
      );
      expect(membershipHtmlOpen).toContain('Nueva Membresía');

      const paymentHtmlClosed = renderToString(
        createElement(PaymentFormModal, {
          open: false,
          onClose: () => {},
          onSubmit: async () => {},
          students: sampleStudents,
          disciplines: sampleDisciplines,
          existingMemberships: [],
        }),
      );
      expect(paymentHtmlClosed).toBe('');

      const paymentHtmlOpen = renderToString(
        createElement(PaymentFormModal, {
          open: true,
          onClose: () => {},
          onSubmit: async () => {},
          students: sampleStudents,
          disciplines: sampleDisciplines,
          existingMemberships: [],
        }),
      );
      expect(paymentHtmlOpen).toContain('Registrar Pago');
    } finally {
      vi.stubGlobal('crypto', originalCrypto);
    }
  });
});
