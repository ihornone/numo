import { LogOut, Settings } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { apiFetch } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

interface SettingsPageProps {
  authRequired: boolean;
  onLoggedOut: () => void;
}

export function SettingsPage({ authRequired, onLoggedOut }: SettingsPageProps) {
  const { lang } = usePreferences();
  const uk = lang === 'uk';
  const [disabled, setDisabled] = useState(() => {
    try {
      return localStorage.getItem('numo.disabled') === '1';
    } catch {
      return false;
    }
  });

  const toggleSelfIgnore = (checked: boolean) => {
    setDisabled(checked);
    try {
      if (checked) localStorage.setItem('numo.disabled', '1');
      else localStorage.removeItem('numo.disabled');
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    await apiFetch('/v1/auth/logout', { method: 'POST' });
    onLoggedOut();
  };

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title={uk ? 'Налаштування' : 'Settings'}
        description={
          uk ? 'Параметри трекера для цього браузера.' : 'Browser-level tracker preferences.'
        }
        icon={<Settings className="size-5 text-primary" />}
      />

      <Card className="border-border/60 bg-card">
        <CardContent className="flex items-center justify-between p-4">
          <div>
            <p className="text-sm font-medium">
              {uk ? 'Ігнорувати мої візити в цьому браузері' : 'Ignore my own visits in this browser'}
            </p>
            <p className="text-xs text-muted-foreground">
              {uk ? 'Зберігає' : 'Sets'} <code>numo.disabled=1</code>{' '}
              {uk ? 'у localStorage' : 'in localStorage'}
            </p>
          </div>
          <Switch checked={disabled} onCheckedChange={toggleSelfIgnore} />
        </CardContent>
      </Card>

      {authRequired && (
        <Card className="border-border/60 bg-card">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-sm font-medium">{uk ? 'Сесія' : 'Session'}</p>
              <p className="text-xs text-muted-foreground">
                {uk ? 'Захищено ADMIN_PASSWORD' : 'Protected by ADMIN_PASSWORD'}
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={handleLogout}>
              <LogOut className="size-4" />
              {uk ? 'Вийти' : 'Sign out'}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
