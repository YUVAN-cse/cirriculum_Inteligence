'use client';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function RoleSelector({ roles, selectedSlug, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-medium text-slate-600">Industry Role</span>
      <Select value={selectedSlug} onValueChange={onChange}>
        <SelectTrigger className="h-9 w-56">
          <SelectValue placeholder="Select a role" />
        </SelectTrigger>
        <SelectContent>
          {roles.map((role) => (
            <SelectItem key={role.slug} value={role.slug}>
              {role.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}