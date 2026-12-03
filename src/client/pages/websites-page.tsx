import { Check, Code2, Copy, Globe, Plus, Share2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { apiFetch, type WebsiteItem } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

interface WebsitesPageProps {
  websites: WebsiteItem[];
  onRefresh: () => void;
  onSelectWebsite: (id: string) => void;
}

export function WebsitesPage({ websites, onRefresh, onSelectWebsite }: WebsitesPageProps) {
  const { lang } = usePreferences();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [snippetSite, setSnippetSite] = useState<WebsiteItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const uk = lang === 'uk';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !domain.trim()) return;
    await apiFetch('/v1/websites', {
      method: 'POST',
      body: JSON.stringify({ name: name.trim(), domain: domain.trim() }),
    });
    setName('');
    setDomain('');
    setOpen(false);
    onRefresh();
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/v1/websites/${id}`, { method: 'DELETE' });
    onRefresh();
  };

  const toggleShare = async (id: string) => {
    await apiFetch(`/v1/websites/${id}/share`, { method: 'POST' });
    onRefresh();
  };

  const getSnippet = (site: WebsiteItem) =>
    `<script defer src="${window.location.origin}/script.js" data-website-id="${site.id}"></script>`;

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title={uk ? 'Сайти та код трекера' : 'Websites & Tracker Code'}
        description={
          uk
            ? 'Додавайте свої домени та копіюйте скрипт трекера у <head>.'
            : 'Add your domains and paste the tracking snippet into <head>.'
        }
        icon={<Globe className="size-5 text-primary" />}
      >
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="size-4" />
              {uk ? 'Додати сайт' : 'Add Website'}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <DialogHeader>
                <DialogTitle>{uk ? 'Додати новий сайт' : 'Add Website'}</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label>{uk ? 'Назва' : 'Name'}</Label>
                  <Input
                    placeholder={uk ? 'Мій блог' : 'My Blog'}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{uk ? 'Домен' : 'Domain'}</Label>
                  <Input
                    placeholder="example.com"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    required
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">{uk ? 'Створити сайт' : 'Create Website'}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </PageHeader>

      <Card className="border-border/60 bg-card overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{uk ? 'Назва' : 'Name'}</TableHead>
                <TableHead>{uk ? 'Домен' : 'Domain'}</TableHead>
                <TableHead>{uk ? 'Публічний доступ' : 'Share'}</TableHead>
                <TableHead className="text-right">{uk ? 'Дії' : 'Actions'}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {websites.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-xs text-muted-foreground">
                    {uk
                      ? 'Сайтів ще немає. Натисніть «Додати сайт», щоб почати.'
                      : 'No websites yet. Click "Add Website" to start tracking.'}
                  </TableCell>
                </TableRow>
              ) : (
                websites.map((site) => (
                  <TableRow key={site.id}>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => onSelectWebsite(site.id)}
                        className="cursor-pointer text-xs font-medium hover:underline"
                      >
                        {site.name}
                      </button>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {site.domain}
                    </TableCell>
                    <TableCell>
                      {site.shareSlug ? (
                        <Badge variant="secondary" className="font-mono text-[10px]">
                          /share/{site.shareSlug}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {uk ? 'Приватний' : 'Private'}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button size="xs" variant="outline" onClick={() => setSnippetSite(site)}>
                          <Code2 className="size-3.5" />
                          {uk ? 'Код' : 'Code'}
                        </Button>
                        <Button
                          size="icon-xs"
                          variant="ghost"
                          title={uk ? 'Перемкнути публічний доступ' : 'Toggle public share link'}
                          onClick={() => toggleShare(site.id)}
                        >
                          <Share2 className="size-3.5" />
                        </Button>
                        <Button
                          size="icon-xs"
                          variant="ghost"
                          title={uk ? 'Видалити сайт' : 'Delete website'}
                          onClick={() => handleDelete(site.id)}
                        >
                          <Trash2 className="size-3.5 text-muted-foreground" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={Boolean(snippetSite)} onOpenChange={(v) => !v && setSnippetSite(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {uk ? 'Код трекера' : 'Tracking Code'} — {snippetSite?.name}
            </DialogTitle>
          </DialogHeader>
          {snippetSite && (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">
                {uk
                  ? 'Вставте цей тег у <head> вашого сайту. UTM-мітки та SPA-переходи відстежуються автоматично.'
                  : 'Paste this into <head> of your site. UTM parameters and SPA navigation are tracked automatically.'}
              </p>
              <pre className="overflow-x-auto rounded-lg border border-border/60 bg-background p-3 font-mono text-xs">
                {getSnippet(snippetSite)}
              </pre>
              <Button
                size="sm"
                className="w-full"
                onClick={() => copyText(snippetSite.id, getSnippet(snippetSite))}
              >
                {copiedId === snippetSite.id ? (
                  <>
                    <Check className="size-4" /> {uk ? 'Скопійовано' : 'Copied'}
                  </>
                ) : (
                  <>
                    <Copy className="size-4" /> {uk ? 'Копіювати скрипт' : 'Copy Script Tag'}
                  </>
                )}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
