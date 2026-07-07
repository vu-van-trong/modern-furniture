import type { Address, User } from '@prisma/client';

export const publicUser = (user: User & { addresses?: Address[] }) => ({
  id: user.id,
  fullName: user.fullName,
  email: user.email,
  phone: user.phone,
  avatar: user.avatar ?? '',
  role: user.role,
  addresses: user.addresses ?? [],
});
