export interface HomeViewProps {
  nickname: string;
  isLoggingOut: boolean;
  onLogout: () => void;
}

export interface NotFoundViewProps {
  title?: string;
  action?: { label: string; href: string };
}
