import { useEffect, useMemo, useState } from 'react';
import { createStaff, deleteStaff, listBranches, listStaff, updateStaff } from '../api';
import { EntityManager } from '../components/EntityManager';
import type { FormField, FormValue } from '../components/EntityManager';
import type { Branch, StaffMember, User } from '../types';

const nullable = (value: FormValue) => String(value ?? '').trim() || null;

function staffBody(form: Record<string, FormValue>, includeActive: boolean) {
  const base = {
    fullName: String(form.fullName ?? '').trim(),
    phone: String(form.phone ?? '').trim(),
    email: nullable(form.email),
    address: nullable(form.address),
    role: String(form.role ?? 'USER'),
    branchId: Number(form.branchId),
    gender: nullable(form.gender),
    dateOfBirth: nullable(form.dateOfBirth),
    employeeNo: nullable(form.employeeNo),
  };
  return includeActive ? { ...base, active: form.active !== false } : base;
}

const create = (token: string, form: Record<string, FormValue>) => createStaff(token, staffBody(form, false));
const update = (token: string, id: number, form: Record<string, FormValue>) => updateStaff(token, id, staffBody(form, true));

export function Staff({ token, user }: { token: string; user: User }) {
  const [branches, setBranches] = useState<Branch[]>([]);

  useEffect(() => {
    let active = true;
    void listBranches(token).then((items) => { if (active) setBranches(items); }).catch(() => undefined);
    return () => { active = false; };
  }, [token]);

  const canManage = user.permissions.includes('CAN_MANAGE_STAFF');
  const canAssignManager = user.permissions.includes('CAN_MANAGE_BRANCH') || user.role === 'COMPANY_OWNER';
  const fields = useMemo<FormField[]>(() => {
    const roles = [
      { label: 'User', value: 'USER' }, { label: 'Cashier', value: 'CASHIER' }, { label: 'Sales person', value: 'SALES_PERSON' },
    ];
    if (canAssignManager) roles.push({ label: 'Manager', value: 'MANAGER' }, { label: 'Branch admin', value: 'BRANCH_ADMIN' });
    const branchOptions = (branches.length ? branches : [{ id: user.branchId, name: user.branchName } as Branch])
      .map((branch) => ({ label: branch.name, value: branch.id }));
    return [
      { key: 'fullName', label: 'Full name', placeholder: 'Staff name', required: true },
      { key: 'phone', label: 'Phone', placeholder: '9876543210', keyboardType: 'phone-pad', required: true },
      { key: 'email', label: 'Email', placeholder: 'staff@example.com', keyboardType: 'email-address' },
      { key: 'employeeNo', label: 'Employee number', placeholder: 'EMP-001' },
      { key: 'role', label: 'Role', required: true, options: roles },
      { key: 'branchId', label: 'Branch', required: true, options: branchOptions },
      { key: 'gender', label: 'Gender', options: [
        { label: 'Not set', value: '' }, { label: 'Male', value: 'MALE' }, { label: 'Female', value: 'FEMALE' }, { label: 'Other', value: 'OTHER' },
      ] },
      { key: 'dateOfBirth', label: 'Date of birth', placeholder: 'YYYY-MM-DD' },
      { key: 'address', label: 'Address', placeholder: 'Full address', multiline: true },
      { key: 'active', label: 'Status', options: [{ label: 'Active', value: true }, { label: 'Inactive', value: false }] },
    ];
  }, [branches, canAssignManager, user.branchId, user.branchName]);

  const emptyForm = useMemo<Record<string, FormValue>>(() => ({
    fullName: '', phone: '', email: '', address: '', role: 'USER', branchId: branches[0]?.id ?? user.branchId,
    active: true, gender: '', dateOfBirth: '', employeeNo: '',
  }), [branches, user.branchId]);

  return <EntityManager<StaffMember>
    title="Staff" singular="Staff" token={token} canManage={canManage} fields={fields} emptyForm={emptyForm}
    load={listStaff} create={create} update={update} remove={deleteStaff}
    toForm={(row) => ({
      fullName: row.fullName, phone: row.phone, email: row.email, address: row.address, role: row.role,
      branchId: row.branchId, active: row.active, gender: row.gender ?? '', dateOfBirth: row.dateOfBirth ?? '', employeeNo: row.employeeNo ?? '',
    })}
    titleFor={(row) => row.fullName}
    subtitleFor={(row) => `${row.role.replace(/_/g, ' ')} · ${row.branchName}`}
    metaFor={(row) => [row.phone, row.email, row.employeeNo ? `Employee: ${row.employeeNo}` : ''].filter(Boolean).join(' · ')}
    statusFor={(row) => row.active ? 'Active' : 'Inactive'}
    searchText={(row) => `${row.fullName} ${row.phone} ${row.email ?? ''} ${row.role} ${row.branchName} ${row.employeeNo ?? ''}`}
  />;
}
