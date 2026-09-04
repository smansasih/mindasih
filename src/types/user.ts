export type UserRole = {
  code: string;
  name: string;
};

export type UserProfileRole = {
  role_id?: string;
  roles: UserRole | null;
};

export type School = {
  id: string;
  name: string;
};

export type Position = {
  id: string;
  name: string;
};

export type User = {
  id: string;
  user_id: string;

  full_name: string;

  username: string | null;

  email: string | null;

  employee_number: string | null;

  student_number: string | null;

  class_name: string | null;

  is_active: boolean;

  school_id: string | null;

  position_id: string | null;

  additional_position_id: string | null;

  schools: School | null;

  positions: Position | null;

  additional_positions?: Position | null;

  profile_roles: UserProfileRole[];

  signature_url?: string | null;

  avatar_url?: string | null;
};