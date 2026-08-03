export type AppConfig = {
  id: number;
  school_name: string;
  academic_year: string;
  active_semester: 'GANJIL' | 'GENAP';
  maintenance_mode: boolean;
  app_logo_url: string | null;
  school_logo_url: string | null;
  theme_color: string | null;
  hero_bg_url: string | null;
  login_bg_url: string | null;
  updated_at: string;
  updated_by: string | null;
};
